// /pay/[orderId] - 本地模拟支付中转页 (Day 9d)
// 真 Stripe 切上后, 这个页面整体删除, 改为 Stripe Checkout 托管页
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { getUserBySession } from '@/lib/auth';
import { getOrderForUser, formatAmount } from '@/lib/payment/local';
import { getReading } from '@/lib/readings';
import { isMockPaymentAllowed } from '@/lib/server/security';
import { PayClient } from './pay-client';

export default async function PayPage({ params }: { params: Promise<{ orderId: string }> }) {
  if (!isMockPaymentAllowed()) notFound();

  const { orderId } = await params;
  const cookieStore = await cookies();
  const sid = cookieStore.get('mingli_session')?.value;
  const user = sid ? await getUserBySession(sid) : null;
  if (!user) redirect('/?needLogin=1');

  const order = await getOrderForUser(orderId, user.id);
  if (!order) redirect('/my?pay=notfound');

  const reading = await getReading(order.readingId, user.id);
  if (!reading) redirect('/my?pay=reading-missing');

  return (
    <PayClient
      order={{
        id: order.id,
        status: order.status,
        amount: order.amount,
        currency: order.currency,
        amountText: formatAmount(order.amount, order.currency),
        plan: order.plan,
        createdAt: order.createdAt instanceof Date ? order.createdAt.toISOString() : String(order.createdAt),
        paidAt: order.paidAt instanceof Date ? order.paidAt.toISOString() : order.paidAt,
      }}
      reading={{
        id: reading.id,
        kind: reading.kind,
        question: reading.question,
        unlocked: reading.unlocked,
      }}
    />
  );
}
