// Drizzle ORM schema — Turso (libSQL)
// 3 张表: users / readings (起卦) / unlocks (付费解锁状态)

import { sql } from 'drizzle-orm';
import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),                          // uuid
  email: text('email').unique(),                       // 邮箱登录
  wechatOpenid: text('wechat_openid').unique(),        // 微信登录
  unionid: text('unionid').unique(),                    // 微信 unionid
  nickname: text('nickname'),                           // 显示名
  avatarUrl: text('avatar_url'),
  locale: text('locale').default('zh-CN'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  lastSeenAt: integer('last_seen_at', { mode: 'timestamp' }),
}, (t) => ({
  emailIdx: index('users_email_idx').on(t.email),
  wechatIdx: index('users_wechat_idx').on(t.wechatOpenid),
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
  code: text('code').notNull(),                         // 6 位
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

export type User = typeof users.$inferSelect;
export type Reading = typeof readings.$inferSelect;
export type Session = typeof sessions.$inferSelect;
export type Order = typeof orders.$inferSelect;
