// POST /api/payment/local-checkout
// 创本地订单 + 返回支付页 URL
// body: { readingId: string, plan?: 'full' | 'tier' }
import { cookies } from 'next/headers';
import { getUserBySession } from '@/lib/auth';
import { getReading } from '@/lib/readings';
import { createLocalOrder } from '@/lib/payment/local';
import { isMockPaymentAllowed, productionNotFound } from '@/lib/server/security';

export async function POST(req: Request) {
  if (!isMockPaymentAllowed()) return productionNotFound();

  const cookieStore = await cookies();
  const sid = cookieStore.get('mingli_session')?.value;
  const user = sid ? await getUserBySession(sid) : null;
  if (!user) return Response.json({ error: '请先登录' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const readingId = body.readingId;
  const plan = body.plan === 'tier' ? 'tier' : 'full';
  if (!readingId) return Response.json({ error: 'readingId required' }, { status: 400 });

  // 验 reading 存在 + 属于该用户
  const reading = await getReading(readingId, user.id);
  if (!reading) return Response.json({ error: '解读不存在' }, { status: 404 });
  if (reading.unlocked) {
    return Response.json({ error: '已解锁,无需重复支付' }, { status: 400 });
  }

  const order = await createLocalOrder({ readingId, userId: user.id, plan });
  return Response.json({
    ok: true,
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    url: `/pay/${order.id}`,
  });
}
