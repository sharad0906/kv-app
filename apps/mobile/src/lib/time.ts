/** IST helpers: the API stores UTC, coaches think in IST (UTC+5:30). */
const IST_MS = 330 * 60_000;
export function parseDMY(input: string): { y: number; m: number; d: number } | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(input.trim()); if (!m) return null;
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d ? { y, m: mo, d } : null;
}
export const isoDate = (p: { y: number; m: number; d: number }) => `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
/** DD/MM/YYYY + HH:MM (IST) -> UTC ISO string */
export function istToIso(date: string, time = '00:00'): string | null {
  const p = parseDMY(date); const t = /^([0-2]\d):([0-5]\d)$/.exec(time); if (!p || !t) return null;
  return new Date(Date.UTC(p.y, p.m - 1, p.d, Number(t[1]), Number(t[2])) - IST_MS).toISOString();
}
/** The IST calendar date (YYYY-MM-DD) of an instant */
export const istDate = (d: Date | string) => new Date(new Date(d).getTime() + IST_MS).toISOString().slice(0, 10);
export const istTime = (d: Date | string) => new Date(new Date(d).getTime() + IST_MS).toISOString().slice(11, 16);
export function istTimeLabel(d: Date | string): string {
  const [h, m] = istTime(d).split(':').map(Number); const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
export function addDaysIso(isoD: string, n: number): string { const d = new Date(`${isoD}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
/** Monday-first week containing isoD */
export function weekOf(isoD: string): string[] {
  const wd = (new Date(`${isoD}T00:00:00Z`).getUTCDay() + 6) % 7; const mon = addDaysIso(isoD, -wd);
  return Array.from({ length: 7 }, (_, i) => addDaysIso(mon, i));
}
export const todayIst = () => istDate(new Date());
export const toDMY = (isoD: string) => `${isoD.slice(8, 10)}/${isoD.slice(5, 7)}/${isoD.slice(0, 4)}`;
export function addMinutes(hhmm: string, delta: number): string {
  const [h, m] = hhmm.split(':').map(Number); const t = (((h * 60 + m + delta) % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}
export function scheduleLabel(entries: { weekday: number; startTime: string; durationMin: number }[], dayName: (n: number) => string): string {
  if (!entries.length) return '';
  const days = [...entries].sort((a, b) => a.weekday - b.weekday).map((e) => dayName(e.weekday)).join(' · ');
  const e = entries[0]; const [h, m] = e.startTime.split(':').map(Number); const end = addMinutes(e.startTime, e.durationMin).split(':').map(Number);
  const f = (hh: number, mm: number) => `${hh % 12 === 0 ? 12 : hh % 12}${mm ? ':' + String(mm).padStart(2, '0') : ''}`;
  return `${days}  ${f(h, m)}–${f(end[0], end[1])} ${end[0] < 12 ? 'AM' : 'PM'}`;
}
export function uuid(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => { const r = (Math.random() * 16) | 0; return (ch === 'x' ? r : (r & 3) | 8).toString(16); });
}
