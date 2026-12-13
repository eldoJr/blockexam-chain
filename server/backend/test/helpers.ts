import type { AddressInfo } from 'node:net';
import { createApp, createServices, type Services } from '../src/app.ts';
import { loadConfig } from '../src/config.ts';
import { ManualClock } from '../src/lib/clock.ts';
import type { Role } from '../src/services/auth.ts';

export const PASSWORD = 'correct horse battery staple';
export const ORIGIN = 'http://localhost:5173';

export async function makeServices(clock = new ManualClock()) {
  const cfg = loadConfig({ NODE_ENV: 'test', DATABASE_PATH: ':memory:', CORS_ORIGINS: ORIGIN, DEMO_MODE: 'true' });
  const s = await createServices(cfg, { clock });
  for (const role of ['admin', 'registrar', 'examiner', 'invigilator', 'auditor'] as Role[]) {
    await s.auth.createUser({ email: `${role}@test.dev`, name: `Test ${role}`, role, password: PASSWORD });
  }
  return { s, clock };
}

/** Running API on a random port with a tiny cookie-aware client per user. */
export async function startApi() {
  const { s, clock } = await makeServices();
  const server = createApp(s).listen(0);
  await new Promise((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;

  const client = () => {
    let cookie = '';
    const call = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
      const res = await fetch(base + path, {
        method,
        headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}), origin: ORIGIN, ...headers },
        body: body ? JSON.stringify(body) : undefined,
      });
      const set = res.headers.get('set-cookie');
      if (set) cookie = set.split(';')[0]!;
      const text = await res.text();
      let json: any = null;
      try {
        json = text ? JSON.parse(text) : null;
      } catch {
        json = text;
      }
      return { status: res.status, body: json, headers: res.headers };
    };
    return {
      get: (p: string) => call('GET', p),
      post: (p: string, b?: unknown, h?: Record<string, string>) => call('POST', p, b ?? {}, h),
      async signIn(role: Role) {
        const login = await call('POST', '/auth/login', { email: `${role}@test.dev`, password: PASSWORD });
        if (login.status !== 200) throw new Error(`login failed: ${JSON.stringify(login.body)}`);
        const verify = await call('POST', '/auth/verify', { challengeId: login.body.challengeId, code: login.body.devCode });
        if (verify.status !== 200) throw new Error(`verify failed: ${JSON.stringify(verify.body)}`);
        return this;
      },
    };
  };

  return {
    s,
    clock,
    base,
    client,
    /** Wait for background sealing jobs to finish. */
    settle: () => Promise.allSettled([...s.papers.pending]),
    close: () => new Promise<void>((r) => server.close(() => (s.db.close(), r()))),
  };
}

export const inHours = (clock: ManualClock, h: number) => new Date(clock.now().getTime() + h * 3_600_000).toISOString();
export type Api = Awaited<ReturnType<typeof startApi>>;
export type { Services };
