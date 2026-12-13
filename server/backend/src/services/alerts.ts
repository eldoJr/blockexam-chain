import { type Db, all, one, run } from '../db/index.ts';
import { type Clock, iso } from '../lib/clock.ts';
import { uuid } from '../lib/crypto.ts';
import type { Logger } from '../lib/logger.ts';

export type Severity = 'critical' | 'high' | 'medium' | 'low';

export interface AlertRow {
  id: string;
  dedupe_key: string | null;
  severity: Severity;
  title: string;
  detail: string;
  source: string;
  at: string;
  acknowledged_at: string | null;
  acknowledged_by: string | null;
  dismissed_at: string | null;
}

export const toAlertDto = (a: AlertRow) => ({
  id: a.id,
  severity: a.severity,
  title: a.title,
  detail: a.detail,
  source: a.source,
  at: a.at,
  acknowledged: Boolean(a.acknowledged_at),
  acknowledgedAt: a.acknowledged_at,
  acknowledgedBy: a.acknowledged_by,
});

export class AlertService {
  readonly #db: Db;
  readonly #clock: Clock;
  readonly #log: Logger;

  constructor(db: Db, clock: Clock, log: Logger) {
    this.#db = db;
    this.#clock = clock;
    this.#log = log;
  }

  /** Raise an alert unless an open one with the same dedupe key exists within the window. */
  raise(a: { severity: Severity; title: string; detail: string; source: string; dedupeKey?: string; windowMinutes?: number }) {
    if (a.dedupeKey) {
      const since = iso(new Date(this.#clock.now().getTime() - (a.windowMinutes ?? 30) * 60_000));
      const dup = one<{ id: string }>(this.#db, 'SELECT id FROM alerts WHERE dedupe_key = ? AND at >= ? AND acknowledged_at IS NULL AND dismissed_at IS NULL', a.dedupeKey, since);
      if (dup) return dup.id;
    }
    const id = uuid();
    run(this.#db, 'INSERT INTO alerts (id, dedupe_key, severity, title, detail, source, at) VALUES (?, ?, ?, ?, ?, ?, ?)', id, a.dedupeKey ?? null, a.severity, a.title, a.detail, a.source, iso(this.#clock.now()));
    this.#log.warn({ alert: { severity: a.severity, title: a.title, source: a.source } }, 'security alert raised');
    return id;
  }

  list(filter: 'open' | 'acknowledged' | 'all') {
    const where = { open: 'acknowledged_at IS NULL AND', acknowledged: 'acknowledged_at IS NOT NULL AND', all: '' }[filter];
    return all<AlertRow>(
      this.#db,
      `SELECT * FROM alerts WHERE ${where} dismissed_at IS NULL
       ORDER BY CASE severity WHEN 'critical' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END, at DESC LIMIT 200`
    );
  }

  get(id: string) {
    return one<AlertRow>(this.#db, 'SELECT * FROM alerts WHERE id = ? AND dismissed_at IS NULL', id);
  }

  acknowledge(id: string, by: string) {
    return run(this.#db, 'UPDATE alerts SET acknowledged_at = ?, acknowledged_by = ? WHERE id = ? AND acknowledged_at IS NULL AND dismissed_at IS NULL', iso(this.#clock.now()), by, id).changes > 0;
  }

  acknowledgeAll(by: string) {
    return Number(run(this.#db, 'UPDATE alerts SET acknowledged_at = ?, acknowledged_by = ? WHERE acknowledged_at IS NULL AND dismissed_at IS NULL', iso(this.#clock.now()), by).changes);
  }

  /** Hide from the list. Rows are kept so the history stays auditable. */
  dismiss(id: string) {
    return run(this.#db, 'UPDATE alerts SET dismissed_at = ? WHERE id = ? AND dismissed_at IS NULL', iso(this.#clock.now()), id).changes > 0;
  }

  openCounts() {
    return all<{ severity: Severity; n: number }>(this.#db, 'SELECT severity, COUNT(*) n FROM alerts WHERE acknowledged_at IS NULL AND dismissed_at IS NULL GROUP BY severity');
  }
}
