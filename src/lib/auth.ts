// Auth 模块 — 统一登录入口
// - 邮箱 OTP (Resend 发邮件,没 key 时控制台打印)
// - 微信扫码 (Mock 模式,真实接入等拿到 key)

import { randomUUID, randomBytes } from 'node:crypto';
import { eq, and, gt, desc } from 'drizzle-orm';
import { db, ensureSchema } from '@/db';
import { users, sessions, otps } from '@/db/schema';
import { grantSignupCredits, signupCreditsExpireAt, SIGNUP_CREDITS } from '@/lib/payment/credits';
import { attachReferralForNewUser, ensureReferralCode } from '@/lib/referrals';

const SESSION_TTL_DAYS = 30;
const OTP_TTL_MIN = 10;
const OTP_LENGTH = 6;
const DEFAULT_EMAIL_FROM = '问卦 mingli <noreply@mail.mingli.dev>';

export type AuthProvider = 'email' | 'wechat' | 'google' | 'apple';

export interface AuthResult {
  ok: boolean;
  userId?: string;
  sessionId?: string;
  error?: string;
  /** OTP 时返回,前端弹窗让用户输入 */
  devCode?: string;
}

export interface SocialProfile {
  provider: Exclude<AuthProvider, 'email'>;
  providerUserId: string;
  email?: string | null;
  emailVerified?: boolean;
  nickname?: string | null;
  avatarUrl?: string | null;
}

// --- session helpers ---

function generateOtp(): string {
  // 6 位数字
  const buf = randomBytes(4);
  const n = buf.readUInt32BE(0) % 1_000_000;
  return n.toString().padStart(OTP_LENGTH, '0');
}

function generateSessionId(): string {
  return randomBytes(32).toString('base64url');
}

// --- 邮箱 OTP ---

export async function requestEmailOtp(email: string): Promise<AuthResult> {
  await ensureSchema();
  if (!email || !email.includes('@')) {
    return { ok: false, error: '邮箱格式不正确' };
  }

  const code = generateOtp();
  const id = randomUUID();
  const expiresAt = new Date(Date.now() + OTP_TTL_MIN * 60 * 1000);

  await db.insert(otps).values({
    id, email, code, expiresAt, consumed: false,
  });

  // 发邮件 (没 RESEND_API_KEY 时控制台打印,方便 dev 测试)
  const RESEND_KEY = process.env.RESEND_API_KEY;
  const EMAIL_FROM = process.env.EMAIL_FROM || DEFAULT_EMAIL_FROM;
  let devCode: string | undefined;

  if (process.env.NODE_ENV === 'production' && (!RESEND_KEY || RESEND_KEY === 'mock')) {
    return { ok: false, error: '邮箱服务未配置' };
  }

  if (RESEND_KEY && RESEND_KEY !== 'mock') {
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + RESEND_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: EMAIL_FROM,
          to: email,
          subject: `【问卦】验证码 ${code}`,
          html: `<p>您的验证码是 <strong>${code}</strong>,10 分钟内有效。</p><p>如果不是您本人操作,请忽略此邮件。</p>`,
        }),
      });
      if (!r.ok) {
        console.error('Resend error:', await r.text());
        if (process.env.NODE_ENV === 'production') {
          return { ok: false, error: '邮件发送失败' };
        }
        devCode = code; // dev fallback
      }
    } catch (e) {
      console.error('Resend send failed:', e);
      if (process.env.NODE_ENV === 'production') {
        return { ok: false, error: '邮件发送失败' };
      }
      devCode = code;
    }
  } else {
    console.log(`[DEV OTP] ${email} -> ${code}`);
    devCode = code;
  }

  return { ok: true, devCode };
}

export async function verifyEmailOtp(email: string, code: string, referralCode?: string | null): Promise<AuthResult> {
  await ensureSchema();
  if (!email || !code) {
    return { ok: false, error: '邮箱和验证码不能为空' };
  }

  // 找最新一条未过期未消费的 OTP
  const now = new Date();
  const [otp] = await db
    .select()
    .from(otps)
    .where(
      and(
        eq(otps.email, email),
        eq(otps.code, code),
        eq(otps.consumed, false),
        gt(otps.expiresAt, now)
      )
    )
    .orderBy(desc(otps.createdAt))
    .limit(1);

  if (!otp) {
    return { ok: false, error: '验证码错误或已过期' };
  }

  // 标记已用
  await db.update(otps).set({ consumed: true }).where(eq(otps.id, otp.id));

  // 找或建用户
  let [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user) {
    user = {
      id: randomUUID(),
      email,
      wechatOpenid: null,
      unionid: null,
      nickname: email.split('@')[0],
      avatarUrl: null,
      locale: 'zh-CN',
      creditsRemaining: SIGNUP_CREDITS,
      creditsExpiresAt: signupCreditsExpireAt(),
      referralCode: null,
      referredByUserId: null,
      createdAt: new Date(),
      lastSeenAt: null,
    };
    await db.insert(users).values(user);
    await ensureReferralCode(user.id).catch((e) => console.error('[auth] ensure referral code failed:', e));
    await grantSignupCredits(user.id).catch((e) => console.error('[auth] grant signup credits failed:', e));
    await attachReferralForNewUser(user.id, referralCode).catch((e) => console.error('[auth] attach referral failed:', e));
  }

  return issueSession(user.id);
}

function resolveMockProvider(code: string): Exclude<AuthProvider, 'email'> {
  if (code.startsWith('google_')) return 'google';
  if (code.startsWith('apple_')) return 'apple';
  return 'wechat';
}

function providerLabel(provider: Exclude<AuthProvider, 'email'>): string {
  if (provider === 'google') return 'Google 用户';
  if (provider === 'apple') return 'Apple 用户';
  return '微信用户';
}

function inferAuthProvider(email: string | null, socialId: string | null): AuthProvider {
  if (socialId?.startsWith('google:') || socialId?.includes('google_')) return 'google';
  if (socialId?.startsWith('apple:') || socialId?.includes('apple_')) return 'apple';
  if (socialId) return 'wechat';
  if (email) return 'email';
  return 'email';
}

function socialId(provider: Exclude<AuthProvider, 'email'>, providerUserId: string): string {
  return `${provider}:${providerUserId}`;
}

// --- 社交登录 (Mock) ---

export async function mockWechatLogin(code: string, referralCode?: string | null): Promise<AuthResult> {
  await ensureSchema();
  // Mock: code = "demo" 直接登录一个固定 mock 用户
  // 真实场景: 用 code 调微信 oauth2/access_token 换 openid
  if (!code) {
    return { ok: false, error: '缺少授权码' };
  }

  // mock social id 由 code 派生 (实际生产用真实 provider id)
  const provider = resolveMockProvider(code);
  const mockOpenid = `mock_${provider}_${code.slice(0, 24)}`;

  let [user] = await db.select().from(users).where(eq(users.wechatOpenid, mockOpenid)).limit(1);
  if (!user) {
    user = {
      id: randomUUID(),
      email: null,
      wechatOpenid: mockOpenid,
      unionid: null,
      nickname: `${providerLabel(provider)} ${mockOpenid.slice(-4)}`,
      avatarUrl: null,
      locale: 'zh-CN',
      creditsRemaining: SIGNUP_CREDITS,
      creditsExpiresAt: signupCreditsExpireAt(),
      referralCode: null,
      referredByUserId: null,
      createdAt: new Date(),
      lastSeenAt: null,
    };
    await db.insert(users).values(user);
    await ensureReferralCode(user.id).catch((e) => console.error('[auth] ensure referral code failed:', e));
    await grantSignupCredits(user.id).catch((e) => console.error('[auth] grant signup credits failed:', e));
    await attachReferralForNewUser(user.id, referralCode).catch((e) => console.error('[auth] attach referral failed:', e));
  }

  return issueSession(user.id);
}

export async function loginWithSocialProfile(profile: SocialProfile, referralCode?: string | null): Promise<AuthResult> {
  await ensureSchema();
  if (!profile.providerUserId) {
    return { ok: false, error: '缺少第三方用户 ID' };
  }

  const id = socialId(profile.provider, profile.providerUserId);
  const email = profile.email?.trim().toLowerCase() || null;

  let [user] = await db.select().from(users).where(eq(users.wechatOpenid, id)).limit(1);

  if (!user && email && profile.emailVerified) {
    const [emailUser] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (emailUser) {
      user = emailUser;
      await db.update(users).set({
        wechatOpenid: id,
        nickname: emailUser.nickname || profile.nickname || email.split('@')[0],
        avatarUrl: emailUser.avatarUrl || profile.avatarUrl || null,
        lastSeenAt: new Date(),
      }).where(eq(users.id, emailUser.id));
    }
  }

  if (!user) {
    user = {
      id: randomUUID(),
      email: email && profile.emailVerified ? email : null,
      wechatOpenid: id,
      unionid: null,
      nickname: profile.nickname || (email ? email.split('@')[0] : `${providerLabel(profile.provider)} ${profile.providerUserId.slice(-4)}`),
      avatarUrl: profile.avatarUrl || null,
      locale: 'zh-CN',
      creditsRemaining: SIGNUP_CREDITS,
      creditsExpiresAt: signupCreditsExpireAt(),
      referralCode: null,
      referredByUserId: null,
      createdAt: new Date(),
      lastSeenAt: null,
    };
    await db.insert(users).values(user);
    await ensureReferralCode(user.id).catch((e) => console.error('[auth] ensure referral code failed:', e));
    await grantSignupCredits(user.id).catch((e) => console.error('[auth] grant signup credits failed:', e));
    await attachReferralForNewUser(user.id, referralCode).catch((e) => console.error('[auth] attach referral failed:', e));
  }

  return issueSession(user.id);
}

// --- session 管理 ---

async function issueSession(userId: string): Promise<AuthResult> {
  await ensureSchema();
  const id = generateSessionId();
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  await db.insert(sessions).values({
    id, userId, expiresAt,
  });

  // 更新 last_seen
  await db.update(users).set({ lastSeenAt: new Date() }).where(eq(users.id, userId));
  await ensureReferralCode(userId).catch((e) => console.error('[auth] ensure referral code failed:', e));

  return { ok: true, userId, sessionId: id };
}

export async function getUserBySession(sessionId: string): Promise<{ id: string; email: string | null; nickname: string | null; avatarUrl: string | null; provider: AuthProvider; referralCode: string | null } | null> {
  await ensureSchema();
  if (!sessionId) return null;
  const now = new Date();
  const [row] = await db
    .select({
      id: users.id,
      email: users.email,
      socialId: users.wechatOpenid,
      nickname: users.nickname,
      avatarUrl: users.avatarUrl,
      referralCode: users.referralCode,
      sessionExpiresAt: sessions.expiresAt,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.id, sessionId), gt(sessions.expiresAt, now)))
    .limit(1);

  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    nickname: row.nickname,
    avatarUrl: row.avatarUrl,
    provider: inferAuthProvider(row.email, row.socialId),
    referralCode: row.referralCode || await ensureReferralCode(row.id).catch(() => null),
  };
}

export async function destroySession(sessionId: string): Promise<void> {
  await ensureSchema();
  if (!sessionId) return;
  await db.delete(sessions).where(eq(sessions.id, sessionId));
}
