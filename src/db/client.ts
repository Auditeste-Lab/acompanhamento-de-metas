import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema.js';

export function criarDb(url: string) {
  const ssl = /sslmode=require/.test(url) ? { rejectUnauthorized: false } : undefined;
  const pool = new pg.Pool({ connectionString: url, ssl, max: 10 });
  return { db: drizzle(pool, { schema }), pool };
}

export type Db = ReturnType<typeof criarDb>['db'];
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
