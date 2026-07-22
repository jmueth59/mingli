// POST /api/qian/draw — 抽签
// 输入: { question }
// 输出: { qian, readingId }

import { NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { QIAN_LIST } from "@/lib/qian/qian-list";
import { createQianReadingSnapshot } from "@/lib/qian/reading";
import { saveReading } from "@/lib/readings";
import { requireApiUser } from "@/lib/server/security";

function errorMessage(language: unknown, type: 'missing' | 'long' | 'auth' | 'failed') {
  if (language === 'en') {
    if (type === 'missing') return 'Please enter a question.';
    if (type === 'long') return 'The question must be 200 characters or fewer.';
    if (type === 'auth') return 'Please sign up or sign in first.';
    return 'Unable to draw a fortune stick. Please try again.';
  }
  if (language === 'zh-TW') {
    if (type === 'missing') return '請先輸入問題。';
    if (type === 'long') return '問題不能超過 200 字。';
    if (type === 'auth') return '請先註冊或登入。';
    return '抽籤失敗，請重試。';
  }
  if (type === 'missing') return '请先输入问题。';
  if (type === 'long') return '问题不能超过 200 字。';
  if (type === 'auth') return '请先注册或登录。';
  return '抽签失败，请重试。';
}

export async function POST(req: Request) {
  // 单独解析 body: parse 失败 → 400, 业务错误 → 400/500
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  try {
    const body = raw as { question?: unknown; language?: unknown };
    const question = typeof body.question === 'string' ? body.question.trim() : '';
    if (!question) {
      return NextResponse.json({ error: errorMessage(body.language, 'missing') }, { status: 400 });
    }
    if (question.length > 200) {
      return NextResponse.json({ error: errorMessage(body.language, 'long') }, { status: 400 });
    }

    const auth = await requireApiUser();
    if (auth.response) {
      if (auth.response.status === 401) {
        return NextResponse.json({ error: errorMessage(body.language, 'auth') }, { status: 401 });
      }
      return auth.response;
    }

    const qianId = randomInt(1, QIAN_LIST.length + 1);
    const result = createQianReadingSnapshot(qianId, question);

    const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || null;

    const saved = await saveReading({
      userId: auth.user?.id || null,
      kind: 'qian',
      question,
      payload: result as unknown as Record<string, unknown>,
      ip,
      userAgent: req.headers.get('user-agent'),
    });

    return NextResponse.json({ ...result, readingId: saved.id });
  } catch (e) {
    console.error('Draw qian failed:', e);
    const language = (raw as { language?: unknown } | null)?.language;
    return NextResponse.json(
      { error: errorMessage(language, 'failed') },
      { status: 500 }
    );
  }
}
