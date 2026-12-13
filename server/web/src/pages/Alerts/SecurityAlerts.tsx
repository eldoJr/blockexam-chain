import React, { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Check, X } from 'lucide-react';
import { AppLayout } from '../../components/layout/AppLayout';
import { Panel, Button, Badge, StatCard, Tabs } from '../../components/ui';
import { QueryState } from '../../components/ui/QueryState';
import { api, type Alert, type Severity } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useApi } from '../../lib/useApi';
import { formatDateTime, severity } from '../../data/format';

type Filter = 'open' | 'acknowledged' | 'all';
const EASE = [0.22, 1, 0.36, 1] as const;
const rail: Record<Severity, string> = { critical: 'bg-negative', high: 'bg-caution', medium: 'bg-ink-2', low: 'bg-line-strong' };

export const SecurityAlerts: React.FC = () => {
  const reduce = useReducedMotion();
  const { can } = useAuth();
  const canAct = can('admin', 'registrar', 'auditor');
  const { data, error, refetch, setData } = useApi(() => api.alerts('all'), [], { pollMs: 10_000 });
  const [filter, setFilter] = useState<Filter>('open');
  const [actionError, setActionError] = useState<string | null>(null);

  const list = data?.items ?? [];
  const open = list.filter((a) => !a.acknowledged);
  const bySeverity = (s: Severity) => open.filter((a) => a.severity === s).length;
  const rows = list.filter((a) => (filter === 'all' ? true : filter === 'open' ? !a.acknowledged : a.acknowledged));

  // Optimistic update, then reconcile with the server.
  const mutate = async (apply: (items: Alert[]) => Alert[], call: () => Promise<unknown>) => {
    if (!data) return;
    setActionError(null);
    setData({ ...data, items: apply(data.items) });
    try {
      await call();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Action failed');
    }
    void refetch();
  };
  const acknowledge = (id: string) => mutate((l) => l.map((a) => (a.id === id ? { ...a, acknowledged: true } : a)), () => api.ackAlert(id));
  const dismiss = (id: string) => mutate((l) => l.filter((a) => a.id !== id), () => api.dismissAlert(id));
  const acknowledgeAll = () => mutate((l) => l.map((a) => ({ ...a, acknowledged: true })), () => api.ackAllAlerts());

  return (
    <AppLayout
      title="Security alerts"
      description="Threats and anomalies detected across contracts, accounts and the network"
      actions={
        canAct ? (
          <Button variant="secondary" onClick={acknowledgeAll} disabled={open.length === 0}>
            Acknowledge all
          </Button>
        ) : undefined
      }
    >
      <QueryState data={data} error={error} onRetry={refetch}>
        {() => (
      <div className="grid grid-cols-12 gap-4">
        {actionError && (
          <div role="alert" className="col-span-12 px-s3 py-s2 bg-negative-soft text-negative text-sm border-l-4 border-negative">
            {actionError}
          </div>
        )}
        <div className="col-span-12 grid grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard label="Critical" value={bySeverity('critical')} tone={bySeverity('critical') ? 'negative' : 'default'} hint="Act now" />
          <StatCard label="High" value={bySeverity('high')} tone={bySeverity('high') ? 'caution' : 'default'} hint="Act today" />
          <StatCard label="Medium" value={bySeverity('medium')} hint="Review this week" />
          <StatCard label="Low" value={bySeverity('low')} hint="For the record" />
        </div>

        <Panel
          title="Alerts"
          description="Raised by the time-lock, sign-in protection and integrity checks"
          className="col-span-12"
          bodyClassName="pb-2"
          tabs={
            <Tabs
              label="Filter alerts"
              value={filter}
              onChange={setFilter}
              tabs={[
                { id: 'open', label: 'Open', count: open.length },
                { id: 'acknowledged', label: 'Acknowledged', count: list.length - open.length },
                { id: 'all', label: 'All', count: list.length },
              ]}
            />
          }
        >
          <ul>
            <AnimatePresence initial={false}>
              {rows.map((a) => (
                <motion.li
                  key={a.id}
                  layout={reduce ? false : 'position'}
                  initial={false}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: EASE }}
                  className="relative border-b border-line last:border-b-0"
                >
                  <div className={`grid grid-cols-[4px_88px_1fr_auto] items-start gap-x-4 px-6 py-4 transition-colors ${a.acknowledged ? '' : 'hover:bg-canvas'}`}>
                    <span aria-hidden className={`self-stretch rounded-full ${rail[a.severity]} ${a.acknowledged ? 'opacity-25' : ''}`} />
                    <div className="pt-px">
                      <Badge tone={a.acknowledged ? 'neutral' : severity[a.severity].tone}>{severity[a.severity].label}</Badge>
                    </div>
                    <div className="min-w-0">
                      <h3 className={`text-sm font-semibold ${a.acknowledged ? 'text-ink-2' : 'text-ink'}`}>{a.title}</h3>
                      <p className="text-sm text-ink-2 mt-0.5">{a.detail}</p>
                      <div className="mt-2 text-xs text-ink-3">
                        {a.source} · <time dateTime={a.at}>{formatDateTime(a.at)}</time>
                        {a.acknowledged && ` · Acknowledged${a.acknowledgedBy ? ` by ${a.acknowledgedBy}` : ''}`}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {canAct && !a.acknowledged && (
                        <Button variant="secondary" size="sm" icon={<Check size={13} strokeWidth={1.75} />} onClick={() => acknowledge(a.id)}>
                          Acknowledge
                        </Button>
                      )}
                      {canAct && <button
                        type="button"
                        onClick={() => dismiss(a.id)}
                        aria-label={`Dismiss: ${a.title}`}
                        className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-ink-3 hover:text-ink hover:bg-raised transition-colors"
                      >
                        <X size={16} strokeWidth={1.5} />
                      </button>}
                    </div>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          {rows.length === 0 && <p className="py-12 text-center text-sm text-ink-3">No alerts in this view</p>}
        </Panel>
      </div>
        )}
      </QueryState>
    </AppLayout>
  );
};

export default SecurityAlerts;
