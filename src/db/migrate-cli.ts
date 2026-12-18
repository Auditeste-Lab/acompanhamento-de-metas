import { lerConfig } from '../config.js';
import { criarDb } from './client.js';
import { migrar } from './migrate.js';

const config = lerConfig();
const { db, pool } = criarDb(config.DATABASE_URL);
await migrar(db);
await pool.end();
console.log('Migrations aplicadas.');
