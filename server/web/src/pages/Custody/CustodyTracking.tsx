import React, { useMemo, useRef, useState } from 'react';
import { Check, Clock, ShieldCheck } from 'lucide-react';
import { AppLayout } from '../../components/layout/AppLayout';
import { Panel, Badge, StatCard, Seal } from '../../components/ui';
import { papers, custodyEvents } from '../../data/mock';
import { formatDateTime, paperStatus } from '../../data/format';
import { gsap, useGSAP, NO_MOTION_QUERY } from '../../lib/motion';

const tracked = papers.filter((p) => custodyEvents.some((e) => e.paperId === p.id));

export const CustodyTracking: React.FC = () => {
  const [paperId, setPaperId] = useState(tracked[0].id);
  const timelineRef = useRef<HTMLOListElement>(null);

  const paper = tracked.find((p) => p.id === paperId)!;
  const events = useMemo(() => custodyEvents.filter((e) => e.paperId === paperId).sort((a, b) => +new Date(a.at) - +new Date(b.at)), [paperId]);
  const verified = events.filter((e) => e.verified).length;
  const recorded = events.filter((e) => e.tx !== 'pending').length;
  const intact = verified === recorded;

  // Redraw the rail and stagger the steps whenever another paper is selected.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(NO_MOTION_QUERY, () => {
        gsap
          .timeline({ defaults: { ease: 'power3.out' } })
          .fromTo('[data-rail]', { scaleY: 0 }, { scaleY: 1, transformOrigin: 'top', duration: 0.5 })
          .from('[data-step]', { opacity: 0, y: 6, duration: 0.3, stagger: 0.05, clearProps: 'opacity,transform' }, 0.05);
      });
      return () => mm.revert();
    },
    { scope: timelineRef, dependencies: [paperId] }
  );

  return (
    <AppLayout title="Custody" description="Every hand a paper passes through, from generation to release, verified on chain">
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 grid grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard label="Papers tracked" value={tracked.length} />
          <StatCard label="Custody events" value={custodyEvents.length} hint="All recorded on chain" />
          <StatCard label={`Verified steps, ${paper.code}`} value={verified} suffix={` / ${events.length}`} />
          <StatCard label="Breaks in custody" value={0} tone="positive" hint="No gaps detected" />
        </div>

        <Panel title="Papers" className="col-span-12 xl:col-span-4" bodyClassName="px-2 pb-2">
          <ul className="space-y-0.5">
            {tracked.map((p) => {
              const active = p.id === paperId;
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => setPaperId(p.id)}
                    aria-pressed={active}
                    className={`w-full text-left px-4 py-2 rounded-lg transition-colors duration-150 ${
                      active ? 'bg-canvas shadow-[inset_4px_0_0_var(--accent)] bg-raised' : 'hover:bg-canvas'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-sm font-semibold text-ink">{p.code}</span>
                      <Badge tone={paperStatus[p.status].tone}>{paperStatus[p.status].label}</Badge>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-4">
                      <span className="text-xs text-ink-2">{p.subject}</span>
                      <Seal hash={p.hash} sealed={p.status === 'locked'} />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel
          title={`${paper.code} · chain of custody`}
          description={`${paper.subject} · ${events.length} events`}
          className="col-span-12 xl:col-span-8"
          action={
            <Badge tone={intact ? 'positive' : 'negative'} dot>
              {intact ? 'Chain intact' : 'Chain broken'}
            </Badge>
          }
        >
          <ol ref={timelineRef} className="relative mt-1">
            <span data-rail aria-hidden className="absolute left-[9px] top-2 bottom-2 w-px bg-line-strong" />
            {events.map((e) => {
              const pending = e.tx === 'pending';
              return (
                <li key={e.id} data-step className="relative grid grid-cols-[20px_1fr_auto] gap-x-4 pb-6 last:pb-0">
                  <span
                    aria-hidden
                    className={`relative z-[1] mt-0.5 w-[19px] h-[19px] rounded-full inline-flex items-center justify-center border ${
                      pending ? 'bg-surface border-line-strong text-ink-3' : 'bg-ink border-ink text-on-ink'
                    }`}
                  >
                    {pending ? <Clock size={10} strokeWidth={2} /> : <Check size={11} strokeWidth={2.5} />}
                  </span>
                  <div className="min-w-0">
                    <h3 className={`text-sm font-semibold ${pending ? 'text-ink-2' : 'text-ink'}`}>{e.stage}</h3>
                    <p className="text-sm text-ink-2 mt-0.5">{e.detail}</p>
                    <div className="mt-1 flex items-center gap-4 text-xs text-ink-3">
                      <span>{e.actor}</span>
                      <span className="font-mono">{pending ? 'Not yet on chain' : `tx ${e.tx}`}</span>
                      {e.verified && (
                        <span className="inline-flex items-center gap-1 text-positive">
                          <ShieldCheck size={12} strokeWidth={1.75} /> Verified
                        </span>
                      )}
                    </div>
                  </div>
                  <time dateTime={e.at} className="font-mono text-xs text-ink-3 whitespace-nowrap pt-0.5">
                    {formatDateTime(e.at)}
                  </time>
                </li>
              );
            })}
          </ol>
        </Panel>
      </div>
    </AppLayout>
  );
};

export default CustodyTracking;
