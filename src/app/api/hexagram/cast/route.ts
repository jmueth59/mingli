import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { coinsToHexagram } from "@/lib/zhouyi/hexagram";
import hexagramsEnriched from "@/lib/zhouyi/hexagrams-enriched.json";
import { getUserBySession } from "@/lib/auth";
import { saveReading } from "@/lib/readings";

const TRIGRAM_NAMES = ["坤", "震", "坎", "艮", "巽", "离", "兑", "乾"];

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
    const { question } = body;
    if (!question || typeof question !== "string" || !question.trim()) {
      return NextResponse.json({ error: "问题不能为空" }, { status: 400 });
    }
    if (question.length > 200) {
      return NextResponse.json({ error: "问题不能超过 200 字" }, { status: 400 });
    }

    // 投掷 6 次铜钱,每次随机 0 (阴) 或 1 (阳)
    const coins = Array.from({ length: 6 }, () => (Math.random() < 0.5 ? 0 : 1));
    const hex = coinsToHexagram(coins);

    const enriched = (hexagramsEnriched as Record<string, any>)[String(hex.id)];

    const result = {
      id: hex.id,
      name: hex.name,
      lowerTrigram: hex.lowerTrigram,
      upperTrigram: hex.upperTrigram,
      sequence: hex.sequence,
      upperName: TRIGRAM_NAMES[hex.upperTrigram],
      lowerName: TRIGRAM_NAMES[hex.lowerTrigram],
      coins,
      guaci: enriched?.guaci || null,
      xiang: enriched?.xiang || null,
      yaoci: enriched?.yaos
        ? enriched.yaos.map((y: any, idx: number) => ({
            position: idx,
            text: y.yaoci || y.name,
          }))
        : [],
      question,
      castAt: new Date().toISOString(),
    };

    // 存档 (登录用户)
    const cookieStore = await cookies();
    const sid = cookieStore.get('mingli_session')?.value;
    const user = sid ? await getUserBySession(sid) : null;
    const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || null;

    const saved = await saveReading({
      userId: user?.id || null,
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
