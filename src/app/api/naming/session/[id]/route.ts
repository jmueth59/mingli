// GET /api/naming/session/[id]
// - 获取 session 详情 + 成员 + 投票
// - 权限:
//   - owner: 看完整 (含 birth info)
//   - member: 看完整 (除 ownerUserId)
//   - 匿名访客 (无 session) 看公开 session: 只看脱敏版

import { NextRequest } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { namingSessions, namingSessionMembers, namingSessionVotes } from '@/db/schema';
import { getCurrentUser } from '@/lib/server/security';
import { maskSessionForPublic, maskMemberNickname } from '@/lib/naming-collab/pii-mask';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, ctx: RouteContext): Promise<Response> {
  const { id } = await ctx.params;
  const search = req.nextUrl.searchParams;
  const by = search.get('by') === 'inviteCode' ? 'inviteCode' : 'id';

  // 1) 取 session
  const field = by === 'inviteCode' ? namingSessions.inviteCode : namingSessions.id;
  const rows = await db.select().from(namingSessions).where(eq(field, id)).limit(1);
  const session = rows[0];
  if (!session) {
    return Response.json({ error: 'Session not found' }, { status: 404 });
  }

  // 2) 权限判定
  const user = await getCurrentUser();
  const isOwner = user?.id === session.ownerUserId;

  // 私有/未列出 session, 必须登录且是 owner 或 member 才返回 raw
  let canSeeRaw = false;
  if (session.visibility === 'public') {
    canSeeRaw = isOwner; // 公开: 只有 owner 看到 PII
  } else if (session.visibility === 'unlisted' || session.visibility === 'private') {
    if (isOwner) {
      canSeeRaw = true;
    } else if (user) {
      // 任何登录用户都可以加入 unlisted/private (通过 invite code), 但默认看到脱敏版
      canSeeRaw = false;
    } else {
      canSeeRaw = false;
    }
  }

  // 3) 取成员和投票
  const members = await db
    .select()
    .from(namingSessionMembers)
    .where(eq(namingSessionMembers.sessionId, session.id));
  const votes = await db
    .select()
    .from(namingSessionVotes)
    .where(eq(namingSessionVotes.sessionId, session.id));

  // 4) 序列化: raw vs 脱敏
  if (canSeeRaw) {
    return Response.json({
      ok: true,
      view: 'raw',
      session,
      members: members.map((m) => ({
        id: m.id,
        guestNickname: m.guestNickname,
        guestAvatarSeed: m.guestAvatarSeed,
        role: m.role,
        joinedAt: m.joinedAt,
        lastSeenAt: m.lastSeenAt,
      })),
      votes,
    });
  }

  // 脱敏版
  const masked = maskSessionForPublic(session as any);
  masked.members = members.map((m) => ({
    guestNickname: isOwner ? m.guestNickname : maskMemberNickname(m.guestNickname),
    role: m.role as 'voter' | 'owner' | 'editor' | 'viewer',
    avatarSeed: m.guestAvatarSeed,
  }));
  masked.votes = votes.map((v) => ({
    candidateIndex: v.candidateIndex,
    comment: v.comment,
  }));

  return Response.json({
    ok: true,
    view: 'masked',
    session: masked,
  });
}