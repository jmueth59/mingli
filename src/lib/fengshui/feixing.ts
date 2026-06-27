// 玄空飞星速查表 (Day 13 P2 备用, P1 不直接调用)
//
// 当前是九运 (2024-2043), 当旺星 9 (离火)
//
// 各运运盘中宫星:
//   一运 (1864-1883): 1
//   二运 (1884-1903): 2
//   三运 (1904-1923): 3
//   四运 (1924-1943): 4
//   五运 (1944-1963): 5
//   六运 (1964-1983): 6
//   七运 (1984-2003): 7
//   八运 (2004-2023): 8
//   九运 (2024-2043): 9
//
// 九运旺衰星:
//   9 (离): 当令旺星 — 文化/科技/女性/名气
//   1 (坎): 生气 (将来旺)
//   8 (艮): 退气 (仍有余气)
//   7 (兑): 失令 — 口舌/破财/官非
//   5 (中): 凶星 (五黄煞) — 灾病/意外
//   2 (坤): 病符 — 疾病/老人/女性健康

export const YUN_CENTER: Record<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9, { period: string; start: number; end: number }> = {
  1: { period: '一运', start: 1864, end: 1883 },
  2: { period: '二运', start: 1884, end: 1903 },
  3: { period: '三运', start: 1904, end: 1923 },
  4: { period: '四运', start: 1924, end: 1943 },
  5: { period: '五运', start: 1944, end: 1963 },
  6: { period: '六运', start: 1964, end: 1983 },
  7: { period: '七运', start: 1984, end: 2003 },
  8: { period: '八运', start: 2004, end: 2023 },
  9: { period: '九运', start: 2024, end: 2043 },
};

/** 给定入住/建造年份, 返回所在元运 */
export function getCurrentYun(year: number): 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 {
  for (const num of [9, 8, 7, 6, 5, 4, 3, 2, 1] as const) {
    const r = YUN_CENTER[num];
    if (year >= r.start && year <= r.end) return num;
  }
  // 未来年份 (>2043) 暂按九运兜底
  return 9;
}

/** 九运旺衰星描述 */
export const YUN_9_DESCRIPTION: Record<number, { status: '旺' | '生' | '退' | '衰' | '凶'; meaning: string }> = {
  9: { status: '旺', meaning: '当令旺星 — 文化、科技、女性、名气、创意' },
  1: { status: '生', meaning: '生气 (将来旺) — 智慧、中男、水利' },
  8: { status: '退', meaning: '退气 (刚退) — 土地、不动产仍有余气' },
  7: { status: '衰', meaning: '失令 — 口舌、破财、官非' },
  5: { status: '凶', meaning: '五黄煞 — 灾病、意外' },
  2: { status: '凶', meaning: '病符 — 疾病、老人、女性健康' },
};
