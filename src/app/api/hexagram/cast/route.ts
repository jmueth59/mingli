import { NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { castSixLines } from "@/lib/zhouyi/hexagram";
import { createHexagramReadingSnapshot } from "@/lib/zhouyi/reading";
import { saveReading } from "@/lib/readings";
import { requireApiUser } from "@/lib/server/security";

type SupportedLanguage = 'zh-CN' | 'zh-TW' | 'en';

function normalizeLanguage(language: unknown): SupportedLanguage {
  return language === 'en' || language === 'zh-TW' ? language : 'zh-CN';
}

function errorMessage(language: SupportedLanguage, type: 'json' | 'missing' | 'long' | 'auth' | 'failed') {
  if (language === 'en') {
    if (type === 'json') return 'Invalid request.';
    if (type === 'missing') return 'Please enter a question.';
    if (type === 'long') return 'The question must be 500 characters or fewer.';
    if (type === 'auth') return 'Please sign up or sign in first.';
    return 'Unable to cast the hexagram. Please try again.';
  }
  if (language === 'zh-TW') {
    if (type === 'json') return '請求格式無效。';
    if (type === 'missing') return '請先輸入問題。';
    if (type === 'long') return '問題不能超過 500 字。';
    if (type === 'auth') return '請先註冊或登入。';
    return '起卦失敗，請重試。';
  }
  if (type === 'json') return '请求格式无效。';
  if (type === 'missing') return '请先输入问题。';
  if (type === 'long') return '问题不能超过 500 字。';
  if (type === 'auth') return '请先注册或登录。';
  return '起卦失败，请重试。';
}

export async function POST(req: Request) {
  // 单独解析 body: parse 失败 → 400, 业务错误 → 400/500
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: errorMessage('zh-CN', 'json') }, { status: 400 });
  }

  try {
    const body = raw as { question?: unknown; language?: unknown };
    const language = normalizeLanguage(body.language);
    const question = typeof body.question === "string" ? body.question.trim() : "";
    if (!question) {
      return NextResponse.json({ error: errorMessage(language, 'missing') }, { status: 400 });
    }
    if (question.length > 500) {
      return NextResponse.json({ error: errorMessage(language, 'long') }, { status: 400 });
    }

    const auth = await requireApiUser();
    if (auth.response) {
      if (auth.response.status === 401) {
        return NextResponse.json({ error: errorMessage(language, 'auth') }, { status: 401 });
      }
      return auth.response;
    }

    // 三枚铜钱起六爻: 6 老阴, 7 少阳, 8 少阴, 9 老阳; 6/9 为动爻。
    const lines = castSixLines(() => randomInt(0, 2));
    const result = createHexagramReadingSnapshot(lines, question);

    // 存档 (登录用户)
    const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || null;

    const saved = await saveReading({
      userId: auth.user?.id || null,
      kind: 'hexagram',
      question: question.trim(),
      payload: result as unknown as Record<string, unknown>,
      ip,
      userAgent: req.headers.get('user-agent'),
    });

    return NextResponse.json({
      ...result,
      readingId: saved.id,
    });
  } catch (e) {
    console.error('Cast hexagram failed:', e);
    const language = normalizeLanguage((raw as { language?: unknown } | null)?.language);
    return NextResponse.json(
      { error: errorMessage(language, 'failed') },
      { status: 500 }
    );
  }
}
