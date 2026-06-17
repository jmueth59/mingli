// POST /api/qian/draw — 抽签
// 输入: { question }
// 输出: { qian, readingId }

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getRandomQian } from "@/lib/qian/qian-list";
import { getUserBySession } from "@/lib/auth";
import { saveReading } from "@/lib/readings";

export async function POST(req: Request) {
  try {
    const { question } = await req.json();
    if (!question || typeof question !== "string" || !question.trim()) {
      return NextResponse.json({ error: "问题不能为空" }, { status: 400 });
    }
    if (question.length > 200) {
      return NextResponse.json({ error: "问题不能超过 200 字" }, { status: 400 });
    }

    const qian = getRandomQian();
    const result = {
      qian: {
        id: qian.id,
        number: qian.number,
        category: qian.category,
        title: qian.title,
        poem: qian.poem,
        interpretation: qian.interpretation,
        element: qian.element,
        scenarios: qian.scenarios,
      },
      question: question.trim(),
      drawnAt: new Date().toISOString(),
    };

    const cookieStore = await cookies();
    const sid = cookieStore.get('mingli_session')?.value;
    const user = sid ? await getUserBySession(sid) : null;
    const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || null;

    const saved = await saveReading({
      userId: user?.id || null,
      kind: 'qian',
      question: question.trim(),
      payload: result as unknown as Record<string, unknown>,
      ip,
      userAgent: req.headers.get('user-agent'),
    });

    return NextResponse.json({ ...result, readingId: saved.id });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "抽签失败" },
      { status: 500 }
    );
  }
}
