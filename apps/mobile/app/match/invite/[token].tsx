import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Button, Card, ErrorState, Skeleton, Text, toast } from '@kv/ui';
import { Screen } from '../../../src/components/Screen';
import { PlayerSwitcher } from '../../../src/components/PlayerSwitcher';
import { PlayHeader } from '../../../src/features/play/Header';
import { useInvitePreview, useMatchAction } from '../../../src/api/matches';
import { useMe } from '../../../src/api/hooks';
import { useActivePlayer } from '../../../src/store/player';
import { errorCode } from '../../../src/lib/api';

/** Invite link landing: preview, pick which of my players joins (a child needs the parent), accept */
export default function InviteLanding() {
  const { t } = useTranslation(); const { token } = useLocalSearchParams<{ token: string }>(); const q = useInvitePreview(token); const p = q.data;
  const me = useMe(); const { playerId } = useActivePlayer(); const self = me.data?.players?.find((x) => x.isSelf)?.id; const join = playerId ?? self;
  const act = useMatchAction(p?.matchId ?? '');
  if (q.isLoading) return <Screen><PlayHeader title={t('play.inviteTitle')} /><Skeleton height={140} round={16} /></Screen>;
  if (q.isError || !p || p.status !== 'INVITED') return <Screen><PlayHeader title={t('play.inviteTitle')} /><ErrorState message={q.isError ? errorMessage(errorCode(q.error), t) : t('play.inviteGone')} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} /></Screen>;
  return (
    <Screen footer={<Button flex title={t('play.inviteAccept')} disabled={!join} loading={act.accept.isPending} testID="invite-accept"
      onPress={() => act.accept.mutate({ playerId: join, token }, { onSuccess: () => { toast(t('play.accepted'), 'success'); router.replace(`/match/${p.matchId}` as never); }, onError: (e) => toast(errorMessage(errorCode(e), t), 'error') })} />}>
      <PlayHeader title={t('play.inviteTitle')} />
      <Card style={{ gap: 6 }}><Text weight={800}>{t('play.inviteBody', { who: p.invitedBy ?? '', sport: p.sportCode, type: t(`play.${p.category}`) })}</Text>
        <Text variant="sm" color={colors.muted}>{p.format ? t(`play.${p.format}`) : ''}{p.pointsPerGame ? ` · ${p.pointsPerGame}` : ''}</Text></Card>
      <Text weight={800}>{t('play.inviteAs')}</Text><PlayerSwitcher />
    </Screen>
  );
}
