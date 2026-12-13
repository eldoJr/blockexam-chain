/**
 * Demo data, created through the real services (no fake rows):
 *   npm run seed            add users and papers if the database is empty
 *   npm run seed -- --reset delete the database file first
 *
 * One paper opens 3 minutes after seeding so the time-lock release can be shown live.
 */
import { existsSync, rmSync } from 'node:fs';
import { createServices } from './app.ts';
import { loadConfig } from './config.ts';
import { one } from './db/index.ts';
import type { Subject } from './ai/types.ts';
import type { AuthUser, Role } from './services/auth.ts';

const cfg = loadConfig();
if (cfg.isProd) {
  console.error('Refusing to seed a production database.');
  process.exit(1);
}

if (process.argv.includes('--reset') && cfg.databasePath !== ':memory:') {
  for (const suffix of ['', '-wal', '-shm']) if (existsSync(cfg.databasePath + suffix)) rmSync(cfg.databasePath + suffix);
  console.log(`Removed ${cfg.databasePath}`);
}

const s = await createServices(cfg);
if (one(s.db, 'SELECT 1 FROM users LIMIT 1')) {
  console.log('Database already has data. Use `npm run seed -- --reset` to start over.');
  process.exit(0);
}

const password = process.env.SEED_PASSWORD ?? 'BlockExam-2026';
const people: { email: string; name: string; role: Role }[] = [
  { email: 'admin@blockexam.dev', name: 'T. Mokoena', role: 'admin' },
  { email: 'registrar@blockexam.dev', name: 'A. Ngwenya', role: 'registrar' },
  { email: 'examiner@blockexam.dev', name: 'S. Dube', role: 'examiner' },
  { email: 'invigilator@blockexam.dev', name: 'L. Khumalo', role: 'invigilator' },
  { email: 'auditor@blockexam.dev', name: 'R. Moyo', role: 'auditor' },
];
const users = {} as Record<Role, AuthUser>;
for (const p of people) {
  const id = await s.auth.createUser({ ...p, password });
  users[p.role] = { id, email: p.email, name: p.name, role: p.role, sessionId: 'seed' };
}

const at = (ms: number) => new Date(Date.now() + ms).toISOString();
const MIN = 60_000;
const DAY = 86_400_000;
const papers: { code: string; subject: Subject; questions: number; difficulty: 'Easy' | 'Medium' | 'Hard'; unlockAt: string; durationMinutes: number }[] = [
  { code: 'CS-205', subject: 'Data Structures', questions: 30, difficulty: 'Medium', unlockAt: at(3 * MIN), durationMinutes: 180 },
  { code: 'CHEM-110', subject: 'Organic Chemistry', questions: 25, difficulty: 'Medium', unlockAt: at(65_000), durationMinutes: 15 },
  { code: 'MATH-101', subject: 'Calculus I', questions: 40, difficulty: 'Medium', unlockAt: at(5 * DAY), durationMinutes: 180 },
  { code: 'PHY-301', subject: 'Quantum Mechanics', questions: 30, difficulty: 'Hard', unlockAt: at(7 * DAY), durationMinutes: 180 },
  { code: 'BIO-204', subject: 'Molecular Biology', questions: 45, difficulty: 'Hard', unlockAt: at(9 * DAY), durationMinutes: 180 },
  { code: 'ENG-102', subject: 'Technical Writing', questions: 20, difficulty: 'Easy', unlockAt: at(12 * DAY), durationMinutes: 120 },
];

for (const p of papers) {
  s.papers.create(p, users.registrar);
  await Promise.allSettled([...s.papers.pending]);
  const row = s.papers.get(p.code);
  if (row.status !== 'sealed') throw new Error(`Sealing ${p.code} failed: ${row.failure}`);
  console.log(`Sealed ${p.code.padEnd(9)} block ${String(row.chain_block).padEnd(3)} opens ${p.unlockAt}`);
}

// Real security events: an early-access attempt refused by the time-lock, and failed sign-ins.
await s.papers.open('PHY-301', users.examiner, '10.0.4.17').catch((e: Error) => console.log(`Blocked early access to PHY-301: ${e.message}`));
for (let i = 0; i < 2; i++) await s.auth.login('examiner@blockexam.dev', 'wrong-password', '10.0.4.17').catch(() => {});
s.alerts.raise({ severity: 'low', title: 'Seed data created', detail: 'Demo users and papers were created by the seed script.', source: 'System' });

await s.audit.anchor();
console.log(`\nAudit log: ${s.audit.verify().checked} entries, anchored on ${s.chain.info().network}`);
console.log(`\nSign in at http://localhost:5173 with any of these (password: ${password}):`);
for (const p of people) console.log(`  ${p.role.padEnd(12)} ${p.email}`);
if (cfg.demoMode) console.log('\nDEMO_MODE is on: the one-time code is shown on the verification screen.');
s.db.close();
