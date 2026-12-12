import { Pressable, View, type ViewStyle } from 'react-native';
import { colors, radius } from '@kv/theme';
import Svg, { Circle, Path } from 'react-native-svg';
import { Text } from './Text';
import { Icon, type IconName } from './Icon';

/** Section heading: bold title, optional orange count badge, optional "See all" link. */
export function SectionTitle({ title, count, action, onAction, testID }: { title: string; count?: number; action?: string; onAction?: () => void; testID?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 32 }} testID={testID}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text size={18} weight={800} accessibilityRole="header">{title}</Text>
        {count ? <View style={{ minWidth: 22, height: 22, borderRadius: 11, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }} testID="count-badge"><Text variant="xs" weight={800} color="#fff">{count}</Text></View> : null}
      </View>
      {action ? <Pressable onPress={onAction} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}><Text variant="sm" weight={800} color={colors.primary}>{action}</Text></Pressable> : null}
    </View>
  );
}

/** Soft rounded-square icon chip (peach for actions, blue for people). */
export function IconChip({ icon, tone = 'blue', size = 44 }: { icon: IconName; tone?: 'blue' | 'peach' | 'green'; size?: number }) {
  const t = tone === 'peach' ? [colors.accentSoft, colors.accent] : tone === 'green' ? [colors.successSoft, colors.success] : [colors.primarySoft, colors.primary];
  return <View style={{ width: size, height: size, borderRadius: 14, backgroundColor: t[0], alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={Math.round(size * 0.45)} color={t[1]} /></View>;
}

export type ScoreRow = { name: string; games?: number | string; points?: number | string; lead?: boolean; strong?: boolean };
/**
 * Table scoring: PLAYER / GAMES / POINTS header and one row per side.
 * `dark` sits on the navy hero; the default is for white cards. `points` hidden for upcoming matches.
 */
export function ScoreTable({ rows, labels, dark, showScores = true, style, testID }: { rows: ScoreRow[]; labels: { player: string; games: string; points: string }; dark?: boolean; showScores?: boolean; style?: ViewStyle; testID?: string }) {
  const fg = dark ? '#fff' : colors.ink; const mute = dark ? colors.heroOnMuted : colors.muted;
  return (
    <View style={[{ gap: 10, ...(dark ? { backgroundColor: colors.heroNavyRaised, borderRadius: radius.lg, padding: 14 } : {}) }, style]} testID={testID}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text variant="label" weight={700} color={mute} style={{ flex: 1, letterSpacing: 0.6 }}>{labels.player.toUpperCase()}</Text>
        {showScores ? <><Text variant="label" weight={700} color={mute} style={{ width: 64, textAlign: 'right', letterSpacing: 0.6 }}>{labels.games.toUpperCase()}</Text>
          <Text variant="label" weight={700} color={mute} style={{ width: 64, textAlign: 'right', letterSpacing: 0.6 }}>{labels.points.toUpperCase()}</Text></> : null}
      </View>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center' }} testID="score-row">
          <Text weight={r.lead ? 800 : 600} color={fg} numberOfLines={1} ellipsizeMode="tail" style={{ flex: 1 }}>{r.name}</Text>
          {showScores ? <><Text weight={600} color={mute} style={{ width: 64, textAlign: 'right' }}>{r.games ?? ''}</Text>
            <Text size={22} weight={r.lead || r.strong ? 800 : 600} color={fg} style={{ width: 64, textAlign: 'right' }}>{r.points ?? ''}</Text></> : null}
        </View>))}
    </View>
  );
}

/** Dark navy hero card (LIVE scoring). Tappable when onPress is given. */
export function HeroCard({ children, style, testID, onPress, accessibilityLabel }: { children: React.ReactNode; style?: ViewStyle; testID?: string; onPress?: () => void; accessibilityLabel?: string }) {
  const st = [{ backgroundColor: colors.heroNavy, borderRadius: radius['2xl'], padding: 16, gap: 12 }, style];
  return onPress ? <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel} style={st} testID={testID}>{children}</Pressable> : <View style={st} testID={testID}>{children}</View>;
}

/** Up / down / flat change chip (+2, -1, 0). Pass undefined to render nothing (never invent a change). */
export function ChangeChip({ value, testID }: { value?: number | null; testID?: string }) {
  if (value == null) return null;
  const up = value > 0; const down = value < 0;
  const bg = up ? colors.successSoft : down ? colors.dangerSoft : colors.segment; const fg = up ? colors.successText : down ? colors.danger : colors.muted;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: bg, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-end' }} testID={testID ?? 'change-chip'} accessibilityLabel={`${up ? '+' : ''}${value}`}>
      <Text variant="xs" weight={800} color={fg}>{up ? '▲' : down ? '▼' : '–'} {up ? '+' : down ? '−' : ''}{Math.abs(value)}</Text>
    </View>
  );
}

const MEDAL: [string, string][] = [['#D99A00', '#F7C948'], ['#8794AB', '#CDD3DD'], ['#A8622B', '#E8AA70']];
/** Filled gold / silver / bronze disc with the rank, wrapped by two leafy laurel branches (SVG, 6 leaves per side). */
const LEAF = 'M0 0 C2 -2.6 6 -2.6 8 0 C6 2.6 2 2.6 0 0Z';
function Laurel({ rank, tone }: { rank: number; tone: [string, string] }) {
  const R = 14.5; const angles = [100, 122, 144, 166, 188, 210];
  const pt = (deg: number) => { const r = (deg * Math.PI) / 180; return [20 + R * Math.cos(r), 20 + R * Math.sin(r)]; };
  const leaves = angles.flatMap((d, i) => { const [x, y] = pt(d); const tan = d + 90; const out = i % 2 === 0 ? -38 : 38; return [{ x, y, rot: tan + out }, ...(i % 2 === 0 ? [] : [{ x, y, rot: tan - 38 }])]; });
  const [sx, sy] = pt(98); const [ex, ey] = pt(214);
  return (
    <View style={{ width: 44, height: 40, alignItems: 'center', justifyContent: 'center' }} testID="rank-badge" accessibilityLabel={`#${rank}`}>
      <Svg width={44} height={40} viewBox="-2 0 44 40" style={{ position: 'absolute' }}>
        <Path d={`M${sx} ${sy} A${R} ${R} 0 0 1 ${ex} ${ey}`} stroke={tone[0]} strokeWidth={1.2} fill="none" />
        <Path d={`M${40 - sx} ${sy} A${R} ${R} 0 0 0 ${40 - ex} ${ey}`} stroke={tone[0]} strokeWidth={1.2} fill="none" />
        {leaves.map((l, i) => <Path key={`l${i}`} d={LEAF} fill={tone[0]} transform={`translate(${l.x} ${l.y}) rotate(${l.rot})`} />)}
        {leaves.map((l, i) => <Path key={`r${i}`} d={LEAF} fill={tone[0]} transform={`translate(${40 - l.x} ${l.y}) rotate(${180 - l.rot})`} />)}
        <Circle cx={20} cy={20} r={10} fill={tone[1]} />
      </Svg>
      <Text variant="xs" weight={800} color="#2A2A2A">{rank}</Text>
    </View>
  );
}
/** Rank badge: laurel wreath (gold, silver, bronze) for the top 3, a plain soft circle otherwise, solid blue for the viewer. */
export function RankBadge({ rank, me }: { rank?: number | null; me?: boolean }) {
  if (rank && rank <= 3 && !me) return <Laurel rank={rank} tone={MEDAL[rank - 1]} />;
  return (
    <View style={{ minWidth: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, backgroundColor: me ? colors.primary : colors.primarySoft }} testID="rank-badge" accessibilityLabel={`#${rank ?? ''}`}>
      <Text variant="xs" weight={800} color={me ? '#fff' : colors.ink}>{rank ?? ''}</Text>
    </View>
  );
}

/** Leaderboard column header: #, Player, Rating, Change (vs last week) on two lines. */
export function LeaderHeader({ player, rating, change, vsWeek }: { player: string; rating: string; change: string; vsWeek: string }) {
  const c = { color: colors.muted } as const;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: colors.hairline }} testID="leader-header">
      <Text variant="xs" weight={600} style={{ width: 48, ...c }}>#</Text><Text variant="xs" weight={600} style={{ flex: 1, ...c }}>{player}</Text>
      <Text variant="xs" weight={600} style={{ minWidth: 52, textAlign: 'right', ...c }}>{rating}</Text>
      <View style={{ width: 84, alignItems: 'flex-end' }}><Text variant="xs" weight={600} style={c}>{change}</Text><Text variant="label" style={c}>{vsWeek}</Text></View>
    </View>
  );
}

/** Page title (h1) with an optional orange count badge and a right-hand slot (e.g. a + button). */
export function PageTitle({ title, count, right, testID }: { title: string; count?: number; right?: React.ReactNode; testID?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }} testID={testID}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}>
        <Text variant="h1" accessibilityRole="header">{title}</Text>
        {count ? <View style={{ minWidth: 24, height: 24, borderRadius: 12, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 7 }} testID="count-badge"><Text variant="xs" weight={800} color="#fff">{count}</Text></View> : null}
      </View>
      {right}
    </View>
  );
}

/**
 * Part divider: a full-width tinted band with an icon chip and a heavy title. Sits one level above SectionTitle
 * and splits a screen into big parts (Profile: Training | Playing). Hairline + space above unless `first`.
 */
export function PartHeader({ title, icon, tone = 'blue', sub, first, testID }: { title: string; icon: IconName; tone?: 'blue' | 'peach'; sub?: string; first?: boolean; testID?: string }) {
  const [bg, fg] = tone === 'peach' ? [colors.accentSoft, colors.accent] : [colors.primarySoft, colors.primary];
  return (
    <View style={{ gap: 14, marginTop: first ? 0 : 10 }}>
      {first ? null : <View style={{ height: 1, backgroundColor: colors.border }} />}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: bg, borderRadius: radius.xl, borderLeftWidth: 5, borderLeftColor: fg, paddingVertical: 10, paddingHorizontal: 12 }} testID={testID} accessibilityRole="header">
        <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: fg, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={18} color="#fff" /></View>
        <View style={{ flex: 1 }}>
          <Text size={20} weight={800} color={colors.ink}>{title}</Text>
          {sub ? <Text variant="xs" weight={600} color={colors.muted}>{sub}</Text> : null}
        </View>
      </View>
    </View>
  );
}
