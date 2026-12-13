import { Router, type Request, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { SUBJECTS } from '../ai/types.ts';
import { iso } from '../lib/clock.ts';
import { notFound } from '../lib/errors.ts';
import { toAlertDto } from '../services/alerts.ts';
import { toAuditDto } from '../services/audit.ts';
import { toUserDto } from '../services/auth.ts';
import { toCustodyDto } from '../services/custody.ts';
import { STAGES } from '../services/events.ts';
import { toPaperDto } from '../services/papers.ts';
import type { Services } from '../app.ts';
import { clientIp, h, parse, requireAuth, requireRole } from './middleware.ts';

const LoginBody = z.object({ email: z.email().max(200), password: z.string().min(1).max(200) });
const VerifyBody = z.object({ challengeId: z.uuid(), code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code') });
const CreatePaperBody = z.object({
  code: z.string().trim().regex(/^[A-Za-z]{2,8}-\d{2,4}[A-Za-z]?$/, 'Use a code like MATH-201'),
  subject: z.enum(SUBJECTS),
  questions: z.number().int().min(5).max(100),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']),
  unlockAt: z.iso.datetime({ offset: true }),
  durationMinutes: z.number().int().min(15).max(480).default(180),
});
const RevokeBody = z.object({ reason: z.string().trim().min(5).max(200) });
const AuditQuery = z.object({
  category: z.enum(['auth', 'paper', 'contract', 'access', 'system']).optional(),
  outcome: z.enum(['ok', 'denied', 'error']).optional(),
  q: z.string().trim().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  cursor: z.coerce.number().int().positive().optional(),
  order: z.enum(['asc', 'desc']).default('desc'),
});

/** Express 5 types params as string | string[]; ids are always a single segment. */
const pid = (req: Request) => String(req.params.id);

export function routes(s: Services) {
  const r = Router();
  const auth = requireAuth(s.auth, s.cfg.session.cookieName);
  const authLimiter = rateLimit({ windowMs: 15 * 60_000, limit: s.cfg.env === 'test' ? 1000 : 30, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: { code: 'too_many_requests', message: 'Too many sign-in attempts. Wait a few minutes' } } });

  // ---------- Public ----------
  r.get('/healthz', (_req, res) => res.json({ ok: true, time: iso(s.clock.now()) }));

  // ---------- Auth ----------
  r.post('/auth/login', authLimiter, h(async (req, res) => {
    const body = parse(LoginBody, req.body);
    res.json(await s.auth.login(body.email, body.password, clientIp(req)));
  }));

  r.post('/auth/verify', authLimiter, h(async (req, res) => {
    const body = parse(VerifyBody, req.body);
    const result = await s.auth.verifyOtp(body.challengeId, body.code, clientIp(req), req.get('user-agent') ?? '');
    res.cookie(s.cfg.session.cookieName, result.token, {
      httpOnly: true,
      secure: s.cfg.isProd,
      sameSite: 'strict',
      path: '/api',
      expires: result.expiresAt,
    });
    res.json({ user: result.user, expiresAt: result.expiresAt.toISOString() });
  }));

  r.get('/auth/me', auth, (req, res) => res.json({ user: toUserDto(req.user!) }));

  r.post('/auth/logout', auth, (req, res) => {
    s.auth.logout(req.user!);
    res.clearCookie(s.cfg.session.cookieName, { path: '/api' });
    res.status(204).end();
  });

  // Everything below requires a session.
  r.use(auth);

  r.get('/meta', (_req, res) => {
    res.json({ subjects: SUBJECTS, stages: STAGES, chain: s.chain.info(), ai: { provider: s.ai.name, model: s.ai.model }, demoMode: s.cfg.demoMode });
  });

  // ---------- Papers ----------
  r.get('/papers', (_req, res) => res.json({ items: s.papers.list() }));

  r.post('/papers', requireRole('registrar', 'admin'), (req, res) => {
    const body = parse(CreatePaperBody, req.body);
    const paper = s.papers.create(body, req.user!);
    res.status(202).location(`/api/papers/${paper.id}`).json({ paper, events: `/api/papers/${paper.id}/events` });
  });

  r.get('/papers/:id', (req, res) => res.json({ paper: toPaperDto(s.papers.get(pid(req))) }));

  r.get('/papers/:id/custody', (req, res) => {
    const p = s.papers.get(pid(req));
    res.json({ paper: toPaperDto(p), events: s.custody.list(p.id).map(toCustodyDto) });
  });

  r.get('/papers/:id/verify', h(async (req, res) => res.json(await s.papers.verify(pid(req)))));

  r.post('/papers/:id/open', requireRole('registrar', 'examiner', 'invigilator', 'admin', 'auditor'), h(async (req, res) => {
    res.json(await s.papers.open(pid(req), req.user!, clientIp(req)));
  }));

  r.post('/papers/:id/revoke', requireRole('registrar', 'admin'), h(async (req, res) => {
    const body = parse(RevokeBody, req.body);
    res.json({ paper: await s.papers.revoke(pid(req), req.user!, body.reason) });
  }));

  /** Server-sent events: sealing progress, replaying anything already emitted. */
  r.get('/papers/:id/events', (req: Request, res: Response) => {
    const p = s.papers.get(pid(req));
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache, no-transform', connection: 'keep-alive', 'x-accel-buffering': 'no' });
    const send = (ev: unknown) => res.write(`data: ${JSON.stringify(ev)}\n\n`);
    for (const ev of s.events.history(p.id)) send(ev);
    if (p.status !== 'sealing' && s.events.history(p.id).length === 0) {
      send(p.status === 'failed' ? { type: 'failed', stage: 'generate', error: p.failure, at: p.created_at } : { type: 'sealed', contentHash: p.content_hash, txHash: p.chain_tx, blockNumber: p.chain_block, at: p.created_at });
    }
    const off = s.events.subscribe(p.id, send);
    const ping = setInterval(() => res.write(': ping\n\n'), 20_000);
    req.on('close', () => {
      off();
      clearInterval(ping);
    });
  });

  // ---------- Contracts ----------
  r.get('/contracts', h(async (_req, res) => {
    const papers = s.papers.list().filter((p) => p.chainTx);
    const timeLocks = await Promise.all(
      papers.map(async (p) => {
        const onChain = p.chainPaperId ? await s.chain.getPaper(p.chainPaperId) : null;
        return {
          paperId: p.id,
          code: p.code,
          subject: p.subject,
          chainPaperId: p.chainPaperId,
          unlockAt: p.unlockAt,
          status: onChain?.revoked ? 'revoked' : p.status === 'sealed' ? 'locked' : 'open',
          accessCount: onChain?.accessCount ?? 0,
          contentHash: onChain?.contentHash ?? p.contentHash,
          txHash: p.chainTx,
          blockNumber: p.chainBlock,
          registeredAt: onChain ? new Date(onChain.registeredAt * 1000).toISOString() : p.createdAt,
        };
      })
    );
    const anchor = s.audit.lastAnchor();
    res.json({
      registry: { ...s.chain.info(), auditAnchor: anchor ? { toSeq: anchor.to_seq, headHash: anchor.head_hash, txHash: anchor.tx_hash, blockNumber: anchor.block_number, at: anchor.at } : null },
      timeLocks,
    });
  }));

  // ---------- Audit ----------
  const auditRoles = requireRole('admin', 'auditor', 'registrar');

  r.get('/audit', auditRoles, (req, res) => {
    const q = parse(AuditQuery, req.query);
    const page = s.audit.list({ ...q, beforeSeq: q.cursor });
    const counts = s.audit.counts();
    const byCategory = Object.fromEntries(['auth', 'paper', 'contract', 'access', 'system'].map((c) => [c, counts.filter((x) => x.category === c).reduce((a, x) => a + x.n, 0)]));
    res.json({ items: page.items.map(toAuditDto), total: page.total, nextCursor: page.nextCursor, counts: { ...byCategory, all: counts.reduce((a, x) => a + x.n, 0), denied: counts.filter((x) => x.outcome !== 'ok').reduce((a, x) => a + x.n, 0) } });
  });

  r.get('/audit/export.csv', auditRoles, (req, res) => {
    const q = parse(AuditQuery.extend({ limit: z.coerce.number().int().min(1).max(10_000).default(10_000) }), req.query);
    const page = s.audit.list({ ...q, beforeSeq: undefined });
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = ['seq,time,category,action,actor,target,outcome,hash,prev_hash', ...page.items.map((e) => [e.seq, e.at, e.category, e.action, e.actor, e.target, e.outcome, e.hash, e.prev_hash].map(esc).join(','))];
    s.audit.append({ category: 'system', action: 'Audit log exported', actor: req.user!.email, target: 'Audit log', meta: { rows: page.items.length } });
    res.setHeader('content-type', 'text/csv; charset=utf-8');
    res.setHeader('content-disposition', `attachment; filename="blockexam-audit-${iso(s.clock.now()).slice(0, 10)}.csv"`);
    res.send(lines.join('\n'));
  });

  r.get('/audit/verify', auditRoles, (_req, res) => {
    const result = s.audit.verify();
    const anchor = s.audit.lastAnchor();
    res.json({ ...result, head: s.audit.head()?.hash ?? null, lastAnchor: anchor ? { toSeq: anchor.to_seq, txHash: anchor.tx_hash, blockNumber: anchor.block_number, at: anchor.at } : null });
  });

  r.get('/audit/:id', auditRoles, h(async (req, res) => {
    const proof = await s.audit.proof(pid(req));
    if (!proof) throw notFound('Audit entry');
    res.json(proof);
  }));

  // ---------- Alerts ----------
  r.get('/alerts', (req, res) => {
    const filter = z.enum(['open', 'acknowledged', 'all']).default('all').parse(req.query.filter);
    const counts = s.alerts.openCounts();
    res.json({ items: s.alerts.list(filter).map(toAlertDto), open: Object.fromEntries(['critical', 'high', 'medium', 'low'].map((k) => [k, counts.find((c) => c.severity === k)?.n ?? 0])) });
  });

  const alertRoles = requireRole('admin', 'registrar', 'auditor');
  r.post('/alerts/ack-all', alertRoles, (req, res) => {
    const n = s.alerts.acknowledgeAll(req.user!.email);
    s.audit.append({ category: 'system', action: 'Alerts acknowledged', actor: req.user!.email, target: `${n} alerts` });
    res.json({ acknowledged: n });
  });
  r.post('/alerts/:id/ack', alertRoles, (req, res) => {
    const a = s.alerts.get(pid(req));
    if (!a) throw notFound('Alert');
    s.alerts.acknowledge(a.id, req.user!.email);
    s.audit.append({ category: 'system', action: 'Alert acknowledged', actor: req.user!.email, target: a.title });
    res.json({ alert: toAlertDto(s.alerts.get(a.id)!) });
  });
  r.post('/alerts/:id/dismiss', alertRoles, (req, res) => {
    const a = s.alerts.get(pid(req));
    if (!a) throw notFound('Alert');
    s.alerts.dismiss(a.id);
    s.audit.append({ category: 'system', action: 'Alert dismissed', actor: req.user!.email, target: a.title });
    res.status(204).end();
  });

  // ---------- Overview & system ----------
  r.get('/overview', h(async (req, res) => res.json(await s.overview(req.user))));
  r.get('/system/health', h(async (_req, res) => res.json(await s.health())));

  r.use((_req, _res, next) => next(notFound('Endpoint')));
  return r;
}
