// POST /api/naming/session/[id]/vote
// - 投票 (一人一票, 改投 = update)
// - body: { memberId, candidateIndex, comment? }
// - memberId 必须属于该 session

import { NextRequest } from 'next/server';
import { eq, and } from 'drizzle-orm';
import { db } from '@/db';
import { namingSessionMembers, namingSessions } from '@/db/schema';
import { castVote } from '@/lib/naming-collab/session';

interface RouteContext {
  params: Promise<{ id: string }>;
}

interface RequestBody {
  memberId?: unknown;
  candidateIndex?: unknown;
  comment?: unknown;
}

function errResp(msg: string, status: number): Response {
  return Response.json({ error: msg }, { status });
}

export async function POST(req: NextRequest, ctx: RouteContext): Promise<Response> {
  const { id } = await ctx.params;

  let body: RequestBody;
  try {
    body = await req.json();
  } catch {
    return errResp('Invalid JSON', 400);
  }

  const memberId = typeof body.memberId === 'string' ? body.memberId : '';
  const candidateIndex = Number(body.candidateIndex);
  const comment =
    typeof body.comment === 'string' && body.comment.trim()
      ? body.comment.trim().slice(0, 200)
      : undefined;

  if (!memberId) return errResp('缺少 memberId', 400);
  if (!Number.isInteger(candidateIndex) || candidateIndex < 0 || candidateIndex > 99) {
    return errResp('candidateIndex 无效', 400);
  }

  // 1) 校验 member 属于该 session
  const memberRows = await db
    .select()
    .from(namingSessionMembers)
    .where(
      and(
        eq(namingSessionMembers.id, memberId),
        eq(namingSessionMembers.sessionId, id),
      ),
    )
    .limit(1);
  const member = memberRows[0];
  if (!member) return errResp('member 不属于该 session', 403);

  // 2) 校验 session 状态
  const sessionRows = await db
    .select()
    .from(namingSessions)
    .where(eq(namingSessions.id, id))
    .limit(1);
  const session = sessionRows[0];
  if (!session) return errResp('session 不存在', 404);
  if (session.status === 'decided' || session.status === 'expired') {
    return errResp('该会话已结束, 无法投票', 403);
  }
  if (!session.candidates) {
    return errResp('AI 候选尚未生成, 无法投票', 409);
  }

  // 3) 校验 candidateIndex 在 candidates 范围内
  let candidates: unknown[];
  try {
    candidates = JSON.parse(session.candidates);
    if (!Array.isArray(candidates)) throw new Error('not array');
  } catch {
    return errResp('candidates 数据损坏', 500);
  }
  if (candidateIndex >= candidates.length) {
    return errResp('candidateIndex 超出范围', 400);
  }

  try {
    const vote = await castVote({
      sessionId: id,
      memberId,
      candidateIndex,
      comment,
    });
    return Response.json({ ok: true, vote });
  } catch (e: any) {
    console.error('vote failed', e);
    return errResp('投票失败', 500);
  }
}