import React, { useEffect, useRef, useState } from 'react';
import { AppLayout } from '../../components/layout/AppLayout';
import { Panel, Badge, StatCard, DataTable, CircularProgress } from '../../components/ui';
import type { Column, Tone } from '../../components/ui';
import { QueryState } from '../../components/ui/QueryState';
import { api, type Health } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { formatDateTime, relative, shortHash } from '../../data/format';
import { gsap, useGSAP, NO_MOTION_QUERY } from '../../lib/motion';

type Status = Health['services'][number]['status'];
const statusTone: Record<Status, { label: string; tone: Tone }> = {
  operational: { label: 'Operational', tone: 'positive' },
  degraded: { label: 'Degraded', tone: 'caution' },
  down: { label: 'Down', tone: 'negative' },
};
const METHOD_LABEL: Record<string, string> = { genesis: 'Genesis', registerPaper: 'Register paper', revokePaper: 'Revoke paper', recordAccess: 'Record access', anchorAudit: 'Anchor audit log' };

const W = 720;
const H = 200;
const PAD = { top: 12, bottom: 12, left: 32 };
const SAMPLES = 40;

function scales(values: number[]) {
  const max = Math.max(5, ...values) * 1.2;
  const x = (i: number) => PAD.left + (i / Math.max(1, SAMPLES - 1)) * (W - PAD.left);
  const y = (v: number) => PAD.top + (1 - v / max) * (H - PAD.top - PAD.bottom);
  return { max, x, y };
}

function smoothPath(values: number[]) {
  const { x, y } = scales(values);
  const off = SAMPLES - values.length;
  return values
    .map((v, i) => {
      const xi = x(i + off);
      if (i === 0) return `M${xi},${y(v)}`;
      const cx = (x(i - 1 + off) + xi) / 2;
      return `C${cx},${y(values[i - 1]!)} ${cx},${y(v)} ${xi},${y(v)}`;
    })
    .join(' ');
}

type Block = Health['chain']['recentBlocks'][number];
const blockColumns: Column<Block>[] = [
  { key: 'n', header: 'Block', render: (b) => <span className="font-mono text-xs font-semibold text-ink">#{b.number}</span> },
  { key: 'm', header: 'Transaction', render: (b) => METHOD_LABEL[b.method] ?? b.method },
  { key: 'h', header: 'Hash', render: (b) => <span className="font-mono text-xs">{shortHash(b.hash, 10, 6)}</span> },
  { key: 't', header: 'Time', align: 'right', render: (b) => formatDateTime(b.timestamp) },
];

const Content: React.FC<{ h: Health; series: number[] }> = ({ h, series }) => {
  const lineRef = useRef<SVGPathElement>(null);
  const chartRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(NO_MOTION_QUERY, () => {
        const path = lineRef.current;
        if (!path) return;
        const len = path.getTotalLength();
        gsap.fromTo(path, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.1, ease: 'power3.out', delay: 0.2, clearProps: 'strokeDasharray,strokeDashoffset' });
      });
      return () => mm.revert();
    },
    { scope: chartRef }
  );

  const { max, x, y } = scales(series);
  const last = series[series.length - 1] ?? 0;
  const sorted = [...series].sort((a, b) => a - b);
  const p95 = sorted[Math.max(0, Math.ceil(sorted.length * 0.95) - 1)] ?? 0;
  const linePath = series.length > 1 ? smoothPath(series) : '';
  const areaPath = linePath ? `${linePath} L${x(SAMPLES - 1)},${H - PAD.bottom} L${x(SAMPLES - series.length)},${H - PAD.bottom} Z` : '';
  const verified = h.chain.verified;
  const cpuPct = Math.min(100, Math.round((h.process.load.loadAvg1 / h.process.load.cpuCount) * 100));

  return (
    <div className="grid grid-cols-12 gap-4">
      <div className="col-span-12 grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Block height" value={h.chain.height} hint={h.chain.lastBlockAt ? `Last block ${relative(new Date(h.chain.lastBlockAt * 1000).toISOString())}` : h.chain.network} />
        <StatCard
          label={h.chain.mode === 'local' ? 'Blocks verified' : 'Chain'}
          value={verified ? verified.checked : h.chain.chainId}
          tone={h.chain.ok ? 'default' : 'negative'}
          hint={verified ? (verified.ok ? 'Hashes and signatures re-checked' : `Broken at block ${verified.brokenAt}: ${verified.reason}`) : h.chain.network}
        />
        <StatCard label="Audit entries" value={h.audit.checked} tone={h.audit.ok ? 'default' : 'negative'} hint={h.audit.ok ? (h.audit.lastAnchor ? `Anchored to #${h.audit.lastAnchor.toSeq}` : 'Chain intact') : `Broken at #${h.audit.brokenAt}`} />
        <StatCard label="API uptime" value={Math.round(h.process.uptimeSeconds / 60)} suffix=" min" hint={`Node ${h.process.node}`} />
      </div>

      <Panel
        title="Chain round-trip"
        description={`Measured every 5 s · p95 ${p95} ms`}
        className="col-span-12 xl:col-span-8"
        action={
          <span className="text-sm text-ink">
            <span className="font-mono tabular-nums text-xl text-ink">{last}</span> <span className="text-ink-3">ms now</span>
          </span>
        }
      >
        <div ref={chartRef}>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={`Chain round-trip time, last ${series.length} samples, currently ${last} milliseconds`}>
            {[0, max / 2, max].map((v) => (
              <g key={v}>
                <line x1={PAD.left} x2={W} y1={y(v)} y2={y(v)} className="stroke-line" />
                <text x={PAD.left - 8} y={y(v) + 3} textAnchor="end" className="font-mono fill-ink-3" fontSize="10">
                  {Math.round(v)}
                </text>
              </g>
            ))}
            {areaPath && <path d={areaPath} className="fill-ink/[0.04]" />}
            {linePath && <path ref={lineRef} d={linePath} fill="none" className="stroke-ink" strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" />}
            {series.length > 0 && <circle cx={x(SAMPLES - 1)} cy={y(last)} r="3.5" className="fill-surface stroke-ink" strokeWidth="1.75" />}
          </svg>
          {series.length < 3 && <p className="text-xs text-ink-3 mt-s2">Collecting samples</p>}
        </div>
      </Panel>

      <Panel title="API host" className="col-span-12 xl:col-span-4">
        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            { label: 'Load', value: cpuPct },
            { label: 'System memory', value: h.process.memory.systemUsedPct },
            { label: 'Heap', value: Math.min(100, Math.round((h.process.memory.heapUsedMb / Math.max(h.process.memory.rssMb, 1)) * 100)) },
          ].map((r) => (
            <div key={r.label}>
              <CircularProgress value={r.value} size={68} label={`${r.label} usage`} />
              <div className="text-xs text-ink-2 mt-2">{r.label}</div>
            </div>
          ))}
        </div>
        <dl className="mt-6 pt-4 border-t border-line text-sm divide-y divide-line">
          <div className="flex justify-between py-2 first:pt-0">
            <dt className="text-ink-2">Process memory</dt>
            <dd className="font-mono text-xs text-ink">{h.process.memory.rssMb} MB</dd>
          </div>
          <div className="flex justify-between py-2 last:pb-0">
            <dt className="text-ink-2">CPU cores</dt>
            <dd className="font-mono text-xs text-ink">{h.process.load.cpuCount}</dd>
          </div>
        </dl>
      </Panel>

      <Panel title={h.chain.mode === 'local' ? 'Latest blocks' : 'Network'} description={h.chain.mode === 'local' ? 'Signed with Ed25519, each linked to its parent' : `${h.chain.network} · registry ${shortHash(h.chain.registryAddress, 8, 6)}`} className="col-span-12 xl:col-span-8" bodyClassName="pb-1">
        {h.chain.mode === 'local' ? (
          <DataTable caption="Latest ledger blocks" columns={blockColumns} rows={h.chain.recentBlocks} rowKey={(b) => String(b.number)} />
        ) : (
          <dl className="px-s4 pb-s4 text-sm divide-y divide-line">
            <div className="flex justify-between py-2"><dt className="text-ink-2">Chain id</dt><dd className="font-mono text-xs">{h.chain.chainId}</dd></div>
            <div className="flex justify-between py-2"><dt className="text-ink-2">Signer</dt><dd className="font-mono text-xs">{h.chain.signer}</dd></div>
            <div className="flex justify-between py-2"><dt className="text-ink-2">Registry</dt><dd className="font-mono text-xs">{h.chain.registryAddress}</dd></div>
          </dl>
        )}
      </Panel>

      <div className="col-span-12 xl:col-span-4 grid gap-4 content-start">
        <Panel title="Services" description={`Overall: ${statusTone[h.status].label.toLowerCase()}`}>
          <ul className="divide-y divide-line">
            {h.services.map((s) => (
              <li key={s.name} className="flex items-center justify-between gap-4 py-2 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <div className="text-sm text-ink">{s.name}</div>
                  <div className="text-xs text-ink-3">{s.note}</div>
                </div>
                <Badge tone={statusTone[s.status].tone} dot>
                  {statusTone[s.status].label}
                </Badge>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Background jobs">
          <ul className="divide-y divide-line">
            {h.jobs.map((j) => (
              <li key={j.name} className="flex items-center justify-between gap-4 py-2 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <div className="text-sm text-ink font-mono">{j.name}</div>
                  <div className={`text-xs ${j.lastError ? 'text-negative' : 'text-ink-3'}`}>{j.lastError ?? `Every ${j.everySeconds} s · ${j.lastRunAt ? `ran ${relative(j.lastRunAt)}` : 'not run yet'}`}</div>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
};

export const SystemHealth: React.FC = () => {
  const { data, error, refetch } = useApi(() => api.health(), [], { pollMs: 5_000 });
  const [series, setSeries] = useState<number[]>([]);
  const lastTime = useRef<string | null>(null);

  useEffect(() => {
    if (!data || data.time === lastTime.current) return;
    lastTime.current = data.time;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- appending a new measurement
    setSeries((s) => [...s, data.chain.latencyMs].slice(-SAMPLES));
  }, [data]);

  return (
    <AppLayout title="System health" description="The ledger, audit log, key custody and the services behind BlockExam, measured live">
      <QueryState data={data} error={error} onRetry={refetch}>
        {(h) => <Content h={h} series={series} />}
      </QueryState>
    </AppLayout>
  );
};

export default SystemHealth;
