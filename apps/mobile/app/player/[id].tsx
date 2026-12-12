import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button, Text, toast } from '@kv/ui';
import { useCareer, useFollowUser } from '../../src/api/matches';
import { useMe } from '../../src/api/hooks';
import { useFollows } from '../../src/api/playSessions';
import { errorMessage } from '@kv/i18n';
import { errorCode } from '../../src/lib/api';
import { Screen } from '../../src/components/Screen';
import { PlayHeader } from '../../src/features/play/Header';
import { PlayerSection } from '../../src/features/play/PlayerSection';
import { sportLabel } from '../../src/lib/sport';

/** Another player's public profile: Player section and head-to-head vs me. Progress stays private (D-80). */
export default function PublicPlayer() {
  const { t } = useTranslation(); const { id, name, sportCode, uid } = useLocalSearchParams<{ id: string; name?: string; sportCode?: string; uid?: string }>(); const career = useCareer(id, sportCode ?? 'BADMINTON'); const me = useMe(); const userId = uid || (career.data as { userId?: string | null } | undefined)?.userId || undefined; const follow = useFollowUser(userId); const follows = useFollows(); const following = !!(follows.data as { targetType?: string; targetId?: string }[] | undefined)?.some((f) => f.targetType === 'USER' && f.targetId === userId); const [sport] = useState(sportCode ?? 'BADMINTON');
  return (
    <Screen>
      <PlayHeader title={name ?? t('play.playerTitle')} />
      <Text variant="sm">{sportLabel(sport, t)}</Text>
      {userId && userId !== me.data?.id ? <Button compact variant={following ? 'secondary' : 'primary'} title={following ? t('play.following') : t('play.follow')} loading={follow.isPending} onPress={() => follow.mutate(!following, { onError: (e) => toast(errorMessage(errorCode(e), t), 'error') })} testID="follow-player" /> : null}
      <PlayerSection playerId={id} sportCode={sport} other />
    </Screen>
  );
}
