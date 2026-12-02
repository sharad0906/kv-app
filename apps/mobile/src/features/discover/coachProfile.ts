import type { Schemas } from '@kv/api-client';

/** The batch a coach-profile "Enrol now" should open: first with seats, else first (waitlist). */
export function enrolTarget(batches: Schemas['Batch'][]): Schemas['Batch'] | undefined {
  return batches.find((b) => (b.seatsLeft ?? 0) > 0) ?? batches[0];
}
export function seatsTone(b: Pick<Schemas['Batch'], 'seatsLeft'>): 'success' | 'warning' { return (b.seatsLeft ?? 0) > 0 ? 'success' : 'warning'; }
export const feeUnitKey = (t: Schemas['FeeType'] | undefined) => (t === 'PER_SESSION' ? 'disc.perSession' : t === 'PACKAGE' ? 'disc.perPackage' : 'disc.perMonth');
