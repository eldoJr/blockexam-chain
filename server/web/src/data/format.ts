import type { Tone } from '../components/ui/badge';
import type { PaperStatus, Severity } from '../lib/api';

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) + ' UTC';

export const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });

export const formatTime = (iso: string) => new Date(iso).toISOString().slice(11, 16);

export const shortHash = (h: string, head = 6, tail = 4) => (h.length > head + tail + 2 ? `${h.slice(0, head)}…${h.slice(-tail)}` : h);

export const paperStatus: Record<PaperStatus, { label: string; tone: Tone }> = {
  sealing: { label: 'Sealing', tone: 'caution' },
  sealed: { label: 'Sealed', tone: 'strong' },
  released: { label: 'Released', tone: 'positive' },
  archived: { label: 'Archived', tone: 'neutral' },
  revoked: { label: 'Revoked', tone: 'negative' },
  failed: { label: 'Failed', tone: 'negative' },
};

export const severity: Record<Severity, { label: string; tone: Tone }> = {
  critical: { label: 'Critical', tone: 'negative' },
  high: { label: 'High', tone: 'caution' },
  medium: { label: 'Medium', tone: 'neutral' },
  low: { label: 'Low', tone: 'neutral' },
};

/** "6d 04:12:09" style countdown. */
export function countdown(ms: number) {
  if (ms <= 0) return 'Released';
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const hh = String(Math.floor((s % 86400) / 3600)).padStart(2, '0');
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${d}d ${hh}:${mm}:${ss}`;
}

export const relative = (iso: string, now = Date.now()) => {
  const s = Math.round((now - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
};
