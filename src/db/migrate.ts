import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import type { Db } from './client.js';

const pasta = fileURLToPath(new URL('../../drizzle', import.meta.url));

export async function migrar(db: Db) {
  await migrate(db, { migrationsFolder: pasta });
}
