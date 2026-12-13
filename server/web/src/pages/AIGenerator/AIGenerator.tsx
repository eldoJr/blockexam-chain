import React, { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Check, Copy } from 'lucide-react';
import { AppLayout } from '../../components/layout/AppLayout';
import { Panel, Button, Badge, StatCard, DataTable, Seal } from '../../components/ui';
import type { Column } from '../../components/ui';
import { SealedSheet } from '../../components/visual/SealedSheet';
import { papers as seedPapers } from '../../data/mock';
import type { Paper } from '../../data/mock';
import { formatDateTime, paperStatus } from '../../data/format';

const SUBJECTS = ['Calculus I', 'Quantum Mechanics', 'Data Structures', 'Organic Chemistry', 'Technical Writing', 'Molecular Biology'];
const STAGES = [
  { label: 'Generate questions', detail: 'Question model, no human input' },
  { label: 'Encrypt', detail: 'AES-256-GCM, key split into 5 shards' },
  { label: 'Hash', detail: 'SHA-256 of the encrypted paper' },
  { label: 'Anchor on chain', detail: 'Hash written to Polygon' },
  { label: 'Deploy time-lock', detail: 'Contract opens the paper at exam time' },
];

async function sha256Hex(input: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return '0x' + Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const EASE = [0.22, 1, 0.36, 1] as const;

export const AIGenerator: React.FC = () => {
  const reduce = useReducedMotion();
  const [list, setList] = useState<Paper[]>(seedPapers);
  const [subject, setSubject] = useState(SUBJECTS[0]);
  const [code, setCode] = useState('');
  const [questions, setQuestions] = useState(40);
  const [difficulty, setDifficulty] = useState<Paper['difficulty']>('Medium');
  const [unlockAt, setUnlockAt] = useState('2026-12-28T08:00');
  const [stage, setStage] = useState(-1); // -1 idle, STAGES.length done
  const [result, setResult] = useState<Paper | null>(null);
  const [copied, setCopied] = useState(false);
  const running = stage >= 0 && stage < STAGES.length;

  const generate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (running || !code.trim()) return;
    setResult(null);
    const seed = `${code}|${subject}|${questions}|${difficulty}|${unlockAt}|${crypto.getRandomValues(new Uint32Array(4)).join('-')}`;
    let hash = '';
    for (let i = 0; i < STAGES.length; i++) {
      setStage(i);
      if (i === 2) hash = await sha256Hex(seed);
      await sleep(i === 0 ? 1100 : 600);
    }
    const paper: Paper = {
      id: `p${Date.now()}`,
      code: code.trim().toUpperCase(),
      subject,
      questions,
      difficulty,
      status: 'locked',
      hash,
      contract: '0x' + hash.slice(2, 6) + '…' + hash.slice(-4),
      unlockAt: new Date(unlockAt + 'Z').toISOString(),
      createdAt: new Date().toISOString(),
    };
    setStage(STAGES.length);
    setResult(paper);
    setList((l) => [paper, ...l]);
    setCode('');
  };

  const copyHash = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(result.hash);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const columns: Column<Paper>[] = [
    { key: 'code', header: 'Paper', render: (p) => <span className="font-medium text-ink">{p.code}</span> },
    { key: 'subject', header: 'Subject', render: (p) => p.subject },
    { key: 'q', header: 'Questions', align: 'right', render: (p) => p.questions },
    { key: 'd', header: 'Difficulty', render: (p) => p.difficulty },
    { key: 'seal', header: 'Seal', render: (p) => <Seal hash={p.hash} sealed={p.status === 'locked' || p.status === 'draft'} /> },
    { key: 'unlock', header: 'Opens', render: (p) => formatDateTime(p.unlockAt) },
    { key: 's', header: 'Status', align: 'right', render: (p) => <Badge tone={paperStatus[p.status].tone}>{paperStatus[p.status].label}</Badge> },
  ];

  const sealedCount = list.filter((p) => p.status === 'locked').length;

  return (
    <AppLayout title="Paper generation" description="Questions are generated, encrypted and anchored on chain before anyone can read them">
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 grid grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard label="Papers this term" value={list.length} hint="Across 6 subjects" />
          <StatCard label="Sealed" value={sealedCount} hint="Waiting for exam time" />
          <StatCard label="Average generation" value={4.2} decimals={1} suffix=" s" hint="Last 30 papers" />
          <StatCard label="Human access events" value={0} tone="positive" hint="Since launch" />
        </div>

        <Panel title="New paper" description="The paper cannot be opened before the time you set" className="col-span-12 xl:col-span-5">
          <form onSubmit={generate} className="grid grid-cols-2 gap-x-4 gap-y-4">
            <div>
              <label htmlFor="code" className="label">Exam code</label>
              <input id="code" className="field font-mono" placeholder="MATH-201" value={code} onChange={(e) => setCode(e.target.value)} required disabled={running} autoComplete="off" spellCheck={false} />
            </div>
            <div>
              <label htmlFor="subject" className="label">Subject</label>
              <select id="subject" className="field" value={subject} onChange={(e) => setSubject(e.target.value)} disabled={running}>
                {SUBJECTS.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="questions" className="label">Questions</label>
              <input id="questions" type="number" min={10} max={100} className="field tabular-nums" value={questions} onChange={(e) => setQuestions(Number(e.target.value))} disabled={running} />
            </div>
            <div>
              <label htmlFor="difficulty" className="label">Difficulty</label>
              <select id="difficulty" className="field" value={difficulty} onChange={(e) => setDifficulty(e.target.value as Paper['difficulty'])} disabled={running}>
                <option>Easy</option>
                <option>Medium</option>
                <option>Hard</option>
              </select>
            </div>
            <div className="col-span-2">
              <label htmlFor="unlock" className="label">Opens at (UTC)</label>
              <input id="unlock" type="datetime-local" className="field" value={unlockAt} onChange={(e) => setUnlockAt(e.target.value)} required disabled={running} />
            </div>
            <div className="col-span-2 flex items-center justify-end gap-2 pt-2 border-t border-line mt-1">
              <span className="mr-auto pt-2 text-xs text-ink-3">Signed by A. Ngwenya, Exam registrar</span>
              <Button type="submit" variant="primary" loading={running} className="mt-2">
                {running ? 'Generating' : 'Generate and seal'}
              </Button>
            </div>
          </form>
        </Panel>

        <Panel title="Sealing pipeline" description="Each step is recorded in the audit log" className="col-span-12 xl:col-span-7">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_220px] gap-6">
            <ol className="relative" aria-live="polite">
              {STAGES.map((s, i) => {
                const done = stage > i;
                const active = stage === i;
                return (
                  <li key={s.label} className="relative flex gap-3 pb-4 last:pb-0">
                    {i < STAGES.length - 1 && <span aria-hidden className={`absolute left-[9px] top-6 bottom-0 w-px ${done ? 'bg-ink/40' : 'bg-line-strong'}`} />}
                    <span
                      aria-hidden
                      className={`relative z-[1] mt-0.5 w-[19px] h-[19px] shrink-0 rounded-full inline-flex items-center justify-center border transition-colors duration-200 ${
                        done ? 'bg-ink border-ink text-white' : active ? 'bg-surface border-accent' : 'bg-surface border-line-strong'
                      }`}
                    >
                      {done ? <Check size={11} strokeWidth={2.5} /> : active ? <span className="w-3 h-3 rounded-full border-[1.5px] border-accent border-t-transparent motion-safe:animate-spin" /> : null}
                    </span>
                    <div>
                      <div className={`text-sm ${done || active ? 'text-ink' : 'text-ink-2'}`}>
                        {s.label}
                        {active && <span className="sr-only"> in progress</span>}
                        {done && <span className="sr-only"> done</span>}
                      </div>
                      <div className="text-xs text-ink-3">{s.detail}</div>
                    </div>
                  </li>
                );
              })}
            </ol>

            <div className="min-h-[220px] flex flex-col justify-center">
              <AnimatePresence mode="wait" initial={false}>
                {result ? (
                  <motion.div
                    key={result.id}
                    initial={reduce ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.35, ease: EASE }}
                  >
                    <SealedSheet code={result.code} subject={result.subject} questions={result.questions} hash={result.hash} />
                    <div className="mt-4 text-xs text-ink-2">Opens {formatDateTime(result.unlockAt)}</div>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <code className="font-mono text-xs text-ink-3 truncate" title={result.hash}>
                        {result.hash.slice(0, 22)}…
                      </code>
                      <button type="button" onClick={copyHash} className="shrink-0 inline-flex items-center gap-1 text-xs text-accent hover:text-accent-hover transition-colors">
                        {copied ? <Check size={12} /> : <Copy size={12} />} {copied ? 'Copied' : 'Copy hash'}
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div key="empty" initial={false} exit={{ opacity: 0 }} className="h-full rounded-lg border border-dashed border-line-strong flex items-center justify-center p-6 text-center text-xs text-ink-3">
                    {running ? 'Sealing in progress' : 'The sealed paper appears here once all five steps are done'}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </Panel>

        <Panel title="Papers" description={`${list.length} papers, newest first`} className="col-span-12" bodyClassName="pb-1">
          <DataTable caption="Generated question papers" columns={columns} rows={list} rowKey={(p) => p.id} />
        </Panel>
      </div>
    </AppLayout>
  );
};

export default AIGenerator;
