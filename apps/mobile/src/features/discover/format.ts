import { formatINR } from '@kv/ui';
import type { Schemas } from '@kv/api-client';

export const feeSuffixKey = (u?: Schemas['CoachCard']['feeUnit']) => (u === 'SESSION' ? 'disc.perSession' : u === 'PACKAGE' ? 'disc.perPackage' : 'disc.perMonth');
export function feeLabel(c: Pick<Schemas['CoachCard'], 'fromFeePaise' | 'feeUnit'>, t: (k: string) => string): string | undefined {
  return c.fromFeePaise == null ? undefined : `${formatINR(c.fromFeePaise)}${t(feeSuffixKey(c.feeUnit))}`;
}
export function sportQuickFilters(sports: Schemas['Sport'][], mine: string[] = []): Schemas['Sport'][] {
  const on = sports.filter((s) => s.enabled !== false);
  return [...on.filter((s) => mine.includes(s.code)), ...on.filter((s) => !mine.includes(s.code))]; // user's sports first
}
