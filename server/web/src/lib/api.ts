/** Typed client for the BlockExam API (server/backend). Types mirror the backend DTOs. */

export type Role = 'admin' | 'registrar' | 'examiner' | 'invigilator' | 'auditor';
export type PaperStatus = 'sealing' | 'sealed' | 'released' | 'archived' | 'revoked' | 'failed';
export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type Severity = 'critical' | 'high' | 'medium' | 'low';
export type AuditCategory = 'auth' | 'paper' | 'contract' | 'access' | 'system';
export type Stage = 'generate' | 'encrypt' | 'hash' | 'anchor' | 'timelock';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface Paper {
  id: string;
  code: string;
  subject: string;
  questions: number;
  difficulty: Difficulty;
  durationMinutes: number;
  status: PaperStatus;
  unlockAt: string;
  createdAt: string;
  createdBy: string;
  aiProvider: string | null;
  aiModel: string | null;
  contentHash: string | null;
  chainPaperId: string | null;
  chainTx: string | null;
  chainBlock: number | null;
  failure: string | null;
  revokedAt: string | null;
}

export interface CustodyEvent {
  id: string;
  paperId: string;
  stage: string;
  actor: string;
  detail: string;
  at: string;
  txHash: string | null;
  blockNumber: number | null;
  verified: boolean;
}

export interface Verification {
  code: string;
  storedHash: string | null;
  recordedHash: string | null;
  onChain: { contentHash: string; unlockAt: string; registeredAt: string; revoked: boolean; accessCount: number } | null;
  hashMatches: boolean;
  unlockMatches: boolean;
  unlocked: boolean;
  shards: { available: number; threshold: number; total: number };
  txHash: string | null;
  blockNumber: number | null;
}

export interface OpenedPaper {
  paper: Paper;
  access: { txHash: string; blockNumber: number; accessCount: number };
  questions: { number: number; stem: string; options: string[]; topic: string; marks: number; answer?: number }[];
}

export interface ChainInfo {
  mode: 'local' | 'evm';
  network: string;
  chainId: number;
  registryAddress: string;
  signer: string;
  explorer?: string;
}

export interface TimeLock {
  paperId: string;
  code: string;
  subject: string;
  chainPaperId: string | null;
  unlockAt: string;
  status: 'locked' | 'open' | 'revoked';
  accessCount: number;
  contentHash: string | null;
  txHash: string | null;
  blockNumber: number | null;
  registeredAt: string;
}

export interface Contracts {
  registry: ChainInfo & { auditAnchor: { toSeq: number; headHash: string; txHash: string; blockNumber: number; at: string } | null };
  timeLocks: TimeLock[];
}

export interface AuditEntry {
  id: string;
  seq: number;
  at: string;
  category: AuditCategory;
  action: string;
  actor: string;
  target: string;
  outcome: 'ok' | 'denied' | 'error';
  meta: Record<string, unknown>;
  hash: string;
  prevHash: string;
}

export interface AuditPage {
  items: AuditEntry[];
  total: number;
  nextCursor?: number;
  counts: Record<AuditCategory | 'all' | 'denied', number>;
}

export interface AuditProof {
  entry: AuditEntry;
  hashValid: boolean;
  chainIntact: boolean;
  anchor: { txHash: string; blockNumber: number; toSeq: number; headHash: string; at: string; valid: boolean } | null;
}

export interface Alert {
  id: string;
  severity: Severity;
  title: string;
  detail: string;
  source: string;
  at: string;
  acknowledged: boolean;
  acknowledgedAt: string | null;
  acknowledgedBy: string | null;
}

export interface Overview {
  generatedAt: string;
  papers: { total: number; byStatus: Record<PaperStatus, number>; onChain: number };
  next: Paper | null;
  upcoming: Paper[];
  series: { date: string; sealed: number; released: number }[];
  alerts: { open: number; critical: number };
  access: { preRelease: number; earlyAttemptsBlocked: number };
  signedIn: { role: Role; label: string; online: number; total: number }[];
  recent: AuditEntry[];
  posture: {
    encryption: string;
    shards: { papers: number; healthy: number; total: number; threshold: number };
    chain: ChainInfo & { ok: boolean; height: number; verified: boolean | null };
    audit: { ok: boolean; entries: number; lastAnchorAt: string | null };
  };
}

export interface Health {
  status: 'operational' | 'degraded' | 'down';
  time: string;
  chain: ChainInfo & {
    ok: boolean;
    height: number;
    latencyMs: number;
    lastBlockAt?: number;
    error?: string;
    verified?: { ok: boolean; checked: number; brokenAt?: number; reason?: string };
    recentBlocks: { number: number; hash: string; method: string; timestamp: string }[];
  };
  audit: { ok: boolean; checked: number; brokenAt?: number; lastAnchor: { toSeq: number; txHash: string; blockNumber: number; at: string } | null };
  services: { name: string; status: 'operational' | 'degraded' | 'down'; note: string }[];
  jobs: { name: string; everySeconds: number; lastRunAt: string | null; lastError: string | null }[];
  process: { uptimeSeconds: number; memory: { rssMb: number; heapUsedMb: number; systemUsedPct: number }; load: { cpuCount: number; loadAvg1: number }; node: string };
}

export interface Meta {
  subjects: string[];
  stages: Stage[];
  chain: ChainInfo;
  ai: { provider: string; model: string };
  demoMode: boolean;
}

export type PipelineEvent =
  | { type: 'stage'; stage: Stage; status: 'active' | 'done'; detail?: string; at: string }
  | { type: 'sealed'; contentHash: string; txHash: string; blockNumber: number; at: string }
  | { type: 'failed'; stage: Stage; error: string; at: string };

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/** Fired on any 401 so the app can return to sign-in. */
export const SESSION_EXPIRED = 'blockexam:session-expired';

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: body !== undefined ? { 'content-type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'network', 'Cannot reach the BlockExam API. Is the backend running on port 4000?');
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = (data as { error?: { code: string; message: string; details?: unknown } } | null)?.error;
    if (res.status === 401 && !path.startsWith('/auth/')) window.dispatchEvent(new Event(SESSION_EXPIRED));
    throw new ApiError(res.status, err?.code ?? 'http_error', err?.message ?? `Request failed (${res.status})`, err?.details);
  }
  return data as T;
}

const get = <T>(path: string) => request<T>('GET', path);
const post = <T>(path: string, body: unknown = {}) => request<T>('POST', path, body);

export const api = {
  login: (email: string, password: string) => post<{ challengeId: string; expiresAt: string; emailHint: string; devCode?: string }>('/auth/login', { email, password }),
  verify: (challengeId: string, code: string) => post<{ user: User; expiresAt: string }>('/auth/verify', { challengeId, code }),
  me: () => get<{ user: User }>('/auth/me'),
  logout: () => post<void>('/auth/logout'),

  meta: () => get<Meta>('/meta'),
  overview: () => get<Overview>('/overview'),
  health: () => get<Health>('/system/health'),

  papers: () => get<{ items: Paper[] }>('/papers'),
  paper: (id: string) => get<{ paper: Paper }>(`/papers/${id}`),
  createPaper: (input: { code: string; subject: string; questions: number; difficulty: Difficulty; unlockAt: string; durationMinutes?: number }) =>
    post<{ paper: Paper; events: string }>('/papers', input),
  custody: (id: string) => get<{ paper: Paper; events: CustodyEvent[] }>(`/papers/${id}/custody`),
  verifyPaper: (id: string) => get<Verification>(`/papers/${id}/verify`),
  openPaper: (id: string) => post<OpenedPaper>(`/papers/${id}/open`),
  revokePaper: (id: string, reason: string) => post<{ paper: Paper }>(`/papers/${id}/revoke`, { reason }),
  /** Server-sent sealing progress. Returns a function that closes the stream. */
  watchPaper: (id: string, on: (ev: PipelineEvent) => void) => {
    const es = new EventSource(`/api/papers/${id}/events`, { withCredentials: true });
    es.onmessage = (m) => {
      const ev = JSON.parse(m.data) as PipelineEvent;
      on(ev);
      if (ev.type !== 'stage') es.close();
    };
    return () => es.close();
  },

  contracts: () => get<Contracts>('/contracts'),

  audit: (q: { category?: AuditCategory; q?: string; outcome?: string; limit?: number; cursor?: number; order?: 'asc' | 'desc' }) => {
    const params = new URLSearchParams(Object.entries(q).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)]));
    return get<AuditPage>(`/audit?${params}`);
  },
  auditProof: (id: string) => get<AuditProof>(`/audit/${id}`),
  auditVerify: () => get<{ ok: boolean; checked: number; brokenAt?: number; head: string | null; lastAnchor: { toSeq: number; txHash: string; blockNumber: number; at: string } | null }>('/audit/verify'),
  auditCsvUrl: (q: { category?: AuditCategory; q?: string }) => `/api/audit/export.csv?${new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][])}`,

  alerts: (filter: 'open' | 'acknowledged' | 'all' = 'all') => get<{ items: Alert[]; open: Record<Severity, number> }>(`/alerts?filter=${filter}`),
  ackAlert: (id: string) => post<{ alert: Alert }>(`/alerts/${id}/ack`),
  ackAllAlerts: () => post<{ acknowledged: number }>('/alerts/ack-all'),
  dismissAlert: (id: string) => post<void>(`/alerts/${id}/dismiss`),
};
