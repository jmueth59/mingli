import { NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { castSixLines } from "@/lib/zhouyi/hexagram";
import { createHexagramReadingSnapshot } from "@/lib/zhouyi/reading";
import { saveReading } from "@/lib/readings";
import { requireApiUser } from "@/lib/server/security";

export async function POST(req: Request) {
  // 单独解析 body: parse 失败 → 400, 业务错误 → 400/500
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  try {
    const body = raw as { question?: unknown };
    const question = typeof body.question === "string" ? body.question.trim() : "";
    if (!question) {
      return NextResponse.json({ error: "问题不能为空" }, { status: 400 });
    }
    if (question.length > 500) {
      return NextResponse.json({ error: "问题不能超过 500 字" }, { status: 400 });
    }

    const auth = await requireApiUser();
    if (auth.response) return auth.response;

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
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "起卦失败" },
      { status: 500 }
    );
  }
}
