import Link from "next/link";
import { cookies } from "next/headers";
import { getUserBySession } from "@/lib/auth";
import { listUserReadings } from "@/lib/readings";
import { MyClient } from "./my-client";

export const metadata = {
  title: "我的解读 — 问卦 mingli",
  description: "查看你的周易、紫微历史解读",
};

export default async function MyPage() {
  const cookieStore = await cookies();
  const sid = cookieStore.get('mingli_session')?.value;
  const user = sid ? await getUserBySession(sid) : null;

  if (!user) {
    return (
      <div className="container mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-heading text-3xl mb-4">我的解读</h1>
        <p className="text-muted-foreground mb-6">登录后可查看历史记录</p>
        <Link href="/" className="text-brand hover:underline">返回首页 →</Link>
      </div>
    );
  }

  const rows = await listUserReadings(user.id, 50);

  return (
    <MyClient
      user={{ nickname: user.nickname, email: user.email }}
      readings={rows.map((r) => ({
        id: r.id,
        kind: r.kind,
        question: r.question,
        unlocked: r.unlocked,
        hasInterpretation: !!r.interpretation,
        createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : r.createdAt,
        summary: summarize(r.kind, r.payload),
      }))}
    />
  );
}

function summarize(kind: string, payload: string): string {
  try {
    const p = JSON.parse(payload);
    if (kind === 'hexagram') {
      return `${p.name || p.hexagramName || ''}`;
    }
    if (kind === 'ziwei') {
      return `${p.lunarInfo?.yearInChinese || ''}年生 · 紫微命盘`;
    }
    return '';
  } catch {
    return '';
  }
}
