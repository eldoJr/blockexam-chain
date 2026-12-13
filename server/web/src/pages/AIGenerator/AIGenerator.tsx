import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { AlertCircle, Check, Copy, X } from 'lucide-react';
import { AppLayout } from '../../components/layout/AppLayout';
import { Panel, Button, Badge, StatCard, DataTable, Seal } from '../../components/ui';
import type { Column } from '../../components/ui';
import { SealedSheet } from '../../components/visual/SealedSheet';
import { ApiError, api, type Difficulty, type Paper, type PipelineEvent, type Stage } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useApi } from '../../lib/useApi';
import { formatDateTime, paperStatus } from '../../data/format';

const SUBJECTS = ['Calculus I', 'Quantum Mechanics', 'Data Structures', 'Organic Chemistry', 'Technical Writing', 'Molecular Biology'];
const STAGES: { id: Stage; label: string; detail: string }[] = [
  { id: 'generate', label: 'Generate questions', detail: 'Question model, no human sees them' },
  { id: 'encrypt', label: 'Encrypt', detail: 'AES-256-GCM, key split 3 of 5 across custodians' },
  { id: 'hash', label: 'Hash', detail: 'SHA-256 of the exact stored ciphertext' },
  { id: 'anchor', label: 'Anchor on chain', detail: 'Hash and opening time written to ExamRegistry' },
  { id: 'timelock', label: 'Arm time-lock', detail: 'Registry read back; the opening time cannot move earlier' },
];
const EASE = [0.22, 1, 0.36, 1] as const;
/** Sealing takes milliseconds; space the real events out so each step can be read. */
const STEP_MS = 450;

type Run = { paper: Paper; done: Set<Stage>; active: Stage | null; details: Partial<Record<Stage, string>>; result?: { contentHash: string; txHash: string; blockNumber: number }; error?: string };

const toLocalInput = (d: Date) => d.toISOString().slice(0, 16);

export const AIGenerator: React.FC = () => {
  const reduce = useReducedMotion();
  const { can } = useAuth();
  const canCreate = can('registrar', 'admin');
  const { data, refetch } = useApi(() => api.papers(), [], { pollMs: 10_000 });
  const { data: meta } = useApi(() => api.meta(), []);
  const list = data?.items ?? [];

  const [subject, setSubject] = useState(SUBJECTS[0]!);
  const [code, setCode] = useState('');
  const [questions, setQuestions] = useState(30);
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [unlockAt, setUnlockAt] = useState(() => toLocalInput(new Date(Date.now() + 10 * 60_000)));
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [run, setRun] = useState<Run | null>(null);
  const [copied, setCopied] = useState(false);
  const queue = useRef<PipelineEvent[]>([]);
  const stopStream = useRef<() => void>(() => undefined);

  const running = Boolean(run && !run.result && !run.error);

  // Drain queued pipeline events at a readable pace.
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      const ev = queue.current.shift();
      if (!ev) return;
      setRun((r) => {
        if (!r) return r;
        if (ev.type === 'stage') {
          const done = new Set(r.done);
          if (ev.status === 'done') done.add(ev.stage);
          return { ...r, done, active: ev.status === 'active' ? ev.stage : r.active, details: ev.detail ? { ...r.details, [ev.stage]: ev.detail } : r.details };
        }
        if (ev.type === 'sealed') return { ...r, active: null, done: new Set(STAGES.map((s) => s.id)), result: ev };
        return { ...r, active: null, error: `${ev.stage}: ${ev.error}` };
      });
    }, STEP_MS);
    return () => clearInterval(t);
  }, [running]);

  useEffect(() => {
    if (run?.result || run?.error) void refetch();
  }, [run?.result, run?.error, refetch]);

  useEffect(() => () => stopStream.current(), []);

  const generate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (running || submitting) return;
    setFormError(null);
    setSubmitting(true);
    try {
      const res = await api.createPaper({ code: code.trim(), subject, questions, difficulty, unlockAt: new Date(`${unlockAt}:00Z`).toISOString() });
      queue.current = [];
      setRun({ paper: res.paper, done: new Set(), active: 'generate', details: {} });
      stopStream.current();
      stopStream.current = api.watchPaper(res.paper.id, (ev) => queue.current.push(ev));
      setCode('');
      void refetch();
    } catch (err) {
      if (err instanceof ApiError && Array.isArray(err.details)) {
        setFormError((err.details as { path: string; message: string }[]).map((d) => `${d.path}: ${d.message}`).join('. '));
      } else setFormError(err instanceof Error ? err.message : 'Could not create the paper');
    } finally {
      setSubmitting(false);
    }
  };

  const copyHash = async () => {
    if (!run?.result) return;
    await navigator.clipboard.writeText(run.result.contentHash);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const columns: Column<Paper>[] = [
    { key: 'code', header: 'Paper', render: (p) => <span className="font-semibold text-ink">{p.code}</span> },
    { key: 'subject', header: 'Subject', render: (p) => p.subject },
    { key: 'q', header: 'Questions', align: 'right', render: (p) => p.questions },
    { key: 'd', header: 'Difficulty', render: (p) => p.difficulty },
    { key: 'seal', header: 'Seal', render: (p) => (p.contentHash ? <Seal hash={p.contentHash} sealed={p.status === 'sealed'} /> : <span className="text-ink-3">—</span>) },
    { key: 'block', header: 'Block', align: 'right', render: (p) => <span className="font-mono text-xs">{p.chainBlock ?? '—'}</span> },
    { key: 'unlock', header: 'Opens', render: (p) => formatDateTime(p.unlockAt) },
    { key: 's', header: 'Status', align: 'right', render: (p) => <Badge tone={paperStatus[p.status].tone}>{paperStatus[p.status].label}</Badge> },
  ];

  const count = (s: Paper['status']) => list.filter((p) => p.status === s).length;
  const providerLabel = meta ? (meta.ai.provider === 'openai' ? `AI model ${meta.ai.model}` : `Offline generator (${meta.ai.model})`) : '…';

  return (
    <AppLayout title="Paper generation" description="Questions are generated, encrypted and anchored on chain before anyone can read them">
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 grid grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard label="Papers" value={list.length} hint={`${new Set(list.map((p) => p.subject)).size} subjects`} />
          <StatCard label="Sealed" value={count('sealed')} hint="Waiting for exam time" />
          <StatCard label="Released or archived" value={count('released') + count('archived')} hint="Opened by the time-lock" />
          <StatCard label="Failed or revoked" value={count('failed') + count('revoked')} tone={count('failed') ? 'caution' : 'default'} hint="No key material kept" />
        </div>

        {canCreate ? (
          <Panel title="New paper" description={`Generator: ${providerLabel}`} className="col-span-12 xl:col-span-5">
            <form onSubmit={generate} className="grid grid-cols-2 gap-x-4 gap-y-4">
              {formError && (
                <div role="alert" className="col-span-2 flex items-start gap-s2 px-s3 py-s2 bg-negative-soft text-negative text-sm border-l-4 border-negative">
                  <AlertCircle size={16} strokeWidth={1.75} className="mt-0.5 shrink-0" />
                  {formError}
                </div>
              )}
              <div>
                <label htmlFor="code" className="label">Exam code</label>
                <input id="code" className="field font-mono uppercase" placeholder="MATH-201" value={code} onChange={(e) => setCode(e.target.value)} required pattern="[A-Za-z]{2,8}-\d{2,4}[A-Za-z]?" title="Letters, a dash, then digits, for example MATH-201" disabled={running} autoComplete="off" spellCheck={false} />
              </div>
              <div>
                <label htmlFor="subject" className="label">Subject</label>
                <select id="subject" className="field" value={subject} onChange={(e) => setSubject(e.target.value)} disabled={running}>
                  {(meta?.subjects ?? SUBJECTS).map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="questions" className="label">Questions</label>
                <input id="questions" type="number" min={5} max={100} className="field tabular-nums" value={questions} onChange={(e) => setQuestions(Number(e.target.value))} disabled={running} />
              </div>
              <div>
                <label htmlFor="difficulty" className="label">Difficulty</label>
                <select id="difficulty" className="field" value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)} disabled={running}>
                  <option>Easy</option>
                  <option>Medium</option>
                  <option>Hard</option>
                </select>
              </div>
              <div className="col-span-2">
                <label htmlFor="unlock" className="label">Opens at (UTC)</label>
                <input id="unlock" type="datetime-local" className="field" value={unlockAt} onChange={(e) => setUnlockAt(e.target.value)} required disabled={running} />
              </div>
              <div className="col-span-2 flex items-center justify-end gap-2 pt-4 border-t border-line mt-1">
                <span className="mr-auto text-xs text-ink-3">Recorded in the audit log under your name</span>
                <Button type="submit" variant="primary" loading={running || submitting}>
                  {running ? 'Sealing' : 'Generate and seal'}
                </Button>
              </div>
            </form>
          </Panel>
        ) : (
          <Panel title="New paper" className="col-span-12 xl:col-span-5">
            <p className="text-sm text-ink-2">Only exam registrars and administrators can generate papers. You can follow every paper's progress below and in Custody.</p>
          </Panel>
        )}

        <Panel title="Sealing pipeline" description={run ? `${run.paper.code} · live from the API` : 'Each step is written to the custody record and audit log'} className="col-span-12 xl:col-span-7">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_240px] gap-6">
            <ol className="relative min-w-0" aria-live="polite">
              {STAGES.map((s, i) => {
                const done = Boolean(run?.done.has(s.id));
                const active = run?.active === s.id && !done;
                const failed = Boolean(run?.error && run.error.startsWith(s.id));
                return (
                  <li key={s.id} className="relative flex gap-3 pb-4 last:pb-0">
                    {i < STAGES.length - 1 && <span aria-hidden className={`absolute left-[9px] top-6 bottom-0 w-px ${done ? 'bg-ink/40' : 'bg-line-strong'}`} />}
                    <span
                      aria-hidden
                      className={`relative z-[1] mt-0.5 w-[19px] h-[19px] shrink-0 rounded-full inline-flex items-center justify-center border transition-colors duration-200 ${
                        failed ? 'bg-negative border-negative text-on-ink' : done ? 'bg-ink border-ink text-on-ink' : active ? 'bg-surface border-ink' : 'bg-surface border-line-strong'
                      }`}
                    >
                      {failed ? <X size={11} strokeWidth={2.5} /> : done ? <Check size={11} strokeWidth={2.5} /> : active ? <span className="w-3 h-3 rounded-full border-[1.5px] border-ink border-t-transparent motion-safe:animate-spin" /> : null}
                    </span>
                    <div className="min-w-0">
                      <div className={`text-sm ${done || active ? 'text-ink' : 'text-ink-2'}`}>
                        {s.label}
                        {active && <span className="sr-only"> in progress</span>}
                        {done && <span className="sr-only"> done</span>}
                      </div>
                      <div className="text-xs text-ink-3 truncate">{(done && run?.details[s.id]) || s.detail}</div>
                    </div>
                  </li>
                );
              })}
            </ol>

            <div className="min-w-0 min-h-[220px] flex flex-col justify-center">
              <AnimatePresence mode="wait" initial={false}>
                {run?.result ? (
                  <motion.div key={run.paper.id} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35, ease: EASE }}>
                    <SealedSheet code={run.paper.code} subject={run.paper.subject} questions={run.paper.questions} hash={run.result.contentHash} />
                    <div className="mt-4 text-xs text-ink-2">
                      Opens {formatDateTime(run.paper.unlockAt)} · block {run.result.blockNumber}
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <code className="font-mono text-xs text-ink-3 truncate" title={run.result.contentHash}>
                        {run.result.contentHash.slice(0, 22)}…
                      </code>
                      <button type="button" onClick={copyHash} className="shrink-0 inline-flex items-center gap-1 text-xs link">
                        {copied ? <Check size={12} /> : <Copy size={12} />} {copied ? 'Copied' : 'Copy hash'}
                      </button>
                    </div>
                  </motion.div>
                ) : run?.error ? (
                  <motion.div key="error" initial={false} className="border border-negative/40 bg-negative-soft p-s3 text-sm text-negative">
                    Sealing failed at {run.error}. No key material was kept.
                  </motion.div>
                ) : (
                  <motion.div key="empty" initial={false} exit={{ opacity: 0 }} className="h-full border border-dashed border-line-strong flex items-center justify-center p-6 text-center text-xs text-ink-3">
                    {running ? 'Sealing in progress' : 'The sealed paper appears here once all five steps are done'}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </Panel>

        <Panel title="Papers" description={`${list.length} papers, newest first`} className="col-span-12" bodyClassName="pb-1">
          <DataTable caption="Generated question papers" columns={columns} rows={list} rowKey={(p) => p.id} empty="No papers yet" />
        </Panel>
      </div>
    </AppLayout>
  );
};

export default AIGenerator;
