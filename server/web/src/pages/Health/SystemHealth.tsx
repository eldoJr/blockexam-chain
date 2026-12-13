import React, { useEffect, useRef, useState } from 'react';
import { AppLayout } from '../../components/layout/AppLayout';
import { Panel, Badge, StatCard, DataTable, CircularProgress, ProgressBar } from '../../components/ui';
import type { Column, Tone } from '../../components/ui';
import { nodes, services } from '../../data/mock';
import type { NetworkNode, Service } from '../../data/mock';
import { gsap, useGSAP, NO_MOTION_QUERY } from '../../lib/motion';

const nodeStatus: Record<NetworkNode['status'], { label: string; tone: Tone }> = {
  online: { label: 'Online', tone: 'positive' },
  degraded: { label: 'Degraded', tone: 'caution' },
  offline: { label: 'Offline', tone: 'negative' },
};
const serviceStatus: Record<Service['status'], { label: string; tone: Tone }> = {
  operational: { label: 'Operational', tone: 'positive' },
  degraded: { label: 'Degraded', tone: 'caution' },
  down: { label: 'Down', tone: 'negative' },
};

const W = 720;
const H = 200;
const PAD = { top: 12, bottom: 12, left: 32 };
const SLA = 150; // ms

function scales(values: number[]) {
  const max = Math.max(200, ...values);
  const x = (i: number) => PAD.left + (i / (values.length - 1)) * (W - PAD.left);
  const y = (v: number) => PAD.top + (1 - v / max) * (H - PAD.top - PAD.bottom);
  return { max, x, y };
}

function smoothPath(values: number[]) {
  const { x, y } = scales(values);
  return values
    .map((v, i) => {
      if (i === 0) return `M${x(0)},${y(v)}`;
      const px = x(i - 1);
      const cx = (px + x(i)) / 2;
      return `C${cx},${y(values[i - 1])} ${cx},${y(v)} ${x(i)},${y(v)}`;
    })
    .join(' ');
}

const seedSeries = Array.from({ length: 40 }, (_, i) => 84 + Math.round(Math.sin(i / 4) * 16 + ((i * 37) % 13)));

export const SystemHealth: React.FC = () => {
  const [block, setBlock] = useState(4_218_330);
  const [series, setSeries] = useState<number[]>(seedSeries);
  const lineRef = useRef<SVGPathElement>(null);
  const chartRef = useRef<HTMLDivElement>(null);

  // Simulated live feed: a new block about every 3 s.
  useEffect(() => {
    const t = setInterval(() => {
      setBlock((b) => b + 1);
      setSeries((s) => [...s.slice(1), 80 + Math.round(Math.random() * 44)]);
    }, 3000);
    return () => clearInterval(t);
  }, []);

  // Draw the latency line in once on mount.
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
  const online = nodes.filter((n) => n.status === 'online').length;
  const avgLatency = Math.round(nodes.reduce((a, n) => a + n.latency, 0) / nodes.length);
  const last = series[series.length - 1];
  const p95 = [...series].sort((a, b) => a - b)[Math.floor(series.length * 0.95) - 1];
  const linePath = smoothPath(series);
  const areaPath = `${linePath} L${x(series.length - 1)},${H - PAD.bottom} L${x(0)},${H - PAD.bottom} Z`;

  const columns: Column<NetworkNode>[] = [
    { key: 'name', header: 'Validator', render: (n) => <span className="font-mono text-xs font-medium text-ink">{n.name}</span> },
    { key: 'region', header: 'Region', render: (n) => <span className="font-mono text-xs">{n.region}</span> },
    { key: 'lat', header: 'Latency', align: 'right', render: (n) => <span className={n.latency > SLA ? 'text-caution' : ''}>{n.latency} ms</span> },
    { key: 'peers', header: 'Peers', align: 'right', render: (n) => n.peers },
    { key: 'behind', header: 'Sync', align: 'right', render: (n) => (n.behind ? <span className="text-caution">{n.behind} blocks behind</span> : 'In sync') },
    { key: 'up', header: 'Uptime', align: 'right', render: (n) => `${n.uptime.toFixed(2)}%` },
    { key: 's', header: 'Status', align: 'right', render: (n) => <Badge tone={nodeStatus[n.status].tone} dot>{nodeStatus[n.status].label}</Badge> },
  ];

  return (
    <AppLayout title="System health" description="Validators, network latency and the services behind BlockExam">
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 grid grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard label="Block height" value={block} hint="New block about every 3 s" />
          <StatCard label="Validators online" value={online} suffix={` / ${nodes.length}`} tone={online === nodes.length ? 'default' : 'caution'} hint={online === nodes.length ? 'All healthy' : 'N-04 degraded'} />
          <StatCard label="Average latency" value={avgLatency} suffix=" ms" hint={`Target under ${SLA} ms`} />
          <StatCard label="Uptime, 30 days" value={99.94} decimals={2} suffix="%" hint="Target 99.90%" />
        </div>

        <Panel
          title="Network latency"
          description={`Last ${series.length} samples · p95 ${p95} ms`}
          className="col-span-12 xl:col-span-8"
          action={
            <span className="text-sm text-ink">
              <span className="font-mono tabular-nums text-xl">{last}</span> <span className="text-ink-3">ms now</span>
            </span>
          }
        >
          <div ref={chartRef}>
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={`Network latency, last ${series.length} samples, currently ${last} milliseconds`}>
              <defs>
                <linearGradient id="lat-fill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#2848c8" stopOpacity="0.10" />
                  <stop offset="100%" stopColor="#2848c8" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[0, max / 2, max].map((v) => (
                <g key={v}>
                  <line x1={PAD.left} x2={W} y1={y(v)} y2={y(v)} stroke="#18181b" strokeOpacity="0.06" />
                  <text x={PAD.left - 8} y={y(v) + 3} textAnchor="end" className="font-mono" fontSize="10" fill="#71717a">
                    {Math.round(v)}
                  </text>
                </g>
              ))}
              <line x1={PAD.left} x2={W} y1={y(SLA)} y2={y(SLA)} stroke="#a15c07" strokeOpacity="0.5" strokeDasharray="3 4" />
              <text x={W - 4} y={y(SLA) - 6} textAnchor="end" fontSize="10" fill="#a15c07">
                Target {SLA} ms
              </text>
              <path d={areaPath} fill="url(#lat-fill)" />
              <path ref={lineRef} d={linePath} fill="none" stroke="#2848c8" strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" />
              <circle cx={x(series.length - 1)} cy={y(last)} r="3.5" fill="#fff" stroke="#2848c8" strokeWidth="1.75" />
            </svg>
          </div>
        </Panel>

        <Panel title="Gateway resources" className="col-span-12 xl:col-span-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { label: 'CPU', value: 42 },
              { label: 'Memory', value: 61 },
              { label: 'Storage', value: 33 },
            ].map((r) => (
              <div key={r.label}>
                <CircularProgress value={r.value} size={68} label={`${r.label} usage`} />
                <div className="text-xs text-ink-2 mt-2">{r.label}</div>
              </div>
            ))}
          </div>
          <div className="mt-6 pt-4 border-t border-line">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-ink-2">Transaction queue</span>
              <span className="font-mono text-xs text-ink tabular-nums">12 / 100</span>
            </div>
            <ProgressBar value={12} tone="ink" label="Transaction queue" />
          </div>
        </Panel>

        <Panel title="Validators" className="col-span-12 xl:col-span-8" bodyClassName="pb-1">
          <DataTable caption="Network validator nodes" columns={columns} rows={nodes} rowKey={(n) => n.id} />
        </Panel>

        <Panel title="Services" className="col-span-12 xl:col-span-4">
          <ul className="divide-y divide-line">
            {services.map((s) => (
              <li key={s.name} className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <div className="text-sm text-ink">{s.name}</div>
                  <div className="text-xs text-ink-3">{s.note}</div>
                </div>
                <Badge tone={serviceStatus[s.status].tone} dot>
                  {serviceStatus[s.status].label}
                </Badge>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </AppLayout>
  );
};

export default SystemHealth;
