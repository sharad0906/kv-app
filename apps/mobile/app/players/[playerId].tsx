import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Icon, Text } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { PlayerProfile } from '../../src/features/player/PlayerProfile';

/** Coach-side S07 variant: opened from S24 students. Player basics come from the students row (coaches can't list owner players). */
export default function CoachPlayerView() {
  const { t } = useTranslation(); const { playerId, name, sportCode } = useLocalSearchParams<{ playerId: string; name?: string; sportCode?: string }>();
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/students'))} accessibilityRole="button" accessibilityLabel={t('common.back')} style={{ width: 44, height: 44, justifyContent: 'center' }}><Icon name="back" /></Pressable><Text variant="h2">{t('player.title')}</Text></View>
      <PlayerProfile coach player={{ id: playerId, displayName: name ?? '', sports: sportCode ? [{ sportCode }] : [] }} defaultSport={sportCode} />
    </Screen>
  );
}
