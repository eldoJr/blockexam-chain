import os from 'node:os';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import type { Config } from './config.ts';
import { type Db, all, one, openDb } from './db/index.ts';
import { OfflineProvider } from './ai/offline.ts';
import { OpenAIProvider } from './ai/openai.ts';
import type { QuestionProvider } from './ai/types.ts';
import { EvmChain } from './chain/evm.ts';
import { LocalLedger } from './chain/local-ledger.ts';
import type { ChainAdapter } from './chain/types.ts';
import { type Clock, iso, systemClock } from './lib/clock.ts';
import { type Logger, createLogger } from './lib/logger.ts';
import { errorHandler, originGuard } from './http/middleware.ts';
import { routes } from './http/routes.ts';
import { AlertService } from './services/alerts.ts';
import { AuditService, toAuditDto } from './services/audit.ts';
import { AuthService, type AuthUser } from './services/auth.ts';
import { CustodyService } from './services/custody.ts';
import { PipelineEvents } from './services/events.ts';
import { PaperService, toPaperDto, type PaperRow } from './services/papers.ts';
import { Scheduler } from './jobs/scheduler.ts';

export interface Services {
  cfg: Config;
  db: Db;
  clock: Clock;
  log: Logger;
  chain: ChainAdapter;
  ai: QuestionProvider;
  audit: AuditService;
  alerts: AlertService;
  custody: CustodyService;
  events: PipelineEvents;
  auth: AuthService;
  papers: PaperService;
  scheduler: Scheduler;
  overview(user?: AuthUser): ReturnType<typeof buildOverview>;
  health(): ReturnType<typeof buildHealth>;
}

export interface AppOptions {
  clock?: Clock;
  chain?: ChainAdapter;
  ai?: QuestionProvider;
  log?: Logger;
}

const startedAt = Date.now();

export async function createServices(cfg: Config, opts: AppOptions = {}): Promise<Services> {
  const clock = opts.clock ?? systemClock;
  const log = opts.log ?? createLogger(cfg.logLevel, cfg.env === 'development');
  const db = openDb(cfg.databasePath);

  const chain =
    opts.chain ??
    (cfg.chain.mode === 'evm' ? await new EvmChain(cfg.chain.rpcUrl!, cfg.chain.privateKey!, cfg.chain.registryAddress!).connect() : new LocalLedger(db, clock, cfg.ledgerSigningKey));
  const ai = opts.ai ?? (cfg.ai.provider === 'openai' ? new OpenAIProvider(cfg.ai.apiKey!, cfg.ai.baseUrl, cfg.ai.model) : new OfflineProvider());

  const audit = new AuditService(db, clock, chain);
  const alerts = new AlertService(db, clock, log);
  const custody = new CustodyService(db, clock);
  const events = new PipelineEvents();
  const auth = new AuthService(db, cfg, clock, audit, alerts, log);
  const papers = new PaperService({ db, cfg, clock, chain, ai, audit, alerts, custody, events, log });
  const scheduler = new Scheduler({ papers, audit, alerts, chain, log });

  const s = { cfg, db, clock, log, chain, ai, audit, alerts, custody, events, auth, papers, scheduler } as Services;
  s.overview = async (user?: AuthUser) => buildOverview(s, user);
  s.health = async () => buildHealth(s);
  return s;
}

export function createApp(s: Services) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', s.cfg.isProd ? 1 : false);
  app.use(helmet());
  app.use(cors({ origin: s.cfg.corsOrigins, credentials: true }));
  app.use(express.json({ limit: '64kb' }));
  app.use(cookieParser());
  app.use(originGuard(s.cfg.corsOrigins));
  app.use((req, res, next) => {
    const t0 = performance.now();
    res.on('finish', () => {
      if (req.path !== '/api/healthz') s.log.info({ method: req.method, path: req.path, status: res.statusCode, ms: Math.round(performance.now() - t0) }, 'request');
    });
    next();
  });
  app.use('/api', routes(s));
  app.use((_req, res) => res.status(404).json({ error: { code: 'not_found', message: 'Not found' } }));
  app.use(errorHandler(s.log));
  return app;
}

async function buildOverview(s: Services, user?: AuthUser) {
  const now = s.clock.now();
  const papers = s.papers.list();
  const byStatus = Object.fromEntries(['sealing', 'sealed', 'released', 'archived', 'revoked', 'failed'].map((k) => [k, papers.filter((p) => p.status === k).length]));
  const upcoming = papers.filter((p) => p.status === 'sealed').sort((a, b) => a.unlockAt.localeCompare(b.unlockAt));

  // Sealed and released per day, last 14 days, from the custody record.
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 13));
  const rows = all<{ day: string; stage: string; n: number }>(
    s.db,
    "SELECT substr(at, 1, 10) day, stage, COUNT(*) n FROM custody_events WHERE at >= ? AND at <= ? AND verified = 1 AND stage IN ('Time-lock armed', 'Release') GROUP BY day, stage",
    iso(start),
    iso(now)
  );
  const series = Array.from({ length: 14 }, (_, i) => {
    const day = new Date(start.getTime() + i * 86_400_000).toISOString().slice(0, 10);
    return {
      date: day,
      sealed: rows.find((r) => r.day === day && r.stage === 'Time-lock armed')?.n ?? 0,
      released: rows.find((r) => r.day === day && r.stage === 'Release')?.n ?? 0,
    };
  });

  const early = one<{ n: number }>(s.db, "SELECT COUNT(*) n FROM audit_log WHERE action = 'Early access refused by time-lock'")?.n ?? 0;
  // Successful opens that happened before the paper's unlock time. Enforced by the chain, so this should stay 0.
  const preRelease =
    one<{ n: number }>(s.db, "SELECT COUNT(*) n FROM audit_log a JOIN papers p ON p.code = a.target WHERE a.action = 'Paper opened' AND a.at < p.unlock_at")?.n ?? 0;
  const counts = s.alerts.openCounts();
  const auditCheck = s.audit.verify();
  const chainHealth = await s.chain.health();
  const lastAnchor = s.audit.lastAnchor();
  const canSeeAudit = user && ['admin', 'auditor', 'registrar'].includes(user.role);

  return {
    generatedAt: iso(now),
    papers: { total: papers.length, byStatus, onChain: papers.filter((p) => p.chainTx).length },
    next: upcoming[0] ?? null,
    upcoming: upcoming.slice(1, 4),
    series,
    alerts: { open: counts.reduce((a, c) => a + c.n, 0), critical: counts.find((c) => c.severity === 'critical')?.n ?? 0 },
    access: { preRelease, earlyAttemptsBlocked: early },
    signedIn: s.auth.activeByRole(),
    recent: canSeeAudit ? s.audit.list({ limit: 6, order: 'desc' }).items.map(toAuditDto) : [],
    posture: {
      encryption: 'AES-256-GCM',
      shards: s.papers.shardHealth(),
      chain: { ...s.chain.info(), ok: chainHealth.ok, height: chainHealth.height, verified: chainHealth.verified?.ok ?? null },
      audit: { ok: auditCheck.ok, entries: auditCheck.checked, lastAnchorAt: lastAnchor?.at ?? null },
    },
  };
}

async function buildHealth(s: Services) {
  const t0 = performance.now();
  const dbOk = one<{ ok: number }>(s.db, 'SELECT 1 ok')?.ok === 1;
  const dbMs = Math.round((performance.now() - t0) * 100) / 100;
  const chain = await s.chain.health();
  const audit = s.audit.verify();
  const anchor = s.audit.lastAnchor();
  const shards = s.papers.shardHealth();
  const mem = process.memoryUsage();
  const blocks = s.chain instanceof LocalLedger ? s.chain.recentBlocks(8).map((b) => ({ number: b.number, hash: b.hash, method: b.method, timestamp: new Date(b.timestamp * 1000).toISOString() })) : [];

  const services = [
    { name: 'API', status: 'operational', note: `Up ${Math.round((Date.now() - startedAt) / 60_000)} min` },
    { name: 'Database', status: dbOk ? 'operational' : 'down', note: `SQLite, query ${dbMs} ms` },
    { name: 'Blockchain', status: chain.ok ? 'operational' : 'down', note: chain.ok ? `${s.chain.info().network}, block ${chain.height}` : (chain.error ?? 'unreachable') },
    { name: 'Audit log', status: audit.ok ? 'operational' : 'down', note: audit.ok ? `${audit.checked} entries, chain intact` : `Broken at entry ${audit.brokenAt}` },
    { name: 'Key custody', status: shards.healthy === shards.papers ? 'operational' : 'degraded', note: `${shards.healthy} of ${shards.papers} sealed papers have ${shards.threshold}+ shards` },
    { name: 'Question generation', status: 'operational', note: `${s.ai.name === 'openai' ? 'OpenAI-compatible' : 'Offline templates'}, ${s.ai.model}` },
  ] as const;

  return {
    status: services.every((x) => x.status === 'operational') ? 'operational' : services.some((x) => x.status === 'down') ? 'down' : 'degraded',
    time: iso(s.clock.now()),
    chain: { ...s.chain.info(), ...chain, recentBlocks: blocks },
    audit: { ...audit, lastAnchor: anchor ? { toSeq: anchor.to_seq, txHash: anchor.tx_hash, blockNumber: anchor.block_number, at: anchor.at } : null },
    services,
    jobs: s.scheduler.status(),
    process: {
      uptimeSeconds: Math.round(process.uptime()),
      memory: { rssMb: Math.round(mem.rss / 1e6), heapUsedMb: Math.round(mem.heapUsed / 1e6), systemUsedPct: Math.round((1 - os.freemem() / os.totalmem()) * 100) },
      load: { cpuCount: os.cpus().length, loadAvg1: Math.round(os.loadavg()[0]! * 100) / 100 },
      node: process.version,
    },
  };
}

export type { PaperRow };
export { toPaperDto };
