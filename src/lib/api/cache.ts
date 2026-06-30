// P1 #12 — AI 解读结果 cache (24 小时, 相同 question + 八字不重复调用 AI)
// in-memory LRU — 防止 MinMax API 滥用 + 提速
// 真生产要换 Redis (但 in-memory 对单实例够用)

type CacheKey = string;
type CacheValue = { value: unknown; expiresAt: number };

const MAX_ENTRIES = 500; // LRU 上限
const TTL_MS = 24 * 60 * 60 * 1000; // 24 小时

// Map 保留插入顺序 (JavaScript Map 特性) — 用作 LRU
const cache = new Map<CacheKey, CacheValue>();

function key(parts: (string | number)[]): CacheKey {
  return parts.map((p) => String(p).trim().toLowerCase()).join("|");
}

export function cacheGet<T>(parts: (string | number)[]): T | null {
  const k = key(parts);
  const entry = cache.get(k);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    cache.delete(k);
    return null;
  }
  // 移到末尾 (LRU refresh)
  cache.delete(k);
  cache.set(k, entry);
  return entry.value as T;
}

export function cacheSet<T>(parts: (string | number)[], value: T): void {
  const k = key(parts);
  // 满了删最旧 (Map 头部)
  if (cache.size >= MAX_ENTRIES) {
    const firstKey = cache.keys().next().value;
    if (firstKey) cache.delete(firstKey);
  }
  cache.set(k, { value, expiresAt: Date.now() + TTL_MS });
}

// 缓存清除 (测试用)
export function cacheClear(): void {
  cache.clear();
}

// 缓存统计
export function cacheStats(): { size: number; maxEntries: number } {
  return { size: cache.size, maxEntries: MAX_ENTRIES };
}
