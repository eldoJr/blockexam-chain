import { Contract, JsonRpcProvider, NonceManager, Wallet, isError, type ContractTransactionResponse } from 'ethers';
import { type ChainAdapter, type ChainHealth, type ChainInfo, type ChainPaper, ChainRevert, type TxReceipt } from './types.ts';

/** Human-readable ABI of server/contracts/ExamRegistry.sol. */
export const EXAM_REGISTRY_ABI = [
  'function registerPaper(bytes32 paperId, bytes32 contentHash, uint64 unlockAt)',
  'function revokePaper(bytes32 paperId)',
  'function recordAccess(bytes32 paperId, bytes32 actor)',
  'function anchorAudit(bytes32 headHash, uint256 toSeq)',
  'function getPaper(bytes32 paperId) view returns (bytes32 contentHash, uint64 unlockAt, uint64 registeredAt, bool revoked, uint32 accessCount)',
  'function isUnlocked(bytes32 paperId) view returns (bool)',
  'error NotOwner()',
  'error NotRegistrar()',
  'error AlreadyRegistered()',
  'error UnknownPaper()',
  'error InvalidUnlock(uint64 unlockAt, uint64 nowTs)',
  'error PaperLocked(uint64 unlockAt, uint64 nowTs)',
  'error PaperRevoked()',
  'error StaleAnchor(uint256 lastSeq)',
] as const;

const EXPLORERS: Record<number, { name: string; url: string }> = {
  137: { name: 'Polygon PoS', url: 'https://polygonscan.com' },
  80002: { name: 'Polygon Amoy', url: 'https://amoy.polygonscan.com' },
  11155111: { name: 'Sepolia', url: 'https://sepolia.etherscan.io' },
  31337: { name: 'Hardhat / Anvil', url: '' },
};

const REVERTS = new Set<ChainRevert['reason']>(['PaperLocked', 'PaperRevoked', 'UnknownPaper', 'AlreadyRegistered', 'InvalidUnlock', 'StaleAnchor', 'NotRegistrar']);

/** Translate an ethers call error into a ChainRevert when it is a contract custom error. */
function toRevert(contract: Contract, err: unknown): never {
  if (isError(err, 'CALL_EXCEPTION') && err.data) {
    const parsed = contract.interface.parseError(err.data);
    if (parsed && REVERTS.has(parsed.name as ChainRevert['reason'])) {
      const data = Object.fromEntries(parsed.fragment.inputs.map((p, i) => [p.name, Number(parsed.args[i])]));
      throw new ChainRevert(parsed.name as ChainRevert['reason'], data);
    }
  }
  throw err;
}

export class EvmChain implements ChainAdapter {
  readonly #provider: JsonRpcProvider;
  readonly #wallet: Wallet;
  readonly #signer: NonceManager;
  readonly #contract: Contract;
  readonly #address: string;
  #chainId = 0;
  /** Transactions are sent one at a time so nonces never collide. */
  #queue: Promise<unknown> = Promise.resolve();

  constructor(rpcUrl: string, privateKey: string, registryAddress: string) {
    // cacheTimeout -1: never serve a stale nonce or block from the provider cache.
    this.#provider = new JsonRpcProvider(rpcUrl, undefined, { cacheTimeout: -1 });
    this.#wallet = new Wallet(privateKey, this.#provider);
    this.#signer = new NonceManager(this.#wallet);
    this.#contract = new Contract(registryAddress, EXAM_REGISTRY_ABI, this.#signer);
    this.#address = registryAddress;
  }

  /** Resolve the network once at boot so info() can stay synchronous. */
  async connect() {
    this.#chainId = Number((await this.#provider.getNetwork()).chainId);
    const code = await this.#provider.getCode(this.#address);
    if (code === '0x') throw new Error(`No ExamRegistry contract at ${this.#address} on chain ${this.#chainId}`);
    return this;
  }

  info(): ChainInfo {
    const ex = EXPLORERS[this.#chainId];
    return { mode: 'evm', network: ex?.name ?? `EVM chain ${this.#chainId}`, chainId: this.#chainId, registryAddress: this.#address, signer: this.#wallet.address, explorer: ex?.url || undefined };
  }

  async now() {
    const block = await this.#provider.getBlock('latest');
    return block?.timestamp ?? Math.floor(Date.now() / 1000);
  }

  #send(method: string, args: unknown[]): Promise<TxReceipt> {
    const job = this.#queue.then(async () => {
      const fn = this.#contract.getFunction(method);
      try {
        await fn.staticCall(...args); // surface custom errors before paying gas
        const sent = (await fn.send(...args)) as ContractTransactionResponse;
        const receipt = await sent.wait(1);
        if (!receipt) throw new Error(`Transaction ${sent.hash} was dropped`);
        return { txHash: receipt.hash, blockNumber: receipt.blockNumber };
      } catch (err) {
        this.#signer.reset(); // re-read the nonce from the node after any failure
        toRevert(this.#contract, err);
      }
    });
    this.#queue = job.catch(() => undefined);
    return job;
  }

  registerPaper(paperId: string, contentHash: string, unlockAt: number) {
    return this.#send('registerPaper', [paperId, contentHash, unlockAt]);
  }
  revokePaper(paperId: string) {
    return this.#send('revokePaper', [paperId]);
  }
  recordAccess(paperId: string, actorHash: string) {
    return this.#send('recordAccess', [paperId, actorHash]);
  }
  anchorAudit(headHash: string, toSeq: number) {
    return this.#send('anchorAudit', [headHash, toSeq]);
  }

  async getPaper(paperId: string): Promise<ChainPaper | null> {
    try {
      const r = await this.#contract.getFunction('getPaper').staticCall(paperId);
      return { contentHash: r[0], unlockAt: Number(r[1]), registeredAt: Number(r[2]), revoked: r[3], accessCount: Number(r[4]) };
    } catch (err) {
      if (isError(err, 'CALL_EXCEPTION')) return null;
      throw err;
    }
  }

  async isUnlocked(paperId: string) {
    return (await this.#contract.getFunction('isUnlocked').staticCall(paperId)) as boolean;
  }

  async health(): Promise<ChainHealth> {
    const t0 = performance.now();
    try {
      const block = await this.#provider.getBlock('latest');
      return { ok: true, height: block?.number ?? 0, latencyMs: Math.round(performance.now() - t0), lastBlockAt: block?.timestamp };
    } catch (err) {
      return { ok: false, height: 0, latencyMs: Math.round(performance.now() - t0), error: err instanceof Error ? err.message : String(err) };
    }
  }
}
