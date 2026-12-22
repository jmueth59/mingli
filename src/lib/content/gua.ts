// 六十四卦详解页数据层 (P2 SEO 内容扩充)
// 数据源: src/lib/zhouyi/hexagrams-enriched.json (卦序/卦名/上下卦/卦辞白话译文/象传/爻辞)
// 注意: guaci 为现代白话译文, 非《周易》原文; 页面须如实标注, 不得称「卦辞原文」。
// 爻辞/象传为繁体字形文本, 与站内起卦工具共用同一数据源。

import enriched from "@/lib/zhouyi/hexagrams-enriched.json";

export interface TrigramInfo {
  id: number;
  name: string;
  symbol: string;
  nature: string; // 自然象: 天/地/雷/风/水/火/山/泽
  element: string;
  family: string; // 家人象
  trait: string; // 一句性情
}

// id 约定与 hexagrams.json 一致: 0坤 1震 2坎 3艮 4巽 5离 6兑 7乾
export const TRIGRAMS: TrigramInfo[] = [
  { id: 0, name: "坤", symbol: "☷", nature: "地", element: "土", family: "母", trait: "柔顺承载、包容蓄养" },
  { id: 1, name: "震", symbol: "☳", nature: "雷", element: "木", family: "长男", trait: "震动奋起、行动果决" },
  { id: 2, name: "坎", symbol: "☵", nature: "水", element: "水", family: "中男", trait: "险陷流动、处险守信" },
  { id: 3, name: "艮", symbol: "☶", nature: "山", element: "土", family: "少男", trait: "止定沉稳、知止而止" },
  { id: 4, name: "巽", symbol: "☴", nature: "风", element: "木", family: "长女", trait: "柔顺渗透、无孔不入" },
  { id: 5, name: "离", symbol: "☲", nature: "火", element: "火", family: "中女", trait: "光明依附、文明显现" },
  { id: 6, name: "兑", symbol: "☱", nature: "泽", element: "金", family: "少女", trait: "喜悦沟通、润泽万物" },
  { id: 7, name: "乾", symbol: "☰", nature: "天", element: "金", family: "父", trait: "刚健进取、自强不息" },
];

export interface GuaYao {
  name: string; // 初九/六二/...
  yaoci: string; // 爻辞 + 象曰 (繁体)
  xiang: string;
}

export interface Gua {
  id: number; // 二进制索引: bit0=初爻 ... bit5=上爻, 阳=1
  sequence: number; // 文王卦序 1-64
  name: string;
  fullName: string;
  lowerTrigram: number;
  upperTrigram: number;
  guaci: string; // 白话译文 (非原文)
  xiang: string; // 大象传
  yaos: GuaYao[]; // 自下而上 6 爻
}

const ALL = enriched as Gua[];
const BY_SEQUENCE = new Map(ALL.map((g) => [g.sequence, g]));
const BY_ID = new Map(ALL.map((g) => [g.id, g]));

export function allGuaBySequence(): Gua[] {
  return [...ALL].sort((a, b) => a.sequence - b.sequence);
}

export function getGua(sequence: number): Gua | undefined {
  return BY_SEQUENCE.get(sequence);
}

/** 六爻阴阳, 自下而上 (index 0 = 初爻), true = 阳爻 */
export function guaLines(gua: Gua): boolean[] {
  return [0, 1, 2, 3, 4, 5].map((i) => ((gua.id >> i) & 1) === 1);
}

function linesToId(lines: boolean[]): number {
  return lines.reduce((acc, yang, i) => acc + (yang ? 1 << i : 0), 0);
}

export interface GuaRelation {
  label: string;
  gua: Gua;
  note: string;
}

/** 变卦: 某一爻动 (翻转) 后得到的卦, index 0 = 初爻动 */
export function changedGua(gua: Gua, lineIndex: number): Gua {
  const lines = guaLines(gua);
  lines[lineIndex] = !lines[lineIndex];
  return BY_ID.get(linesToId(lines)) as Gua;
}

/** 互卦: 二三四爻为下卦、三四五爻为上卦 */
export function nuclearGua(gua: Gua): Gua {
  const l = guaLines(gua);
  return BY_ID.get(linesToId([l[1], l[2], l[3], l[2], l[3], l[4]])) as Gua;
}

/** 错卦: 六爻全反 */
export function oppositeGua(gua: Gua): Gua {
  return BY_ID.get(linesToId(guaLines(gua).map((y) => !y))) as Gua;
}

/** 综卦: 六爻倒置 */
export function reversedGua(gua: Gua): Gua {
  return BY_ID.get(linesToId([...guaLines(gua)].reverse())) as Gua;
}

export function guaRelations(gua: Gua): GuaRelation[] {
  return [
    { label: "互卦", gua: nuclearGua(gua), note: "二至五爻重组，看事情内部的中间过程" },
    { label: "错卦", gua: oppositeGua(gua), note: "六爻全反，看对立面与互补视角" },
    { label: "综卦", gua: reversedGua(gua), note: "卦象倒置，换一个位置看同一件事" },
  ];
}

/** 上下卦组合的一句结构解读 (由经卦性情组合生成, 每卦不同) */
export function structureReading(gua: Gua): string {
  const upper = TRIGRAMS[gua.upperTrigram];
  const lower = TRIGRAMS[gua.lowerTrigram];
  if (upper.id === lower.id) {
    return `${gua.fullName}为八纯卦之一，上下皆${upper.name}（${upper.nature}），${upper.trait}的性情贯穿内外：外在处境与内在状态同气，读卦时重点看六爻各自的位置与时机，而非内外落差。`;
  }
  return `${gua.fullName}上卦为${upper.name}（${upper.nature}，${upper.trait}），下卦为${lower.name}（${lower.nature}，${lower.trait}）。下卦多看内在状态与事情根基，上卦多看外在环境与发展趋势；${lower.nature}在下、${upper.nature}在上的组合，正是这一卦的处境骨架。`;
}

export function guaFaq(gua: Gua): { qZh: string; aZh: string }[] {
  const upper = TRIGRAMS[gua.upperTrigram];
  const lower = TRIGRAMS[gua.lowerTrigram];
  return [
    {
      qZh: `${gua.fullName}是第几卦？上下卦是什么？`,
      aZh: `${gua.fullName}是六十四卦中的第 ${gua.sequence} 卦，上卦为${upper.name}（${upper.symbol}，象${upper.nature}），下卦为${lower.name}（${lower.symbol}，象${lower.nature}）。`,
    },
    {
      qZh: `起卦得到${gua.name}卦，接下来看什么？`,
      aZh: `先看本卦${gua.name}卦的整体处境，再看动爻落在哪一爻：动爻的爻辞提示变化的着力点，动爻翻转后得到的变卦提示事情演变的方向。本页下方列出了${gua.name}卦六爻各自的变卦，可逐一对照；也可以到本站周易工具实际起一卦，结合你的问题做 AI 辅助梳理。`,
    },
    {
      qZh: `本页的卦辞是《周易》原文吗？`,
      aZh: `不是。本页卦辞为现代白话译文（来源性质见页内标注），便于先读懂大意；爻辞与象传保留繁体字形文本。如需研读原文，建议对照通行本《周易》逐字核对。`,
    },
  ];
}

export function guaDescription(gua: Gua): string {
  const upper = TRIGRAMS[gua.upperTrigram];
  const lower = TRIGRAMS[gua.lowerTrigram];
  const guaci = gua.guaci.replace(/\s+/g, "");
  const excerpt = guaci.length > 42 ? `${guaci.slice(0, 42)}…` : guaci;
  return `${gua.fullName}详解：第 ${gua.sequence} 卦，上${upper.name}下${lower.name}。卦辞白话译文「${excerpt}」含六爻爻辞、象传、变卦与互错综关系对照。`;
}
