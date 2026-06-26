"use client";

// 模拟支付中转页 (Day 9d)
// 真实 Stripe 切上后整个文件删除
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface Order {
  id: string;
  status: string;
  amount: number;
  currency: string;
  amountText: string;
  plan: string;
  createdAt: string;
  paidAt: string | null;
}

interface Reading {
  id: string;
  kind: string;
  question: string;
  unlocked: boolean;
}

const KIND_LABEL: Record<string, string> = {
  hexagram: '周易',
  ziwei: '紫微',
  qian: '灵签',
  bazi: '八字',
  naming: '起名',
  dream: '解梦',
  daily: '每日',
  huangli: '黄历',
};

const PLAN_DESC: Record<string, string> = {
  full: '完整 4 段 AI 解读 · 终身查看',
  tier: '试读扩展 · 50% 解读',
};

export function PayClient({ order, reading }: { order: Order; reading: Reading }) {
  const router = useRouter();
  const [paying, setPaying] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function pay() {
    setPaying(true);
    setErr(null);
    try {
      const r = await fetch(`/api/payment/local-verify/${order.id}`, { method: 'POST' });
      const data = await r.json();
      if (!r.ok) {
        setErr(data.error || '支付失败');
        return;
      }
      // 成功 → /my, 看到已解锁
      router.push(`/my?unlocked=${reading.id}`);
    } catch (e: any) {
      setErr(e.message || '网络错误');
    } finally {
      setPaying(false);
    }
  }

  if (order.status === 'paid' || reading.unlocked) {
    return (
      <div className="container mx-auto max-w-md px-4 py-12">
        <Card>
          <CardHeader>
            <CardTitle className="text-center text-green-500">✓ 已支付</CardTitle>
            <CardDescription className="text-center">解读已解锁</CardDescription>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <Link href={`/my`}>
              <Button>查看我的解读</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-md px-4 py-12">
      <div className="mb-6 text-center">
        <div className="text-xs text-muted-foreground mb-1">本地测试环境</div>
        <h1 className="font-heading text-2xl">确认支付</h1>
        <p className="text-xs text-muted-foreground mt-1">
          ⚠️ 这是模拟支付, 真 Stripe 切上后此页删除
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-muted-foreground mb-1">{KIND_LABEL[reading.kind] || reading.kind}</div>
              <CardTitle className="text-base line-clamp-2">{reading.question}</CardTitle>
            </div>
            <div className="text-2xl font-heading font-bold text-brand whitespace-nowrap">
              {order.amountText}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-sm text-muted-foreground bg-muted/30 rounded p-3 space-y-1">
            <div className="flex justify-between">
              <span>方案</span>
              <span className="text-foreground">{PLAN_DESC[order.plan] || order.plan}</span>
            </div>
            <div className="flex justify-between">
              <span>订单号</span>
              <span className="text-foreground font-mono text-xs">{order.id.slice(0, 8)}</span>
            </div>
            <div className="flex justify-between">
              <span>创建时间</span>
              <span className="text-foreground text-xs">
                {new Date(order.createdAt).toLocaleString('zh-CN')}
              </span>
            </div>
          </div>

          {err && (
            <div className="text-sm text-red-500 bg-red-500/10 rounded p-2">{err}</div>
          )}

          <Button
            onClick={pay}
            disabled={paying}
            className="w-full bg-brand text-brand-foreground"
            size="lg"
          >
            {paying ? '处理中...' : `确认支付 ${order.amountText}`}
          </Button>

          <div className="text-center">
            <Link href="/my" className="text-xs text-muted-foreground hover:underline">
              稍后再说
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
