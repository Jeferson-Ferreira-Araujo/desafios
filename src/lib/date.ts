import type { ISODate } from '@/data/types';
import { simulatedNow } from '@/dev/runtimeFlags';

/** Format a date as YYYY-MM-DD. With no argument, returns the simulated "today". */
export function todayISO(d?: Date): ISODate {
  const base = d ?? simulatedNow();
  const y = base.getFullYear();
  const m = `${base.getMonth() + 1}`.padStart(2, '0');
  const day = `${base.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function daysBetween(from: ISODate, to: ISODate): number {
  const a = new Date(`${from}T00:00:00`);
  const b = new Date(`${to}T00:00:00`);
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

export function addDays(date: ISODate, n: number): ISODate {
  const d = new Date(`${date}T00:00:00`);
  d.setDate(d.getDate() + n);
  return todayISO(d);
}

/** ISO week key like "2026-W35" — used to bucket weekly-cadence progress. */
export function weekKey(date: ISODate): string {
  const d = new Date(`${date}T00:00:00`);
  const day = (d.getDay() + 6) % 7; // Mon=0
  d.setDate(d.getDate() - day + 3);
  const firstThursday = new Date(d.getFullYear(), 0, 4);
  const week =
    1 +
    Math.round(
      ((d.getTime() - firstThursday.getTime()) / 86_400_000 -
        3 +
        ((firstThursday.getDay() + 6) % 7)) /
        7,
    );
  return `${d.getFullYear()}-W${`${week}`.padStart(2, '0')}`;
}

export function relativeTime(iso: string, now: Date = new Date()): string {
  const diff = (now.getTime() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'agora';
  if (diff < 3600) return `${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} h`;
  const d = Math.floor(diff / 86400);
  if (d === 1) return 'ontem';
  if (d < 7) return `${d} dias`;
  return `${Math.floor(d / 7)} sem`;
}

/** "1.284" / "2.4k" style compact number for community counters. */
export function compact(n: number): string {
  if (n < 1000) return `${n}`;
  if (n < 10000) return `${(n / 1000).toFixed(1).replace('.', ',')}k`;
  if (n < 1_000_000) return `${Math.round(n / 1000)}k`;
  return `${(n / 1_000_000).toFixed(1).replace('.', ',')}M`;
}

/** grouped thousands, pt-BR. */
export function grouped(n: number): string {
  return Math.round(n).toLocaleString('pt-BR');
}
