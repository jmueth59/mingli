// Readings 模块 — 起卦存档 / 列表 / 详情
import { randomUUID } from "node:crypto";
import { eq, and, desc } from "drizzle-orm";
import { db, ensureSchema } from "@/db";
import { readings, type Reading } from "@/db/schema";

export interface SaveReadingInput {
  userId: string | null;
  kind: 'hexagram' | 'ziwei' | 'qian' | 'bazi' | 'naming' | 'dream' | 'yinyuan' | 'fengshui';
  question: string;
  payload: Record<string, unknown>;
  interpretation?: string;
  interpretationMode?: 'minimax' | 'mock';
  ip?: string | null;
  userAgent?: string | null;
}

export async function saveReading(input: SaveReadingInput): Promise<Reading> {
  await ensureSchema();
  const row: Reading = {
    id: randomUUID(),
    userId: input.userId,
    kind: input.kind,
    question: input.question,
    payload: JSON.stringify(input.payload),
    interpretation: input.interpretation || null,
    interpretationMode: input.interpretationMode || null,
    unlocked: false,
    unlockedAt: null,
    createdAt: new Date(),
    ip: input.ip || null,
    userAgent: input.userAgent || null,
  };
  await db.insert(readings).values(row);
  return row;
}

export async function getReading(id: string, userId: string | null): Promise<Reading | null> {
  await ensureSchema();
  const [row] = await db.select().from(readings).where(eq(readings.id, id)).limit(1);
  if (!row) return null;
  // 未登录:只能看自己刚起的 (需要 id + ip 匹配),简化:只允许登录用户查
  if (!userId) return null;
  if (row.userId !== userId) return null;
  return row;
}

export async function listUserReadings(userId: string, limit = 20): Promise<Reading[]> {
  await ensureSchema();
  return db
    .select()
    .from(readings)
    .where(eq(readings.userId, userId))
    .orderBy(desc(readings.createdAt))
    .limit(limit);
}

export async function unlockReading(id: string, userId: string): Promise<Reading | null> {
  await ensureSchema();
  const [row] = await db.select().from(readings).where(and(eq(readings.id, id), eq(readings.userId, userId))).limit(1);
  if (!row) return null;
  await db.update(readings)
    .set({ unlocked: true, unlockedAt: new Date() })
    .where(eq(readings.id, id));
  return { ...row, unlocked: true, unlockedAt: new Date() };
}

export async function countAnonymousReadingsToday(ip: string): Promise<number> {
  await ensureSchema();
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const rows = await db
    .select({ id: readings.id })
    .from(readings)
    .where(and(eq(readings.ip, ip)))
    .orderBy(desc(readings.createdAt))
    .limit(100);
  return rows.filter((r) => (r as any).createdAt >= start.getTime() / 1000).length;
}
