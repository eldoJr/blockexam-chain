import type { ChainAdapter } from '../chain/types.ts';
import type { Logger } from '../lib/logger.ts';
import type { AlertService } from '../services/alerts.ts';
import type { AuditService } from '../services/audit.ts';
import type { PaperService } from '../services/papers.ts';

interface Job {
  name: string;
  everyMs: number;
  run: () => Promise<unknown>;
  lastRunAt?: string;
  lastError?: string;
  timer?: NodeJS.Timeout;
}

/**
 * Background jobs: release papers when their time-lock opens, anchor the
 * audit head on chain, and re-verify the audit log and ledger.
 */
export class Scheduler {
  readonly #jobs: Job[];
  readonly #log: Logger;
  #running = new Set<string>();

  constructor(d: { papers: PaperService; audit: AuditService; alerts: AlertService; chain: ChainAdapter; log: Logger }) {
    this.#log = d.log;
    this.#jobs = [
      { name: 'release-due-papers', everyMs: 5_000, run: () => d.papers.releaseDue() },
      { name: 'anchor-audit-log', everyMs: 60_000, run: () => d.audit.anchor() },
      {
        name: 'verify-integrity',
        everyMs: 5 * 60_000,
        run: async () => {
          const audit = d.audit.verify();
          if (!audit.ok) d.alerts.raise({ severity: 'critical', title: 'Audit log tampering detected', detail: `Hash chain breaks at entry ${audit.brokenAt}. Investigate before trusting later entries.`, source: 'Integrity check', dedupeKey: 'audit-broken', windowMinutes: 60 });
          const chain = await d.chain.health();
          if (!chain.ok) d.alerts.raise({ severity: 'high', title: 'Blockchain check failed', detail: chain.verified?.reason ? `Ledger verification failed at block ${chain.verified.brokenAt}: ${chain.verified.reason}` : (chain.error ?? 'Chain unreachable'), source: 'Network monitor', dedupeKey: 'chain-unhealthy', windowMinutes: 60 });
          return { audit: audit.ok, chain: chain.ok };
        },
      },
    ];
  }

  start() {
    for (const job of this.#jobs) {
      void this.#tick(job);
      job.timer = setInterval(() => void this.#tick(job), job.everyMs);
      job.timer.unref();
    }
  }

  stop() {
    for (const job of this.#jobs) clearInterval(job.timer);
  }

  /** Run every job once, in order. Used by tests and the seed script. */
  async runOnce() {
    for (const job of this.#jobs) await this.#tick(job);
  }

  status() {
    return this.#jobs.map((j) => ({ name: j.name, everySeconds: j.everyMs / 1000, lastRunAt: j.lastRunAt ?? null, lastError: j.lastError ?? null }));
  }

  async #tick(job: Job) {
    if (this.#running.has(job.name)) return; // never overlap the same job
    this.#running.add(job.name);
    try {
      await job.run();
      job.lastError = undefined;
    } catch (err) {
      job.lastError = err instanceof Error ? err.message : String(err);
      this.#log.error({ err, job: job.name }, 'job failed');
    } finally {
      job.lastRunAt = new Date().toISOString();
      this.#running.delete(job.name);
    }
  }
}
