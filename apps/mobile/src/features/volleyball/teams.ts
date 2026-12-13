import type { Schemas } from '@kv/api-client';
import type { Member, Role } from './setup';
import { POS_SHORT } from './scoring';
/** VB-FE-05 saved teams (CC-34, D-181): players or guests with a role. Teams hold no phone invites. */
export type Team = Schemas['Team']; export type TeamMember = Team['members'][number];
export const TEAM_MAX_STARTERS = 9;
const label = (m: TeamMember) => m.displayName ?? '?';
/** Playing position (D-182, optional). Not in the yaml until CC-35+, so read loosely. */
const pos = (m: TeamMember): string | undefined => (m as { playingPosition?: string | null }).playingPosition ?? undefined;
/** Saved team to roster entries (used by the team editor). Guests stay guests. */
export const teamToMembers = (team: Pick<Team, 'members'>, side: 1 | 2): Member[] => [...team.members].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).map((m) => ({
  sideNo: side, role: m.role as Role, label: label(m), ...(pos(m) ? { position: pos(m)! } : {}), ...(m.isGuest || !m.playerId ? { guestName: label(m) } : { playerId: m.playerId }),
}));
/** Editor members to POST/PATCH /teams: a player id, or a guest name. */
export const membersToTeamBody = (name: string, sportCode: string, ms: Member[]) => ({
  name: name.trim(), sportCode,
  members: ms.map((m) => ({ role: m.role, ...(m.position ? { playingPosition: m.position } : {}), ...(m.guestName ? { guestName: m.guestName } : { playerId: m.playerId! }) })),
});
export function validateTeam(name: string, ms: Member[]): 'name' | 'starters' | 'bench' | 'libero' | null {
  if (name.trim().length < 2) return 'name';
  const c = (r: Role) => ms.filter((m) => m.role === r).length;
  if (c('STARTER') < 1 || c('STARTER') > TEAM_MAX_STARTERS) return 'starters'; if (c('BENCH') > 4) return 'bench'; if (c('LIBERO') > 1) return 'libero'; return null;
}
/** A saved team fits a match when it has exactly N starters (a libero only if the match has one). */
export const fitsMatch = (team: Pick<Team, 'members' | 'counts'>, teamSize: number, libero = true): boolean => {
  const starters = team.counts?.starters ?? team.members.filter((m) => m.role === 'STARTER').length; const lib = team.counts?.libero ?? team.members.filter((m) => m.role === 'LIBERO').length;
  return starters === teamSize && (libero || lib === 0);
};
export const teamLine = (t: Pick<Team, 'members'>): string => t.members.filter((m) => m.role === 'STARTER').map((m) => (pos(m) && POS_SHORT[pos(m)!] ? `${label(m)} (${POS_SHORT[pos(m)!]})` : label(m))).join(', ');
export const startersOf = (t: Pick<Team, 'members' | 'counts'>): number => t.counts?.starters ?? t.members.filter((m) => m.role === 'STARTER').length;
