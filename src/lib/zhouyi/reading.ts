import { z } from 'zod';
import hexagramsEnriched from './hexagrams-enriched.json' with { type: 'json' };
import {
  changedHexagramFromLineValues,
  lineValueToYinYang,
  lineValuesToCoins,
  lineValuesToHexagram,
  type CastLine,
  type Hexagram,
  type LineValue,
} from './hexagram';

const coinSchema = z.union([z.literal(0), z.literal(1)]);
const lineValueSchema = z.union([z.literal(6), z.literal(7), z.literal(8), z.literal(9)]);
const castLineSchema = z.object({
  position: z.number().int().min(0).max(5),
  coins: z.array(coinSchema).length(3),
  value: lineValueSchema,
  yinYang: coinSchema,
  moving: z.boolean(),
});
const storedReadingSchema = z.object({
  lines: z.array(castLineSchema).length(6),
  castAt: z.string().optional(),
});

interface EnrichedHexagram {
  id: number;
  guaci?: string;
  xiang?: string;
  yaos?: Array<{ name?: string; yaoci?: string }>;
}

export interface EnrichedHexagramSnapshot extends Hexagram {
  upperName: string;
  lowerName: string;
  guaci: string | null;
  xiang: string | null;
  yaoci: Array<{ position: number; text: string }>;
}

export interface HexagramReadingSnapshot extends EnrichedHexagramSnapshot {
  coins: number[];
  lines: CastLine[];
  movingLines: Array<{ position: number; value: LineValue; text: string }>;
  changedHexagram: EnrichedHexagramSnapshot | null;
  question: string;
  castAt: string;
}

const TRIGRAM_NAMES = ['坤', '震', '坎', '艮', '巽', '离', '兑', '乾'];
const enrichedById = new Map(
  (hexagramsEnriched as EnrichedHexagram[]).map((entry) => [entry.id, entry])
);

function enrichHexagram(hexagram: Hexagram): EnrichedHexagramSnapshot {
  const enriched = enrichedById.get(hexagram.id);
  return {
    ...hexagram,
    upperName: TRIGRAM_NAMES[hexagram.upperTrigram],
    lowerName: TRIGRAM_NAMES[hexagram.lowerTrigram],
    guaci: enriched?.guaci || null,
    xiang: enriched?.xiang || null,
    yaoci: enriched?.yaos?.map((line, position) => ({
      position,
      text: line.yaoci || line.name || '',
    })) || [],
  };
}

function canonicalizeLines(input: unknown): CastLine[] {
  const lines = z.array(castLineSchema).length(6).parse(input);
  return lines.map((line, position) => {
    if (line.position !== position) {
      throw new Error(`第${position + 1}爻位置不连续`);
    }
    const expectedValue = 6 + line.coins.reduce<number>((sum, coin) => sum + coin, 0);
    if (line.value !== expectedValue) {
      throw new Error(`第${position + 1}爻铜钱结果与爻值不一致`);
    }
    const expectedYinYang = lineValueToYinYang(line.value);
    if (line.yinYang !== expectedYinYang || line.moving !== (line.value === 6 || line.value === 9)) {
      throw new Error(`第${position + 1}爻阴阳或动静标记不一致`);
    }
    return {
      position,
      coins: [...line.coins],
      value: line.value,
      yinYang: line.yinYang,
      moving: line.moving,
    };
  });
}

export function createHexagramReadingSnapshot(
  inputLines: unknown,
  rawQuestion: string,
  rawCastAt: string = new Date().toISOString()
): HexagramReadingSnapshot {
  const question = rawQuestion.trim();
  if (!question || question.length > 500) {
    throw new Error('问题长度必须在1-500字之间');
  }
  if (Number.isNaN(Date.parse(rawCastAt))) {
    throw new Error('起卦时间无效');
  }

  const lines = canonicalizeLines(inputLines);
  const lineValues = lines.map((line) => line.value);
  const main = enrichHexagram(lineValuesToHexagram(lineValues));
  const changed = changedHexagramFromLineValues(lineValues);

  return {
    ...main,
    coins: lineValuesToCoins(lineValues),
    lines,
    movingLines: lines
      .filter((line) => line.moving)
      .map((line) => ({
        position: line.position,
        value: line.value,
        text: main.yaoci[line.position]?.text || '',
      })),
    changedHexagram: changed ? enrichHexagram(changed) : null,
    question,
    castAt: new Date(rawCastAt).toISOString(),
  };
}

export function restoreHexagramReadingSnapshot(
  storedPayload: unknown,
  question: string
): HexagramReadingSnapshot {
  const decoded = typeof storedPayload === 'string' ? JSON.parse(storedPayload) : storedPayload;
  const stored = storedReadingSchema.parse(decoded);
  return createHexagramReadingSnapshot(stored.lines, question, stored.castAt);
}
