// Static sample data until the backend API (server/backend) is wired in.

export type PaperStatus = 'locked' | 'unlocked' | 'completed' | 'draft';

export interface Paper {
  id: string;
  code: string;
  subject: string;
  questions: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  status: PaperStatus;
  hash: string;
  contract: string;
  unlockAt: string; // ISO
  createdAt: string; // ISO
}

export const papers: Paper[] = [
  { id: 'p1', code: 'MATH-101', subject: 'Calculus I', questions: 40, difficulty: 'Medium', status: 'locked', hash: '0x9f2c4a1b7de35c08a6b19e4f2d7c80a3b5e16f94c2d8a07b3e51f6a9c4d20b81', contract: '0xA1c4…09F2', unlockAt: '2026-12-18T08:00:00Z', createdAt: '2026-12-10T10:12:00Z' },
  { id: 'p2', code: 'PHY-301', subject: 'Quantum Mechanics', questions: 30, difficulty: 'Hard', status: 'locked', hash: '0x3b7e90d1c5a2f48e6b0d73a91c4e5f28d6a0b13c7e9f42a58d1b6c03e7f9a245', contract: '0xB72e…41aD', unlockAt: '2026-12-20T07:30:00Z', createdAt: '2026-12-09T14:40:00Z' },
  { id: 'p3', code: 'CS-205', subject: 'Data Structures', questions: 50, difficulty: 'Medium', status: 'unlocked', hash: '0xd41a6c8e02b5f379a1e4c6d08b2f7a95e3c1d6407ab8f29e5c03d1b7a4e68f90', contract: '0xC03f…77B1', unlockAt: '2026-12-13T06:00:00Z', createdAt: '2026-12-08T09:05:00Z' },
  { id: 'p4', code: 'CHEM-110', subject: 'Organic Chemistry', questions: 35, difficulty: 'Medium', status: 'completed', hash: '0x58e1f3a7c92b04d6e8a5b17c3f90d2e4a6b8c1d3f5e7092a4c6e8b0d2f4a6c81', contract: '0xD915…3Ce0', unlockAt: '2026-12-05T08:00:00Z', createdAt: '2026-12-01T11:30:00Z' },
  { id: 'p5', code: 'ENG-102', subject: 'Technical Writing', questions: 25, difficulty: 'Easy', status: 'completed', hash: '0xa07c2e5b81d4f693c0a7e2b58d1f4c69a3e0b72d5f8c14a69e3b0d7c52f1a894', contract: '0xE268…A5d3', unlockAt: '2026-12-03T09:00:00Z', createdAt: '2026-11-28T15:20:00Z' },
  { id: 'p6', code: 'BIO-204', subject: 'Molecular Biology', questions: 45, difficulty: 'Hard', status: 'draft', hash: '0x6c3d9a0e47b1f825d6c0a3e94b7f1d28c5a0e63b9d4f7120a8c5e3b61d09f472', contract: '—', unlockAt: '2026-12-22T08:00:00Z', createdAt: '2026-12-12T16:55:00Z' },
];

export interface Contract {
  id: string;
  name: string;
  address: string;
  kind: 'Time-lock' | 'Access control' | 'Audit trail' | 'Distribution';
  status: 'active' | 'pending' | 'revoked';
  network: string;
  paper: string;
  deployedAt: string;
  calls: number;
  gasUsed: number;
}

export const contracts: Contract[] = [
  { id: 'c1', name: 'TimeLock-MATH101', address: '0xA1c4e9d02b7f35a6c81d09e4b2f7a3c509F2', kind: 'Time-lock', status: 'active', network: 'Polygon', paper: 'MATH-101', deployedAt: '2026-12-10T10:20:00Z', calls: 142, gasUsed: 184200 },
  { id: 'c2', name: 'TimeLock-PHY301', address: '0xB72e5a1c90d4f836b2e7a05c1d9f4b8e41aD', kind: 'Time-lock', status: 'active', network: 'Polygon', paper: 'PHY-301', deployedAt: '2026-12-09T14:50:00Z', calls: 98, gasUsed: 176800 },
  { id: 'c3', name: 'AccessControl-Core', address: '0xC03f8b2e6a1d5c97f40e3b8a2d6c1f9e77B1', kind: 'Access control', status: 'active', network: 'Polygon', paper: 'All papers', deployedAt: '2026-11-02T08:00:00Z', calls: 3812, gasUsed: 92400 },
  { id: 'c4', name: 'AuditTrail-Registry', address: '0xD915a4c7e1b03f8d26a95c0e7b4d1f3a3Ce0', kind: 'Audit trail', status: 'active', network: 'Polygon', paper: 'All papers', deployedAt: '2026-11-02T08:10:00Z', calls: 9120, gasUsed: 66300 },
  { id: 'c5', name: 'Distribution-CS205', address: '0xE268c1f5a9d03b7e48a2c6f1d5b09e3aA5d3', kind: 'Distribution', status: 'pending', network: 'Polygon', paper: 'CS-205', deployedAt: '2026-12-12T12:00:00Z', calls: 0, gasUsed: 0 },
  { id: 'c6', name: 'TimeLock-CHEM110', address: '0xF4a7d2c9e5b18036a4f1c7e92d5b0a8c1E90', kind: 'Time-lock', status: 'revoked', network: 'Polygon', paper: 'CHEM-110', deployedAt: '2026-12-01T11:40:00Z', calls: 61, gasUsed: 171500 },
];

export interface CustodyEvent {
  id: string;
  paperId: string;
  stage: string;
  actor: string;
  detail: string;
  at: string;
  tx: string;
  verified: boolean;
}

export const custodyEvents: CustodyEvent[] = [
  { id: 'e1', paperId: 'p1', stage: 'Question generation', actor: 'AI Engine v2.4', detail: '40 questions generated, no human input', at: '2026-12-10T10:12:00Z', tx: '0x1a2b…c3d4', verified: true },
  { id: 'e2', paperId: 'p1', stage: 'Encryption', actor: 'Crypto service', detail: 'AES-256-GCM, key sharded 3 of 5', at: '2026-12-10T10:14:00Z', tx: '0x5e6f…a7b8', verified: true },
  { id: 'e3', paperId: 'p1', stage: 'Hash anchored', actor: 'Blockchain service', detail: 'SHA-256 hash written to chain', at: '2026-12-10T10:18:00Z', tx: '0x9c0d…e1f2', verified: true },
  { id: 'e4', paperId: 'p1', stage: 'Contract deployed', actor: 'TimeLock-MATH101', detail: 'Unlock set to 18 Dec 08:00 UTC', at: '2026-12-10T10:20:00Z', tx: '0x3a4b…5c6d', verified: true },
  { id: 'e5', paperId: 'p1', stage: 'Key shard check', actor: 'Custodian N-02', detail: 'Shard 2 of 5 confirmed alive', at: '2026-12-12T06:00:00Z', tx: '0x7e8f…9a0b', verified: true },
  { id: 'e6', paperId: 'p1', stage: 'Release', actor: 'TimeLock-MATH101', detail: 'Scheduled for 18 Dec 08:00 UTC', at: '2026-12-18T08:00:00Z', tx: 'pending', verified: false },

  { id: 'e7', paperId: 'p2', stage: 'Question generation', actor: 'AI Engine v2.4', detail: '30 questions generated, no human input', at: '2026-12-09T14:40:00Z', tx: '0x2b3c…d4e5', verified: true },
  { id: 'e8', paperId: 'p2', stage: 'Encryption', actor: 'Crypto service', detail: 'AES-256-GCM, key sharded 3 of 5', at: '2026-12-09T14:43:00Z', tx: '0x6f7a…b8c9', verified: true },
  { id: 'e9', paperId: 'p2', stage: 'Hash anchored', actor: 'Blockchain service', detail: 'SHA-256 hash written to chain', at: '2026-12-09T14:48:00Z', tx: '0x0d1e…f2a3', verified: true },
  { id: 'e10', paperId: 'p2', stage: 'Contract deployed', actor: 'TimeLock-PHY301', detail: 'Unlock set to 20 Dec 07:30 UTC', at: '2026-12-09T14:50:00Z', tx: '0x4b5c…6d7e', verified: true },
  { id: 'e11', paperId: 'p2', stage: 'Release', actor: 'TimeLock-PHY301', detail: 'Scheduled for 20 Dec 07:30 UTC', at: '2026-12-20T07:30:00Z', tx: 'pending', verified: false },

  { id: 'e12', paperId: 'p3', stage: 'Question generation', actor: 'AI Engine v2.4', detail: '50 questions generated, no human input', at: '2026-12-08T09:05:00Z', tx: '0x8f9a…0b1c', verified: true },
  { id: 'e13', paperId: 'p3', stage: 'Encryption', actor: 'Crypto service', detail: 'AES-256-GCM, key sharded 3 of 5', at: '2026-12-08T09:08:00Z', tx: '0x2d3e…4f5a', verified: true },
  { id: 'e14', paperId: 'p3', stage: 'Hash anchored', actor: 'Blockchain service', detail: 'SHA-256 hash written to chain', at: '2026-12-08T09:12:00Z', tx: '0x6b7c…8d9e', verified: true },
  { id: 'e15', paperId: 'p3', stage: 'Release', actor: 'Distribution-CS205', detail: 'Unlocked, 3 invigilators received access', at: '2026-12-13T06:00:00Z', tx: '0xaf0b…1c2d', verified: true },

  { id: 'e16', paperId: 'p4', stage: 'Question generation', actor: 'AI Engine v2.3', detail: '35 questions generated, no human input', at: '2026-12-01T11:30:00Z', tx: '0x3e4f…5a6b', verified: true },
  { id: 'e17', paperId: 'p4', stage: 'Release', actor: 'TimeLock-CHEM110', detail: 'Unlocked on schedule', at: '2026-12-05T08:00:00Z', tx: '0x7c8d…9e0f', verified: true },
  { id: 'e18', paperId: 'p4', stage: 'Archived', actor: 'Audit registry', detail: 'Exam completed, access closed', at: '2026-12-05T11:00:00Z', tx: '0x1a2b…3c4d', verified: true },
];

export type AuditCategory = 'access' | 'contract' | 'paper' | 'auth';

export interface AuditEntry {
  id: string;
  block: number;
  category: AuditCategory;
  action: string;
  actor: string;
  target: string;
  at: string;
  hash: string;
  ok: boolean;
}

const seedActions: Omit<AuditEntry, 'id' | 'block' | 'at' | 'hash'>[] = [
  { category: 'paper', action: 'Paper generated', actor: 'AI Engine', target: 'MATH-101', ok: true },
  { category: 'contract', action: 'Contract deployed', actor: 'system', target: 'TimeLock-MATH101', ok: true },
  { category: 'auth', action: 'Login with OTP', actor: 'admin.ngwenya', target: 'Session', ok: true },
  { category: 'access', action: 'Access denied (locked)', actor: 'examiner.dube', target: 'PHY-301', ok: false },
  { category: 'paper', action: 'Hash verified', actor: 'auditor.moyo', target: 'CS-205', ok: true },
  { category: 'access', action: 'Paper unlocked', actor: 'TimeLock-CS205', target: 'CS-205', ok: true },
  { category: 'auth', action: 'Failed login', actor: 'unknown', target: 'Session', ok: false },
  { category: 'contract', action: 'Contract revoked', actor: 'admin.ngwenya', target: 'TimeLock-CHEM110', ok: true },
  { category: 'access', action: 'Invigilator access granted', actor: 'AccessControl-Core', target: 'CS-205', ok: true },
  { category: 'paper', action: 'Paper archived', actor: 'Audit registry', target: 'CHEM-110', ok: true },
];

export const auditEntries: AuditEntry[] = Array.from({ length: 36 }, (_, i) => {
  const seed = seedActions[i % seedActions.length];
  const t = new Date(Date.UTC(2026, 11, 13, 9, 0, 0) - i * 47 * 60 * 1000);
  const hex = (n: number) => (n * 2654435761 >>> 0).toString(16).padStart(8, '0');
  return {
    ...seed,
    id: `a${i + 1}`,
    block: 4_218_330 - i * 3,
    at: t.toISOString(),
    hash: `0x${hex(i + 11)}${hex(i + 29)}${hex(i + 53)}${hex(i + 71)}`,
  };
});

export type Severity = 'critical' | 'high' | 'medium' | 'low';

export interface Alert {
  id: string;
  severity: Severity;
  title: string;
  detail: string;
  source: string;
  at: string;
  acknowledged: boolean;
}

export const alerts: Alert[] = [
  { id: 'al1', severity: 'critical', title: 'Early access attempt on locked paper', detail: 'Request for PHY-301 rejected by TimeLock-PHY301, 6 days before unlock.', source: 'Smart contract', at: '2026-12-13T08:41:00Z', acknowledged: false },
  { id: 'al2', severity: 'high', title: 'Repeated failed logins', detail: '7 failed OTP attempts for one account within 5 minutes. Account locked.', source: 'Auth service', at: '2026-12-13T08:12:00Z', acknowledged: false },
  { id: 'al3', severity: 'high', title: 'Node N-04 out of sync', detail: 'Validator N-04 is 18 blocks behind the network head.', source: 'Network monitor', at: '2026-12-13T07:55:00Z', acknowledged: false },
  { id: 'al4', severity: 'medium', title: 'Unusual access pattern', detail: 'AI anomaly detector flagged 3 reads of MATH-101 metadata from a new region.', source: 'AI anomaly detector', at: '2026-12-13T06:30:00Z', acknowledged: false },
  { id: 'al5', severity: 'medium', title: 'Key shard heartbeat late', detail: 'Custodian N-05 missed one heartbeat for 40 seconds, since recovered.', source: 'Crypto service', at: '2026-12-12T22:10:00Z', acknowledged: true },
  { id: 'al6', severity: 'low', title: 'Contract gas above baseline', detail: 'Distribution-CS205 deployment used 12% more gas than the estimate.', source: 'Smart contract', at: '2026-12-12T12:03:00Z', acknowledged: true },
  { id: 'al7', severity: 'low', title: 'New device login', detail: 'Admin session started from a previously unseen device, OTP verified.', source: 'Auth service', at: '2026-12-12T09:20:00Z', acknowledged: true },
];

export interface NetworkNode {
  id: string;
  name: string;
  region: string;
  status: 'online' | 'degraded' | 'offline';
  latency: number;
  peers: number;
  uptime: number;
  behind: number;
}

export const nodes: NetworkNode[] = [
  { id: 'n1', name: 'N-01', region: 'af-south-1', status: 'online', latency: 42, peers: 38, uptime: 99.98, behind: 0 },
  { id: 'n2', name: 'N-02', region: 'eu-west-1', status: 'online', latency: 88, peers: 41, uptime: 99.95, behind: 0 },
  { id: 'n3', name: 'N-03', region: 'us-east-1', status: 'online', latency: 131, peers: 36, uptime: 99.91, behind: 1 },
  { id: 'n4', name: 'N-04', region: 'ap-south-1', status: 'degraded', latency: 264, peers: 22, uptime: 98.7, behind: 18 },
  { id: 'n5', name: 'N-05', region: 'eu-central-1', status: 'online', latency: 95, peers: 40, uptime: 99.93, behind: 0 },
];

export interface Service {
  name: string;
  status: 'operational' | 'degraded' | 'down';
  note: string;
}

export const services: Service[] = [
  { name: 'Authentication', status: 'operational', note: 'JWT + OTP, p95 120 ms' },
  { name: 'AI question engine', status: 'operational', note: 'Queue empty' },
  { name: 'Blockchain gateway', status: 'degraded', note: 'One validator behind' },
  { name: 'Crypto and key service', status: 'operational', note: '5 of 5 shards alive' },
  { name: 'IPFS storage', status: 'operational', note: 'Pin success 100%' },
  { name: 'Database', status: 'operational', note: 'Replication lag 0.2 s' },
];

export { formatDateTime, shortHash } from './format';
