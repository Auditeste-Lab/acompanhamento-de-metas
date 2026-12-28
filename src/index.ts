import { criarApp } from './app.js';
import { lerConfig } from './config.js';
import { criarDb } from './db/client.js';
import { migrar } from './db/migrate.js';
import { semearCatalogo, semearColaboradores, semearContas } from './db/seed.js';

const config = lerConfig();
const { db } = criarDb(config.DATABASE_URL);

await migrar(db);
await semearContas(db, config);
if (await semearCatalogo(db)) console.log('Catálogo de metas e ações carregado.');
const novos = await semearColaboradores(db);
if (novos) console.log(`Contas de colaboradores criadas: ${novos}.`);

const app = await criarApp(db, { producao: config.NODE_ENV === 'production', dominioCadastro: config.CADASTRO_DOMINIO });
await app.listen({ port: config.PORT, host: '0.0.0.0' });
