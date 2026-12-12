import { Home, Search, Calendar, Trophy, User, Users, LayoutGrid, CircleCheck, MapPin, Bell, SlidersHorizontal, ArrowLeft, Share2, Clock, Plus, QrCode, Check, Lock, Eye, TriangleAlert, Info, TrendingUp, CalendarCheck, Medal, Volleyball, Play, UserPlus, ChevronRight, Swords, ShieldCheck, CircleDot, LayoutDashboard, Heart } from 'lucide-react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors } from '@kv/theme';

type GlyphProps = { size?: number; color?: string; strokeWidth?: number; fill?: string };
/** Cricket: bat and ball. */
const CricketGlyph = ({ size = 20, color = colors.ink, strokeWidth = 2 }: GlyphProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M14.5 3.5l4 4-8.2 8.2-4-4z" /><Path d="M6.3 11.7L3 15l1.5 1.5 1.2-1.2" /><Path d="M4.2 15.8L3 21l5.2-1.2" /><Circle cx="18.5" cy="17.5" r="2.6" /><Path d="M17 16l3 3" />
  </Svg>
);
/** Badminton: shuttlecock. */
const ShuttleGlyph = ({ size = 20, color = colors.ink, strokeWidth = 2 }: GlyphProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M9 15l-3-9" /><Path d="M15 15l3-9" /><Path d="M12 15V4" /><Path d="M6 6c3-2 9-2 12 0" /><Path d="M9 15h6v2.5a3 3 0 01-6 0z" />
  </Svg>
);

const icons = { home: Home, search: Search, calendar: Calendar, trophy: Trophy, user: User, users: Users, grid: LayoutGrid, badge: CircleCheck, pin: MapPin, bell: Bell, filter: SlidersHorizontal, back: ArrowLeft, share: Share2, clock: Clock, plus: Plus, qr: QrCode, check: Check, lock: Lock, eye: Eye, alert: TriangleAlert, info: Info, trendup: TrendingUp, calcheck: CalendarCheck, medal: Medal, volleyball: Volleyball, shuttle: ShuttleGlyph, cricket: CricketGlyph, play: Play, userplus: UserPlus, chevron: ChevronRight, swords: Swords, shield: ShieldCheck, ball: CircleDot, dashboard: LayoutDashboard, heart: Heart } as const;
export type IconName = keyof typeof icons;
export function Icon({ name, size = 20, color = colors.ink, fill }: { name: IconName; size?: number; color?: string; fill?: boolean }) {
  const C = icons[name];
  return <C size={size} color={color} strokeWidth={2} fill={fill ? color : "none"} />;
}

/** Icon for a sport code (generic ball when there is no specific glyph). */
export const sportIcon = (code?: string | null): IconName => ({ VOLLEYBALL: 'volleyball', BADMINTON: 'shuttle', CRICKET: 'cricket' } as Record<string, IconName>)[code ?? ''] ?? 'ball';
