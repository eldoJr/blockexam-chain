import { type Db, all, one, run, tx } from '../db/index.ts';
import type { ChainAdapter } from '../chain/types.ts';
import { type Clock, iso } from '../lib/clock.ts';
import { canonical, sha256Hex, uuid } from '../lib/crypto.ts';

export type AuditCategory = 'auth' | 'paper' | 'contract' | 'access' | 'system';
export type AuditOutcome = 'ok' | 'denied' | 'error';

export interface AuditInput {
  category: AuditCategory;
  action: string;
  actor: string;
  target: string;
  outcome?: AuditOutcome;
  meta?: Record<string, unknown>;
}

export interface AuditRow {
  seq: number;
  id: string;
  at: string;
  category: AuditCategory;
  action: string;
  actor: string;
  target: string;
  outcome: AuditOutcome;
  meta: string;
  prev_hash: string;
  hash: string;
}

interface AnchorRow {
  id: string;
  to_seq: number;
  head_hash: string;
  tx_hash: string;
  block_number: number;
  at: string;
}

const GENESIS = '0x' + '0'.repeat(64);

const entryHash = (prev: string, r: Pick<AuditRow, 'id' | 'at' | 'category' | 'action' | 'actor' | 'target' | 'outcome' | 'meta'>) =>
  sha256Hex(prev + canonical({ id: r.id, at: r.at, category: r.category, action: r.action, actor: r.actor, target: r.target, outcome: r.outcome, meta: JSON.parse(r.meta) }));

export const toAuditDto = (r: AuditRow) => ({
  id: r.id,
  seq: r.seq,
  at: r.at,
  category: r.category,
  action: r.action,
  actor: r.actor,
  target: r.target,
  outcome: r.outcome,
  meta: JSON.parse(r.meta) as Record<string, unknown>,
  hash: r.hash,
  prevHash: r.prev_hash,
});

/**
 * Append-only audit log. Each entry's hash covers the previous entry's hash,
 * so editing or deleting any row breaks every hash after it. SQLite triggers
 * block UPDATE/DELETE, and the head hash is anchored on chain periodically.
 */
export class AuditService {
  readonly #db: Db;
  readonly #clock: Clock;
  readonly #chain: ChainAdapter;

  constructor(db: Db, clock: Clock, chain: ChainAdapter) {
    this.#db = db;
    this.#clock = clock;
    this.#chain = chain;
  }

  append(input: AuditInput): AuditRow {
    return tx(this.#db, () => {
      const prev = one<{ hash: string }>(this.#db, 'SELECT hash FROM audit_log ORDER BY seq DESC LIMIT 1')?.hash ?? GENESIS;
      const row = {
        id: uuid(),
        at: iso(this.#clock.now()),
        category: input.category,
        action: input.action,
        actor: input.actor,
        target: input.target,
        outcome: input.outcome ?? 'ok',
        meta: JSON.stringify(input.meta ?? {}),
      };
      const hash = entryHash(prev, row);
      const res = run(
        this.#db,
        'INSERT INTO audit_log (id, at, category, action, actor, target, outcome, meta, prev_hash, hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        row.id, row.at, row.category, row.action, row.actor, row.target, row.outcome, row.meta, prev, hash
      );
      return { ...row, seq: Number(res.lastInsertRowid), prev_hash: prev, hash } as AuditRow;
    });
  }

  list(opts: { category?: AuditCategory; q?: string; outcome?: AuditOutcome; limit: number; beforeSeq?: number; order: 'desc' | 'asc' }) {
    const where: string[] = [];
    const params: (string | number)[] = [];
    if (opts.category) where.push('category = ?'), params.push(opts.category);
    if (opts.outcome) where.push('outcome = ?'), params.push(opts.outcome);
    if (opts.q) {
      where.push('(action LIKE ? OR actor LIKE ? OR target LIKE ? OR hash LIKE ?)');
      const like = `%${opts.q.replace(/[%_]/g, (c) => `\\${c}`)}%`;
      params.push(like, like, like, like);
    }
    const filter = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const total = one<{ n: number }>(this.#db, `SELECT COUNT(*) n FROM audit_log ${filter}`, ...params)?.n ?? 0;

    const pageWhere = [...where];
    const pageParams = [...params];
    if (opts.beforeSeq) pageWhere.push(opts.order === 'desc' ? 'seq < ?' : 'seq > ?'), pageParams.push(opts.beforeSeq);
    const pageClause = pageWhere.length ? `WHERE ${pageWhere.join(' AND ')}` : '';
    const rows = all<AuditRow>(this.#db, `SELECT * FROM audit_log ${pageClause} ORDER BY seq ${opts.order === 'asc' ? 'ASC' : 'DESC'} LIMIT ?`, ...pageParams, opts.limit + 1);
    const page = rows.slice(0, opts.limit);
    return { items: page, total, nextCursor: rows.length > opts.limit ? page[page.length - 1]?.seq : undefined };
  }

  get(id: string) {
    return one<AuditRow>(this.#db, 'SELECT * FROM audit_log WHERE id = ?', id);
  }

  counts() {
    return all<{ category: AuditCategory; outcome: AuditOutcome; n: number }>(this.#db, 'SELECT category, outcome, COUNT(*) n FROM audit_log GROUP BY category, outcome');
  }

  head() {
    return one<AuditRow>(this.#db, 'SELECT * FROM audit_log ORDER BY seq DESC LIMIT 1');
  }

  lastAnchor() {
    return one<AnchorRow>(this.#db, 'SELECT * FROM audit_anchors ORDER BY to_seq DESC LIMIT 1');
  }

  /** Recompute the whole chain. Returns the first broken sequence number, if any. */
  verify(uptoSeq?: number): { ok: boolean; checked: number; brokenAt?: number } {
    const rows = all<AuditRow>(this.#db, `SELECT * FROM audit_log ${uptoSeq ? 'WHERE seq <= ?' : ''} ORDER BY seq`, ...(uptoSeq ? [uptoSeq] : []));
    let prev = GENESIS;
    for (const r of rows) {
      if (r.prev_hash !== prev || entryHash(prev, r) !== r.hash) return { ok: false, checked: rows.length, brokenAt: r.seq };
      prev = r.hash;
    }
    return { ok: true, checked: rows.length };
  }

  /** Proof for one entry: its hash recomputes, the chain is intact up to it, and an on-chain anchor covers it. */
  async proof(id: string) {
    const row = this.get(id);
    if (!row) return null;
    const chainCheck = this.verify(row.seq);
    const anchor = one<AnchorRow>(this.#db, 'SELECT * FROM audit_anchors WHERE to_seq >= ? ORDER BY to_seq ASC LIMIT 1', row.seq);
    let anchorValid = false;
    if (anchor) {
      const atAnchor = one<{ hash: string }>(this.#db, 'SELECT hash FROM audit_log WHERE seq = ?', anchor.to_seq);
      anchorValid = atAnchor?.hash === anchor.head_hash && this.verify(anchor.to_seq).ok;
    }
    return {
      entry: toAuditDto(row),
      hashValid: entryHash(row.prev_hash, row) === row.hash,
      chainIntact: chainCheck.ok,
      anchor: anchor ? { txHash: anchor.tx_hash, blockNumber: anchor.block_number, toSeq: anchor.to_seq, headHash: anchor.head_hash, at: anchor.at, valid: anchorValid } : null,
    };
  }

  /** Anchor the current head on chain if anything new was appended since the last anchor. */
  async anchor() {
    const head = this.head();
    const last = this.lastAnchor();
    if (!head || (last && last.to_seq >= head.seq)) return null;
    const receipt = await this.#chain.anchorAudit(head.hash, head.seq);
    const row: AnchorRow = { id: uuid(), to_seq: head.seq, head_hash: head.hash, tx_hash: receipt.txHash, block_number: receipt.blockNumber, at: iso(this.#clock.now()) };
    run(this.#db, 'INSERT INTO audit_anchors (id, to_seq, head_hash, tx_hash, block_number, at) VALUES (?, ?, ?, ?, ?, ?)', row.id, row.to_seq, row.head_hash, row.tx_hash, row.block_number, row.at);
    return row;
  }
}
