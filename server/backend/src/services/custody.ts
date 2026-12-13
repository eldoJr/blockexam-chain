import { type Db, all, run } from '../db/index.ts';
import { type Clock, iso } from '../lib/clock.ts';
import { uuid } from '../lib/crypto.ts';

export interface CustodyRow {
  id: string;
  paper_id: string;
  stage: string;
  actor: string;
  detail: string;
  at: string;
  tx_hash: string | null;
  block_number: number | null;
  verified: number;
}

export const toCustodyDto = (c: CustodyRow) => ({
  id: c.id,
  paperId: c.paper_id,
  stage: c.stage,
  actor: c.actor,
  detail: c.detail,
  at: c.at,
  txHash: c.tx_hash,
  blockNumber: c.block_number,
  verified: Boolean(c.verified),
});

/** Chain of custody: every hand a paper passes through, in order. */
export class CustodyService {
  readonly #db: Db;
  readonly #clock: Clock;

  constructor(db: Db, clock: Clock) {
    this.#db = db;
    this.#clock = clock;
  }

  record(paperId: string, e: { stage: string; actor: string; detail: string; txHash?: string; blockNumber?: number; verified?: boolean; at?: string }) {
    run(
      this.#db,
      'INSERT INTO custody_events (id, paper_id, stage, actor, detail, at, tx_hash, block_number, verified) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      uuid(), paperId, e.stage, e.actor, e.detail, e.at ?? iso(this.#clock.now()), e.txHash ?? null, e.blockNumber ?? null, e.verified ? 1 : 0
    );
  }

  list(paperId: string) {
    return all<CustodyRow>(this.#db, 'SELECT * FROM custody_events WHERE paper_id = ? ORDER BY at, rowid', paperId);
  }

  count() {
    return all<{ n: number }>(this.#db, 'SELECT COUNT(*) n FROM custody_events')[0]?.n ?? 0;
  }
}
