// 起名协作 session CRUD
// D1: 无 WebSocket, 纯 DB + invite-code 邀请流程
// D4 会接 Yjs, 改这块不会动 schema

import { randomUUID, randomBytes } from 'crypto';
import { eq, and } from 'drizzle-orm';
import { db as defaultDb } from '@/db';
import {
  namingSessions,
  namingSessionMembers,
  namingSessionVotes,
  type NamingSession,
  type NamingSessionMember,
  type NamingSessionVote,
} from '@/db/schema';

// 默认 session 有效期 30 天
const DEFAULT_TTL_DAYS = 30;

export type Gender = 'male' | 'female';
export type Role = 'owner' | 'editor' | 'voter' | 'viewer';
export type SessionStatus = 'open' | 'locked' | 'decided' | 'expired';
export type Visibility = 'private' | 'unlisted' | 'public';

// 6 位邀请码 (大写字母 + 数字, 去掉易混淆的 0/O/1/I/L)
// 32^6 ≈ 1.07 亿组合, 业务量级足够
function generateInviteCode(): string {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const bytes = randomBytes(6);
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return code;
}

// uuid v7 (时间排序, 适合做 session id)
function newSessionId(): string {
  // Node 19+ 内置 crypto.randomUUID 但 v4; 简化为时间戳前缀 + randomUUID 拼接
  const ts = Date.now().toString(36);
  const rand = randomUUID().replace(/-/g, '').slice(0, 16);
  return `${ts}-${rand}`;
}

export interface CreateSessionInput {
  ownerUserId: string;
  surname: string;
  gender: Gender;
  birth: {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute?: number;
  };
  longitude?: number;
  trueSolarTime?: boolean;
  visibility?: Visibility;
  ttlDays?: number;
}

export interface CreateSessionResult {
  session: NamingSession;
  inviteCode: string;
}

/**
 * 创建一个起名协作 session
 * - 生成 session_id (uuid)
 * - 生成 invite_code (6 位, 大写字母+数字)
 * - 默认有效期 30 天, owner 可在调用时改 ttlDays
 */
export async function createNamingSession(
  input: CreateSessionInput,
): Promise<CreateSessionResult> {
  const id = newSessionId();
  const inviteCode = generateInviteCode();
  const expiresAt = new Date(
    Date.now() + (input.ttlDays ?? DEFAULT_TTL_DAYS) * 24 * 3600 * 1000,
  );

  // 重试: invite_code 极小概率撞, 最多 5 次
  let session: NamingSession | null = null;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const [inserted] = await defaultDb
        .insert(namingSessions)
        .values({
          id,
          ownerUserId: input.ownerUserId,
          surname: input.surname,
          gender: input.gender,
          birthYear: input.birth.year,
          birthMonth: input.birth.month,
          birthDay: input.birth.day,
          birthHour: input.birth.hour,
          birthMinute: input.birth.minute ?? 0,
          longitude: input.longitude?.toString(),
          trueSolarTime: input.trueSolarTime ?? false,
          inviteCode,
          visibility: input.visibility ?? 'private',
          expiresAt,
        })
        .returning();
      session = inserted;
      break;
    } catch (e: any) {
      const causeStr = JSON.stringify(e?.cause ?? {}) + (e?.message ?? '');
      const isInviteCollision =
        causeStr.includes('invite_code') || e?.code === 'SQLITE_CONSTRAINT_UNIQUE';
      if (isInviteCollision) {
        // 撞码, 重试
        continue;
      }
      throw e;
    }
  }

  if (!session) {
    throw new Error('Failed to create session: invite code collision after 5 attempts');
  }

  // owner 自动作为第一个 member
  await addMember({
    sessionId: id,
    guestUserId: input.ownerUserId,
    guestNickname: '发起人',
    role: 'owner',
  });

  return { session, inviteCode: session.inviteCode };
}

export interface AddMemberInput {
  sessionId: string;
  guestUserId: string | null;       // null = 纯访客 (不需 mingli 账号)
  guestNickname: string;            // "父亲"/"母亲"/"奶奶"
  role?: Role;
}

export interface AddMemberResult {
  member: NamingSessionMember;
  isNew: boolean;
}

/**
 * 添加 session 成员
 * - 同一 session + 同一昵称 视为同一人 (upsert)
 * - 重新加入会更新 lastSeenAt
 */
export async function addMember(
  input: AddMemberInput,
): Promise<AddMemberResult> {
  const db = defaultDb;
  const id = randomUUID();
  const avatarSeed = randomBytes(8).toString('hex');
  const role = input.role ?? 'voter';

  try {
    const [inserted] = await db
      .insert(namingSessionMembers)
      .values({
        id,
        sessionId: input.sessionId,
        guestUserId: input.guestUserId,
        guestNickname: input.guestNickname,
        guestAvatarSeed: avatarSeed,
        role,
      })
      .returning();
    return { member: inserted, isNew: true };
  } catch (e: any) {
    // Drizzle 包装错误 → LibsqlError 在 cause, message 不可靠
    const causeStr = JSON.stringify(e?.cause ?? {}) + (e?.message ?? '');
    const isUnique =
      causeStr.includes('UNIQUE') ||
      causeStr.includes('session_guest') ||
      e?.code === 'SQLITE_CONSTRAINT_UNIQUE';
    if (isUnique) {
      const existing = await db
        .select()
        .from(namingSessionMembers)
        .where(
          and(
            eq(namingSessionMembers.sessionId, input.sessionId),
            eq(namingSessionMembers.guestNickname, input.guestNickname),
          ),
        )
        .limit(1);
      if (existing[0]) {
        // 刷新 lastSeen
        await db
          .update(namingSessionMembers)
          .set({ lastSeenAt: new Date() })
          .where(eq(namingSessionMembers.id, existing[0].id));
        return { member: existing[0], isNew: false };
      }
    }
    throw e;
  }
}

export interface GetSessionOptions {
  by?: 'id' | 'inviteCode';
}

/**
 * 获取 session (按 id 或 invite_code)
 */
export async function getNamingSession(
  identifier: string,
  options: GetSessionOptions = { by: 'id' },
): Promise<NamingSession | null> {
  const db = defaultDb;
  const field =
    options.by === 'inviteCode' ? namingSessions.inviteCode : namingSessions.id;
  const rows = await db.select().from(namingSessions).where(eq(field, identifier)).limit(1);
  return rows[0] ?? null;
}

export async function getSessionMembers(
  sessionId: string,
): Promise<NamingSessionMember[]> {
  const db = defaultDb;
  return db
    .select()
    .from(namingSessionMembers)
    .where(eq(namingSessionMembers.sessionId, sessionId));
}

export interface CastVoteInput {
  sessionId: string;
  memberId: string;
  candidateIndex: number;
  comment?: string;
}

/**
 * 一人一票 (unique index 保证), 改投 = UPDATE
 */
export async function castVote(input: CastVoteInput): Promise<NamingSessionVote> {
  const db = defaultDb;
  const existing = await db
    .select()
    .from(namingSessionVotes)
    .where(
      and(
        eq(namingSessionVotes.sessionId, input.sessionId),
        eq(namingSessionVotes.memberId, input.memberId),
      ),
    )
    .limit(1);

  if (existing[0]) {
    const [updated] = await db
      .update(namingSessionVotes)
      .set({
        candidateIndex: input.candidateIndex,
        comment: input.comment,
      })
      .where(eq(namingSessionVotes.id, existing[0].id))
      .returning();
    return updated;
  }

  const id = randomUUID();
  const [inserted] = await db
    .insert(namingSessionVotes)
    .values({
      id,
      sessionId: input.sessionId,
      memberId: input.memberId,
      candidateIndex: input.candidateIndex,
      comment: input.comment,
    })
    .returning();
  return inserted;
}

export async function getSessionVotes(
  sessionId: string,
): Promise<NamingSessionVote[]> {
  const db = defaultDb;
  return db
    .select()
    .from(namingSessionVotes)
    .where(eq(namingSessionVotes.sessionId, sessionId));
}

export interface SetCandidatesInput {
  sessionId: string;
  candidates: unknown;            // SuggestNames 返回的 JSON, 直接序列化存
}

/**
 * 写入 AI 候选 (owner 触发 AI 后调用)
 */
export async function setSessionCandidates(
  input: SetCandidatesInput,
): Promise<void> {
  const db = defaultDb;
  await db
    .update(namingSessions)
    .set({
      candidates: JSON.stringify(input.candidates),
      updatedAt: new Date(),
    })
    .where(eq(namingSessions.id, input.sessionId));
}

/**
 * 锁定候选 (禁止新成员加入)
 */
export async function lockSession(sessionId: string): Promise<void> {
  const db = defaultDb;
  await db
    .update(namingSessions)
    .set({ status: 'locked', updatedAt: new Date() })
    .where(eq(namingSessions.id, sessionId));
}

/**
 * 定名字
 */
export async function decideName(
  sessionId: string,
  name: string,
): Promise<void> {
  const db = defaultDb;
  await db
    .update(namingSessions)
    .set({ status: 'decided', decidedName: name, updatedAt: new Date() })
    .where(eq(namingSessions.id, sessionId));
}

/**
 * 验证 session 是否有效 (未过期 + 未锁定)
 */
export function isSessionJoinable(session: NamingSession): boolean {
  if (session.status !== 'open') return false;
  if (new Date() > session.expiresAt) return false;
  return true;
}