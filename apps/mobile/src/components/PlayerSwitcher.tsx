import { useEffect } from 'react';
import { Pressable, ScrollView } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { Avatar, Text } from '@kv/ui';
import { usePlayers } from '../api/family';
import { useActivePlayer } from '../store/player';

/** Active-player switcher (self + children); hidden when the user has a single player. Selection is global (zustand). */
export function PlayerSwitcher() {
  const { t } = useTranslation(); const players = usePlayers(); const { playerId, set } = useActivePlayer();
  const list = players.data ?? [];
  useEffect(() => { if (list.length && !list.some((p) => p.id === playerId)) set((list.find((p) => p.isSelf) ?? list[0]).id!); }, [list, playerId, set]);
  if (list.length < 2) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} accessibilityLabel={t('switch.label')}>
      {list.map((p) => {
        const on = p.id === playerId;
        return (
          <Pressable key={p.id} onPress={() => set(p.id!)} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={p.displayName}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 12, borderRadius: 22, backgroundColor: on ? colors.primary : colors.card, borderWidth: 1, borderColor: on ? colors.primary : colors.border }}>
            <Avatar name={p.displayName ?? ''} uri={p.avatarUrl} size="sm" />
            <Text weight={600} color={on ? '#fff' : colors.ink}>{p.isSelf ? t('switch.self') : p.firstName}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
