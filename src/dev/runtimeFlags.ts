/**
 * Ephemeral runtime overrides for the admin console. Plain module (no imports)
 * so `src/lib/date.ts` can read it without a cycle. Resets on app restart.
 */

let dayOffset = 0;
const listeners = new Set<() => void>();

export function getDayOffset(): number {
  return dayOffset;
}

export function setDayOffset(n: number): void {
  dayOffset = Math.trunc(n);
  listeners.forEach((l) => l());
}

/** "now", shifted by the simulated day offset. Use for anything date-sensitive. */
export function simulatedNow(): Date {
  return new Date(Date.now() + dayOffset * 86_400_000);
}

export function subscribeRuntimeFlags(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}
