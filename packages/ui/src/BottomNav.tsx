import { Pressable, View } from 'react-native';
import { colors, size } from '@kv/theme';
import { Text } from './Text';
import { Icon, type IconName } from './Icon';

export type NavItem = { key: string; label: string; icon: IconName; badge?: number };
/** Presentational bottom nav (84px). The Expo Router tab bar renders this via tabBar prop. */
export function BottomNav({ items, active, onSelect, bottomInset = 0 }: { items: NavItem[]; active: string; onSelect: (k: string) => void; bottomInset?: number }) {
  return (
    <View accessibilityRole="tablist" style={{ height: size.bottomNav + bottomInset - (bottomInset ? 0 : 0), backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.hairline, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 10 }}>
      {items.map((i) => {
        const on = i.key === active; const c = on ? colors.primary : colors.muted;
        return (
          <Pressable key={i.key} onPress={() => onSelect(i.key)} accessibilityRole="tab" accessibilityLabel={i.label} accessibilityState={{ selected: on }}
            style={{ width: 62, alignItems: 'center', gap: 4, minHeight: size.tapMin }}>
            <Icon name={i.icon} size={20} color={c} />
            <Text size={11} weight={600} color={c}>{i.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
