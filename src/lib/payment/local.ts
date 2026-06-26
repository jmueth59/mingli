// 本地 (mock) 付费墙 — Day 9d
// 不接真 Stripe, 跑通完整流程:
//   1. createLocalOrder(readingId, userId, plan) → 创 order (pending)
//   2. 用户访问 /pay/[orderId] → 看订单详情 + 模拟支付按钮
//   3. markOrderPaid(orderId) → order.status=paid, reading.unlocked=true
//
// 切真 Stripe 时:
//   - createLocalOrder 改为 stripe.checkout.sessions.create
//   - markOrderPaid 改为 webhook 调
//   - /api/payment/local-* 整个目录删除
// 业务逻辑 (订单/解锁) 不变。

import { randomUUID } from 'node:crypto';
import { eq, and } from 'drizzle-orm';
import { db, ensureSchema } from '@/db';
import { orders, type Order } from '@/db/schema';
import { unlockReading } from '@/lib/readings';

export type Plan = 'full' | 'tier';

// 定价 (单位: 分)
export const PRICING: Record<Plan, { amount: number; currency: 'CNY' | 'USD'; label: string; desc: string }> = {
  full: {
    amount: 2990,  // ¥29.9
    currency: 'CNY',
    label: '完整解读',
    desc: '解锁 4 段 AI 完整解读 · 终身查看',
  },
  tier: {
    amount: 990,   // ¥9.9
    currency: 'CNY',
    label: '试读扩展',
    desc: '解锁前 50% 解读 (Day 9d 预留, 当前 UI 未展示)',
  },
};

export interface CreateOrderInput {
  readingId: string;
  userId: string;
  plan?: Plan;
}

export async function createLocalOrder(input: CreateOrderInput): Promise<Order> {
  await ensureSchema();
  const plan = input.plan || 'full';
  const pricing = PRICING[plan];
  const row: Order = {
    id: randomUUID(),
    readingId: input.readingId,
    userId: input.userId,
    plan,
    amount: pricing.amount,
    currency: pricing.currency,
    status: 'pending',
    provider: 'local',
    providerRef: null,
    createdAt: new Date(),
    paidAt: null,
  };
  await db.insert(orders).values(row);
  return row;
}

export async function getOrder(id: string): Promise<Order | null> {
  await ensureSchema();
  const [row] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  return row || null;
}

export async function getOrderForUser(id: string, userId: string): Promise<Order | null> {
  await ensureSchema();
  const [row] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, id), eq(orders.userId, userId)))
    .limit(1);
  return row || null;
}

export async function markOrderPaid(orderId: string, providerRef?: string): Promise<{
  order: Order;
  unlocked: boolean;
} | null> {
  await ensureSchema();
  const [row] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!row) return null;
  if (row.status === 'paid') {
    return { order: row, unlocked: true };  // idempotent
  }
  await db.update(orders)
    .set({ status: 'paid', paidAt: new Date(), providerRef: providerRef || row.providerRef })
    .where(eq(orders.id, orderId));
  const updated = await getOrder(orderId);
  if (!updated) return null;
  // 解锁 reading
  await unlockReading(row.readingId, row.userId);
  return { order: updated, unlocked: true };
}

export async function listUserOrders(userId: string, limit = 20): Promise<Order[]> {
  await ensureSchema();
  const { desc } = await import('drizzle-orm');
  return db
    .select()
    .from(orders)
    .where(eq(orders.userId, userId))
    .orderBy(desc(orders.createdAt))
    .limit(limit);
}

export function formatAmount(amount: number, currency: string): string {
  if (currency === 'CNY') return `¥${(amount / 100).toFixed(1)}`;
  if (currency === 'USD') return `$${(amount / 100).toFixed(2)}`;
  return `${amount} ${currency}`;
}
