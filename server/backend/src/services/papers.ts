import { combine, split } from 'shamir-secret-sharing';
import type { Config } from '../config.ts';
import { type Db, all, one, run, tx } from '../db/index.ts';
import type { Difficulty, Question, QuestionProvider, Subject } from '../ai/types.ts';
import { type ChainAdapter, ChainRevert } from '../chain/types.ts';
import { type Clock, iso, unix } from '../lib/clock.ts';
import { canonical, deriveKey, open, randomKey, seal, sha256Hex, uuid } from '../lib/crypto.ts';
import { AppError, badRequest, conflict, forbidden, locked, notFound } from '../lib/errors.ts';
import type { Logger } from '../lib/logger.ts';
import type { AlertService } from './alerts.ts';
import type { AuditService } from './audit.ts';
import { type AuthUser, type Role, roleLabel } from './auth.ts';
import type { CustodyService } from './custody.ts';
import type { PipelineEvents, Stage } from './events.ts';

export type PaperStatus = 'sealing' | 'sealed' | 'released' | 'archived' | 'revoked' | 'failed';

export interface PaperRow {
  id: string;
  code: string;
  subject: Subject;
  questions: number;
  difficulty: Difficulty;
  duration_min: number;
  status: PaperStatus;
  unlock_at: string;
  created_by: string;
  created_at: string;
  ai_provider: string | null;
  ai_model: string | null;
  ciphertext: Uint8Array | null;
  iv: Uint8Array | null;
  auth_tag: Uint8Array | null;
  content_hash: string | null;
  chain_paper_id: string | null;
  chain_tx: string | null;
  chain_block: number | null;
  failure: string | null;
  revoked_at: string | null;
}

export const SHARDS = { total: 5, threshold: 3 } as const;
export const CUSTODIANS = ['Registrar office', 'Exam board', 'Chief invigilator', 'Institution IT', 'External auditor'] as const;

/** Roles allowed to open a released paper, and whether they see the answer key. */
const OPEN_POLICY: Partial<Record<Role, { answers: boolean }>> = {
  registrar: { answers: true },
  examiner: { answers: true },
  invigilator: { answers: false },
};

export const chainPaperId = (paperId: string) => sha256Hex(`blockexam:paper:${paperId}`);
const aadFor = (p: Pick<PaperRow, 'id' | 'code' | 'unlock_at'>) => `${p.id}|${p.code}|${p.unlock_at}`;

export function toPaperDto(p: PaperRow & { creator_name?: string; access_count?: number }) {
  return {
    id: p.id,
    code: p.code,
    subject: p.subject,
    questions: p.questions,
    difficulty: p.difficulty,
    durationMinutes: p.duration_min,
    status: p.status,
    unlockAt: p.unlock_at,
    createdAt: p.created_at,
    createdBy: p.creator_name ?? p.created_by,
    aiProvider: p.ai_provider,
    aiModel: p.ai_model,
    contentHash: p.content_hash,
    chainPaperId: p.chain_paper_id,
    chainTx: p.chain_tx,
    chainBlock: p.chain_block,
    failure: p.failure,
    revokedAt: p.revoked_at,
  };
}

interface Deps {
  db: Db;
  cfg: Config;
  clock: Clock;
  chain: ChainAdapter;
  ai: QuestionProvider;
  audit: AuditService;
  alerts: AlertService;
  custody: CustodyService;
  events: PipelineEvents;
  log: Logger;
}

export class PaperService {
  readonly #d: Deps;
  /** In-flight sealing jobs, so tests and shutdown can await them. */
  readonly pending = new Set<Promise<void>>();

  constructor(deps: Deps) {
    this.#d = deps;
  }

  list() {
    return all<PaperRow & { creator_name: string }>(
      this.#d.db,
      `SELECT p.id, p.code, p.subject, p.questions, p.difficulty, p.duration_min, p.status, p.unlock_at, p.created_by, p.created_at, p.ai_provider, p.ai_model,
              p.content_hash, p.chain_paper_id, p.chain_tx, p.chain_block, p.failure, p.revoked_at, u.name creator_name
       FROM papers p JOIN users u ON u.id = p.created_by ORDER BY p.created_at DESC`
    ).map(toPaperDto);
  }

  get(id: string) {
    const p = one<PaperRow & { creator_name: string }>(this.#d.db, 'SELECT p.*, u.name creator_name FROM papers p JOIN users u ON u.id = p.created_by WHERE p.id = ? OR p.code = ?', id, id);
    if (!p) throw notFound('Paper');
    return p;
  }

  /** Create a paper and start sealing it in the background. Progress is published on the event bus. */
  create(input: { code: string; subject: Subject; questions: number; difficulty: Difficulty; unlockAt: string; durationMinutes: number }, user: AuthUser) {
    const now = this.#d.clock.now();
    const unlockAt = new Date(input.unlockAt);
    if (unlockAt.getTime() < now.getTime() + 60_000) throw badRequest('The opening time must be at least one minute from now');
    if (unlockAt.getTime() > now.getTime() + 366 * 86_400_000) throw badRequest('The opening time must be within one year');
    const code = input.code.trim().toUpperCase();
    if (one(this.#d.db, 'SELECT 1 FROM papers WHERE code = ?', code)) throw conflict(`A paper with code ${code} already exists`);

    const id = uuid();
    run(
      this.#d.db,
      `INSERT INTO papers (id, code, subject, questions, difficulty, duration_min, status, unlock_at, created_by, created_at, chain_paper_id)
       VALUES (?, ?, ?, ?, ?, ?, 'sealing', ?, ?, ?, ?)`,
      id, code, input.subject, input.questions, input.difficulty, input.durationMinutes, iso(unlockAt), user.id, iso(now), chainPaperId(id)
    );
    this.#d.audit.append({ category: 'paper', action: 'Paper requested', actor: user.email, target: code, meta: { subject: input.subject, questions: input.questions, unlockAt: iso(unlockAt) } });

    const job = this.#seal(id, user).finally(() => this.pending.delete(job));
    this.pending.add(job);
    return toPaperDto(this.get(id));
  }

  async #seal(paperId: string, user: AuthUser) {
    const { db, chain, ai, custody, events, audit, cfg, clock } = this.#d;
    const p = this.get(paperId);
    let stage: Stage = 'generate';
    const step = (s: Stage, detail?: string) => {
      stage = s;
      events.emit(paperId, { type: 'stage', stage: s, status: 'active', detail, at: iso(clock.now()) });
    };
    const done = (s: Stage, detail: string) => events.emit(paperId, { type: 'stage', stage: s, status: 'done', detail, at: iso(clock.now()) });

    try {
      // 1. Generate questions. Plaintext only ever exists in memory.
      step('generate');
      const questions = await ai.generate({ subject: p.subject, count: p.questions, difficulty: p.difficulty, seed: Number.parseInt(paperId.slice(0, 8), 16) });
      custody.record(paperId, { stage: 'Question generation', actor: `${ai.name === 'openai' ? 'AI model' : 'Offline generator'} ${ai.model}`, detail: `${questions.length} ${p.difficulty.toLowerCase()} questions generated, no human saw them`, verified: true });
      done('generate', `${questions.length} questions from ${ai.model}`);

      // 2. Encrypt with a fresh data key; split the key 3-of-5 and wrap each shard for its custodian.
      step('encrypt');
      const plaintext = Buffer.from(canonical({ paper: { id: p.id, code: p.code, subject: p.subject, difficulty: p.difficulty, unlockAt: p.unlock_at }, questions }));
      const dek = randomKey();
      const sealed = seal(dek, plaintext, aadFor(p));
      plaintext.fill(0);
      const dekBytes = new Uint8Array(dek); // the library requires a plain Uint8Array, not a Buffer
      const shards = await split(dekBytes, SHARDS.total, SHARDS.threshold);
      dek.fill(0);
      dekBytes.fill(0);
      tx(db, () => {
        shards.forEach((shard, i) => {
          const wrapped = seal(deriveKey(cfg.masterKey, `custodian:${i}`), shard, `${paperId}:shard:${i}`);
          run(db, 'INSERT INTO key_shards (paper_id, idx, custodian, iv, auth_tag, ciphertext) VALUES (?, ?, ?, ?, ?, ?)', paperId, i, CUSTODIANS[i] as string, wrapped.iv, wrapped.tag, wrapped.ciphertext);
          shard.fill(0);
        });
        run(db, 'UPDATE papers SET ciphertext = ?, iv = ?, auth_tag = ?, ai_provider = ?, ai_model = ? WHERE id = ?', sealed.ciphertext, sealed.iv, sealed.tag, ai.name, ai.model, paperId);
      });
      custody.record(paperId, { stage: 'Encryption', actor: 'Crypto service', detail: `AES-256-GCM, key split ${SHARDS.threshold} of ${SHARDS.total} across custodians`, verified: true });
      done('encrypt', `AES-256-GCM, key split ${SHARDS.threshold} of ${SHARDS.total}`);

      // 3. Hash the exact bytes that are stored.
      step('hash');
      const contentHash = sha256Hex(Buffer.concat([sealed.iv, sealed.tag, sealed.ciphertext]));
      run(db, 'UPDATE papers SET content_hash = ? WHERE id = ?', contentHash, paperId);
      done('hash', contentHash);

      // 4. Anchor the hash and the unlock time on chain.
      step('anchor');
      const receipt = await chain.registerPaper(p.chain_paper_id!, contentHash, unix(new Date(p.unlock_at)));
      run(db, 'UPDATE papers SET chain_tx = ?, chain_block = ? WHERE id = ?', receipt.txHash, receipt.blockNumber, paperId);
      custody.record(paperId, { stage: 'Hash anchored', actor: chain.info().network, detail: `SHA-256 ${contentHash.slice(0, 10)}… written to the registry`, txHash: receipt.txHash, blockNumber: receipt.blockNumber, verified: true });
      done('anchor', `Block ${receipt.blockNumber}`);

      // 5. Read the registry back: the time-lock must match and still be closed.
      step('timelock');
      const onChain = await chain.getPaper(p.chain_paper_id!);
      if (!onChain || onChain.contentHash !== contentHash || onChain.unlockAt !== unix(new Date(p.unlock_at)) || (await chain.isUnlocked(p.chain_paper_id!))) {
        throw new Error('On-chain record does not match the sealed paper');
      }
      run(db, "UPDATE papers SET status = 'sealed' WHERE id = ?", paperId);
      custody.record(paperId, { stage: 'Time-lock armed', actor: 'ExamRegistry', detail: `Opens ${p.unlock_at.slice(0, 16).replace('T', ' ')} UTC. The opening time cannot be moved earlier`, txHash: receipt.txHash, blockNumber: receipt.blockNumber, verified: true });
      custody.record(paperId, { stage: 'Release', actor: 'ExamRegistry', detail: `Scheduled for ${p.unlock_at.slice(0, 16).replace('T', ' ')} UTC`, at: p.unlock_at, verified: false });
      done('timelock', `Opens ${p.unlock_at}`);

      audit.append({ category: 'paper', action: 'Paper sealed and anchored', actor: user.email, target: p.code, meta: { contentHash, txHash: receipt.txHash, block: receipt.blockNumber } });
      audit.append({ category: 'contract', action: 'Time-lock registered', actor: 'ExamRegistry', target: p.code, meta: { unlockAt: p.unlock_at, txHash: receipt.txHash } });
      events.emit(paperId, { type: 'sealed', contentHash, txHash: receipt.txHash, blockNumber: receipt.blockNumber, at: iso(clock.now()) });
    } catch (err) {
      const message = err instanceof ChainRevert ? err.message : err instanceof Error ? err.message : String(err);
      this.#d.log.error({ err, paperId, stage }, 'sealing failed');
      tx(db, () => {
        run(db, 'DELETE FROM key_shards WHERE paper_id = ?', paperId);
        run(db, "UPDATE papers SET status = 'failed', failure = ?, ciphertext = NULL WHERE id = ?", `${stage}: ${message}`.slice(0, 300), paperId);
      });
      audit.append({ category: 'paper', action: 'Sealing failed', actor: user.email, target: p.code, outcome: 'error', meta: { stage, error: message.slice(0, 200) } });
      this.#d.alerts.raise({ severity: 'medium', title: `Sealing failed for ${p.code}`, detail: `Stage "${stage}": ${message.slice(0, 160)}. No key material was kept.`, source: 'Paper pipeline' });
      events.emit(paperId, { type: 'failed', stage, error: message, at: iso(clock.now()) });
    }
  }

  /**
   * Open a released paper. The chain is the gate: recordAccess reverts before
   * the unlock time. Only then are 3 of 5 shards unwrapped to rebuild the key.
   */
  async open(idOrCode: string, user: AuthUser, ip: string) {
    const { chain, custody, audit, alerts, db, cfg } = this.#d;
    const p = this.get(idOrCode);
    const policy = OPEN_POLICY[user.role];
    if (!policy) {
      audit.append({ category: 'access', action: 'Open refused (role)', actor: user.email, target: p.code, outcome: 'denied', meta: { role: user.role, ip } });
      throw forbidden(`${roleLabel(user.role)}s cannot open exam papers`);
    }
    if (p.status === 'revoked') throw new AppError(410, 'revoked', 'This paper was revoked and its key destroyed');
    if (!p.ciphertext || !p.iv || !p.auth_tag || !p.chain_paper_id || p.status === 'sealing' || p.status === 'failed') throw conflict('This paper is not sealed');

    let receipt;
    try {
      receipt = await chain.recordAccess(p.chain_paper_id, sha256Hex(`actor:${user.id}`));
    } catch (err) {
      if (err instanceof ChainRevert && err.reason === 'PaperLocked') {
        audit.append({ category: 'access', action: 'Early access refused by time-lock', actor: user.email, target: p.code, outcome: 'denied', meta: { ip, unlockAt: p.unlock_at } });
        alerts.raise({
          severity: 'critical',
          title: 'Early access attempt on sealed paper',
          detail: `${user.name} (${roleLabel(user.role)}) tried to open ${p.code} before ${p.unlock_at.slice(0, 16).replace('T', ' ')} UTC. The time-lock refused it.`,
          source: 'Smart contract',
          dedupeKey: `early:${p.id}:${user.id}`,
          windowMinutes: 10,
        });
        throw locked(`${p.code} is sealed until ${p.unlock_at}`, { unlockAt: p.unlock_at });
      }
      throw err;
    }

    // Integrity: stored bytes must hash to the value anchored on chain.
    const onChain = await chain.getPaper(p.chain_paper_id);
    const actualHash = sha256Hex(Buffer.concat([p.iv, p.auth_tag, p.ciphertext]));
    if (!onChain || onChain.contentHash !== actualHash) {
      alerts.raise({ severity: 'critical', title: `Tampering detected on ${p.code}`, detail: 'Stored ciphertext does not match the hash anchored on chain. Opening was stopped.', source: 'Integrity check', dedupeKey: `tamper:${p.id}` });
      audit.append({ category: 'access', action: 'Open stopped: hash mismatch', actor: user.email, target: p.code, outcome: 'error' });
      throw new AppError(409, 'integrity_failure', 'The stored paper does not match its on-chain hash');
    }

    // Rebuild the key from the first 3 available shards.
    const shardRows = all<{ idx: number; iv: Uint8Array; auth_tag: Uint8Array; ciphertext: Uint8Array }>(db, 'SELECT idx, iv, auth_tag, ciphertext FROM key_shards WHERE paper_id = ? ORDER BY idx LIMIT ?', p.id, SHARDS.threshold);
    if (shardRows.length < SHARDS.threshold) throw new AppError(409, 'shards_missing', 'Not enough key shards to rebuild the key');
    const shards = shardRows.map((s) => new Uint8Array(open(deriveKey(cfg.masterKey, `custodian:${s.idx}`), { iv: Buffer.from(s.iv), tag: Buffer.from(s.auth_tag), ciphertext: Buffer.from(s.ciphertext) }, `${p.id}:shard:${s.idx}`)));
    const dek = await combine(shards);
    shards.forEach((s) => s.fill(0));
    const plaintext = open(dek, { iv: Buffer.from(p.iv), tag: Buffer.from(p.auth_tag), ciphertext: Buffer.from(p.ciphertext) }, aadFor(p));
    dek.fill(0);
    const doc = JSON.parse(plaintext.toString('utf8')) as { questions: Question[] };
    plaintext.fill(0);

    if (p.status === 'sealed') this.#markReleased(p); // first open right at unlock, before the job runs
    custody.record(p.id, { stage: 'Opened', actor: `${user.name}, ${roleLabel(user.role)}`, detail: `Key rebuilt from ${SHARDS.threshold} of ${SHARDS.total} shards${policy.answers ? ', answer key included' : ', questions only'}`, txHash: receipt.txHash, blockNumber: receipt.blockNumber, verified: true });
    audit.append({ category: 'access', action: 'Paper opened', actor: user.email, target: p.code, meta: { ip, txHash: receipt.txHash, answers: policy.answers } });

    return {
      paper: toPaperDto(this.get(p.id)),
      access: { txHash: receipt.txHash, blockNumber: receipt.blockNumber, accessCount: onChain.accessCount }, // read after recordAccess, so it includes this open
      questions: doc.questions.map((q, i) => ({ number: i + 1, stem: q.stem, options: q.options, topic: q.topic, marks: q.marks, ...(policy.answers ? { answer: q.answer } : {}) })),
    };
  }

  /** Revoke on chain and destroy the key shards (crypto-shredding): the paper can never be opened. */
  async revoke(idOrCode: string, user: AuthUser, reason: string) {
    const p = this.get(idOrCode);
    if (p.status === 'revoked') throw conflict('Already revoked');
    if (!p.chain_paper_id || !p.chain_tx) throw conflict('Only sealed papers can be revoked');
    const receipt = await this.#d.chain.revokePaper(p.chain_paper_id);
    tx(this.#d.db, () => {
      run(this.#d.db, 'DELETE FROM key_shards WHERE paper_id = ?', p.id);
      run(this.#d.db, "UPDATE papers SET status = 'revoked', revoked_at = ? WHERE id = ?", iso(this.#d.clock.now()), p.id);
    });
    this.#d.custody.record(p.id, { stage: 'Revoked', actor: `${user.name}, ${roleLabel(user.role)}`, detail: `${reason}. All ${SHARDS.total} key shards destroyed`, txHash: receipt.txHash, blockNumber: receipt.blockNumber, verified: true });
    this.#d.audit.append({ category: 'contract', action: 'Paper revoked, keys destroyed', actor: user.email, target: p.code, meta: { reason, txHash: receipt.txHash } });
    return toPaperDto(this.get(p.id));
  }

  /** Independent integrity check anyone signed in can run. */
  async verify(idOrCode: string) {
    const p = this.get(idOrCode);
    const onChain = p.chain_paper_id ? await this.#d.chain.getPaper(p.chain_paper_id) : null;
    const storedHash = p.iv && p.auth_tag && p.ciphertext ? sha256Hex(Buffer.concat([p.iv, p.auth_tag, p.ciphertext])) : null;
    const shards = one<{ n: number }>(this.#d.db, 'SELECT COUNT(*) n FROM key_shards WHERE paper_id = ?', p.id)?.n ?? 0;
    return {
      code: p.code,
      storedHash,
      recordedHash: p.content_hash,
      onChain: onChain && { ...onChain, unlockAt: new Date(onChain.unlockAt * 1000).toISOString(), registeredAt: new Date(onChain.registeredAt * 1000).toISOString() },
      hashMatches: Boolean(storedHash && onChain && storedHash === onChain.contentHash),
      unlockMatches: Boolean(onChain && onChain.unlockAt === unix(new Date(p.unlock_at))),
      unlocked: p.chain_paper_id ? await this.#d.chain.isUnlocked(p.chain_paper_id) : false,
      shards: { available: shards, threshold: SHARDS.threshold, total: SHARDS.total },
      txHash: p.chain_tx,
      blockNumber: p.chain_block,
    };
  }

  /** Scheduler: move sealed papers whose time-lock has opened to released, and finished exams to archived. */
  async releaseDue() {
    const now = this.#d.clock.now();
    const due = all<PaperRow>(this.#d.db, "SELECT * FROM papers WHERE status = 'sealed' AND unlock_at <= ?", iso(now));
    for (const p of due) if (p.chain_paper_id && (await this.#d.chain.isUnlocked(p.chain_paper_id))) this.#markReleased(p);

    const finished = all<PaperRow>(this.#d.db, "SELECT * FROM papers WHERE status = 'released'").filter((p) => new Date(p.unlock_at).getTime() + p.duration_min * 60_000 <= now.getTime());
    for (const p of finished) {
      run(this.#d.db, "UPDATE papers SET status = 'archived' WHERE id = ? AND status = 'released'", p.id);
      this.#d.custody.record(p.id, { stage: 'Archived', actor: 'Scheduler', detail: `Exam window of ${p.duration_min} minutes closed`, verified: true });
      this.#d.audit.append({ category: 'paper', action: 'Paper archived', actor: 'system', target: p.code });
    }
    return { released: due.length, archived: finished.length };
  }

  #markReleased(p: PaperRow) {
    const changed = run(this.#d.db, "UPDATE papers SET status = 'released' WHERE id = ? AND status = 'sealed'", p.id).changes;
    if (!changed) return;
    // Replace the scheduled placeholder with the actual release.
    run(this.#d.db, "DELETE FROM custody_events WHERE paper_id = ? AND stage = 'Release' AND verified = 0", p.id);
    this.#d.custody.record(p.id, { stage: 'Release', actor: 'ExamRegistry', detail: 'Time-lock opened at the scheduled time', verified: true });
    this.#d.audit.append({ category: 'contract', action: 'Time-lock opened', actor: 'ExamRegistry', target: p.code });
  }

  stats() {
    return all<{ status: PaperStatus; n: number }>(this.#d.db, 'SELECT status, COUNT(*) n FROM papers GROUP BY status');
  }

  shardHealth() {
    const rows = all<{ n: number }>(this.#d.db, "SELECT (SELECT COUNT(*) FROM key_shards k WHERE k.paper_id = p.id) n FROM papers p WHERE p.status = 'sealed'");
    return { papers: rows.length, healthy: rows.filter((r) => r.n >= SHARDS.threshold).length, total: SHARDS.total, threshold: SHARDS.threshold };
  }
}
