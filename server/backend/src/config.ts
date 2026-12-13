import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const hex32 = z.string().regex(/^[0-9a-f]{64}$/i, 'must be 32 bytes of hex (openssl rand -hex 32)');
const optional = <T extends z.ZodType>(s: T) => z.preprocess((v) => (v === '' ? undefined : v), s.optional());
const bool = z.preprocess((v) => (typeof v === 'string' ? v === 'true' || v === '1' : v), z.boolean());

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    CORS_ORIGINS: z.string().default('http://localhost:5173'),
    DATABASE_PATH: z.string().default('../data/blockexam.db'),
    JWT_SECRET: optional(hex32),
    MASTER_KEY: optional(hex32),
    LEDGER_SIGNING_KEY: optional(hex32),
    DEMO_MODE: bool.default(true),
    CHAIN_MODE: z.enum(['local', 'evm']).default('local'),
    RPC_URL: optional(z.url()),
    CHAIN_PRIVATE_KEY: optional(z.string().regex(/^(0x)?[0-9a-f]{64}$/i)),
    REGISTRY_ADDRESS: optional(z.string().regex(/^0x[0-9a-fA-F]{40}$/)),
    AI_PROVIDER: z.enum(['auto', 'openai', 'offline']).default('auto'),
    OPENAI_API_KEY: optional(z.string().min(1)),
    OPENAI_BASE_URL: z.url().default('https://api.openai.com/v1'),
    OPENAI_MODEL: z.string().default('gpt-4.1-mini'),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === 'production') {
      for (const key of ['JWT_SECRET', 'MASTER_KEY', 'LEDGER_SIGNING_KEY'] as const) {
        if (!env[key]) ctx.addIssue({ code: 'custom', path: [key], message: 'required in production' });
      }
    }
    if (env.CHAIN_MODE === 'evm') {
      for (const key of ['RPC_URL', 'CHAIN_PRIVATE_KEY', 'REGISTRY_ADDRESS'] as const) {
        if (!env[key]) ctx.addIssue({ code: 'custom', path: [key], message: 'required when CHAIN_MODE=evm' });
      }
    }
    if (env.AI_PROVIDER === 'openai' && !env.OPENAI_API_KEY) {
      ctx.addIssue({ code: 'custom', path: ['OPENAI_API_KEY'], message: 'required when AI_PROVIDER=openai' });
    }
  });

export type Config = ReturnType<typeof loadConfig>;

/**
 * Development secrets are generated once and kept in ./.secrets (mode 0600),
 * so sessions, sealed papers and the ledger survive restarts. Never used in production.
 */
function devSecret(name: string): string {
  const dir = resolve(root, '.secrets');
  const file = resolve(dir, `${name}.hex`);
  if (existsSync(file)) return readFileSync(file, 'utf8').trim();
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const value = randomBytes(32).toString('hex');
  writeFileSync(file, value, { mode: 0o600 });
  return value;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env) {
  const parsed = schema.safeParse(env);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid configuration:\n${lines}`);
  }
  const e = parsed.data;
  const prod = e.NODE_ENV === 'production';
  const secret = (v: string | undefined, name: string) => Buffer.from(v ?? (e.NODE_ENV === 'test' ? randomBytes(32).toString('hex') : devSecret(name)), 'hex');

  const aiProvider = e.AI_PROVIDER === 'auto' ? (e.OPENAI_API_KEY ? 'openai' : 'offline') : e.AI_PROVIDER;

  return {
    env: e.NODE_ENV,
    isProd: prod,
    port: e.PORT,
    corsOrigins: e.CORS_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean),
    databasePath: e.DATABASE_PATH === ':memory:' ? ':memory:' : resolve(root, e.DATABASE_PATH),
    jwtSecret: secret(e.JWT_SECRET, 'jwt'),
    masterKey: secret(e.MASTER_KEY, 'master'),
    ledgerSigningKey: secret(e.LEDGER_SIGNING_KEY, 'ledger'),
    demoMode: prod ? false : e.DEMO_MODE,
    logLevel: e.NODE_ENV === 'test' ? ('silent' as const) : e.LOG_LEVEL,
    chain: {
      mode: e.CHAIN_MODE,
      rpcUrl: e.RPC_URL,
      privateKey: e.CHAIN_PRIVATE_KEY,
      registryAddress: e.REGISTRY_ADDRESS,
    },
    ai: {
      provider: aiProvider as 'openai' | 'offline',
      apiKey: e.OPENAI_API_KEY,
      baseUrl: e.OPENAI_BASE_URL.replace(/\/$/, ''),
      model: e.OPENAI_MODEL,
    },
    session: { ttlSeconds: 60 * 60 * 8, cookieName: 'be_session' },
    otp: { ttlSeconds: 300, maxAttempts: 5 },
    lockout: { maxFailures: 5, windowMinutes: 15, lockMinutes: 15 },
  };
}
