export const REJECT_TEMPLATES = ['Credential document is unreadable', 'Credential does not match the sport', 'Identity details do not match', 'Police verification missing for coaching minors', 'Other (see note)'] as const;
export type Sla = { label: string; tone: 'ok' | 'warn' | 'late' };
/** 48 h SLA indicator from slaHoursLeft */
export function slaOf(hoursLeft?: number): Sla {
  if (hoursLeft == null) return { label: '—', tone: 'ok' };
  if (hoursLeft <= 0) return { label: `Overdue by ${Math.abs(hoursLeft)} h`, tone: 'late' };
  return { label: `${hoursLeft} h left`, tone: hoursLeft <= 12 ? 'warn' : 'ok' };
}
export function canDecide(d: 'APPROVE' | 'REJECT' | 'REQUEST_INFO', reason: string): boolean { return d === 'APPROVE' || reason.trim().length > 0; }
export const isImage = (url: string) => /\.(png|jpe?g|webp)(\?|$)/i.test(url);
export const isPdf = (url: string) => /\.pdf(\?|$)/i.test(url);
