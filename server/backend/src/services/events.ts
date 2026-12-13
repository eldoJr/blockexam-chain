import { EventEmitter } from 'node:events';

export type Stage = 'generate' | 'encrypt' | 'hash' | 'anchor' | 'timelock';
export const STAGES: Stage[] = ['generate', 'encrypt', 'hash', 'anchor', 'timelock'];

export type PipelineEvent =
  | { type: 'stage'; stage: Stage; status: 'active' | 'done'; detail?: string; at: string }
  | { type: 'sealed'; contentHash: string; txHash: string; blockNumber: number; at: string }
  | { type: 'failed'; stage: Stage; error: string; at: string };

/** In-process pub/sub for sealing progress, streamed to clients over SSE. */
export class PipelineEvents {
  readonly #bus = new EventEmitter();
  /** Recent events per paper so late subscribers can catch up. */
  readonly #history = new Map<string, PipelineEvent[]>();

  constructor() {
    this.#bus.setMaxListeners(1000);
  }

  emit(paperId: string, ev: PipelineEvent) {
    const h = this.#history.get(paperId) ?? [];
    h.push(ev);
    this.#history.set(paperId, h);
    this.#bus.emit(paperId, ev);
    if (ev.type !== 'stage') setTimeout(() => this.#history.delete(paperId), 10 * 60_000).unref();
  }

  history(paperId: string) {
    return this.#history.get(paperId) ?? [];
  }

  subscribe(paperId: string, fn: (ev: PipelineEvent) => void) {
    this.#bus.on(paperId, fn);
    return () => this.#bus.off(paperId, fn);
  }
}
