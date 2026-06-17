// DB 客户端 — dev 走本地 SQLite,prod 走 Turso (libSQL)
// 没有 TURSO env 时,自动用本地 file

import { drizzle } from 'drizzle-orm/libsql';
import { createClient } from '@libsql/client';
import * as schema from './schema';
export { ensureSchema } from './migrate';

const TURSO_URL = process.env.TURSO_DATABASE_URL;
const TURSO_TOKEN = process.env.TURSO_AUTH_TOKEN;

const url = TURSO_URL || 'file:./mingli.db';

export const client = createClient({
  url,
  authToken: TURSO_TOKEN,
});

export const db = drizzle(client, { schema });
export { schema };
