// Drizzle ORM schema — Turso (libSQL)
// 3 张表: users / readings (起卦) / unlocks (付费解锁状态)

import { sql } from 'drizzle-orm';
import { sqliteTable, text, integer, index, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),                          // uuid
  email: text('email').unique(),                       // 邮箱登录
  wechatOpenid: text('wechat_openid').unique(),        // 微信登录
  unionid: text('unionid').unique(),                    // 微信 unionid
  nickname: text('nickname'),                           // 显示名
  avatarUrl: text('avatar_url'),
  locale: text('locale').default('zh-CN'),
  creditsRemaining: integer('credits_remaining').notNull().default(3),
  creditsExpiresAt: integer('credits_expires_at', { mode: 'timestamp' }),
  referralCode: text('referral_code').unique(),
  referredByUserId: text('referred_by_user_id'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  lastSeenAt: integer('last_seen_at', { mode: 'timestamp' }),
}, (t) => ({
  emailIdx: index('users_email_idx').on(t.email),
  wechatIdx: index('users_wechat_idx').on(t.wechatOpenid),
  referralCodeIdx: index('users_referral_code_idx').on(t.referralCode),
  referredByIdx: index('users_referred_by_idx').on(t.referredByUserId),
}));

export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey(),                          // session token
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => ({
  userIdx: index('sessions_user_idx').on(t.userId),
}));

export const readings = sqliteTable('readings', {
  id: text('id').primaryKey(),                          // uuid
  userId: text('user_id').references(() => users.id, { onDelete: 'set null' }), // null = 匿名
  kind: text('kind').notNull(),                         // 'hexagram' | 'ziwei' | 'qian' | 'bazi' | 'naming' | 'dream' | 'yinyuan' | 'fengshui'
  question: text('question').notNull(),
  // 起卦结果 JSON
  payload: text('payload').notNull(),                   // { hexagram, coins, ... } or { chart }
  // AI 解读 (解锁后才有)
  interpretation: text('interpretation'),
  interpretationMode: text('interpretation_mode'),     // 'minimax' | 'mock' | null
  // 付费状态
  unlocked: integer('unlocked', { mode: 'boolean' }).notNull().default(false),
  unlockedAt: integer('unlocked_at', { mode: 'timestamp' }),
  // 元信息
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  ip: text('ip'),                                        // 匿名限流用
  userAgent: text('user_agent'),
}, (t) => ({
  userIdx: index('readings_user_idx').on(t.userId),
  createdIdx: index('readings_created_idx').on(t.createdAt),
  kindIdx: index('readings_kind_idx').on(t.kind),
}));

// OTP 验证码 (邮箱登录)
export const otps = sqliteTable('otps', {
  id: text('id').primaryKey(),
  email: text('email').notNull(),
  code: text('code').notNull(),                         // HMAC digest; legacy rows may contain 6 digits
  attempts: integer('attempts').notNull().default(0),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  consumed: integer('consumed', { mode: 'boolean' }).notNull().default(false),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => ({
  emailIdx: index('otps_email_idx').on(t.email),
}));

// 订单 (Day 9d 付费墙)
// plan: 'full' ¥29.9 | 'tier' ¥9.9 (试读, 预留)
// status: 'pending' | 'paid' | 'failed' | 'refunded'
// provider: 'local' (mock) | 'stripe' (live)
export const orders = sqliteTable('orders', {
  id: text('id').primaryKey(),                          // uuid
  readingId: text('reading_id').notNull().references(() => readings.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  plan: text('plan').notNull().default('full'),         // 'full' | 'tier'
  amount: integer('amount').notNull(),                  // 分 (¥29.9 = 2990)
  currency: text('currency').notNull().default('CNY'),
  status: text('status').notNull().default('pending'),
  provider: text('provider').notNull().default('local'),
  providerRef: text('provider_ref'),                   // Stripe session id, 预留
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  paidAt: integer('paid_at', { mode: 'timestamp' }),
}, (t) => ({
  userIdx: index('orders_user_idx').on(t.userId),
  readingIdx: index('orders_reading_idx').on(t.readingId),
  statusIdx: index('orders_status_idx').on(t.status),
}));

export const subscriptions = sqliteTable('subscriptions', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  waffoSubscriptionId: text('waffo_subscription_id').notNull().unique(),
  waffoCustomerId: text('waffo_customer_id'),
  status: text('status').notNull(),
  currentPeriodStart: integer('current_period_start', { mode: 'timestamp' }),
  currentPeriodEnd: integer('current_period_end', { mode: 'timestamp' }),
  trialEnd: integer('trial_end', { mode: 'timestamp' }),
  plan: text('plan').notNull().default('monthly'),
  amountCents: integer('amount_cents').notNull().default(499),
  currency: text('currency').notNull().default('USD'),
  cancelAtPeriodEnd: integer('cancel_at_period_end', { mode: 'boolean' }).notNull().default(false),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  waffoEventAt: integer('waffo_event_at', { mode: 'timestamp' }),
  canceledAt: integer('canceled_at', { mode: 'timestamp' }),
}, (t) => ({
  userIdx: index('subscriptions_user_idx').on(t.userId),
  waffoIdx: index('subscriptions_waffo_idx').on(t.waffoSubscriptionId),
  statusIdx: index('subscriptions_status_idx').on(t.status),
}));

export const aiCreditEvents = sqliteTable('ai_credit_events', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  eventType: text('event_type').notNull(),
  creditsDelta: integer('credits_delta').notNull(),
  readingId: text('reading_id'),
  subscriptionId: text('subscription_id'),
  metadata: text('metadata'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => ({
  userIdx: index('ai_credit_events_user_idx').on(t.userId),
  readingIdx: index('ai_credit_events_reading_idx').on(t.readingId),
  eventIdx: index('ai_credit_events_event_idx').on(t.eventType),
}));

export const referrals = sqliteTable('referrals', {
  id: text('id').primaryKey(),
  referrerUserId: text('referrer_user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  refereeUserId: text('referee_user_id').notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  referralCode: text('referral_code').notNull(),
  signupRewardedAt: integer('signup_rewarded_at', { mode: 'timestamp' }),
  subscriptionRewardedAt: integer('subscription_rewarded_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => ({
  referrerIdx: index('referrals_referrer_idx').on(t.referrerUserId),
  refereeIdx: index('referrals_referee_idx').on(t.refereeUserId),
  codeIdx: index('referrals_code_idx').on(t.referralCode),
}));

export const dailyCheckins = sqliteTable('daily_checkins', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  checkinDate: text('checkin_date').notNull(),
  creditsGranted: integer('credits_granted').notNull().default(1),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => ({
  userDateIdx: uniqueIndex('daily_checkins_user_date_idx').on(t.userId, t.checkinDate),
  userIdx: index('daily_checkins_user_idx').on(t.userId),
}));

export const webhookEvents = sqliteTable('webhook_events', {
  id: text('id').primaryKey(),
  provider: text('provider').notNull().default('waffo'),
  eventType: text('event_type').notNull(),
  eventId: text('event_id'),
  payload: text('payload').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => ({
  providerIdx: index('webhook_events_provider_idx').on(t.provider),
  eventTypeIdx: index('webhook_events_event_type_idx').on(t.eventType),
}));

export type User = typeof users.$inferSelect;
export type Reading = typeof readings.$inferSelect;
export type Session = typeof sessions.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type Subscription = typeof subscriptions.$inferSelect;
export type AiCreditEvent = typeof aiCreditEvents.$inferSelect;
export type Referral = typeof referrals.$inferSelect;
export type DailyCheckin = typeof dailyCheckins.$inferSelect;
