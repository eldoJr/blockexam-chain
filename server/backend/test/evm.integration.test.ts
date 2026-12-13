/**
 * Runs the real ExamRegistry contract on a local EVM. Skipped unless EVM_TEST_RPC is set:
 *   cd server/contracts && npm run compile && npm run node      (terminal 1)
 *   cd server/backend && EVM_TEST_RPC=http://127.0.0.1:8545 npm test   (terminal 2)
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { ContractFactory, JsonRpcProvider, Wallet } from 'ethers';
import { EvmChain } from '../src/chain/evm.ts';
import { ChainRevert } from '../src/chain/types.ts';
import { sha256Hex } from '../src/lib/crypto.ts';
import { createServices } from '../src/app.ts';
import { loadConfig } from '../src/config.ts';
import { ManualClock } from '../src/lib/clock.ts';

const RPC = process.env.EVM_TEST_RPC;
// Hardhat/Anvil default account #0. Publicly known, local use only.
const DEV_KEY = '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';

async function deploy() {
  const artifact = JSON.parse(readFileSync(new URL('../../contracts/build/ExamRegistry.json', import.meta.url), 'utf8'));
  const provider = new JsonRpcProvider(RPC);
  const wallet = new Wallet(DEV_KEY, provider);
  const contract = await new ContractFactory(artifact.abi, artifact.bytecode, wallet).deploy();
  await contract.waitForDeployment();
  const address = await contract.getAddress();
  provider.destroy();
  return address;
}

const travel = async (seconds: number) => {
  const p = new JsonRpcProvider(RPC);
  await p.send('evm_increaseTime', [seconds]);
  await p.send('evm_mine', []);
  p.destroy();
};

describe('ExamRegistry on a real EVM', { skip: !RPC && 'set EVM_TEST_RPC to run' }, () => {
  it('enforces the time-lock, records access, revokes and anchors', async () => {
    const chain = await new EvmChain(RPC!, DEV_KEY, await deploy()).connect();
    assert.equal(chain.info().mode, 'evm');

    const id = sha256Hex(`evm-paper-${Date.now()}`);
    const hash = sha256Hex('ciphertext');
    const now = await chain.now();
    await assert.rejects(chain.registerPaper(id, hash, now - 10), (e: ChainRevert) => e.reason === 'InvalidUnlock');

    const reg = await chain.registerPaper(id, hash, now + 3600);
    assert.match(reg.txHash, /^0x[0-9a-f]{64}$/);
    assert.deepEqual({ ...(await chain.getPaper(id)), registeredAt: 0 }, { contentHash: hash, unlockAt: now + 3600, registeredAt: 0, revoked: false, accessCount: 0 });

    await assert.rejects(chain.recordAccess(id, sha256Hex('actor')), (e: ChainRevert) => e.reason === 'PaperLocked' && e.data?.unlockAt === now + 3600);
    assert.equal(await chain.isUnlocked(id), false);

    await travel(3601);
    assert.equal(await chain.isUnlocked(id), true);
    await chain.recordAccess(id, sha256Hex('actor'));
    assert.equal((await chain.getPaper(id))?.accessCount, 1);

    await chain.revokePaper(id);
    await assert.rejects(chain.recordAccess(id, sha256Hex('actor')), (e: ChainRevert) => e.reason === 'PaperRevoked');

    await chain.anchorAudit(sha256Hex('head-1'), 10);
    await assert.rejects(chain.anchorAudit(sha256Hex('head-0'), 10), (e: ChainRevert) => e.reason === 'StaleAnchor');
    assert.equal(await chain.getPaper(sha256Hex('unknown')), null);
  });

  it('runs the full paper pipeline with the API services on the EVM', async () => {
    const address = await deploy();
    const chain = await new EvmChain(RPC!, DEV_KEY, address).connect();
    const clock = new ManualClock(new Date((await chain.now()) * 1000));
    const cfg = loadConfig({ NODE_ENV: 'test', DATABASE_PATH: ':memory:', CHAIN_MODE: 'evm', RPC_URL: RPC, CHAIN_PRIVATE_KEY: DEV_KEY, REGISTRY_ADDRESS: address });
    const s = await createServices(cfg, { clock, chain });
    const id = await s.auth.createUser({ email: 'reg@evm.dev', name: 'Reg', role: 'registrar', password: 'x-password-1' });
    const user = { id, email: 'reg@evm.dev', name: 'Reg', role: 'registrar' as const, sessionId: 's' };

    const unlockAt = new Date(clock.now().getTime() + 2 * 3600_000).toISOString();
    s.papers.create({ code: 'EVM-101', subject: 'Data Structures', questions: 8, difficulty: 'Easy', unlockAt, durationMinutes: 60 }, user);
    await Promise.allSettled([...s.papers.pending]);
    const sealed = s.papers.get('EVM-101');
    assert.equal(sealed.status, 'sealed', sealed.failure ?? '');
    assert.equal((await s.papers.verify('EVM-101')).hashMatches, true);

    await assert.rejects(s.papers.open('EVM-101', user, '127.0.0.1'), /sealed until/);
    await travel(2 * 3600 + 5);
    const opened = await s.papers.open('EVM-101', user, '127.0.0.1');
    assert.equal(opened.questions.length, 8);
    assert.equal(opened.access.accessCount, 1);
    assert.match(opened.access.txHash, /^0x[0-9a-f]{64}$/);

    assert.ok(await s.audit.anchor());
    s.db.close();
  });
});
