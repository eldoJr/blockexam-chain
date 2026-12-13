import { createPrivateKey, createPublicKey, sign, verify, type KeyObject } from 'node:crypto';
import { type Db, all, one, run, tx } from '../db/index.ts';
import { type Clock, unix } from '../lib/clock.ts';
import { canonical, sha256, sha256Hex } from '../lib/crypto.ts';
import { type ChainAdapter, type ChainHealth, type ChainInfo, type ChainPaper, ChainRevert, type TxReceipt } from './types.ts';

const GENESIS_PARENT = '0x' + '0'.repeat(64);
const PKCS8_ED25519_PREFIX = Buffer.from('302e020100300506032b657004220420', 'hex');

interface BlockRow {
  number: number;
  hash: string;
  parent_hash: string;
  timestamp: number;
  tx_hash: string;
  signature: string;
}
interface TxRow {
  hash: string;
  block_number: number;
  method: string;
  payload: string;
}
interface RegistryRow {
  paper_id: string;
  content_hash: string;
  unlock_at: number;
  registered_at: number;
  revoked: number;
  access_count: number;
}

/**
 * Single-signer (proof of authority) ledger stored in SQLite. Every contract
 * call that changes state becomes one signed block: hash = sha256(canonical
 * header), signed with Ed25519. Anyone holding the public key can re-verify
 * the whole chain. State in ledger_registry is only ever written alongside a block.
 */
export class LocalLedger implements ChainAdapter {
  readonly #db: Db;
  readonly #clock: Clock;
  readonly #key: KeyObject;
  readonly #pub: KeyObject;
  readonly #signer: string;

  constructor(db: Db, clock: Clock, signingSeed: Buffer) {
    this.#db = db;
    this.#clock = clock;
    this.#key = createPrivateKey({ key: Buffer.concat([PKCS8_ED25519_PREFIX, signingSeed]), format: 'der', type: 'pkcs8' });
    this.#pub = createPublicKey(this.#key);
    const raw = this.#pub.export({ format: 'der', type: 'spki' }).subarray(-32);
    this.#signer = '0x' + sha256(raw).subarray(0, 20).toString('hex');
    if (!this.#head()) this.#seal('genesis', { signer: this.#signer, publicKey: raw.toString('hex') });
  }

  info(): ChainInfo {
    return { mode: 'local', network: 'BlockExam local ledger', chainId: 0, registryAddress: 'ExamRegistry@local', signer: this.#signer };
  }

  async now() {
    return unix(this.#clock.now());
  }

  async registerPaper(paperId: string, contentHash: string, unlockAt: number): Promise<TxReceipt> {
    return tx(this.#db, () => {
      const now = unix(this.#clock.now());
      if (unlockAt <= now) throw new ChainRevert('InvalidUnlock', { unlockAt, now });
      if (this.#paper(paperId)) throw new ChainRevert('AlreadyRegistered');
      const receipt = this.#seal('registerPaper', { paperId, contentHash, unlockAt });
      run(this.#db, 'INSERT INTO ledger_registry (paper_id, content_hash, unlock_at, registered_at) VALUES (?, ?, ?, ?)', paperId, contentHash, unlockAt, now);
      return receipt;
    });
  }

  async revokePaper(paperId: string): Promise<TxReceipt> {
    return tx(this.#db, () => {
      const p = this.#paper(paperId);
      if (!p) throw new ChainRevert('UnknownPaper');
      if (p.revoked) throw new ChainRevert('PaperRevoked');
      const receipt = this.#seal('revokePaper', { paperId });
      run(this.#db, 'UPDATE ledger_registry SET revoked = 1 WHERE paper_id = ?', paperId);
      return receipt;
    });
  }

  async recordAccess(paperId: string, actorHash: string): Promise<TxReceipt> {
    return tx(this.#db, () => {
      const p = this.#paper(paperId);
      if (!p) throw new ChainRevert('UnknownPaper');
      if (p.revoked) throw new ChainRevert('PaperRevoked');
      const now = unix(this.#clock.now());
      if (now < p.unlock_at) throw new ChainRevert('PaperLocked', { unlockAt: p.unlock_at, now });
      const receipt = this.#seal('recordAccess', { paperId, actor: actorHash });
      run(this.#db, 'UPDATE ledger_registry SET access_count = access_count + 1 WHERE paper_id = ?', paperId);
      return receipt;
    });
  }

  async anchorAudit(headHash: string, toSeq: number): Promise<TxReceipt> {
    return tx(this.#db, () => {
      const last = one<{ payload: string }>(this.#db, "SELECT payload FROM ledger_txs WHERE method = 'anchorAudit' ORDER BY block_number DESC LIMIT 1");
      const lastSeq = last ? (JSON.parse(last.payload) as { toSeq: number }).toSeq : 0;
      if (toSeq <= lastSeq) throw new ChainRevert('StaleAnchor', { lastSeq });
      return this.#seal('anchorAudit', { headHash, toSeq });
    });
  }

  async getPaper(paperId: string): Promise<ChainPaper | null> {
    const p = this.#paper(paperId);
    return p ? { contentHash: p.content_hash, unlockAt: p.unlock_at, registeredAt: p.registered_at, revoked: Boolean(p.revoked), accessCount: p.access_count } : null;
  }

  async isUnlocked(paperId: string) {
    const p = this.#paper(paperId);
    return Boolean(p && !p.revoked && unix(this.#clock.now()) >= p.unlock_at);
  }

  async health(): Promise<ChainHealth> {
    const t0 = performance.now();
    const verified = this.verify();
    const head = this.#head();
    return { ok: verified.ok, height: head?.number ?? 0, latencyMs: Math.round(performance.now() - t0), verified, lastBlockAt: head?.timestamp };
  }

  /** Re-hash every block, check parent links, signatures and tx hashes. */
  verify(): { ok: boolean; checked: number; brokenAt?: number; reason?: string } {
    const blocks = all<BlockRow>(this.#db, 'SELECT * FROM ledger_blocks ORDER BY number');
    const txs = new Map(all<TxRow>(this.#db, 'SELECT * FROM ledger_txs').map((t) => [t.hash, t]));
    let parent = GENESIS_PARENT;
    for (const b of blocks) {
      const t = txs.get(b.tx_hash);
      if (!t || t.block_number !== b.number) return { ok: false, checked: b.number, brokenAt: b.number, reason: 'missing transaction' };
      if (this.#txHash(b.number, t.method, JSON.parse(t.payload)) !== t.hash) return { ok: false, checked: b.number, brokenAt: b.number, reason: 'transaction altered' };
      if (b.parent_hash !== parent) return { ok: false, checked: b.number, brokenAt: b.number, reason: 'broken parent link' };
      if (this.#blockHash(b.number, b.parent_hash, b.timestamp, b.tx_hash) !== b.hash) return { ok: false, checked: b.number, brokenAt: b.number, reason: 'block altered' };
      if (!verify(null, Buffer.from(b.hash.slice(2), 'hex'), this.#pub, Buffer.from(b.signature, 'base64'))) {
        return { ok: false, checked: b.number, brokenAt: b.number, reason: 'bad signature' };
      }
      parent = b.hash;
    }
    return { ok: true, checked: blocks.length };
  }

  /** Latest blocks, newest first, for the system health view. */
  recentBlocks(limit = 10) {
    return all<BlockRow & { method: string }>(
      this.#db,
      'SELECT b.*, t.method FROM ledger_blocks b JOIN ledger_txs t ON t.hash = b.tx_hash ORDER BY b.number DESC LIMIT ?',
      limit
    );
  }

  #paper(paperId: string) {
    return one<RegistryRow>(this.#db, 'SELECT * FROM ledger_registry WHERE paper_id = ?', paperId);
  }

  #head() {
    return one<BlockRow>(this.#db, 'SELECT * FROM ledger_blocks ORDER BY number DESC LIMIT 1');
  }

  #txHash(number: number, method: string, payload: unknown) {
    return sha256Hex(canonical({ nonce: number, method, payload, from: this.#signer }));
  }

  #blockHash(number: number, parent: string, timestamp: number, txHash: string) {
    return sha256Hex(canonical({ number, parent, timestamp, txHash }));
  }

  #seal(method: string, payload: Record<string, unknown>): TxReceipt {
    return tx(this.#db, () => {
      const head = this.#head();
      const number = head ? head.number + 1 : 0;
      const parent = head?.hash ?? GENESIS_PARENT;
      const timestamp = Math.max(unix(this.#clock.now()), head?.timestamp ?? 0);
      const txHash = this.#txHash(number, method, payload);
      const hash = this.#blockHash(number, parent, timestamp, txHash);
      const signature = sign(null, Buffer.from(hash.slice(2), 'hex'), this.#key).toString('base64');
      run(this.#db, 'INSERT INTO ledger_blocks (number, hash, parent_hash, timestamp, tx_hash, signature) VALUES (?, ?, ?, ?, ?, ?)', number, hash, parent, timestamp, txHash, signature);
      run(this.#db, 'INSERT INTO ledger_txs (hash, block_number, method, payload) VALUES (?, ?, ?, ?)', txHash, number, method, JSON.stringify(payload));
      return { txHash, blockNumber: number };
    });
  }
}
