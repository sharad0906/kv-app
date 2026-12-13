import type { Member, Role } from './setup';
/** VB-FE-05 saved teams (D-178). Shape assumed until VB-BE-06 publishes /teams (see THREAD): members carry role, a player or a guest name. */
export type TeamMember = { role: Role; playerId?: string | null; userId?: string | null; displayName?: string | null; isGuest?: boolean; guestName?: string | null; invitePhone?: string | null };
export type Team = { id: string; name: string; sportCode?: string; isMine?: boolean; ownerName?: string | null; members: TeamMember[] };
export const TEAM_MAX_STARTERS = 9;
const label = (m: TeamMember) => m.displayName ?? m.guestName ?? '?';
/** Saved team to one side of a match: same roles, guests stay guests. */
export const teamToMembers = (team: Pick<Team, 'members'>, side: 1 | 2): Member[] => team.members.map((m) => ({
  sideNo: side, role: m.role, label: label(m),
  ...(m.isGuest || (!m.playerId && !m.userId && m.guestName) ? { guestName: label(m) } : { playerId: m.playerId ?? undefined, userId: m.userId ?? undefined }),
}));
/** Members of one side back into a team body (guests by name, people by player id or phone invite). */
export const membersToTeamBody = (name: string, sportCode: string, ms: Member[]) => ({
  name: name.trim(), sportCode,
  members: ms.map((m) => ({ role: m.role, ...(m.guestName ? { guestName: m.guestName } : m.playerId ? { playerId: m.playerId } : { invitePhone: m.invitePhone, inviteName: m.inviteName }) })),
});
export const teamsToMembers = teamToMembers;
export function validateTeam(name: string, ms: Member[]): 'name' | 'starters' | 'bench' | 'libero' | null {
  if (name.trim().length < 2) return 'name';
  const c = (r: Role) => ms.filter((m) => m.role === r).length;
  if (c('STARTER') < 1 || c('STARTER') > TEAM_MAX_STARTERS) return 'starters'; if (c('BENCH') > 4) return 'bench'; if (c('LIBERO') > 1) return 'libero'; return null;
}
/** A saved team fits a match when it has exactly N starters (bench <= 4, libero only if enabled). The creator of the match is side 1's first starter, so the team's roster is used whole. */
export const fitsMatch = (team: Pick<Team, 'members'>, teamSize: number): boolean => team.members.filter((m) => m.role === 'STARTER').length === teamSize;
export const teamLine = (t: Pick<Team, 'members'>): string => t.members.filter((m) => m.role === 'STARTER').map(label).join(', ');
