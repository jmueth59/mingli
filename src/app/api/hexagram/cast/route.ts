import { NextResponse } from "next/server";
import { coinsToHexagram, getHexagramBySequence } from "@/lib/zhouyi/hexagram";
import hexagramsEnriched from "@/lib/zhouyi/hexagrams-enriched.json";

const TRIGRAM_NAMES = ["坤", "震", "坎", "艮", "巽", "离", "兑", "乾"];

export async function POST(req: Request) {
  try {
    const { question } = await req.json();
    if (!question || typeof question !== "string" || !question.trim()) {
      return NextResponse.json({ error: "问题不能为空" }, { status: 400 });
    }
    if (question.length > 200) {
      return NextResponse.json({ error: "问题不能超过 200 字" }, { status: 400 });
    }

    // 投掷 6 次铜钱,每次随机 0 (阴) 或 1 (阳)
    const coins = Array.from({ length: 6 }, () => (Math.random() < 0.5 ? 0 : 1));
    const hex = coinsToHexagram(coins);

    // 从 enriched data 查卦辞 + 爻辞
    // enriched key = id 0-63
    const enriched = (hexagramsEnriched as Record<string, any>)[String(hex.id)];

    return NextResponse.json({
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
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "起卦失败" },
      { status: 500 }
    );
  }
}
