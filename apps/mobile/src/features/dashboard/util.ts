export type Part = 'morning' | 'afternoon' | 'evening';
/** IST hour -> greeting part. */
export function greetingPart(now = new Date()): Part {
  const h = new Date(now.getTime() + 330 * 60000).getUTCHours();
  return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
}
export function shiftMonth(ym: string, delta: number): string {
  const [y, m] = ym.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}
export const currentMonth = (now = new Date()) => new Date(now.getTime() + 330 * 60000).toISOString().slice(0, 7);
export function monthLabel(ym: string): string { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }); }
/** "▲ 12%" / "▼ 5%" / null when there is no previous month to compare. */
export function changeLabel(pct?: number | null): { text: string; up: boolean } | null {
  if (pct == null || !Number.isFinite(pct)) return null;
  return { text: `${pct >= 0 ? '▲' : '▼'} ${Math.abs(Math.round(pct))}%`, up: pct >= 0 };
}
export const attendanceBar = (checked = 0, expected = 0) => (expected > 0 ? Math.min(100, Math.round((checked / expected) * 100)) : 0);
export const dayLabel = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
export function renewalTone(s?: string | null): 'green' | 'yellow' | 'orange' | 'blue' { return s === 'ACTIVE' ? 'green' : s === 'RENEWAL_DUE' ? 'yellow' : s === 'LAPSED' ? 'orange' : 'blue'; }
