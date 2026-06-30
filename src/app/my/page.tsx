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
      return `${p.lunarInfo?.yearInChinese || ''}年生 · 紫微命盘`;
    }
    return '';
  } catch {
    return '';
  }
}
