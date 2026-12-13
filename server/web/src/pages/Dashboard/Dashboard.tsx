import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Download, ArrowRight } from 'lucide-react';
import { AppLayout } from '../../components/layout/AppLayout';
import { Panel, Button, Badge, StatCard, DataTable, Seal } from '../../components/ui';
import type { Column } from '../../components/ui';
import { SealedSheet } from '../../components/visual/SealedSheet';
import { SealReleaseChart } from './SealReleaseChart';
import type { DayPoint } from './SealReleaseChart';
import { papers, alerts, auditEntries, nodes } from '../../data/mock';
import type { AuditEntry } from '../../data/mock';
import { countdown, formatDateTime, paperStatus } from '../../data/format';
import { useNow } from '../../lib/useNow';

const SEALED = [3, 1, 4, 2, 0, 0, 5, 2, 3, 1, 4, 6, 1, 2];
const RELEASED = [1, 2, 0, 3, 1, 0, 0, 2, 1, 3, 0, 1, 2, 1];
const series: DayPoint[] = SEALED.map((s, i) => ({
  date: new Date(Date.UTC(2026, 10, 30 + i)).toISOString(),
  sealed: s,
  released: RELEASED[i],
}));

const roles = [
  { role: 'Administrators', online: 5, total: 6 },
  { role: 'Examiners', online: 24, total: 41 },
  { role: 'Invigilators', online: 12, total: 30 },
  { role: 'Auditors', online: 3, total: 8 },
];

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const now = useNow();

  const upcoming = papers
    .filter((p) => p.status === 'locked' || p.status === 'draft')
    .sort((a, b) => +new Date(a.unlockAt) - +new Date(b.unlockAt));
  const next = upcoming[0];
  const openAlerts = alerts.filter((a) => !a.acknowledged);
  const critical = openAlerts.filter((a) => a.severity === 'critical').length;
  const sealed14 = SEALED.reduce((a, b) => a + b, 0);
  const released14 = RELEASED.reduce((a, b) => a + b, 0);
  const synced = nodes.filter((n) => n.behind === 0).length;

  const clock = new Date(now).toISOString().slice(11, 19);
  const today = new Date(now).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const activity: Column<AuditEntry>[] = [
    { key: 'at', header: 'Time', render: (e) => <span className="font-mono text-xs text-ink-3">{new Date(e.at).toISOString().slice(11, 16)}</span> },
    { key: 'action', header: 'Action', render: (e) => <span className="text-ink">{e.action}</span> },
    { key: 'target', header: 'Target', render: (e) => e.target },
    { key: 'actor', header: 'Actor', render: (e) => <span className="font-mono text-xs">{e.actor}</span> },
    { key: 'ok', header: 'Result', align: 'right', render: (e) => <Badge tone={e.ok ? 'positive' : 'negative'}>{e.ok ? 'Recorded' : 'Denied'}</Badge> },
  ];

  return (
    <AppLayout
      title="Overview"
      description={
        <>
          {today} · network time <span className="font-mono tabular-nums">{clock}</span> UTC
        </>
      }
      actions={
        <>
          <Button variant="secondary" icon={<Download size={14} strokeWidth={1.75} />}>
            Export report
          </Button>
          <Button variant="primary" icon={<Plus size={14} strokeWidth={1.75} />} onClick={() => navigate('/ai-generator')}>
            New paper
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 grid grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard label="Papers on chain" value={1247} hint={`+${sealed14} in the last 14 days`} />
          <StatCard label="Awaiting release" value={upcoming.length} hint={next ? `Next: ${next.code}, ${formatDateTime(next.unlockAt)}` : 'None scheduled'} />
          <StatCard label="Open alerts" value={openAlerts.length} tone={critical ? 'negative' : 'default'} hint={critical ? `${critical} critical, needs action` : 'None critical'} />
          <StatCard label="Human access events" value={0} tone="positive" hint="Since launch, November 2026" />
        </div>

        <Panel
          title="Sealed and released"
          description={`Last 14 days · ${sealed14} sealed, ${released14} released`}
          className="col-span-12 xl:col-span-8"
        >
          <SealReleaseChart data={series} />
        </Panel>

        {next && (
          <Panel
            title="Next release"
            description="Unlocks automatically by time-lock contract"
            className="col-span-12 xl:col-span-4"
            action={<Badge tone={paperStatus[next.status].tone}>{paperStatus[next.status].label}</Badge>}
          >
            <div className="px-2 pt-1 pb-3">
              <SealedSheet code={next.code} subject={next.subject} questions={next.questions} hash={next.hash} />
            </div>
            <div className="mt-4 flex items-end justify-between gap-4">
              <div>
                <div className="text-xs text-ink-3">Opens in</div>
                <div className="font-mono text-xl text-ink tabular-nums mt-0.5">{countdown(new Date(next.unlockAt).getTime() - now)}</div>
              </div>
              <div className="text-right">
                <div className="text-xs text-ink-3">{formatDateTime(next.unlockAt)}</div>
                <Seal hash={next.hash} className="mt-1" />
              </div>
            </div>
            <ul className="mt-4 pt-3 border-t border-line space-y-2">
              {upcoming.slice(1, 3).map((p) => (
                <li key={p.id} className="flex items-center justify-between text-sm">
                  <span className="text-ink">
                    {p.code} <span className="text-ink-3">· {p.subject}</span>
                  </span>
                  <span className="font-mono text-xs text-ink-3">{formatDateTime(p.unlockAt).replace(' UTC', '')}</span>
                </li>
              ))}
            </ul>
          </Panel>
        )}

        <Panel
          title="Recent activity"
          description="From the on-chain audit log"
          className="col-span-12 xl:col-span-8"
          bodyClassName="pb-1"
          action={
            <Link to="/audit" className="link text-sm inline-flex items-center gap-1">
              Audit log <ArrowRight size={14} strokeWidth={1.75} />
            </Link>
          }
        >
          <DataTable caption="Recent audit log activity" columns={activity} rows={auditEntries.slice(0, 6)} rowKey={(e) => e.id} maxHeight="max-h-none" />
        </Panel>

        <div className="col-span-12 xl:col-span-4 grid gap-4 content-start">
          <Panel title="Signed in now" description={`${roles.reduce((a, r) => a + r.online, 0)} people across 4 roles`}>
            <ul className="space-y-3">
              {roles.map((r) => (
                <li key={r.role}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-ink">{r.role}</span>
                    <span className="font-mono text-xs text-ink-3 tabular-nums">
                      {r.online} / {r.total}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1 rounded-full bg-raised overflow-hidden">
                    <div className="h-full rounded-full bg-ink/70" style={{ width: `${(r.online / r.total) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Security posture">
            <dl className="text-sm divide-y divide-line">
              {[
                ['Encryption', 'AES-256-GCM'],
                ['Key shards alive', '5 of 5'],
                ['Validators in sync', `${synced} of ${nodes.length}`],
                ['Last integrity check', '08:00 UTC'],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between py-2 first:pt-0 last:pb-0">
                  <dt className="text-ink-2">{k}</dt>
                  <dd className={`font-mono text-xs ${k === 'Validators in sync' && synced < nodes.length ? 'text-caution' : 'text-ink'}`}>{v}</dd>
                </div>
              ))}
            </dl>
          </Panel>
        </div>
      </div>
    </AppLayout>
  );
};

export default Dashboard;
