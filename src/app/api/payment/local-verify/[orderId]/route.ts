// POST /api/payment/local-verify/[orderId]
// 模拟支付成功 → 标记 order.paid + unlockReading
// 切真 Stripe 时: 整个文件删除, 由 webhook 替代
import { cookies } from 'next/headers';
import { getUserBySession } from '@/lib/auth';
import { getOrderForUser, markOrderPaid } from '@/lib/payment/local';
import { isMockPaymentAllowed, productionNotFound } from '@/lib/server/security';

export async function POST(_req: Request, ctx: { params: Promise<{ orderId: string }> }) {
  if (!isMockPaymentAllowed()) return productionNotFound();

  const { orderId } = await ctx.params;
  const cookieStore = await cookies();
  const sid = cookieStore.get('mingli_session')?.value;
  const user = sid ? await getUserBySession(sid) : null;
  if (!user) return Response.json({ error: '请先登录' }, { status: 401 });

  const order = await getOrderForUser(orderId, user.id);
  if (!order) return Response.json({ error: '订单不存在' }, { status: 404 });
  if (order.status === 'paid') {
    return Response.json({ ok: true, alreadyPaid: true, readingId: order.readingId });
  }

  const result = await markOrderPaid(orderId, 'mock_pay');
  if (!result) return Response.json({ error: '支付失败' }, { status: 500 });
  return Response.json({
    ok: true,
    paid: true,
    readingId: result.order.readingId,
    paidAt: result.order.paidAt instanceof Date
      ? result.order.paidAt.toISOString()
      : result.order.paidAt,
  });
}
