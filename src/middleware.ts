// P0 #6 — 全局 middleware: Rate limit + CSRF Origin check
// 内存级 rate limit (单 Vercel function instance 有效, 多实例不严格共享但够用)
// 不引入新依赖 — 用 Next.js 内置 middleware

import { NextRequest, NextResponse } from "next/server";

// === P1 #8 — 按 email 限流 (防 spam 同 email 暴力) ===
// 5 次/小时/email (单独于 IP 限制)
const EMAIL_OTP_LIMIT = 5;
const EMAIL_OTP_WINDOW = 60 * 60 * 1000;

const emailBuckets = new Map<string, { count: number; resetAt: number }>();


// === P1 #9 — 验证码防爆破 (5 次错误锁定 1 小时/email) ===
const VERIFY_FAIL_LIMIT = 5;
const VERIFY_FAIL_WINDOW = 60 * 60 * 1000;
const VERIFY_LOCK_DURATION = 60 * 60 * 1000; // 锁定 1 小时

const verifyFailCount = new Map<string, { count: number; resetAt: number; lockedUntil?: number }>();

export function checkVerifyLockout(email: string): { locked: boolean; retryAfter: number } {
  const now = Date.now();
  const key = `verify_fail:${email.toLowerCase()}`;
  const bucket = verifyFailCount.get(key);
  if (!bucket) return { locked: false, retryAfter: 0 };
  if (bucket.lockedUntil && bucket.lockedUntil > now) {
    return { locked: true, retryAfter: Math.ceil((bucket.lockedUntil - now) / 1000) };
  }
  if (bucket.lockedUntil && bucket.lockedUntil <= now) {
    verifyFailCount.delete(key); // 解锁
    return { locked: false, retryAfter: 0 };
  }
  return { locked: false, retryAfter: 0 };
}

export function recordVerifyFailure(email: string): void {
  const now = Date.now();
  const key = `verify_fail:${email.toLowerCase()}`;
  const bucket = verifyFailCount.get(key);
  if (!bucket || bucket.resetAt < now) {
    verifyFailCount.set(key, { count: 1, resetAt: now + VERIFY_FAIL_WINDOW });
    return;
  }
  bucket.count += 1;
  if (bucket.count >= VERIFY_FAIL_LIMIT) {
    bucket.lockedUntil = now + VERIFY_LOCK_DURATION;
  }
}

export function clearVerifyFailures(email: string): void {
  verifyFailCount.delete(`verify_fail:${email.toLowerCase()}`);
}
export function rateLimitEmailOtp(email: string): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  const key = `email_otp:${email.toLowerCase()}`;
  const bucket = emailBuckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    emailBuckets.set(key, { count: 1, resetAt: now + EMAIL_OTP_WINDOW });
    return { ok: true, retryAfter: 0 };
  }
  if (bucket.count >= EMAIL_OTP_LIMIT) {
    return { ok: false, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  bucket.count += 1;
  return { ok: true, retryAfter: 0 };
}


// === Rate Limit 配置 ===
const RATE_LIMITS: { pattern: RegExp; max: number; windowMs: number; key: "ip" | "body-ip" }[] = [
  // OTP 申请: 5 次/小时/IP (防垃圾邮件)
  { pattern: /^\/api\/auth\/email\/request$/, max: 5, windowMs: 60 * 60 * 1000, key: "ip" },
  // OTP 验证: 10 次/小时/IP (防暴力)
  { pattern: /^\/api\/auth\/email\/verify$/, max: 10, windowMs: 60 * 60 * 1000, key: "ip" },
  // AI 解读 (大成本): 30 次/天/IP
  { pattern: /^\/api\/interpret$/, max: 30, windowMs: 24 * 60 * 60 * 1000, key: "ip" },
  { pattern: /^\/api\/hexagram\/cast$/, max: 60, windowMs: 60 * 60 * 1000, key: "ip" },
  { pattern: /^\/api\/bazi\/cast$/, max: 60, windowMs: 60 * 60 * 1000, key: "ip" },
  { pattern: /^\/api\/qian\/draw$/, max: 60, windowMs: 60 * 60 * 1000, key: "ip" },
  { pattern: /^\/api\/ziwei\/cast$/, max: 60, windowMs: 60 * 60 * 1000, key: "ip" },
  { pattern: /^\/api\/naming\/suggest$/, max: 60, windowMs: 60 * 60 * 1000, key: "ip" },
  { pattern: /^\/api\/fengshui\//, max: 60, windowMs: 60 * 60 * 1000, key: "ip" },
  { pattern: /^\/api\/yinyuan\//, max: 60, windowMs: 60 * 60 * 1000, key: "ip" },
  { pattern: /^\/api\/dream\//, max: 60, windowMs: 60 * 60 * 1000, key: "ip" },
  // 默认: 所有 /api/* 100 次/小时
  { pattern: /^\/api\//, max: 100, windowMs: 60 * 60 * 1000, key: "ip" },
];

// === Rate limit 内存存储 (单实例) ===
// 警告: Vercel serverless 多实例不共享 — 但够挡住单实例暴力
const buckets = new Map<string, { count: number; resetAt: number }>();

function rateLimit(key: string, max: number, windowMs: number): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfter: 0 };
  }
  if (bucket.count >= max) {
    return { ok: false, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  bucket.count += 1;
  return { ok: true, retryAfter: 0 };
}

// === CSRF Origin check ===
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function csrfCheck(req: NextRequest): boolean {
  if (SAFE_METHODS.has(req.method)) return true;
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  // 没有 origin 头 (server-to-server, 同源 fetch): 允许 (modern fetch 自动带 origin)
  if (!origin) return true;
  // origin 必须匹配 host
  try {
    const originUrl = new URL(origin);
    return originUrl.host === host;
  } catch {
    return false;
  }
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // === P0 #6.1 — CSRF Origin check (所有非 GET) ===
  if (!csrfCheck(req)) {
    return NextResponse.json(
      { error: "Forbidden: origin mismatch" },
      { status: 403, headers: { "content-type": "application/json" } }
    );
  }

  // === P0 #6.2 — Rate limit (匹配最具体的 pattern) ===
  for (const rule of RATE_LIMITS) {
    if (rule.pattern.test(pathname)) {
      const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
                || req.headers.get("x-real-ip")
                || "unknown";
      const key = `${pathname}:${ip}`;
      const result = rateLimit(key, rule.max, rule.windowMs);
      if (!result.ok) {
        return NextResponse.json(
          { error: "Too many requests", retryAfter: result.retryAfter },
          {
            status: 429,
            headers: {
              "content-type": "application/json",
              "retry-after": String(result.retryAfter),
            },
          }
        );
      }
      break;
    }
  }

  return NextResponse.next();
}

// 只对 /api/* 应用 middleware (页面用 Next.js 路由, 不需)
export const config = {
  matcher: "/api/:path*",
};
