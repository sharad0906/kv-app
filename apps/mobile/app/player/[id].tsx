import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { PlayHeader } from '../../src/features/play/Header';
import { PlayerSection } from '../../src/features/play/PlayerSection';

/** Another player's public profile: Player section and head-to-head vs me. Progress stays private (D-80). */
export default function PublicPlayer() {
  const { t } = useTranslation(); const { id, name, sportCode } = useLocalSearchParams<{ id: string; name?: string; sportCode?: string }>(); const [sport] = useState(sportCode ?? 'BADMINTON');
  return (
    <Screen>
      <PlayHeader title={name ?? t('play.playerTitle')} />
      <Text variant="sm">{sport}</Text>
      <PlayerSection playerId={id} sportCode={sport} other />
    </Screen>
  );
}
