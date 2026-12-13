import React, { useRef, useState } from 'react';
import { gsap, useGSAP, NO_MOTION_QUERY } from '../../lib/motion';

export interface DayPoint {
  date: string; // ISO date
  sealed: number;
  released: number;
}

const W = 720;
const H = 300;
const PAD = { top: 16, bottom: 28, left: 28, right: 4 };

const dayLabel = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/**
 * Mirrored bars: papers sealed above the axis (accent), papers released
 * below it (neutral). Hovering a day shows its exact counts.
 */
export const SealReleaseChart: React.FC<{ data: DayPoint[] }> = ({ data }) => {
  const ref = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  const max = Math.max(...data.flatMap((d) => [d.sealed, d.released]), 1);
  const top = Math.ceil(max / 2) * 2;
  const innerW = W - PAD.left - PAD.right;
  const half = (H - PAD.top - PAD.bottom) / 2;
  const axisY = PAD.top + half;
  const slot = innerW / data.length;
  const barW = Math.min(18, slot * 0.5);
  const y = (v: number) => (v / top) * half;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(NO_MOTION_QUERY, () => {
        const opts = { scaleY: 0, duration: 0.6, ease: 'power3.out', stagger: 0.02, delay: 0.15 };
        gsap.from('[data-bar="up"]', { ...opts, transformOrigin: '50% 100%' });
        gsap.from('[data-bar="down"]', { ...opts, transformOrigin: '50% 0%' });
      });
      return () => mm.revert();
    },
    { scope: ref }
  );

  const focus = hover ?? data.length - 1;
  const f = data[focus];

  return (
    <div>
      <div className="flex items-baseline justify-between gap-4 mb-4">
        <div className="flex items-baseline gap-6 text-sm" aria-live="polite">
          <span className="text-ink-2 w-14">{dayLabel(f.date)}</span>
          <span className="flex items-center gap-2 text-ink">
            <span aria-hidden className="w-2 h-2 bg-accent" />
            <span className="tabular-nums font-semibold">{f.sealed}</span> sealed
          </span>
          <span className="flex items-center gap-2 text-ink-2">
            <span aria-hidden className="w-2 h-2 bg-chart" />
            <span className="tabular-nums font-semibold text-ink">{f.released}</span> released
          </span>
        </div>
        <span className="text-xs text-ink-3">Hover a day for its counts</span>
      </div>

      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={`Papers sealed and released per day over the last ${data.length} days`} onMouseLeave={() => setHover(null)}>
        {/* grid */}
        {[-top, -top / 2, top / 2, top].map((v) => {
          const gy = axisY - y(v);
          return (
            <g key={v}>
              <line x1={PAD.left} x2={W - PAD.right} y1={gy} y2={gy} className="stroke-line" />
              <text x={PAD.left - 8} y={gy + 3} textAnchor="end" className="font-mono fill-ink-3" fontSize="10">
                {Math.abs(v)}
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const cx = PAD.left + slot * i + slot / 2;
          const active = i === focus;
          return (
            <g key={d.date} onMouseEnter={() => setHover(i)}>
              <rect x={PAD.left + slot * i} y={PAD.top} width={slot} height={half * 2} className={hover === i ? 'fill-ink/[0.04]' : 'fill-transparent'} />
              <rect
                data-bar="up"
                x={cx - barW / 2}
                y={axisY - y(d.sealed)}
                width={barW}
                height={Math.max(y(d.sealed), 0)}
                className="fill-accent"
                fillOpacity={active ? 1 : 0.78}
              />
              <rect
                data-bar="down"
                x={cx - barW / 2}
                y={axisY + 1}
                width={barW}
                height={Math.max(y(d.released), 0)}
                className="fill-chart"
                fillOpacity={active ? 1 : 0.7}
              />
              {(i % 2 === 1 || i === data.length - 1) && (
                <text x={cx} y={H - 8} textAnchor="middle" className={`font-mono ${active ? 'fill-ink' : 'fill-ink-3'}`} fontSize="10">
                  {dayLabel(d.date)}
                </text>
              )}
            </g>
          );
        })}

        <line x1={PAD.left} x2={W - PAD.right} y1={axisY + 0.5} y2={axisY + 0.5} className="stroke-ink/40" />
      </svg>
    </div>
  );
};

export default SealReleaseChart;
