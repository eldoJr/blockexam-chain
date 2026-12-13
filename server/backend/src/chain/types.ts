/**
 * The ExamRegistry contract, as seen by the API. Implemented by the local
 * ledger (offline demo) and by the EVM adapter (real Solidity contract).
 * Both enforce the same rules: a paper's unlock time is fixed at
 * registration and can never be moved earlier, and access before it reverts.
 */
export interface TxReceipt {
  txHash: string;
  blockNumber: number;
}

export interface ChainPaper {
  contentHash: string;
  unlockAt: number; // unix seconds
  registeredAt: number;
  revoked: boolean;
  accessCount: number;
}

export interface ChainInfo {
  mode: 'local' | 'evm';
  network: string;
  chainId: number;
  registryAddress: string;
  signer: string;
  explorer?: string;
}

export interface ChainHealth {
  ok: boolean;
  height: number;
  latencyMs: number;
  /** Local ledger only: every block re-hashed and signature-checked. */
  verified?: { ok: boolean; checked: number; brokenAt?: number; reason?: string };
  lastBlockAt?: number;
  error?: string;
}

export interface ChainAdapter {
  info(): ChainInfo;
  /** Chain time in unix seconds (block time for EVM). */
  now(): Promise<number>;
  registerPaper(paperId: string, contentHash: string, unlockAt: number): Promise<TxReceipt>;
  revokePaper(paperId: string): Promise<TxReceipt>;
  /** Reverts with PaperLocked before the unlock time. */
  recordAccess(paperId: string, actorHash: string): Promise<TxReceipt>;
  anchorAudit(headHash: string, toSeq: number): Promise<TxReceipt>;
  getPaper(paperId: string): Promise<ChainPaper | null>;
  isUnlocked(paperId: string): Promise<boolean>;
  health(): Promise<ChainHealth>;
}

/** A contract-level rejection, mirroring Solidity custom errors. */
export class ChainRevert extends Error {
  readonly reason: 'PaperLocked' | 'PaperRevoked' | 'UnknownPaper' | 'AlreadyRegistered' | 'InvalidUnlock' | 'StaleAnchor' | 'NotRegistrar';
  readonly data?: Record<string, unknown>;
  constructor(reason: ChainRevert['reason'], data?: Record<string, unknown>) {
    super(`ExamRegistry reverted: ${reason}`);
    this.reason = reason;
    this.data = data;
  }
}
