// POST /api/naming/session/[id]/join
// - 通过 inviteCode 加入 session
// - 登录用户: 关联 user.id
// - 未登录访客: 仅靠 nickname 区分
// - body: { inviteCode, nickname, role? }

import { NextRequest } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { namingSessions } from '@/db/schema';
import { getCurrentUser } from '@/lib/server/security';
import { addMember, isSessionJoinable } from '@/lib/naming-collab/session';

interface RouteContext {
  params: Promise<{ id: string }>;
}

interface RequestBody {
  inviteCode?: unknown;
  nickname?: unknown;
  role?: unknown;
}

const VALID_NICKNAME = /^[\p{Script=Han}A-Za-z0-9 _-]{1,16}$/u;
const VALID_ROLE = new Set(['editor', 'voter', 'viewer']);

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

  const inviteCode = typeof body.inviteCode === 'string' ? body.inviteCode.trim() : '';
  const nickname = typeof body.nickname === 'string' ? body.nickname.trim() : '';

  if (!inviteCode) return errResp('缺少邀请码', 400);
  if (!VALID_NICKNAME.test(nickname)) return errResp('昵称需为 1-16 字 (汉字/英文/数字)', 400);

  // role: 默认 voter, editor 仅登录用户可设
  let role: 'editor' | 'voter' | 'viewer' = 'voter';
  if (body.role && VALID_ROLE.has(String(body.role))) {
    role = String(body.role) as any;
  }

  // 1) 用 invite_code 找 session (id 是占位, 客户端应当传 inviteCode)
  const rows = await db
    .select()
    .from(namingSessions)
    .where(eq(namingSessions.inviteCode, inviteCode))
    .limit(1);
  const session = rows[0];

  if (!session) {
    return errResp('邀请码无效', 404);
  }
  if (session.id !== id) {
    return errResp('session_id 与邀请码不匹配', 400);
  }
  if (!isSessionJoinable(session)) {
    return errResp('该会话已锁定或过期, 无法加入', 403);
  }

  // 2) editor 角色仅登录用户可设
  const user = await getCurrentUser();
  if (role === 'editor' && !user) {
    role = 'voter';
  }

  // 3) add member (upsert by session + nickname)
  try {
    const result = await addMember({
      sessionId: session.id,
      guestUserId: user?.id ?? null,
      guestNickname: nickname,
      role,
    });

    return Response.json({
      ok: true,
      member: {
        id: result.member.id,
        guestNickname: result.member.guestNickname,
        role: result.member.role,
        guestAvatarSeed: result.member.guestAvatarSeed,
        joinedAt: result.member.joinedAt,
      },
      isNew: result.isNew,
    });
  } catch (e: any) {
    console.error('join session failed', e);
    return errResp('加入失败', 500);
  }
}