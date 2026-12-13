import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { describe, it } from 'node:test';
import { LocalLedger } from '../src/chain/local-ledger.ts';
import { ChainRevert } from '../src/chain/types.ts';
import { openDb } from '../src/db/index.ts';
import { ManualClock, unix } from '../src/lib/clock.ts';
import { sha256Hex } from '../src/lib/crypto.ts';
import { AuditService } from '../src/services/audit.ts';

const setup = () => {
  const db = openDb(':memory:');
  const clock = new ManualClock();
  const chain = new LocalLedger(db, clock, randomBytes(32));
  return { db, clock, chain };
};

describe('local ledger (ExamRegistry rules)', () => {
  it('enforces the time-lock: access reverts before unlock and succeeds after', async () => {
    const { clock, chain } = setup();
    const id = sha256Hex('paper');
    const unlock = unix(clock.now()) + 3600;
    await chain.registerPaper(id, sha256Hex('ciphertext'), unlock);

    await assert.rejects(chain.recordAccess(id, sha256Hex('actor')), (e: ChainRevert) => e.reason === 'PaperLocked');
    assert.equal(await chain.isUnlocked(id), false);

    clock.advance(3600 * 1000);
    assert.equal(await chain.isUnlocked(id), true);
    const r = await chain.recordAccess(id, sha256Hex('actor'));
    assert.ok(r.blockNumber > 0);
    assert.equal((await chain.getPaper(id))?.accessCount, 1);
  });

  it('rejects past unlock times, re-registration and access after revoke', async () => {
    const { clock, chain } = setup();
    const id = sha256Hex('p2');
    await assert.rejects(chain.registerPaper(id, sha256Hex('x'), unix(clock.now()) - 1), (e: ChainRevert) => e.reason === 'InvalidUnlock');
    await chain.registerPaper(id, sha256Hex('x'), unix(clock.now()) + 60);
    await assert.rejects(chain.registerPaper(id, sha256Hex('y'), unix(clock.now()) + 9999), (e: ChainRevert) => e.reason === 'AlreadyRegistered');
    await chain.revokePaper(id);
    clock.advance(120_000);
    await assert.rejects(chain.recordAccess(id, sha256Hex('a')), (e: ChainRevert) => e.reason === 'PaperRevoked');
  });

  it('verification detects an edited block, and the table refuses edits', async () => {
    const { db, clock, chain } = setup();
    await chain.registerPaper(sha256Hex('p3'), sha256Hex('x'), unix(clock.now()) + 60);
    assert.equal(chain.verify().ok, true);
    assert.throws(() => db.exec("UPDATE ledger_blocks SET timestamp = 0 WHERE number = 1"), /append-only/);

    // Simulate an attacker with raw database access.
    db.exec('DROP TRIGGER ledger_blocks_no_update');
    db.exec('UPDATE ledger_blocks SET timestamp = timestamp + 1 WHERE number = 1');
    const v = chain.verify();
    assert.equal(v.ok, false);
    assert.equal(v.brokenAt, 1);
  });
});

describe('audit log', () => {
  it('is hash-chained, append-only and anchored on chain', async () => {
    const { db, clock, chain } = setup();
    const audit = new AuditService(db, clock, chain);
    for (let i = 0; i < 5; i++) audit.append({ category: 'paper', action: `Action ${i}`, actor: 'tester', target: 'X' });
    assert.deepEqual(audit.verify(), { ok: true, checked: 5 });
    assert.throws(() => db.exec("DELETE FROM audit_log WHERE seq = 2"), /append-only/);

    const anchor = await audit.anchor();
    assert.equal(anchor?.to_seq, 5);
    assert.equal(await audit.anchor(), null, 'nothing new to anchor');

    const entry = audit.list({ limit: 10, order: 'asc' }).items[2]!;
    const proof = await audit.proof(entry.id);
    assert.equal(proof?.hashValid, true);
    assert.equal(proof?.anchor?.valid, true);

    db.exec('DROP TRIGGER audit_no_update');
    db.exec("UPDATE audit_log SET actor = 'someone else' WHERE seq = 3");
    assert.deepEqual(audit.verify(), { ok: false, checked: 5, brokenAt: 3 });
    assert.equal((await audit.proof(entry.id))?.anchor?.valid, false, 'anchor no longer matches after tampering');
  });
});
