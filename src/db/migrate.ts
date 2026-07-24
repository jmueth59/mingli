// DB 初始化 — 启动时确保表存在
// dev 用本地 SQLite,prod 用 Turso (libSQL 协议)
import { client } from './index';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE,
  wechat_openid TEXT UNIQUE,
  unionid TEXT UNIQUE,
  nickname TEXT,
  avatar_url TEXT,
  locale TEXT DEFAULT 'zh-CN',
  credits_remaining INTEGER NOT NULL DEFAULT 3,
  credits_expires_at INTEGER,
  referral_code TEXT UNIQUE,
  referred_by_user_id TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  last_seen_at INTEGER
);
CREATE INDEX IF NOT EXISTS users_email_idx ON users(email);
CREATE INDEX IF NOT EXISTS users_wechat_idx ON users(wechat_openid);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id);

CREATE TABLE IF NOT EXISTS readings (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  kind TEXT NOT NULL,
  question TEXT NOT NULL,
  payload TEXT NOT NULL,
  interpretation TEXT,
  interpretation_mode TEXT,
  unlocked INTEGER NOT NULL DEFAULT 0,
  unlocked_at INTEGER,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  ip TEXT,
  user_agent TEXT
);
CREATE INDEX IF NOT EXISTS readings_user_idx ON readings(user_id);
CREATE INDEX IF NOT EXISTS readings_created_idx ON readings(created_at);
CREATE INDEX IF NOT EXISTS readings_kind_idx ON readings(kind);

CREATE TABLE IF NOT EXISTS otps (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  code TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL,
  consumed INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS otps_email_idx ON otps(email);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  reading_id TEXT NOT NULL REFERENCES readings(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan TEXT NOT NULL DEFAULT 'full',
  amount INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'CNY',
  status TEXT NOT NULL DEFAULT 'pending',
  provider TEXT NOT NULL DEFAULT 'local',
  provider_ref TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  paid_at INTEGER
);
CREATE INDEX IF NOT EXISTS orders_user_idx ON orders(user_id);
CREATE INDEX IF NOT EXISTS orders_reading_idx ON orders(reading_id);
CREATE INDEX IF NOT EXISTS orders_status_idx ON orders(status);

CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  waffo_subscription_id TEXT NOT NULL UNIQUE,
  waffo_customer_id TEXT,
  status TEXT NOT NULL,
  current_period_start INTEGER,
  current_period_end INTEGER,
  trial_end INTEGER,
  plan TEXT NOT NULL DEFAULT 'monthly',
  amount_cents INTEGER NOT NULL DEFAULT 499,
  currency TEXT NOT NULL DEFAULT 'USD',
  cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
  waffo_event_at INTEGER,
  canceled_at INTEGER
);
CREATE INDEX IF NOT EXISTS subscriptions_user_idx ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS subscriptions_waffo_idx ON subscriptions(waffo_subscription_id);
CREATE INDEX IF NOT EXISTS subscriptions_status_idx ON subscriptions(status);

CREATE TABLE IF NOT EXISTS ai_credit_events (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  credits_delta INTEGER NOT NULL,
  reading_id TEXT,
  subscription_id TEXT,
  metadata TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS ai_credit_events_user_idx ON ai_credit_events(user_id);
CREATE INDEX IF NOT EXISTS ai_credit_events_reading_idx ON ai_credit_events(reading_id);
CREATE INDEX IF NOT EXISTS ai_credit_events_event_idx ON ai_credit_events(event_type);

CREATE TABLE IF NOT EXISTS referrals (
  id TEXT PRIMARY KEY,
  referrer_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  referee_user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  referral_code TEXT NOT NULL,
  signup_rewarded_at INTEGER,
  subscription_rewarded_at INTEGER,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS referrals_referrer_idx ON referrals(referrer_user_id);
CREATE INDEX IF NOT EXISTS referrals_referee_idx ON referrals(referee_user_id);
CREATE INDEX IF NOT EXISTS referrals_code_idx ON referrals(referral_code);

CREATE TABLE IF NOT EXISTS daily_checkins (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  checkin_date TEXT NOT NULL,
  credits_granted INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE UNIQUE INDEX IF NOT EXISTS daily_checkins_user_date_idx ON daily_checkins(user_id, checkin_date);
CREATE INDEX IF NOT EXISTS daily_checkins_user_idx ON daily_checkins(user_id);

CREATE TABLE IF NOT EXISTS webhook_events (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL DEFAULT 'waffo',
  event_type TEXT NOT NULL,
  event_id TEXT,
  payload TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS webhook_events_provider_idx ON webhook_events(provider);
CREATE INDEX IF NOT EXISTS webhook_events_event_type_idx ON webhook_events(event_type);

CREATE TABLE IF NOT EXISTS naming_sessions (
  id TEXT PRIMARY KEY,
  owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  surname TEXT NOT NULL,
  gender TEXT NOT NULL,
  birth_year INTEGER NOT NULL,
  birth_month INTEGER NOT NULL,
  birth_day INTEGER NOT NULL,
  birth_hour INTEGER NOT NULL,
  birth_minute INTEGER NOT NULL DEFAULT 0,
  longitude TEXT,
  true_solar_time INTEGER NOT NULL DEFAULT 0,
  candidates TEXT,
  invite_code TEXT NOT NULL UNIQUE,
  visibility TEXT NOT NULL DEFAULT 'private',
  status TEXT NOT NULL DEFAULT 'open',
  decided_name TEXT,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS naming_sessions_owner_idx ON naming_sessions(owner_user_id);
CREATE INDEX IF NOT EXISTS naming_sessions_status_idx ON naming_sessions(status);

CREATE TABLE IF NOT EXISTS naming_session_members (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES naming_sessions(id) ON DELETE CASCADE,
  guest_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  guest_nickname TEXT NOT NULL,
  guest_avatar_seed TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'voter',
  joined_at INTEGER NOT NULL DEFAULT (unixepoch()),
  last_seen_at INTEGER
);
CREATE INDEX IF NOT EXISTS naming_session_members_session_idx ON naming_session_members(session_id);
CREATE INDEX IF NOT EXISTS naming_session_members_guest_idx ON naming_session_members(guest_user_id);
CREATE UNIQUE INDEX IF NOT EXISTS naming_session_members_session_guest_idx ON naming_session_members(session_id, guest_nickname);

CREATE TABLE IF NOT EXISTS naming_session_votes (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES naming_sessions(id) ON DELETE CASCADE,
  member_id TEXT NOT NULL REFERENCES naming_session_members(id) ON DELETE CASCADE,
  candidate_index INTEGER NOT NULL,
  comment TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS naming_session_votes_session_idx ON naming_session_votes(session_id);
CREATE INDEX IF NOT EXISTS naming_session_votes_member_idx ON naming_session_votes(member_id);
CREATE UNIQUE INDEX IF NOT EXISTS naming_session_votes_session_member_idx ON naming_session_votes(session_id, member_id);
`;

let initialized = false;

async function columnExists(table: string, column: string): Promise<boolean> {
  const result = await client.execute(`PRAGMA table_info(${table})`);
  return result.rows.some((row) => String(row.name) === column);
}

async function addColumnIfMissing(table: string, column: string, definition: string): Promise<boolean> {
  if (await columnExists(table, column)) return false;
  await client.execute(`ALTER TABLE ${table} ADD COLUMN ${definition}`);
  return true;
}

export async function ensureSchema() {
  if (initialized) return;
  // libSQL 客户端:execute 支持多条语句,但 better 拆开
  for (const stmt of SCHEMA.split(';').map((s) => s.trim()).filter(Boolean)) {
    await client.execute(stmt);
  }
  await addColumnIfMissing('users', 'credits_remaining', 'credits_remaining INTEGER NOT NULL DEFAULT 3');
  await addColumnIfMissing('users', 'credits_expires_at', 'credits_expires_at INTEGER');
  await addColumnIfMissing('users', 'referral_code', 'referral_code TEXT');
  await addColumnIfMissing('users', 'referred_by_user_id', 'referred_by_user_id TEXT');
  await addColumnIfMissing('otps', 'attempts', 'attempts INTEGER NOT NULL DEFAULT 0');
  await addColumnIfMissing('subscriptions', 'waffo_event_at', 'waffo_event_at INTEGER');
  await client.execute('CREATE UNIQUE INDEX IF NOT EXISTS users_referral_code_unique_idx ON users(referral_code)');
  await client.execute('CREATE INDEX IF NOT EXISTS users_referral_code_idx ON users(referral_code)');
  await client.execute('CREATE INDEX IF NOT EXISTS users_referred_by_idx ON users(referred_by_user_id)');
  await client.execute(`
    UPDATE users
    SET credits_expires_at = unixepoch(date('now', '+30 days'))
    WHERE credits_expires_at IS NULL
  `);
  initialized = true;
}
