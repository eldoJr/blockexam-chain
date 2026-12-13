import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Search, ShieldCheck, ArrowDownUp, X } from 'lucide-react';
import { AppLayout } from '../../components/layout/AppLayout';
import { Panel, Button, Badge, StatCard, DataTable, Tabs } from '../../components/ui';
import type { Column } from '../../components/ui';
import { auditEntries } from '../../data/mock';
import type { AuditCategory, AuditEntry } from '../../data/mock';
import { formatDateTime, shortHash } from '../../data/format';

type Filter = 'all' | AuditCategory;
type Verify = 'idle' | 'checking' | 'ok';
const PAGE = 12;

function toCsv(rows: AuditEntry[]) {
  const head = ['block', 'time', 'category', 'action', 'actor', 'target', 'result', 'hash'];
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const body = rows.map((r) => [r.block, r.at, r.category, r.action, r.actor, r.target, r.ok ? 'recorded' : 'denied', r.hash].map(esc).join(','));
  return [head.join(','), ...body].join('\n');
}

export const AuditPanel: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const [filter, setFilter] = useState<Filter>('all');
  const [newestFirst, setNewestFirst] = useState(true);
  const [visible, setVisible] = useState(PAGE);
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const [verify, setVerify] = useState<Verify>('idle');

  const setQuery = (q: string) => {
    setParams(q ? { q } : {}, { replace: true });
    setVisible(PAGE);
  };
  const count = (c: AuditCategory) => auditEntries.filter((e) => e.category === c).length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return auditEntries
      .filter((e) => (filter === 'all' || e.category === filter) && (!q || [e.action, e.actor, e.target, e.hash].some((v) => v.toLowerCase().includes(q))))
      .sort((a, b) => (newestFirst ? b.block - a.block : a.block - b.block));
  }, [filter, query, newestFirst]);

  const shown = filtered.slice(0, visible);
  const selected = auditEntries.find((e) => e.id === selectedId);

  const runVerify = () => {
    setVerify('checking');
    setTimeout(() => setVerify('ok'), 900);
  };

  const exportCsv = () => {
    const url = URL.createObjectURL(new Blob([toCsv(filtered)], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-log-${filter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const columns: Column<AuditEntry>[] = [
    { key: 'block', header: 'Block', render: (e) => <span className="font-mono text-xs tabular-nums">{e.block.toLocaleString('en-US')}</span> },
    { key: 'at', header: 'Time', render: (e) => <span className="text-ink-2">{formatDateTime(e.at)}</span> },
    { key: 'action', header: 'Action', render: (e) => <span className="text-ink">{e.action}</span> },
    { key: 'actor', header: 'Actor', render: (e) => <span className="font-mono text-xs">{e.actor}</span> },
    { key: 'target', header: 'Target', render: (e) => e.target },
    { key: 'ok', header: 'Result', align: 'right', render: (e) => <Badge tone={e.ok ? 'positive' : 'negative'}>{e.ok ? 'Recorded' : 'Denied'}</Badge> },
  ];

  return (
    <AppLayout
      title="Audit log"
      description="An append-only record of every action on papers, contracts and accounts"
      actions={
        <Button variant="secondary" icon={<Download size={14} strokeWidth={1.75} />} onClick={exportCsv}>
          Export CSV
        </Button>
      }
    >
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 grid grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard label="Entries, last 24 hours" value={auditEntries.length} />
          <StatCard label="Denied actions" value={auditEntries.filter((e) => !e.ok).length} tone="caution" hint="Blocked by contract or auth" />
          <StatCard label="Latest block" value={auditEntries[0].block} />
          <StatCard label="Hashes matching chain" value={100} suffix="%" tone="positive" hint="Checked 08:00 UTC" />
        </div>

        <Panel className={selected ? 'col-span-12 xl:col-span-8' : 'col-span-12'} bodyClassName="p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <Tabs
              label="Filter by category"
              value={filter}
              onChange={(f) => {
                setFilter(f);
                setVisible(PAGE);
              }}
              tabs={[
                { id: 'all', label: 'All', count: auditEntries.length },
                { id: 'paper', label: 'Papers', count: count('paper') },
                { id: 'contract', label: 'Contracts', count: count('contract') },
                { id: 'access', label: 'Access', count: count('access') },
                { id: 'auth', label: 'Sign-in', count: count('auth') },
              ]}
            />
            <div className="flex items-center gap-2">
              <div className="relative">
                <label htmlFor="audit-search" className="sr-only">Search the audit log</label>
                <Search size={14} strokeWidth={1.75} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-3 pointer-events-none" />
                <input id="audit-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" className="field h-8 w-52 pl-8" />
              </div>
              <Button variant="secondary" size="sm" icon={<ArrowDownUp size={13} strokeWidth={1.75} />} onClick={() => setNewestFirst((v) => !v)}>
                {newestFirst ? 'Newest first' : 'Oldest first'}
              </Button>
            </div>
          </div>

          <DataTable caption="Audit log entries" columns={columns} rows={shown} rowKey={(e) => e.id} selectedKey={selectedId} onRowClick={(e) => { setSelectedId(e.id); setVerify('idle'); }} empty="No entries match these filters" />

          <div className="flex items-center justify-between h-12 px-5 text-xs text-ink-3">
            <span className="tabular-nums">
              {shown.length} of {filtered.length} entries
            </span>
            {shown.length < filtered.length && (
              <button type="button" onClick={() => setVisible((v) => v + PAGE)} className="link text-sm">
                Show 12 more
              </button>
            )}
          </div>
        </Panel>

        {selected && (
          <Panel
            title="Entry"
            description={`Block ${selected.block.toLocaleString('en-US')} · ${formatDateTime(selected.at)}`}
            className="col-span-12 xl:col-span-4 self-start"
            action={
              <button type="button" onClick={() => setSelectedId(undefined)} aria-label="Close entry" className="w-7 h-7 inline-flex items-center justify-center rounded-md text-ink-3 hover:text-ink hover:bg-raised transition-colors">
                <X size={16} strokeWidth={1.5} />
              </button>
            }
          >
            <h3 className="text-lg font-medium text-ink">{selected.action}</h3>
            <dl className="mt-3 text-sm divide-y divide-line">
              <div className="flex justify-between gap-4 py-2.5"><dt className="text-ink-2">Actor</dt><dd className="font-mono text-xs text-ink">{selected.actor}</dd></div>
              <div className="flex justify-between gap-4 py-2.5"><dt className="text-ink-2">Target</dt><dd className="text-ink">{selected.target}</dd></div>
              <div className="flex justify-between gap-4 py-2.5"><dt className="text-ink-2">Result</dt><dd><Badge tone={selected.ok ? 'positive' : 'negative'}>{selected.ok ? 'Recorded' : 'Denied'}</Badge></dd></div>
              <div className="py-2.5"><dt className="text-ink-2 mb-1">Entry hash</dt><dd className="font-mono text-xs text-ink-3 break-all">{selected.hash}</dd></div>
            </dl>
            <div className="mt-3 pt-4 border-t border-line">
              <div className="min-h-5 text-xs mb-3" aria-live="polite">
                {verify === 'checking' && <span className="text-ink-3">Comparing with block {selected.block.toLocaleString('en-US')}</span>}
                {verify === 'ok' && (
                  <span className="inline-flex items-center gap-1.5 text-positive">
                    <ShieldCheck size={13} strokeWidth={1.75} /> {shortHash(selected.hash)} matches the on-chain record
                  </span>
                )}
              </div>
              <Button variant="primary" className="w-full" onClick={runVerify} loading={verify === 'checking'}>
                Verify against chain
              </Button>
            </div>
          </Panel>
        )}
      </div>
    </AppLayout>
  );
};

export default AuditPanel;
