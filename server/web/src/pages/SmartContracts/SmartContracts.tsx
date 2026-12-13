import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Copy, Check } from 'lucide-react';
import { AppLayout } from '../../components/layout/AppLayout';
import { Panel, Button, Badge, StatCard, DataTable, Modal, Tabs, Seal } from '../../components/ui';
import type { Column, Tone } from '../../components/ui';
import { contracts as seed, papers } from '../../data/mock';
import type { Contract } from '../../data/mock';
import { countdown, formatDateTime } from '../../data/format';
import { useNow } from '../../lib/useNow';

type Filter = 'all' | Contract['status'];
const status: Record<Contract['status'], { label: string; tone: Tone }> = {
  active: { label: 'Active', tone: 'positive' },
  pending: { label: 'Pending', tone: 'caution' },
  revoked: { label: 'Revoked', tone: 'neutral' },
};
const EASE = [0.22, 1, 0.36, 1] as const;

const Row: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="flex items-start justify-between gap-6 py-2 text-sm">
    <dt className="text-ink-2 shrink-0">{label}</dt>
    <dd className="text-ink text-right min-w-0">{children}</dd>
  </div>
);

export const SmartContracts: React.FC = () => {
  const reduce = useReducedMotion();
  const now = useNow();
  const [list, setList] = useState<Contract[]>(seed);
  const [filter, setFilter] = useState<Filter>('all');
  const [selectedId, setSelectedId] = useState<string>(seed[0].id);
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const [copied, setCopied] = useState(false);

  const rows = useMemo(() => (filter === 'all' ? list : list.filter((c) => c.status === filter)), [list, filter]);
  const selected = list.find((c) => c.id === selectedId) ?? list[0];
  const paper = papers.find((p) => p.code === selected.paper);
  const remaining = paper ? new Date(paper.unlockAt).getTime() - now : null;
  const count = (s: Contract['status']) => list.filter((c) => c.status === s).length;

  const revoke = () => {
    setList((l) => l.map((c) => (c.id === selected.id ? { ...c, status: 'revoked' } : c)));
    setConfirmRevoke(false);
  };
  const activate = () => setList((l) => l.map((c) => (c.id === selected.id ? { ...c, status: 'active' } : c)));
  const copy = async () => {
    await navigator.clipboard.writeText(selected.address);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const columns: Column<Contract>[] = [
    { key: 'name', header: 'Contract', render: (c) => <span className="font-semibold text-ink">{c.name}</span> },
    { key: 'kind', header: 'Type', render: (c) => c.kind },
    { key: 'paper', header: 'Covers', render: (c) => c.paper },
    { key: 'calls', header: 'Calls', align: 'right', render: (c) => c.calls.toLocaleString('en-US') },
    { key: 'status', header: 'Status', align: 'right', render: (c) => <Badge tone={status[c.status].tone}>{status[c.status].label}</Badge> },
  ];

  return (
    <AppLayout title="Smart contracts" description="Time-locks, access rules and the audit registry, enforced on Polygon">
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 grid grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard label="Deployed" value={list.length} hint="Polygon mainnet" />
          <StatCard label="Active" value={count('active')} />
          <StatCard label="Pending confirmation" value={count('pending')} tone={count('pending') ? 'caution' : 'default'} />
          <StatCard label="Calls, all time" value={list.reduce((a, c) => a + c.calls, 0)} />
        </div>

        <Panel
          title="Contracts"
          className="col-span-12 xl:col-span-7"
          bodyClassName="pb-1"
          action={
            <Tabs
              label="Filter contracts by status"
              value={filter}
              onChange={setFilter}
              tabs={[
                { id: 'all', label: 'All', count: list.length },
                { id: 'active', label: 'Active', count: count('active') },
                { id: 'pending', label: 'Pending', count: count('pending') },
                { id: 'revoked', label: 'Revoked', count: count('revoked') },
              ]}
            />
          }
        >
          <DataTable caption="Smart contracts" columns={columns} rows={rows} rowKey={(c) => c.id} selectedKey={selected.id} onRowClick={(c) => setSelectedId(c.id)} />
        </Panel>

        <Panel title="Contract" className="col-span-12 xl:col-span-5" action={<Badge tone={status[selected.status].tone} dot>{status[selected.status].label}</Badge>}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={selected.id}
              initial={reduce ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0 }}
              transition={{ duration: 0.22, ease: EASE }}
            >
              <h3 className="text-lg font-semibold text-ink">{selected.name}</h3>
              <div className="mt-1 flex items-center gap-2">
                <code className="font-mono text-xs text-ink-3 truncate">{selected.address}</code>
                <button type="button" onClick={copy} aria-label="Copy contract address" className="shrink-0 w-6 h-6 inline-flex items-center justify-center rounded-md text-ink-3 hover:text-ink hover:bg-raised transition-colors">
                  {copied ? <Check size={12} /> : <Copy size={12} />}
                </button>
              </div>

              {paper && remaining !== null && selected.status !== 'revoked' && (
                <div className="mt-4 rounded-lg bg-canvas border border-line px-4 py-4 flex items-end justify-between gap-4">
                  <div>
                    <div className="text-xs text-ink-3">{remaining > 0 ? `${selected.paper} opens in` : `${selected.paper}`}</div>
                    <div className="mt-0.5 font-mono text-xl tabular-nums text-ink">{countdown(remaining)}</div>
                  </div>
                  <Seal hash={paper.hash} sealed={remaining > 0} />
                </div>
              )}

              <dl className="mt-4 divide-y divide-line">
                <Row label="Type">{selected.kind}</Row>
                <Row label="Network">{selected.network}</Row>
                <Row label="Covers">{selected.paper}</Row>
                <Row label="Deployed">{formatDateTime(selected.deployedAt)}</Row>
                <Row label="Gas used">
                  <span className="font-mono text-xs">{selected.gasUsed ? selected.gasUsed.toLocaleString('en-US') : '—'}</span>
                </Row>
              </dl>

              {selected.status !== 'revoked' && (
                <div className="flex justify-end gap-2 mt-4 pt-4 border-t border-line">
                  <Button variant="secondary" onClick={() => setConfirmRevoke(true)}>
                    Revoke
                  </Button>
                  {selected.status === 'pending' && (
                    <Button variant="primary" onClick={activate}>
                      Confirm deployment
                    </Button>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </Panel>
      </div>

      <Modal isOpen={confirmRevoke} onClose={() => setConfirmRevoke(false)} title="Revoke this contract" size="sm">
        <p className="text-sm text-ink-2">
          Revoking <span className="text-ink font-semibold">{selected.name}</span> closes all access to {selected.paper}. The revocation is written on chain and cannot be undone.
        </p>
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="secondary" onClick={() => setConfirmRevoke(false)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={revoke}>
            Revoke contract
          </Button>
        </div>
      </Modal>
    </AppLayout>
  );
};

export default SmartContracts;
