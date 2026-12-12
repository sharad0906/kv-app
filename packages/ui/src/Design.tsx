import { Pressable, View, type ViewStyle } from 'react-native';
import { colors, radius } from '@kv/theme';
import Svg, { Circle, Ellipse } from 'react-native-svg';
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
/** Filled gold / silver / bronze disc with the rank, wrapped by laurel branches on both sides (SVG). */
function Laurel({ rank, tone }: { rank: number; tone: [string, string] }) {
  const deg = [128, 148, 168, 188, 208, 228]; const pts = deg.map((d) => { const r = (d * Math.PI) / 180; return { x: 20 + 16 * Math.cos(r), y: 20 + 16 * Math.sin(r), rot: d }; });
  return (
    <View style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }} testID="rank-badge" accessibilityLabel={`#${rank}`}>
      <Svg width={40} height={40} viewBox="0 0 40 40" style={{ position: 'absolute' }}>
        {pts.map((l, i) => <Ellipse key={`l${i}`} cx={l.x} cy={l.y} rx={2} ry={3.8} fill={tone[0]} transform={`rotate(${l.rot} ${l.x} ${l.y})`} />)}
        {pts.map((l, i) => { const mx = 40 - l.x; return <Ellipse key={`r${i}`} cx={mx} cy={l.y} rx={2} ry={3.8} fill={tone[0]} transform={`rotate(${-l.rot} ${mx} ${l.y})`} />; })}
        <Circle cx={20} cy={20} r={11} fill={tone[1]} />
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
