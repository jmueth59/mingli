import { cookies } from "next/headers";
import { getUserBySession } from "@/lib/auth";
import { listUserReadings } from "@/lib/readings";
import { MyClient } from "./my-client";
import { MyLoginPrompt } from "./my-login-prompt";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("my");

export default async function MyPage() {
  const cookieStore = await cookies();
  const sid = cookieStore.get('mingli_session')?.value;
  const user = sid ? await getUserBySession(sid) : null;

  if (!user) {
    return <MyLoginPrompt />;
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
      const year = p.chartJson?.ziwei?.lunarInfo?.yearInChinese || p.lunarInfo?.yearInChinese || '';
      const mode = p.mode === 'zonghe-long' ? '八字 × 紫微综合报告' : '紫微命盘';
      return `${year ? `${year}年生 · ` : ''}${mode}`;
    }
    if (kind === 'bazi') {
      return p.mode === 'bazi' ? '八字深度报告' : '八字命盘';
    }
    if (kind === 'qian') {
      return p.qian?.title || p.title || p.poem?.title || '';
    }
    if (kind === 'naming') {
      return p.surname ? `${p.surname}姓 · 姓名候选` : '姓名候选';
    }
    if (kind === 'dream') {
      return String(p.dreamText || p.input?.dreamText || '').slice(0, 36);
    }
    if (kind === 'yinyuan') {
      return '姻缘关系参考';
    }
    if (kind === 'fengshui') {
      return '家居风水参考';
    }
    return '';
  } catch {
    return '';
  }
}
