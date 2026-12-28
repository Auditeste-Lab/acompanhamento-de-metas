import { z } from 'zod';

const senha = z.string().min(8, 'mínimo 8 caracteres');

const esquema = z.object({
  DATABASE_URL: z.string().min(1),
  PORT: z.coerce.number().int().default(3000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  SEED_ADMIN_PASSWORD: senha,
  SEED_QATESTE1_PASSWORD: senha,
  SEED_QATESTE2_PASSWORD: senha,
  CADASTRO_DOMINIO: z.string().trim().toLowerCase().regex(/^[a-z0-9.-]+\.[a-z]{2,}$/).default('auditeste.com.br'),
});

export type Config = z.infer<typeof esquema>;

export function lerConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const r = esquema.safeParse(env);
  if (!r.success) {
    const campos = r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Configuração inválida — ${campos}`);
  }
  return r.data;
}
