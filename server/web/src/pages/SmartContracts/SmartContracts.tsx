import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Copy, Check, ExternalLink } from 'lucide-react';
import { AppLayout } from '../../components/layout/AppLayout';
import { Panel, Button, Badge, StatCard, DataTable, Modal, Tabs, Seal } from '../../components/ui';
import type { Column, Tone } from '../../components/ui';
import { QueryState } from '../../components/ui/QueryState';
import { api, type Contracts, type TimeLock } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useApi } from '../../lib/useApi';
import { countdown, formatDateTime, relative, shortHash } from '../../data/format';
import { useNow } from '../../lib/useNow';

type Filter = 'all' | TimeLock['status'];
const status: Record<TimeLock['status'], { label: string; tone: Tone }> = {
  locked: { label: 'Locked', tone: 'strong' },
  open: { label: 'Open', tone: 'positive' },
  revoked: { label: 'Revoked', tone: 'negative' },
};
const EASE = [0.22, 1, 0.36, 1] as const;

const Row: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="flex items-start justify-between gap-6 py-2 text-sm">
    <dt className="text-ink-2 shrink-0">{label}</dt>
    <dd className="text-ink text-right min-w-0 break-all">{children}</dd>
  </div>
);

const CopyButton: React.FC<{ value: string; label: string }> = ({ value, label }) => {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      aria-label={label}
      className="shrink-0 w-6 h-6 inline-flex items-center justify-center text-ink-3 hover:text-ink hover:bg-raised transition-colors"
    >
      {copied ? <Check size={12} /> : <Copy size={12} />}
    </button>
  );
};

const Content: React.FC<{ c: Contracts; refetch: () => void }> = ({ c, refetch }) => {
  const reduce = useReducedMotion();
  const now = useNow();
  const { can } = useAuth();
  const [filter, setFilter] = useState<Filter>('all');
  const [selectedId, setSelectedId] = useState<string | undefined>(c.timeLocks[0]?.paperId);
  const [revoking, setRevoking] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rows = useMemo(() => (filter === 'all' ? c.timeLocks : c.timeLocks.filter((t) => t.status === filter)), [c.timeLocks, filter]);
  const selected = c.timeLocks.find((t) => t.paperId === selectedId) ?? c.timeLocks[0];
  const count = (s: TimeLock['status']) => c.timeLocks.filter((t) => t.status === s).length;
  const r = c.registry;
  const txUrl = (tx: string) => (r.explorer ? `${r.explorer}/tx/${tx}` : undefined);

  const revoke = async () => {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      await api.revokePaper(selected.paperId, reason.trim());
      setRevoking(false);
      setReason('');
      refetch();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Revocation failed');
    } finally {
      setBusy(false);
    }
  };

  const columns: Column<TimeLock>[] = [
    { key: 'code', header: 'Paper', render: (t) => <span className="font-semibold text-ink">{t.code}</span> },
    { key: 'subject', header: 'Subject', render: (t) => t.subject },
    { key: 'unlock', header: 'Opens', render: (t) => formatDateTime(t.unlockAt) },
    { key: 'block', header: 'Block', align: 'right', render: (t) => <span className="font-mono text-xs">{t.blockNumber ?? '—'}</span> },
    { key: 'calls', header: 'Opens recorded', align: 'right', render: (t) => t.accessCount },
    { key: 'status', header: 'Status', align: 'right', render: (t) => <Badge tone={status[t.status].tone}>{status[t.status].label}</Badge> },
  ];

  return (
    <div className="grid grid-cols-12 gap-4">
      <div className="col-span-12 grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Time-locks" value={c.timeLocks.length} hint={r.network} />
        <StatCard label="Locked" value={count('locked')} hint="Cannot be opened yet" />
        <StatCard label="Open" value={count('open')} hint="Released by the contract" />
        <StatCard label="Opens recorded on chain" value={c.timeLocks.reduce((a, t) => a + t.accessCount, 0)} />
      </div>

      <Panel title="ExamRegistry" description={r.mode === 'evm' ? `Solidity contract on chain ${r.chainId}` : 'Same rules as the Solidity contract, on the built-in signed ledger'} className="col-span-12">
        <dl className="grid grid-cols-1 lg:grid-cols-4 gap-x-s5 gap-y-s2 text-sm">
          <div>
            <dt className="text-xs text-ink-3">Network</dt>
            <dd className="mt-s1 text-ink">{r.network}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs text-ink-3">Registry address</dt>
            <dd className="mt-s1 flex items-center gap-s1">
              <code className="font-mono text-xs text-ink truncate">{r.registryAddress}</code>
              <CopyButton value={r.registryAddress} label="Copy registry address" />
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs text-ink-3">Signer</dt>
            <dd className="mt-s1 font-mono text-xs text-ink truncate">{r.signer}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-3">Audit log anchor</dt>
            <dd className="mt-s1 text-ink">{r.auditAnchor ? `Entry ${r.auditAnchor.toSeq}, block ${r.auditAnchor.blockNumber}, ${relative(r.auditAnchor.at, now)}` : 'Not anchored yet'}</dd>
          </div>
        </dl>
      </Panel>

      <Panel
        title="Time-locks"
        className="col-span-12 xl:col-span-7"
        bodyClassName="pb-1"
        tabs={
          <Tabs
            label="Filter time-locks by status"
            value={filter}
            onChange={setFilter}
            tabs={[
              { id: 'all', label: 'All', count: c.timeLocks.length },
              { id: 'locked', label: 'Locked', count: count('locked') },
              { id: 'open', label: 'Open', count: count('open') },
              { id: 'revoked', label: 'Revoked', count: count('revoked') },
            ]}
          />
        }
      >
        <DataTable caption="Paper time-locks" columns={columns} rows={rows} rowKey={(t) => t.paperId} selectedKey={selected?.paperId} onRowClick={(t) => setSelectedId(t.paperId)} empty="No time-locks in this view" />
      </Panel>

      <Panel title="Time-lock" className="col-span-12 xl:col-span-5" action={selected ? <Badge tone={status[selected.status].tone} dot>{status[selected.status].label}</Badge> : undefined}>
        {selected ? (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={selected.paperId} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0 }} transition={{ duration: 0.22, ease: EASE }}>
              <h3 className="text-lg font-semibold text-ink">
                {selected.code} <span className="font-normal text-ink-3">· {selected.subject}</span>
              </h3>
              <div className="mt-1 flex items-center gap-2">
                <code className="font-mono text-xs text-ink-3 truncate" title={selected.chainPaperId ?? ''}>
                  id {selected.chainPaperId ? shortHash(selected.chainPaperId, 10, 8) : '—'}
                </code>
              </div>

              {selected.status !== 'revoked' && (
                <div className="mt-4 bg-canvas border border-line px-4 py-3 flex items-end justify-between gap-4">
                  <div>
                    <div className="text-xs text-ink-3">{selected.status === 'locked' ? 'Opens in' : 'Opened'}</div>
                    <div className="mt-0.5 font-mono text-xl tabular-nums text-ink">
                      {selected.status === 'locked' ? countdown(new Date(selected.unlockAt).getTime() - now) : relative(selected.unlockAt, now)}
                    </div>
                  </div>
                  {selected.contentHash && <Seal hash={selected.contentHash} sealed={selected.status === 'locked'} />}
                </div>
              )}

              <dl className="mt-3 divide-y divide-line">
                <Row label="Opens">{formatDateTime(selected.unlockAt)}</Row>
                <Row label="Registered">{formatDateTime(selected.registeredAt)}</Row>
                <Row label="Content hash">
                  <span className="font-mono text-xs">{selected.contentHash ? shortHash(selected.contentHash, 10, 8) : '—'}</span>
                </Row>
                <Row label="Transaction">
                  {selected.txHash ? (
                    txUrl(selected.txHash) ? (
                      <a href={txUrl(selected.txHash)} target="_blank" rel="noreferrer" className="link font-mono text-xs inline-flex items-center gap-1">
                        {shortHash(selected.txHash, 10, 6)} <ExternalLink size={12} />
                      </a>
                    ) : (
                      <span className="font-mono text-xs">{shortHash(selected.txHash, 10, 6)}</span>
                    )
                  ) : (
                    '—'
                  )}
                </Row>
                <Row label="Opens recorded">{selected.accessCount}</Row>
              </dl>

              {selected.status !== 'revoked' && can('registrar', 'admin') && (
                <div className="flex justify-end gap-2 mt-4 pt-4 border-t border-line">
                  <Button variant="secondary" onClick={() => setRevoking(true)}>
                    Revoke and destroy keys
                  </Button>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        ) : (
          <p className="text-sm text-ink-3">No papers have been anchored yet</p>
        )}
      </Panel>

      <Modal isOpen={revoking} onClose={() => setRevoking(false)} title="Revoke this paper" size="sm">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void revoke();
          }}
        >
          <p className="text-sm text-ink-2">
            Revoking <span className="text-ink font-semibold">{selected?.code}</span> marks it revoked on chain and destroys all five key shards. Nobody will ever be able to open
            it. This cannot be undone.
          </p>
          <label htmlFor="revoke-reason" className="label mt-s4">Reason (recorded in the audit log)</label>
          <input id="revoke-reason" className="field" value={reason} onChange={(e) => setReason(e.target.value)} minLength={5} maxLength={200} required placeholder="Suspected leak at a centre" />
          {error && <p className="mt-s2 text-sm text-negative">{error}</p>}
          <div className="flex justify-end gap-2 mt-5">
            <Button variant="secondary" onClick={() => setRevoking(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={busy} disabled={reason.trim().length < 5}>
              Revoke paper
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const SmartContracts: React.FC = () => {
  const { data, error, refetch } = useApi(() => api.contracts(), [], { pollMs: 15_000 });
  return (
    <AppLayout title="Smart contracts" description="The ExamRegistry contract holds each paper's hash and opening time, and records every open">
      <QueryState data={data} error={error} onRetry={refetch}>
        {(c) => <Content c={c} refetch={refetch} />}
      </QueryState>
    </AppLayout>
  );
};

export default SmartContracts;
