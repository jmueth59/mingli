import hexagramsData from './hexagrams.json' with { type: 'json' };

/**
 * 64卦数据（带二进制索引 + 传统卦序）
 * id = lowerTrigram + upperTrigram * 8
 */
export interface Hexagram {
  id: number;           // 二进制索引 0-63
  name: string;         // 卦名
  lowerTrigram: number; // 下卦 id (0-7)
  upperTrigram: number; // 上卦 id (0-7)
  sequence: number;     // 传统卦序 1-64
}

export interface Trigram {
  id: number;
  name: string;
  symbol: string;
  binary: string;
  element: string;
  yinYang: string;
}

// 8卦定义
export const TRIGRAMS: Trigram[] = hexagramsData.trigrams;

// 64卦数据
export const HEXAGRAMS: Hexagram[] = hexagramsData.hexagrams;

/**
 * 硬币投掷结果转换为卦象
 * @param coins 6个硬币投掷结果，每个0(阴)或1(阳)，从初爻到上爻
 * @returns Hexagram 对象
 */
export function coinsToHexagram(coins: number[]): Hexagram {
  if (coins.length !== 6) {
    throw new Error('需要6次硬币投掷结果');
  }
  if (!coins.every(c => c === 0 || c === 1)) {
    throw new Error('硬币投掷结果必须是0或1');
  }

  // 从下往上读：coins[0]=初爻(bit0), coins[5]=上爻(bit5)
  const id = coins[0] * 1 + coins[1] * 2 + coins[2] * 4 + coins[3] * 8 + coins[4] * 16 + coins[5] * 32;

  const hexagram = HEXAGRAMS.find(h => h.id === id);
  if (!hexagram) {
    throw new Error(`找不到 id=${id} 的卦象`);
  }

  return hexagram;
}

/**
 * 根据二进制索引查找卦象
 * @param id 0-63
 */
export function getHexagramById(id: number): Hexagram {
  if (id < 0 || id > 63) {
    throw new Error('id 必须在 0-63 之间');
  }
  return HEXAGRAMS[id];
}

/**
 * 根据传统卦序查找卦象
 * @param sequence 1-64
 */
export function getHexagramBySequence(sequence: number): Hexagram {
  const hexagram = HEXAGRAMS.find(h => h.sequence === sequence);
  if (!hexagram) {
    throw new Error(`找不到 sequence=${sequence} 的卦象`);
  }
  return hexagram;
}

/**
 * 硬币投掷简化函数（接受字符串如 "111111"）
 */
export function parseCoins(coinStr: string): number[] {
  if (coinStr.length !== 6) {
    throw new Error('硬币字符串必须是6位');
  }
  return coinStr.split('').map(c => {
    if (c === '0' || c === '阴') return 0;
    if (c === '1' || c === '阳') return 1;
    throw new Error(`无法解析字符: ${c}`);
  });
}

/**
 * 计算动变卦
 * @param coins 原始硬币投掷
 * @param movingLine 动爻位置 (0-5，对应初爻到上爻)
 * @returns 本卦和之卦
 */
export function getChangingHexagrams(coins: number[], movingLine: number): { ben: Hexagram; zhi: Hexagram } {
  const ben = coinsToHexagram(coins);

  // 计算变卦：动爻阴阳翻转
  const changedCoins = [...coins];
  changedCoins[movingLine] = changedCoins[movingLine] === 0 ? 1 : 0;
  const zhi = coinsToHexagram(changedCoins);

  return { ben, zhi };
}

// 方便调试用的显示函数
export function hexagramToString(h: Hexagram): string {
  const lower = TRIGRAMS[h.lowerTrigram];
  const upper = TRIGRAMS[h.upperTrigram];
  return `${h.name} (${lower.symbol}${lower.name}/${upper.symbol}${upper.name}) 卦序第${h.sequence}`;
}