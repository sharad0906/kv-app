import { Home, Search, Calendar, Trophy, User, Users, LayoutGrid, CircleCheck, MapPin, Bell, SlidersHorizontal, ArrowLeft, Share2, Clock, Plus, QrCode, Check, Lock, ShieldCheck, CircleDot, LayoutDashboard } from 'lucide-react-native';
import { colors } from '@kv/theme';

const icons = { home: Home, search: Search, calendar: Calendar, trophy: Trophy, user: User, users: Users, grid: LayoutGrid, badge: CircleCheck, pin: MapPin, bell: Bell, filter: SlidersHorizontal, back: ArrowLeft, share: Share2, clock: Clock, plus: Plus, qr: QrCode, check: Check, lock: Lock, shield: ShieldCheck, ball: CircleDot, dashboard: LayoutDashboard } as const;
export type IconName = keyof typeof icons;
export function Icon({ name, size = 20, color = colors.ink }: { name: IconName; size?: number; color?: string }) {
  const C = icons[name];
  return <C size={size} color={color} strokeWidth={2} />;
}
