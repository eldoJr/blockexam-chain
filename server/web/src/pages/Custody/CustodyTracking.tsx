import React, { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, Check, Clock, FileText, Lock, ShieldCheck, X } from 'lucide-react';
import { AppLayout } from '../../components/layout/AppLayout';
import { Panel, Badge, Button, Modal, StatCard, Seal } from '../../components/ui';
import { QueryState } from '../../components/ui/QueryState';
import { ApiError, api, type OpenedPaper, type Paper, type Verification } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useApi } from '../../lib/useApi';
import { countdown, formatDateTime, paperStatus, shortHash } from '../../data/format';
import { gsap, useGSAP, NO_MOTION_QUERY } from '../../lib/motion';
import { useNow } from '../../lib/useNow';

const Check2: React.FC<{ ok: boolean; label: string; detail?: string }> = ({ ok, label, detail }) => (
  <li className="flex items-start gap-s2 py-s2">
    <span aria-hidden className={`mt-0.5 w-4 h-4 shrink-0 inline-flex items-center justify-center ${ok ? 'bg-positive text-on-ink' : 'bg-negative text-on-ink'}`}>
      {ok ? <Check size={11} strokeWidth={3} /> : <X size={11} strokeWidth={3} />}
    </span>
    <span className="min-w-0">
      <span className="block text-sm text-ink">
        {label}
        <span className="sr-only">{ok ? ': passed' : ': failed'}</span>
      </span>
      {detail && <span className="block text-xs text-ink-3 font-mono break-all">{detail}</span>}
    </span>
  </li>
);

const Timeline: React.FC<{ paper: Paper }> = ({ paper }) => {
  const ref = useRef<HTMLOListElement>(null);
  const { data, error, refetch } = useApi(() => api.custody(paper.id), [paper.id, paper.status], { pollMs: 10_000 });

  // Redraw the rail and stagger the steps whenever another paper is selected.
  useGSAP(
    () => {
      if (!data) return;
      const mm = gsap.matchMedia();
      mm.add(NO_MOTION_QUERY, () => {
        gsap
          .timeline({ defaults: { ease: 'power3.out' } })
          .fromTo('[data-rail]', { scaleY: 0 }, { scaleY: 1, transformOrigin: 'top', duration: 0.5 })
          .from('[data-step]', { opacity: 0, y: 6, duration: 0.3, stagger: 0.05, clearProps: 'opacity,transform' }, 0.05);
      });
      return () => mm.revert();
    },
    { scope: ref, dependencies: [paper.id, Boolean(data)] }
  );

  return (
    <QueryState data={data} error={error} onRetry={refetch}>
      {(d) => (
        <ol ref={ref} className="relative mt-1">
          <span data-rail aria-hidden className="absolute left-[9px] top-2 bottom-2 w-px bg-line-strong" />
          {d.events.map((e) => {
            const pending = !e.verified;
            return (
              <li key={e.id} data-step className="relative grid grid-cols-[20px_1fr_auto] gap-x-4 pb-6 last:pb-0">
                <span
                  aria-hidden
                  className={`relative z-[1] mt-0.5 w-[19px] h-[19px] rounded-full inline-flex items-center justify-center border ${
                    pending ? 'bg-surface border-line-strong text-ink-3' : e.stage === 'Revoked' ? 'bg-negative border-negative text-on-ink' : 'bg-ink border-ink text-on-ink'
                  }`}
                >
                  {pending ? <Clock size={10} strokeWidth={2} /> : <Check size={11} strokeWidth={2.5} />}
                </span>
                <div className="min-w-0">
                  <h3 className={`text-sm font-semibold ${pending ? 'text-ink-2' : 'text-ink'}`}>{e.stage}</h3>
                  <p className="text-sm text-ink-2 mt-0.5">{e.detail}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-3">
                    <span>{e.actor}</span>
                    <span className="font-mono">{e.txHash ? `tx ${shortHash(e.txHash, 8, 4)} · block ${e.blockNumber}` : pending ? 'Scheduled' : 'Custody record'}</span>
                    {e.verified && (
                      <span className="inline-flex items-center gap-1 text-positive">
                        <ShieldCheck size={12} strokeWidth={1.75} /> Recorded
                      </span>
                    )}
                  </div>
                </div>
                <time dateTime={e.at} className="font-mono text-xs text-ink-3 whitespace-nowrap pt-0.5">
                  {formatDateTime(e.at)}
                </time>
              </li>
            );
          })}
        </ol>
      )}
    </QueryState>
  );
};

const Detail: React.FC<{ paper: Paper; onChanged: () => void }> = ({ paper, onChanged }) => {
  const now = useNow();
  const { can } = useAuth();
  const [verifying, setVerifying] = useState(false);
  const [verification, setVerification] = useState<Verification | null>(null);
  const [opening, setOpening] = useState(false);
  const [opened, setOpened] = useState<OpenedPaper | null>(null);
  const [openError, setOpenError] = useState<string | null>(null);
  const canOpen = can('registrar', 'examiner', 'invigilator');
  const msLeft = new Date(paper.unlockAt).getTime() - now;

  const verify = async () => {
    setVerifying(true);
    try {
      setVerification(await api.verifyPaper(paper.id));
    } finally {
      setVerifying(false);
    }
  };

  const open = async () => {
    setOpening(true);
    setOpenError(null);
    try {
      setOpened(await api.openPaper(paper.id));
      onChanged();
    } catch (err) {
      setOpenError(err instanceof ApiError && err.status === 423 ? `Refused by the time-lock. ${paper.code} opens ${formatDateTime(paper.unlockAt)}. This attempt was logged and raised an alert.` : err instanceof Error ? err.message : 'Could not open the paper');
    } finally {
      setOpening(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-s3 pb-s3 mb-s3 border-b border-line">
        <div className="flex items-center gap-s4 text-sm">
          {paper.status === 'sealed' ? (
            <span className="inline-flex items-center gap-s2 text-ink">
              <Lock size={14} strokeWidth={1.75} /> Opens in <span className="font-mono tabular-nums">{countdown(msLeft)}</span>
            </span>
          ) : (
            <span className="text-ink-2">Opened {formatDateTime(paper.unlockAt)}</span>
          )}
          {paper.contentHash && <Seal hash={paper.contentHash} sealed={paper.status === 'sealed'} />}
        </div>
        <div className="flex items-center gap-s2">
          <Button variant="secondary" size="sm" icon={<ShieldCheck size={14} strokeWidth={1.75} />} loading={verifying} onClick={verify} disabled={!paper.chainTx}>
            Verify integrity
          </Button>
          {canOpen && paper.status !== 'revoked' && paper.status !== 'failed' && (
            <Button variant="primary" size="sm" icon={<FileText size={14} strokeWidth={1.75} />} loading={opening} onClick={open}>
              Open paper
            </Button>
          )}
        </div>
      </div>

      {openError && (
        <div role="alert" className="mb-s3 flex items-start gap-s2 px-s3 py-s2 bg-negative-soft text-negative text-sm border-l-4 border-negative">
          <AlertCircle size={16} strokeWidth={1.75} className="mt-0.5 shrink-0" />
          {openError}
        </div>
      )}

      {verification && (
        <div className="mb-s4 border border-line bg-canvas px-s3">
          <ul className="divide-y divide-line">
            <Check2 ok={verification.hashMatches} label="Stored ciphertext matches the hash on chain" detail={verification.storedHash ?? undefined} />
            <Check2 ok={verification.unlockMatches} label="Opening time on chain matches the paper" detail={verification.onChain?.unlockAt} />
            <Check2
              ok={verification.shards.available >= verification.shards.threshold || paper.status === 'revoked'}
              label={paper.status === 'revoked' ? 'Key shards destroyed after revocation' : `${verification.shards.available} of ${verification.shards.total} key shards held (${verification.shards.threshold} needed)`}
            />
            <Check2 ok label={verification.unlocked ? 'Time-lock is open' : 'Time-lock is closed'} detail={`${verification.onChain?.accessCount ?? 0} opens recorded on chain`} />
          </ul>
        </div>
      )}

      <Modal isOpen={Boolean(opened)} onClose={() => setOpened(null)} title={opened ? `${opened.paper.code} · ${opened.paper.subject}` : ''} size="lg">
        {opened && (
          <div>
            <p className="text-xs text-ink-3 mb-s3">
              Recorded on chain in block {opened.access.blockNumber} · open #{opened.access.accessCount} ·{' '}
              {opened.questions[0]?.answer !== undefined ? 'answer key included for your role' : 'answer key withheld for your role'}
            </p>
            <ol className="max-h-[60vh] overflow-y-auto divide-y divide-line border-y border-line">
              {opened.questions.map((q) => (
                <li key={q.number} className="py-s3">
                  <div className="flex items-baseline justify-between gap-s3">
                    <p className="text-sm text-ink">
                      <span className="font-semibold mr-s2">{q.number}.</span>
                      {q.stem}
                    </p>
                    <span className="text-xs text-ink-3 shrink-0">
                      {q.topic} · {q.marks} mark{q.marks > 1 ? 's' : ''}
                    </span>
                  </div>
                  <ol className="mt-s2 grid grid-cols-1 sm:grid-cols-2 gap-x-s4 gap-y-s1 pl-s4">
                    {q.options.map((o, i) => (
                      <li key={i} className={`text-sm ${q.answer === i ? 'text-positive font-semibold' : 'text-ink-2'}`}>
                        {String.fromCharCode(65 + i)}. {o}
                        {q.answer === i && <span className="sr-only"> (correct answer)</span>}
                      </li>
                    ))}
                  </ol>
                </li>
              ))}
            </ol>
          </div>
        )}
      </Modal>
    </>
  );
};

export const CustodyTracking: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const { data, error, refetch } = useApi(() => api.papers(), [], { pollMs: 10_000 });
  const papers = (data?.items ?? []).filter((p) => p.status !== 'sealing');
  const selected = papers.find((p) => p.code === params.get('paper')) ?? papers[0];
  const select = (p: Paper) => setParams({ paper: p.code }, { replace: true });

  return (
    <AppLayout title="Custody" description="Every hand a paper passes through, from generation to release, recorded and verifiable">
      <QueryState data={data} error={error} onRetry={refetch}>
        {() => (
          <div className="grid grid-cols-12 gap-4">
            <div className="col-span-12 grid grid-cols-2 xl:grid-cols-4 gap-4">
              <StatCard label="Papers tracked" value={papers.length} />
              <StatCard label="Sealed" value={papers.filter((p) => p.status === 'sealed').length} hint="Unreadable until the time-lock opens" />
              <StatCard label="Released" value={papers.filter((p) => p.status === 'released' || p.status === 'archived').length} hint="Opened by the contract" />
              <StatCard label="Revoked" value={papers.filter((p) => p.status === 'revoked').length} tone={papers.some((p) => p.status === 'revoked') ? 'caution' : 'default'} hint="Keys destroyed" />
            </div>

            <Panel title="Papers" className="col-span-12 xl:col-span-4" bodyClassName="py-s2">
              {papers.length === 0 ? (
                <p className="px-s4 py-s4 text-sm text-ink-3">No papers yet</p>
              ) : (
                <ul>
                  {papers.map((p) => {
                    const active = p.id === selected?.id;
                    return (
                      <li key={p.id}>
                        <button
                          type="button"
                          onClick={() => select(p)}
                          aria-pressed={active}
                          className={`w-full text-left px-s4 py-s2 transition-colors duration-150 ${active ? 'bg-raised shadow-[inset_4px_0_0_var(--accent)]' : 'hover:bg-canvas'}`}
                        >
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-sm font-semibold text-ink">{p.code}</span>
                            <Badge tone={paperStatus[p.status].tone}>{paperStatus[p.status].label}</Badge>
                          </div>
                          <div className="mt-0.5 flex items-center justify-between gap-4">
                            <span className="text-xs text-ink-2">{p.subject}</span>
                            {p.contentHash && <Seal hash={p.contentHash} sealed={p.status === 'sealed'} />}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>

            {selected && (
              <Panel title={`${selected.code} · chain of custody`} description={`${selected.subject} · ${selected.questions} questions · created by ${selected.createdBy}`} className="col-span-12 xl:col-span-8">
                <Detail key={selected.id} paper={selected} onChanged={refetch} />
                <Timeline paper={selected} />
              </Panel>
            )}
          </div>
        )}
      </QueryState>
    </AppLayout>
  );
};

export default CustodyTracking;
