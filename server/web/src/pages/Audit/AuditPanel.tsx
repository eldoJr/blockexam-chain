import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Clock, Download, Search, ShieldCheck, ArrowDownUp, X } from 'lucide-react';
import { AppLayout } from '../../components/layout/AppLayout';
import { Panel, Button, Badge, StatCard, DataTable, Tabs } from '../../components/ui';
import type { Column } from '../../components/ui';
import { QueryState } from '../../components/ui/QueryState';
import { api, type AuditCategory, type AuditEntry, type AuditProof } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useApi } from '../../lib/useApi';
import { formatDateTime, relative, shortHash } from '../../data/format';

type Filter = 'all' | AuditCategory;
const PAGE = 25;
const outcomeTone = { ok: 'positive', denied: 'negative', error: 'caution' } as const;
const outcomeLabel = { ok: 'Recorded', denied: 'Denied', error: 'Error' } as const;

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

const ProofRow: React.FC<{ ok: boolean; label: string; detail?: string; pending?: boolean }> = ({ ok, label, detail, pending }) => (
  <li className="flex items-start gap-s2 py-s2">
    <span aria-hidden className={`mt-0.5 w-4 h-4 shrink-0 inline-flex items-center justify-center ${pending ? 'border border-line-strong text-ink-3' : ok ? 'bg-positive text-on-ink' : 'bg-negative text-on-ink'}`}>
      {pending ? <Clock size={10} strokeWidth={2} /> : ok ? <Check size={11} strokeWidth={3} /> : <X size={11} strokeWidth={3} />}
    </span>
    <span className="min-w-0">
      <span className="block text-sm text-ink">{label}</span>
      {detail && <span className="block text-xs text-ink-3 font-mono break-all">{detail}</span>}
    </span>
  </li>
);

export const AuditPanel: React.FC = () => {
  const { can } = useAuth();
  const allowed = can('admin', 'auditor', 'registrar');
  const [params, setParams] = useSearchParams();
  const [query, setQueryState] = useState(params.get('q') ?? '');
  const q = useDebounced(query.trim(), 300);
  const [filter, setFilter] = useState<Filter>('all');
  const [order, setOrder] = useState<'desc' | 'asc'>('desc');
  const [extra, setExtra] = useState<AuditEntry[]>([]);
  const [cursor, setCursor] = useState<number | undefined>();
  const [loadingMore, setLoadingMore] = useState(false);
  const [selected, setSelected] = useState<AuditEntry | undefined>();
  const [proof, setProof] = useState<AuditProof | null>(null);
  const [proving, setProving] = useState(false);

  const category = filter === 'all' ? undefined : filter;
  const page = useApi(() => api.audit({ category, q: q || undefined, order, limit: PAGE }), [category, q, order], { enabled: allowed, pollMs: 20_000 });
  const chain = useApi(() => api.auditVerify(), [], { enabled: allowed, pollMs: 30_000 });

  useEffect(() => {
    setExtra([]);
    setCursor(undefined);
  }, [category, q, order]);

  const setQuery = (v: string) => {
    setQueryState(v);
    setParams(v ? { q: v } : {}, { replace: true });
  };

  const items = [...(page.data?.items ?? []), ...extra];
  const next = cursor ?? page.data?.nextCursor;
  const hasMore = extra.length ? cursor !== undefined : page.data?.nextCursor !== undefined;

  const loadMore = async () => {
    if (next === undefined) return;
    setLoadingMore(true);
    try {
      const more = await api.audit({ category, q: q || undefined, order, limit: PAGE, cursor: next });
      setExtra((e) => [...e, ...more.items]);
      setCursor(more.nextCursor);
    } finally {
      setLoadingMore(false);
    }
  };

  const select = (e: AuditEntry) => {
    setSelected(e);
    setProof(null);
  };

  const prove = async () => {
    if (!selected) return;
    setProving(true);
    try {
      setProof(await api.auditProof(selected.id));
    } finally {
      setProving(false);
    }
  };

  const columns: Column<AuditEntry>[] = [
    { key: 'seq', header: 'Entry', render: (e) => <span className="font-mono text-xs tabular-nums">#{e.seq}</span> },
    { key: 'at', header: 'Time', render: (e) => <span className="text-ink-2">{selected ? formatDateTime(e.at).replace(' UTC', '') : formatDateTime(e.at)}</span> },
    { key: 'action', header: 'Action', render: (e) => <span className="text-ink">{e.action}</span> },
    { key: 'actor', header: 'Actor', render: (e) => <span className={`block font-mono text-xs truncate ${selected ? 'max-w-[140px]' : 'max-w-[240px]'}`} title={e.actor}>{e.actor}</span> },
    { key: 'target', header: 'Target', render: (e) => <span className={`block truncate ${selected ? 'max-w-[110px]' : 'max-w-[200px]'}`} title={e.target}>{e.target}</span> },
    { key: 'ok', header: 'Result', align: 'right', render: (e) => <Badge tone={outcomeTone[e.outcome]}>{outcomeLabel[e.outcome]}</Badge> },
  ];

  if (!allowed) {
    return (
      <AppLayout title="Audit log" description="An append-only, hash-chained record of every action">
        <Panel>
          <p className="text-sm text-ink-2">The audit log is available to administrators, auditors and exam registrars.</p>
        </Panel>
      </AppLayout>
    );
  }

  const counts = page.data?.counts;
  const v = chain.data;

  return (
    <AppLayout
      title="Audit log"
      description="An append-only record of every action. Each entry's hash covers the one before it, and the head is anchored on chain"
      actions={
        <a href={api.auditCsvUrl({ category, q })} className="inline-flex items-center justify-center gap-2 h-10 px-4 text-sm font-semibold bg-surface text-ink border border-ink hover:bg-raised transition-colors">
          <Download size={14} strokeWidth={1.75} /> Export CSV
        </a>
      }
    >
      <QueryState data={page.data} error={page.error} onRetry={page.refetch}>
        {() => (
          <div className="grid grid-cols-12 gap-4">
            <div className="col-span-12 grid grid-cols-2 xl:grid-cols-4 gap-4">
              <StatCard label="Entries" value={counts?.all ?? 0} />
              <StatCard label="Denied or failed" value={counts?.denied ?? 0} tone={counts?.denied ? 'caution' : 'default'} hint="Blocked by contract, role or sign-in" />
              <StatCard label="Hash chain" value={v?.checked ?? 0} suffix=" checked" tone={v ? (v.ok ? 'positive' : 'negative') : 'default'} hint={v ? (v.ok ? 'Every entry recomputes' : `Broken at entry #${v.brokenAt}`) : 'Checking'} />
              <StatCard label="Anchored on chain" value={v?.lastAnchor?.toSeq ?? 0} suffix=" entries" hint={v?.lastAnchor ? `Block ${v.lastAnchor.blockNumber}, ${relative(v.lastAnchor.at)}` : 'Anchored every minute'} />
            </div>

            <Panel className={selected ? 'col-span-12 xl:col-span-8' : 'col-span-12'} bodyClassName="p-0">
              <div className="flex flex-wrap items-end justify-between gap-4 px-6 pt-2 border-b border-line">
                <Tabs
                  label="Filter by category"
                  value={filter}
                  onChange={setFilter}
                  tabs={[
                    { id: 'all', label: 'All', count: counts?.all },
                    { id: 'paper', label: 'Papers', count: counts?.paper },
                    { id: 'contract', label: 'Contracts', count: counts?.contract },
                    { id: 'access', label: 'Access', count: counts?.access },
                    { id: 'auth', label: 'Sign-in', count: counts?.auth },
                    { id: 'system', label: 'System', count: counts?.system },
                  ]}
                />
                <div className="flex items-center gap-2 pb-2">
                  <div className="relative">
                    <label htmlFor="audit-search" className="sr-only">Search the audit log</label>
                    <Search size={14} strokeWidth={1.75} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-3 pointer-events-none" />
                    <input id="audit-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" className="field h-8 w-52 pl-8" />
                  </div>
                  <Button variant="secondary" size="sm" icon={<ArrowDownUp size={13} strokeWidth={1.75} />} onClick={() => setOrder((o) => (o === 'desc' ? 'asc' : 'desc'))}>
                    {order === 'desc' ? 'Newest first' : 'Oldest first'}
                  </Button>
                </div>
              </div>

              <DataTable caption="Audit log entries" columns={selected ? columns.filter((c) => c.key !== 'actor') : columns} rows={items} rowKey={(e) => e.id} selectedKey={selected?.id} onRowClick={select} empty="No entries match these filters" maxHeight="max-h-[560px]" />

              <div className="flex items-center justify-between h-12 px-6 text-xs text-ink-3">
                <span className="tabular-nums">
                  {items.length} of {page.data?.total ?? 0} entries
                </span>
                {hasMore && (
                  <button type="button" onClick={loadMore} disabled={loadingMore} className="link text-sm">
                    {loadingMore ? 'Loading' : `Show ${PAGE} more`}
                  </button>
                )}
              </div>
            </Panel>

            {selected && (
              <Panel
                title={`Entry #${selected.seq}`}
                description={formatDateTime(selected.at)}
                className="col-span-12 xl:col-span-4 self-start"
                action={
                  <button type="button" onClick={() => setSelected(undefined)} aria-label="Close entry" className="w-7 h-7 inline-flex items-center justify-center text-ink-3 hover:text-ink hover:bg-raised transition-colors">
                    <X size={16} strokeWidth={1.5} />
                  </button>
                }
              >
                <h3 className="text-lg font-semibold text-ink">{selected.action}</h3>
                <dl className="mt-4 text-sm divide-y divide-line">
                  <div className="flex justify-between gap-4 py-2"><dt className="text-ink-2">Actor</dt><dd className="font-mono text-xs text-ink">{selected.actor}</dd></div>
                  <div className="flex justify-between gap-4 py-2"><dt className="text-ink-2">Target</dt><dd className="text-ink">{selected.target}</dd></div>
                  <div className="flex justify-between gap-4 py-2"><dt className="text-ink-2">Result</dt><dd><Badge tone={outcomeTone[selected.outcome]}>{outcomeLabel[selected.outcome]}</Badge></dd></div>
                  {Object.keys(selected.meta).length > 0 && (
                    <div className="py-2">
                      <dt className="text-ink-2 mb-1">Details</dt>
                      <dd className="font-mono text-xs text-ink-3 break-all">
                        {Object.entries(selected.meta).map(([k, val]) => (
                          <div key={k}>
                            {k}: {typeof val === 'string' && val.startsWith('0x') ? shortHash(val, 10, 6) : String(val)}
                          </div>
                        ))}
                      </dd>
                    </div>
                  )}
                  <div className="py-2"><dt className="text-ink-2 mb-1">Entry hash</dt><dd className="font-mono text-xs text-ink-3 break-all">{selected.hash}</dd></div>
                  <div className="py-2"><dt className="text-ink-2 mb-1">Previous hash</dt><dd className="font-mono text-xs text-ink-3 break-all">{selected.prevHash}</dd></div>
                </dl>
                <div className="mt-4 pt-4 border-t border-line">
                  {proof && (
                    <ul className="mb-s3 divide-y divide-line" aria-live="polite">
                      <ProofRow ok={proof.hashValid} label="Entry hash recomputes from its contents" />
                      <ProofRow ok={proof.chainIntact} label={`Hash chain intact from entry #1 to #${proof.entry.seq}`} />
                      <ProofRow
                        ok={Boolean(proof.anchor?.valid)}
                        pending={!proof.anchor}
                        label={proof.anchor ? `Covered by the anchor in block ${proof.anchor.blockNumber}` : 'Not anchored yet (anchors run every minute)'}
                        detail={proof.anchor ? `tx ${shortHash(proof.anchor.txHash, 10, 6)}` : undefined}
                      />
                    </ul>
                  )}
                  <Button variant="primary" className="w-full" onClick={prove} loading={proving} icon={<ShieldCheck size={14} strokeWidth={1.75} />}>
                    Verify against chain
                  </Button>
                </div>
              </Panel>
            )}
          </div>
        )}
      </QueryState>
    </AppLayout>
  );
};

export default AuditPanel;
