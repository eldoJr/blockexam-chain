import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, ArrowRight } from 'lucide-react';
import { AppLayout } from '../../components/layout/AppLayout';
import { Panel, Button, Badge, StatCard, DataTable, Seal } from '../../components/ui';
import type { Column } from '../../components/ui';
import { QueryState } from '../../components/ui/QueryState';
import { SealedSheet } from '../../components/visual/SealedSheet';
import { SealReleaseChart } from './SealReleaseChart';
import { api, type AuditEntry, type Overview } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useApi } from '../../lib/useApi';
import { countdown, formatDateTime, formatTime, paperStatus, relative } from '../../data/format';
import { useNow } from '../../lib/useNow';

const outcomeTone = { ok: 'positive', denied: 'negative', error: 'caution' } as const;
const outcomeLabel = { ok: 'Recorded', denied: 'Denied', error: 'Error' } as const;

const activity: Column<AuditEntry>[] = [
  { key: 'at', header: 'Time', render: (e) => <span className="font-mono text-xs text-ink-3">{formatTime(e.at)}</span> },
  { key: 'action', header: 'Action', render: (e) => <span className="text-ink">{e.action}</span> },
  { key: 'target', header: 'Target', render: (e) => e.target },
  { key: 'actor', header: 'Actor', render: (e) => <span className="font-mono text-xs">{e.actor}</span> },
  { key: 'ok', header: 'Result', align: 'right', render: (e) => <Badge tone={outcomeTone[e.outcome]}>{outcomeLabel[e.outcome]}</Badge> },
];

const Content: React.FC<{ o: Overview; now: number }> = ({ o, now }) => {
  const { can } = useAuth();
  const sealed14 = o.series.reduce((a, d) => a + d.sealed, 0);
  const released14 = o.series.reduce((a, d) => a + d.released, 0);
  const awaiting = o.papers.byStatus.sealed;
  const online = o.signedIn.reduce((a, r) => a + r.online, 0);
  const p = o.posture;

  return (
    <div className="grid grid-cols-12 gap-4">
      <div className="col-span-12 grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Papers on chain" value={o.papers.onChain} hint={`${sealed14} sealed in the last 14 days`} />
        <StatCard label="Awaiting release" value={awaiting} hint={o.next ? `Next: ${o.next.code}, ${formatDateTime(o.next.unlockAt)}` : 'None scheduled'} />
        <StatCard label="Open alerts" value={o.alerts.open} tone={o.alerts.critical ? 'negative' : 'default'} hint={o.alerts.critical ? `${o.alerts.critical} critical, needs action` : 'None critical'} />
        <StatCard
          label="Opened before release"
          value={o.access.preRelease}
          tone={o.access.preRelease ? 'negative' : 'positive'}
          hint={`${o.access.earlyAttemptsBlocked} early attempt${o.access.earlyAttemptsBlocked === 1 ? '' : 's'} blocked by the time-lock`}
        />
      </div>

      <Panel title="Sealed and released" description={`Last 14 days · ${sealed14} sealed, ${released14} released`} className="col-span-12 xl:col-span-8">
        <SealReleaseChart data={o.series} />
      </Panel>

      <Panel
        title="Next release"
        description="Opened by the time-lock contract, not by a person"
        className="col-span-12 xl:col-span-4"
        action={o.next ? <Badge tone={paperStatus[o.next.status].tone}>{paperStatus[o.next.status].label}</Badge> : undefined}
      >
        {o.next ? (
          <>
            <div className="px-2 pt-1 pb-4">
              <SealedSheet code={o.next.code} subject={o.next.subject} questions={o.next.questions} hash={o.next.contentHash ?? ''} />
            </div>
            <div className="mt-4 flex items-end justify-between gap-4">
              <div>
                <div className="text-xs text-ink-3">Opens in</div>
                <div className="font-mono text-xl text-ink tabular-nums mt-0.5">{countdown(new Date(o.next.unlockAt).getTime() - now)}</div>
              </div>
              <div className="text-right">
                <div className="text-xs text-ink-3">{formatDateTime(o.next.unlockAt)}</div>
                {o.next.contentHash && <Seal hash={o.next.contentHash} className="mt-1" />}
              </div>
            </div>
            {o.upcoming.length > 0 && (
              <ul className="mt-4 pt-4 border-t border-line space-y-2">
                {o.upcoming.map((u) => (
                  <li key={u.id} className="flex items-center justify-between text-sm">
                    <span className="text-ink">
                      {u.code} <span className="text-ink-3">· {u.subject}</span>
                    </span>
                    <span className="font-mono text-xs text-ink-3">{formatDateTime(u.unlockAt).replace(' UTC', '')}</span>
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <p className="py-s5 text-sm text-ink-3">No sealed papers are waiting for release</p>
        )}
      </Panel>

      {can('admin', 'auditor', 'registrar') ? (
        <Panel
          title="Recent activity"
          description="From the hash-chained audit log"
          className="col-span-12 xl:col-span-8"
          bodyClassName="pb-1"
          action={
            <Link to="/audit" className="link text-sm inline-flex items-center gap-1">
              Audit log <ArrowRight size={14} strokeWidth={1.75} />
            </Link>
          }
        >
          <DataTable caption="Recent audit log activity" columns={activity} rows={o.recent} rowKey={(e) => e.id} maxHeight="max-h-none" empty="No activity yet" />
        </Panel>
      ) : (
        <Panel title="Your access" description="What your role can do" className="col-span-12 xl:col-span-8">
          <p className="text-sm text-ink-2">
            You can view papers, their custody chain and on-chain verification. Released papers can be opened from Custody by examiners and invigilators; every open is
            recorded on chain.
          </p>
        </Panel>
      )}

      <div className="col-span-12 xl:col-span-4 grid gap-4 content-start">
        <Panel title="Signed in now" description={`${online} ${online === 1 ? 'person' : 'people'} with an active session`}>
          <ul className="space-y-4">
            {o.signedIn.map((r) => (
              <li key={r.role}>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-ink">{r.label}s</span>
                  <span className="font-mono text-xs text-ink-3 tabular-nums">
                    {r.online} / {r.total}
                  </span>
                </div>
                <div className="mt-2 h-1 bg-raised overflow-hidden">
                  <div className="h-full bg-ink/70" style={{ width: `${r.total ? (r.online / r.total) * 100 : 0}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Security posture" description={`Checked ${relative(o.generatedAt, now)}`}>
          <dl className="text-sm divide-y divide-line">
            {(
              [
                ['Encryption', p.encryption, true],
                ['Key shards', `${p.shards.healthy} of ${p.shards.papers} papers ≥ ${p.shards.threshold} of ${p.shards.total}`, p.shards.healthy === p.shards.papers],
                ['Ledger', p.chain.verified === null ? `${p.chain.network}, block ${p.chain.height}` : p.chain.verified ? `Verified, ${p.chain.height + 1} blocks` : 'Verification failed', p.chain.ok && p.chain.verified !== false],
                ['Audit log', p.audit.ok ? `${p.audit.entries} entries intact` : 'Hash chain broken', p.audit.ok],
                ['Last anchor', p.audit.lastAnchorAt ? relative(p.audit.lastAnchorAt, now) : 'Not yet', true],
              ] as const
            ).map(([k, v, ok]) => (
              <div key={k} className="flex items-center justify-between gap-s3 py-2 first:pt-0 last:pb-0">
                <dt className="text-ink-2">{k}</dt>
                <dd className={`font-mono text-xs text-right ${ok ? 'text-ink' : 'text-negative'}`}>{v}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>
    </div>
  );
};

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const now = useNow();
  const { can } = useAuth();
  const { data, error, refetch } = useApi(() => api.overview(), [], { pollMs: 15_000 });

  const clock = new Date(now).toISOString().slice(11, 19);
  const today = new Date(now).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <AppLayout
      title="Overview"
      description={
        <>
          {today} · network time <span className="font-mono tabular-nums">{clock}</span> UTC
        </>
      }
      actions={
        can('registrar', 'admin') ? (
          <Button variant="primary" icon={<Plus size={14} strokeWidth={1.75} />} onClick={() => navigate('/ai-generator')}>
            New paper
          </Button>
        ) : undefined
      }
    >
      <QueryState data={data} error={error} onRetry={refetch}>
        {(o) => <Content o={o} now={now} />}
      </QueryState>
    </AppLayout>
  );
};

export default Dashboard;
