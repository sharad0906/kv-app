import type { Schemas } from '@kv/api-client';

export type Match = Schemas['Match'];
export type Slot = Schemas['MatchSlot'];
export type Live = Schemas['MatchLive'];
export type Category = Schemas['MatchCategory'];
export type RallyResult = Schemas['RallyResult'];

export const RESULTS: RallyResult[] = ['WINNER', 'UNFORCED_ERROR', 'FORCED_ERROR', 'SERVICE_FAULT'];
export const SHOTS: Schemas['ShotType'][] = ['SMASH', 'CLEAR', 'DROP', 'NET', 'DRIVE', 'LIFT', 'SERVE'];
export const ROWS: Schemas['ZoneRow'][] = ['FRONT', 'MID', 'BACK'];
export const COLS: Schemas['ZoneCol'][] = ['LEFT', 'CENTRE', 'RIGHT'];

/** Players needed besides me: singles 1, doubles 3 (partner on my side, two opponents). */
export const otherSlots = (c: Category): { sideNo: 1 | 2 }[] => (c === 'SINGLES' ? [{ sideNo: 2 }] : [{ sideNo: 1 }, { sideNo: 2 }, { sideNo: 2 }]);

/** The side that wins the point: a winner counts for the hitter's side, any error for the other. */
export const pointWinnerFor = (result: RallyResult, hitterSide: 1 | 2): 1 | 2 => (result === 'WINNER' ? hitterSide : hitterSide === 1 ? 2 : 1);

export function sideOf(slots: Slot[] | undefined, playerId?: string): 1 | 2 | undefined {
  const s = slots?.find((x) => x.playerId === playerId); return s ? (s.sideNo as 1 | 2) : undefined;
}

/** Body for POST /matches/{id}/rallies (2 taps: last hitter + result). SERVICE_FAULT may omit the hitter (server) -> bare winner fallback. */
export function rallyBody(slots: Slot[] | undefined, hitterId: string | undefined, result: RallyResult, server?: { sideNo?: number; serverPlayerId?: string | null }): Schemas['RallyCreate'] | null {
  const hitter = result === 'SERVICE_FAULT' ? (hitterId ?? server?.serverPlayerId ?? undefined) : hitterId;
  const side = sideOf(slots, hitter ?? undefined); if (!hitter || !side) return null;
  return { lastHitterPlayerId: hitter, result, pointWinnerSide: pointWinnerFor(result, side) };
}

export const bareBody = (side: 1 | 2): Schemas['RallyCreate'] => ({ pointWinnerSide: side });

/** Banner for the scorer pad / live view. */
export function momentBanner(l?: Pick<Live, 'gamePointSide' | 'matchPointSide' | 'matchOver'>): 'MATCH_POINT' | 'GAME_POINT' | null {
  if (!l || l.matchOver) return null; if (l.matchPointSide) return 'MATCH_POINT'; if (l.gamePointSide) return 'GAME_POINT'; return null;
}

/** Volleyball team name of a side (CC-32 teamNames), if any. */
export const vbTeamName = (m: { volleyball?: { teamNames?: { side1?: string | null; side2?: string | null } } | null } | undefined, side: 1 | 2): string => (m?.volleyball?.teamNames?.[`side${side}` as 'side1'] ?? '').trim();
/** Side label for a match: the team name for volleyball, else the players (badminton unchanged). */
export const sideNameM = (m: { slots?: Slot[]; volleyball?: { teamNames?: { side1?: string | null; side2?: string | null } } | null } | undefined, side: 1 | 2): string => vbTeamName(m, side) || sideName(m?.slots, side);
/** Display names per side, e.g. "Asha / Ravi". */
export const sideName = (slots: Slot[] | undefined, side: 1 | 2): string => (slots ?? []).filter((s) => s.sideNo === side).map((s) => s.displayName || s.initials || '?').join(' / ') || `Side ${side}`;

export const gamesLabel = (games: Schemas['MatchGameScore'][] | undefined): string => (games ?? []).map((g) => `${g.side1}-${g.side2}`).join('  ');

/** Merge a commentary poll into the list: drop retracted lines, append new, sorted by seq, no duplicates. */
export function mergeFeed(prev: Schemas['CommentaryLine'][], feed?: Pick<Schemas['CommentaryFeed'], 'items' | 'retractedSeqs'>): Schemas['CommentaryLine'][] {
  if (!feed) return prev; const gone = new Set(feed.retractedSeqs ?? []); const m = new Map<number, Schemas['CommentaryLine']>();
  for (const x of prev) if (!gone.has(x.seq)) m.set(x.seq, x);
  for (const x of feed.items ?? []) if (!gone.has(x.seq)) m.set(x.seq, x);
  return [...m.values()].sort((a, b) => a.seq - b.seq);
}
export const lastSeq = (l: { seq: number }[]) => l.reduce((n, x) => Math.max(n, x.seq), 0);

export const isMoment = (k: Schemas['CommentaryKind']) => k !== 'RALLY';

export type StatusTone = 'blue' | 'green' | 'orange' | 'yellow';
export const statusTone = (s: Schemas['MatchStatus']): StatusTone => ({ SCHEDULED: 'blue', LIVE: 'orange', SUBMITTED: 'yellow', CONFIRMED: 'green', DISPUTED: 'orange', VOIDED: 'yellow' } as const)[s];

/** Hours (rounded up) left to the 48 h confirm deadline; null when unknown or passed. */
export function hoursLeft(deadlineAt?: string | null, now = Date.now()): number | null {
  if (!deadlineAt) return null; const ms = Date.parse(deadlineAt) - now; return ms > 0 ? Math.ceil(ms / 3_600_000) : null;
}

/** Which primary action the match hub shows for me. */
/** A player on a self-scored match may start and score even when the server flag is missing. */
export const canScoreMatch = (m: Match): boolean => !!m.me?.canScore || !!(m.me as { canStart?: boolean } | undefined)?.canStart || (m.scorer?.mode === 'SELF' && !!m.me?.sideNo && m.ready && (m.status === 'SCHEDULED' || m.status === 'LIVE'));
export function primaryAction(m: Match): 'ACCEPT' | 'START' | 'SCORE' | 'SUBMIT' | 'CONFIRM' | 'WATCH' | 'NONE' {
  const me = m.me ?? {};
  if (m.status === 'SUBMITTED' && me.canConfirm) return 'CONFIRM';
  if (m.status === 'SCHEDULED') { if (!m.ready) return me.needsMyAction ? 'ACCEPT' : 'NONE'; return (me as { canStart?: boolean }).canStart || canScoreMatch(m) ? 'START' : 'NONE'; }
  if (m.status === 'LIVE') return canScoreMatch(m) ? 'SCORE' : 'WATCH';
  return 'NONE';
}

/** Normalise a typed value into a search query: 10 digit phone, or a player id (QR code text), else a name. */
export function classifyQuery(q: string): 'PHONE' | 'PLAYER_ID' | 'NAME' | 'TOO_SHORT' {
  const s = q.trim(); if (/^[6-9]\d{9}$/.test(s.replace(/\D/g, '')) && /^[+\d\s-]+$/.test(s)) return 'PHONE';
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)) return 'PLAYER_ID';
  return s.length >= 2 ? 'NAME' : 'TOO_SHORT';
}
export const phone10 = (s: string) => s.replace(/\D/g, '').slice(-10);
export const validPhone = (s: string) => /^[6-9]\d{9}$/.test(phone10(s));

/** QR text may be a bare id or a whistleup://players/<id> link. */
export function playerIdFromQr(text: string): string | null {
  const m = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i.exec(text); return m ? m[1] : null;
}

export type Pick1 = { sideNo: 1 | 2; playerId?: string; invitePhone?: string; inviteName?: string; label: string; userId?: string | null };
/** Create body from the setup form. Returns the first problem key when incomplete. */
export function buildCreate(f: { sportCode: string; category: Category; format: Schemas['MatchFormat']; pointsPerGame: 11 | 15 | 21; deuce: boolean; fun: boolean; locale?: 'en' | 'hi'; myPlayerId?: string; picks: Pick1[]; scorerMode: 'SELF' | 'USER'; scorer?: Pick1; scoringMode?: ScoringMode; visibility?: Visibility; inSession?: boolean }): { body?: Schemas['MatchCreate']; error?: 'players' | 'scorer' } {
  if (f.picks.length < otherSlots(f.category).length) return { error: 'players' };
  if (f.scorerMode === 'USER' && !f.scorer?.userId) return { error: 'scorer' };
  return { body: ({
    sportCode: f.sportCode as never, category: f.category, format: f.format, pointsPerGame: f.pointsPerGame, deuce: f.deuce, funCommentary: f.fun, locale: f.locale, myPlayerId: f.myPlayerId,
    players: f.picks.map((p) => ({ sideNo: p.sideNo, ...(f.inSession && p.userId ? { userId: p.userId } : p.playerId ? { playerId: p.playerId } : { invitePhone: p.invitePhone, inviteName: p.inviteName }) }) as never),
    scorerMode: f.scorerMode, scoringMode: f.scoringMode ?? defaultScoringMode(f.scorerMode), ...(f.visibility ? { visibility: f.visibility } : {}), ...(f.scorerMode === 'USER' ? { scorerUserId: f.scorer!.userId! } : {}),
  }) };
}

export const inviteShareText = (url: string, who: string) => `${who} invited you to a match on Whistle-Up. Join and accept: ${url}`;

/** Home: submitted matches waiting for me. */
export const awaitingMe = (items?: Match[]): Match[] => (items ?? []).filter((m) => m.status === 'SUBMITTED' && m.me?.needsMyAction);
/** Home: only LIVE matches go in the "Live now" strip (never Phase 1 sessions). */
export const liveOnly = (items?: Match[]): Match[] => (items ?? []).filter((m) => m.status === 'LIVE');
/** Home: the Player rating tile appears after the first rated match. */
export const showRatingTile = (c?: { rating?: number | null; ratedMatches?: number }): boolean => !!c && c.rating != null && (c.ratedMatches ?? 0) > 0;

// ---- tournaments (P2-B) ----
type Entry = Schemas['CompetitionEntry']; type Comp = Schemas['Competition'];
export const isDoubles = (c: Category) => c !== 'SINGLES';
export const entriesOpen = (c?: Pick<Comp, 'status'>) => c?.status === 'ENTRIES_OPEN';
/** Entry the viewer can accept: they are the invited partner (second player) or a parent of one, and it is still pending. */
export const canAcceptEntry = (e: Entry, myPlayerIds: string[]): boolean => (e.status === 'PENDING_PARTNER' || e.status === 'PENDING_PARENT') && (e.players ?? []).slice(1).some((p) => myPlayerIds.includes(p.playerId))
export const myEntry = (entries: Entry[] | undefined, category: Category, myPlayerIds: string[]): Entry | undefined => (entries ?? []).find((e) => e.category === category && e.status !== 'WITHDRAWN' && (e.players ?? []).some((p) => myPlayerIds.includes(p.playerId)));
export const entryLabel = (e: Entry): string => (e.players ?? []).map((p) => p.displayName).join(' / ');
/** Slots are empty for later knockout rounds until feeders finish. */
export const slotsReady = (m: Match, side: 1 | 2): boolean => (m.slots ?? []).some((s) => s.sideNo === side && (s.playerId || s.invitePhoneMasked));
/** Volleyball sides show the team name (CC-32 teamNames); badminton unchanged. */
export const sideLabel = (m: Match, side: 1 | 2, tbd: string): string => vbTeamName(m, side) || (slotsReady(m, side) ? sideName(m.slots, side) : tbd);
export const statusFilters = ['ALL', 'ENTRIES_OPEN', 'LIVE', 'COMPLETED'] as const;
export const pctText = (n?: number | null) => (n == null ? '–' : `${Math.round(n * 100)}%`);
export const perMatch = (n?: number) => (n == null ? '–' : (Math.round(n * 10) / 10).toString());
/** H2H headline: "2-1" with points. */
export const h2hRecord = (h?: { wins?: number; losses?: number }) => `${h?.wins ?? 0}-${h?.losses ?? 0}`;

// ---- play sessions (section 12) ----
type PS = Schemas['PlaySession'];
export type Eligible = { userId: string; displayName: string; kind: 'MEMBER' | 'FOLLOWER' };
/** Scorer candidates: accepted members (incl. promoted scorers) and followers, minus anyone playing in that match, minus the caller when they play. */
export function eligibleScorers(s: Pick<PS, 'members' | 'followers'> | undefined, playingUserIds: (string | undefined | null)[]): Eligible[] {
  const out = new Map<string, Eligible>(); const skip = new Set(playingUserIds.filter(Boolean) as string[]);
  for (const m of s?.members ?? []) if (m.status === 'ACCEPTED' && m.userId && !skip.has(m.userId)) out.set(m.userId, { userId: m.userId, displayName: m.displayName ?? '', kind: 'MEMBER' });
  for (const f of s?.followers ?? []) if (f.userId && !skip.has(f.userId) && !out.has(f.userId)) out.set(f.userId, { userId: f.userId, displayName: f.displayName ?? '', kind: 'FOLLOWER' });
  return [...out.values()];
}
/** Followers the creator can promote: not already invited or a member. */
export const promotable = (s: Pick<PS, 'members' | 'followers'> | undefined) => (s?.followers ?? []).filter((f) => !(s?.members ?? []).some((m) => m.userId === f.userId));
/** Move one queued match up or down (unfinished matches only reorder among themselves). */
export function moveInQueue(ids: string[], id: string, dir: -1 | 1): string[] { const i = ids.indexOf(id); const j = i + dir; if (i < 0 || j < 0 || j >= ids.length) return ids; const a = [...ids]; [a[i], a[j]] = [a[j], a[i]]; return a; }
export const queueable = (m: Match) => m.status === 'SCHEDULED' || m.status === 'LIVE';
export const myInvite = (s: PS | undefined) => (s?.me?.memberStatus === 'INVITED' ? (s.me.memberRole === 'SCORER' ? 'SCORER' : 'MEMBER') : null);


// ---- scoring mode (D-93) ----
export type ScoringMode = 'QUICK' | 'DETAILED';
/** Quick is the default for self-scored matches, Detailed when someone else scores. */
export const defaultScoringMode = (scorerMode: 'SELF' | 'USER'): ScoringMode => (scorerMode === 'SELF' ? 'QUICK' : 'DETAILED');
export const scoringModeOf = (m?: { scoringMode?: string | null; scorer?: { mode?: string } }): ScoringMode => ((m?.scoringMode as ScoringMode | undefined) ?? defaultScoringMode(m?.scorer?.mode === 'USER' ? 'USER' : 'SELF'));

// ---- match card context (date/time, tournament/session, ordering) ----
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']; const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dm = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
const hm = (d: Date) => { const h = d.getHours(); return `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
type When = { status?: string; scheduledAt?: string | null; startedAt?: string | null; endedAt?: string | null; createdAt?: string | null };
export type WhenLabels = { played: string; created: string; liveStarted: string };
const EN_WHEN: WhenLabels = { played: 'Played', created: 'Created', liveStarted: 'Live \u00b7 started' };
const dayTime = (d: Date) => `${DAYS[d.getDay()]} ${dm(d)} \u00b7 ${hm(d)}`;
/**
 * Always a time line: 'Mon 14 Dec \u00b7 7:00 PM' (scheduled), 'Created Sat 12 Dec \u00b7 3:40 PM' (no schedule),
 * 'Live \u00b7 started 3:42 PM', 'Played 12 Dec' (finished).
 */
export function matchWhen(m: When, l: WhenLabels = EN_WHEN): string {
  if (m.status === 'SCHEDULED') {
    if (m.scheduledAt) return dayTime(new Date(m.scheduledAt));
    return m.createdAt ? `${l.created} ${dayTime(new Date(m.createdAt))}` : '';
  }
  if (m.status === 'LIVE') { const iso = m.startedAt ?? m.createdAt; return iso ? `${l.liveStarted} ${hm(new Date(iso))}` : ''; }
  const iso = m.endedAt ?? m.startedAt ?? m.scheduledAt ?? m.createdAt; return iso ? `${l.played} ${dm(new Date(iso))}` : '';
}
/** 'Kochi Open · QF' or the session name. */
export function matchContext(m: { competitionName?: string | null; roundName?: string | null; sessionName?: string | null }): string {
  if (m.competitionName) return [m.competitionName, m.roundName].filter(Boolean).join(' · ');
  return m.sessionName ?? '';
}
const rankOf = (s?: string, liveFirst = false) => (liveFirst ? (s === 'LIVE' ? 0 : s === 'SCHEDULED' ? 1 : 2) : s === 'SCHEDULED' ? 0 : s === 'LIVE' ? 1 : 2);
/** Upcoming soonest first, then live, then recent results (newest first). */
export function sortMatches<T extends When>(items: T[], liveFirst = false): T[] {
  const t = (x?: string | null, d = Infinity) => (x ? new Date(x).getTime() : d);
  return [...items].sort((a, b) => rankOf(a.status, liveFirst) - rankOf(b.status, liveFirst) || (a.status === 'SCHEDULED' ? t(a.scheduledAt) - t(b.scheduledAt) : a.status !== 'LIVE' ? t(b.endedAt ?? b.startedAt, 0) - t(a.endedAt ?? a.startedAt, 0) : 0));
}

// ---- visibility (D-96) ----
export type Visibility = 'PUBLIC' | 'FOLLOWERS' | 'PRIVATE';
export const VISIBILITIES: Visibility[] = ['PUBLIC', 'FOLLOWERS', 'PRIVATE'];
/** Friendlies default to followers; a tournament match inherits the tournament (public). */
export const defaultVisibility: Visibility = 'FOLLOWERS';
export const visibilityOf = (m?: { visibility?: string | null; effectiveVisibility?: string | null }): Visibility => ((m?.effectiveVisibility ?? m?.visibility ?? defaultVisibility) as Visibility);
export const visibilityIcon = (v: Visibility): 'eye' | 'users' | 'lock' => (v === 'PUBLIC' ? 'eye' : v === 'PRIVATE' ? 'lock' : 'users');
/** The creator picked something wider than the server allows (a minor caps PUBLIC at followers). */
export const visibilityCapped = (m?: { visibility?: string | null; effectiveVisibility?: string | null }): boolean => !!m?.visibility && !!m?.effectiveVisibility && m.visibility !== m.effectiveVisibility;
export const isPrivateError = (code?: string): boolean => code === 'NOT_FOUND' || code === 'FORBIDDEN';

// ---- Home: live strip excludes my own matches; a single resume-scoring card ----
const involved = (m: Match): boolean => !!m.me && (m.me.sideNo != null || !!m.me.isScorer || !!m.me.canScore || !!m.me.isCreator);
/** 'Live now' is for matches to watch: not ones I am playing in, scoring or created. */
export const liveToWatch = (items?: Match[], mineIds: string[] = []): Match[] => (items ?? []).filter((m) => m.status === 'LIVE' && !involved(m) && !mineIds.includes(m.id!));
/** The live match I am scoring right now (first one), if any. */
export const scoringNow = (items?: Match[]): Match | undefined => (items ?? []).find((m) => m.status === 'LIVE' && canScoreMatch(m));

// ---- play sessions: members as chips, waiting names, reopen ----
export type MemberChip = { userId: string; label: string; pending: boolean };
/** Session members the creator can add to a match: accepted first, invited ('Pending') after; never me or someone already picked. */
export function memberChips(s: Pick<PS, 'members'> | undefined, meId?: string, taken: (string | null | undefined)[] = []): MemberChip[] {
  const skip = new Set([meId, ...taken].filter(Boolean) as string[]);
  const ms = (s?.members ?? []).filter((m) => m.userId && m.status !== 'DECLINED' && !skip.has(m.userId) && m.role !== 'SCORER');
  return [...ms.filter((m) => m.status === 'ACCEPTED'), ...ms.filter((m) => m.status !== 'ACCEPTED')].map((m) => ({ userId: m.userId!, label: m.displayName ?? '', pending: m.status !== 'ACCEPTED' }));
}
/** Names of the players who have not accepted yet ('Waiting for X to accept'). */
export const waitingFor = (m: { slots?: { status?: string; displayName?: string | null; invitePhoneMasked?: string | null }[] }): string[] =>
  (m.slots ?? []).filter((x) => x.status === 'INVITED').map((x) => x.displayName || x.invitePhoneMasked || '').filter(Boolean);
/** A disabled Start is worth showing to someone who could start once everyone has accepted. */
export const startBlocked = (m: Match): boolean => m.status === 'SCHEDULED' && !m.ready && !!m.me && (!!m.me.isCreator || !!m.me.isScorer || m.me.sideNo != null) && !m.me.needsMyAction;

// ---- scorecard-style live card ----
export type LiveCardRow = { name: string; gamesWon: number; current: number; lead: boolean };
export type LiveCardModel = { context: string; meta: string; rows: [LiveCardRow, LiveCardRow] };
const FORMAT_WORDS: Record<string, string> = { SINGLE_GAME: '1 game', BEST_OF_3: 'Best of 3', BEST_OF_5: 'Best of 5' };
/** Header context: 'Kochi Open \u00b7 QF', the session name, or 'Friendly'. */
export const liveContext = (m: { competitionName?: string | null; roundName?: string | null; sessionName?: string | null }, friendly = 'Friendly'): string => matchContext(m) || friendly;
/** 'Today 3:41 PM | Best of 3 \u00b7 21 | Venue, Kochi' (missing parts are left out). */
export function liveMeta(m: When & { format?: string; pointsPerGame?: number | null; court?: string | null; venueName?: string | null; cityName?: string | null }, now = new Date(), today = 'Today', fmt?: string): string {
  const iso = m.startedAt ?? m.scheduledAt ?? m.createdAt; let when = '';
  if (iso) { const d = new Date(iso); const same = d.toDateString() === now.toDateString(); when = same ? `${today} ${hm(d)}` : dayTime(d); }
  const f = [fmt ?? (m.format ? FORMAT_WORDS[m.format] : ''), m.pointsPerGame ? `${m.pointsPerGame}` : ''].filter(Boolean).join(' \u00b7 ');
  const where = [m.venueName ?? m.court, m.cityName].filter(Boolean).join(', ');
  return [when, f, where].filter(Boolean).join(' | ');
}
/** One row per side; the side ahead in the current game (ties: games won) is the leader and shown bold. */
export function liveRows(m: Pick<Match, 'slots' | 'games' | 'gamesWon'>): [LiveCardRow, LiveCardRow] {
  const last = (m.games ?? [])[(m.games ?? []).length - 1]; const c1 = last?.side1 ?? 0; const c2 = last?.side2 ?? 0; const g1 = m.gamesWon?.side1 ?? 0; const g2 = m.gamesWon?.side2 ?? 0;
  const lead1 = c1 !== c2 ? c1 > c2 : g1 > g2; const lead2 = c1 !== c2 ? c2 > c1 : g2 > g1;
  return [{ name: sideName(m.slots, 1), gamesWon: g1, current: c1, lead: lead1 }, { name: sideName(m.slots, 2), gamesWon: g2, current: c2, lead: lead2 }];
}

// ---- unified scorecard card (live, upcoming, finished) ----
export type CardRow = { name: string; games: number[]; gamesWon: number; current: number; lead: boolean };
export type CardModel = { context: string; meta: string; rows: [CardRow, CardRow]; showScore: boolean };
/** Date part for any status: 'Today 3:41 PM' / 'Mon 14 Dec \u00b7 7:00 PM' / 'Created ...' / 'Played 12 Dec'. */
export function cardWhen(m: When, labels: WhenLabels & { today: string }, now = new Date()): string {
  const near = (iso: string) => { const d = new Date(iso); return d.toDateString() === now.toDateString() ? `${labels.today} ${hm(d)}` : dayTime(d); };
  if (m.status === 'LIVE') { const iso = m.startedAt ?? m.createdAt; return iso ? near(iso) : ''; }
  if (m.status === 'SCHEDULED' && m.scheduledAt) return near(m.scheduledAt);
  return matchWhen(m, labels);
}
/** 'Today 3:41 PM | Best of 3 \u00b7 21 | Venue, City' for any card (missing parts are left out). */
export function cardMeta(m: When & { format?: string; pointsPerGame?: number | null; court?: string | null; venueName?: string | null; cityName?: string | null }, labels: WhenLabels & { today: string }, fmt?: string, now = new Date()): string {
  const f = [fmt ?? (m.format ? FORMAT_WORDS[m.format] : ''), m.pointsPerGame ? `${m.pointsPerGame}` : ''].filter(Boolean).join(' \u00b7 ');
  const where = [m.venueName ?? m.court, m.cityName].filter(Boolean).join(', ');
  return [cardWhen(m, labels, now), f, where].filter(Boolean).join(' | ');
}
/** Rows with scores; finished matches mark the winner, live ones the side ahead. SCHEDULED shows no score. */
export function cardRows(m: Pick<Match, 'slots' | 'games' | 'gamesWon' | 'status'> & { winnerSide?: number | null; volleyball?: Match['volleyball'] }): [CardRow, CardRow] {
  const games = m.games ?? []; const last = games[games.length - 1]; const c1 = last?.side1 ?? 0; const c2 = last?.side2 ?? 0; const g1 = m.gamesWon?.side1 ?? 0; const g2 = m.gamesWon?.side2 ?? 0;
  const done = m.status !== 'LIVE' && m.status !== 'SCHEDULED';
  const lead = (n: 1 | 2): boolean => (done && m.winnerSide ? m.winnerSide === n : n === 1 ? (c1 !== c2 ? c1 > c2 : g1 > g2) : (c1 !== c2 ? c2 > c1 : g2 > g1));
  return [{ name: sideNameM(m, 1), games: games.map((g) => g.side1), gamesWon: g1, current: c1, lead: lead(1) }, { name: sideNameM(m, 2), games: games.map((g) => g.side2), gamesWon: g2, current: c2, lead: lead(2) }];
}

/** 'Venue, City' for a card's own line; falls back to the court. */
export const cardVenue = (m: { venueName?: string | null; cityName?: string | null; court?: string | null }): string => [m.venueName ?? m.court, m.cityName].filter(Boolean).join(', ');
