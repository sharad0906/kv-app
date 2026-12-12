import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Avatar, SectionTitle, Button, Card, ErrorState, Pill, Skeleton, Text, toast } from '@kv/ui';
import { sportLabel } from '../../src/lib/sport';
import { Screen } from '../../src/components/Screen';
import { PlayHeader } from '../../src/features/play/Header';
import { MatchCard, PlayerPicker } from '../../src/features/play/PlayParts';
import { moveInQueue, myInvite, promotable, queueable } from '../../src/features/play/util';
import { useMe } from '../../src/api/hooks';
import { usePlaySession, usePlaySessionActions } from '../../src/api/playSessions';
import { errorCode } from '../../src/lib/api';

/** Session screen: members, followers (promote to scorer), match queue with reorder, add a match, follow, close */
export default function PlaySessionScreen() {
  const { t } = useTranslation(); const { id } = useLocalSearchParams<{ id: string }>(); const q = usePlaySession(id); const act = usePlaySessionActions(id); const s = q.data;
  const meId = useMe().data?.id ?? ''; const [pick, setPick] = useState(false); const err = (e: unknown) => toast(errorMessage(errorCode(e), t), 'error');
  if (q.isLoading) return <Screen><PlayHeader title={t('ps.title')} /><Skeleton height={100} round={16} /><Skeleton height={160} round={16} /></Screen>;
  if (q.isError || !s) return <Screen><PlayHeader title={t('ps.title')} /><ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} /></Screen>;
  const creator = !!s.me?.isCreator; const open = s.status === 'OPEN'; const inv = myInvite(s); const matches = s.matches ?? []; const queue = matches.filter(queueable).map((m) => m.id);
  return (
    <Screen onRefresh={() => { void q.refetch(); }} refreshing={q.isRefetching}
      footer={creator && open ? <Button flex title={t('ps.addMatch')} onPress={() => router.push({ pathname: '/match/new', params: { sessionId: id } } as never)} testID="add-match" /> : undefined}>
      <PlayHeader title={s.name} right={<Pill label={t(`ps.s_${s.status}`)} tone={open ? 'green' : 'yellow'} />} />
      <Text variant="sm" color={colors.muted}>{[sportLabel(s.sportCode, t), s.venue, t(`ps.${s.visibility === 'PUBLIC' ? 'public' : 'private'}`), t('ps.by', { name: s.creatorName ?? '' })].filter(Boolean).join(' · ')}</Text>
      {!creator && !s.me?.memberStatus ? <Button variant={s.isFollowing ? 'secondary' : 'primary'} compact title={s.isFollowing ? t('ps.following') : t('ps.follow')} loading={act.follow.isPending} onPress={() => act.follow.mutate(!s.isFollowing, { onError: err })} testID="follow-session" /> : null}
      {s.followerCount ? <Text variant="xs" color={colors.muted}>{t('ps.followers', { n: s.followerCount })}</Text> : null}
      {inv ? (
        <Card style={{ gap: 8, backgroundColor: colors.accentSoft, borderColor: colors.accent }} testID="session-invite">
          <Text weight={800}>{t(inv === 'SCORER' ? 'ps.inviteScorer' : 'ps.inviteMember', { name: s.creatorName ?? '' })}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button flex compact variant="secondary" title={t('play.decline')} onPress={() => act.respond.mutate({ userId: meId, accept: false }, { onError: err })} />
            <Button flex compact title={t('play.accept')} testID="session-accept" onPress={() => act.respond.mutate({ userId: meId, accept: true }, { onError: err })} />
          </View>
        </Card>) : null}
      <SectionTitle title={t('ps.members')} />
      {(s.members ?? []).map((m) => (
        <Card key={`${m.userId}-${m.role}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} testID="member-row">
          <Avatar name={m.displayName ?? ''} size={32} /><Text weight={700} style={{ flex: 1 }}>{m.displayName}</Text>
          {m.role === 'SCORER' ? <Pill label={t('ps.scorerOnly')} tone="blue" /> : null}
          <Pill label={t(m.status === 'ACCEPTED' ? 'play.slotAccepted' : m.status === 'DECLINED' ? 'play.slotDeclined' : 'play.slotInvited')} tone={m.status === 'ACCEPTED' ? 'green' : 'yellow'} />
          {creator && open ? <Button compact variant="secondary" title={t('ps.remove')} onPress={() => act.remove.mutate(m.userId!, { onError: err })} /> : null}
        </Card>))}
      {creator && open ? <Button variant="secondary" title={t('ps.addMember')} onPress={() => setPick(true)} testID="add-member" /> : null}
      {creator && promotable(s).length ? (<>
        <Text weight={800}>{t('ps.followersTitle')}</Text><Text variant="xs" color={colors.muted}>{t('ps.promoteHint')}</Text>
        {promotable(s).map((f) => (
          <Card key={f.userId} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} testID="follower-row"><Text weight={700} style={{ flex: 1 }}>{f.displayName}</Text>
            <Button compact variant="secondary" title={t('ps.promote')} onPress={() => act.invite.mutate({ userId: f.userId!, role: 'SCORER' }, { onSuccess: () => toast(t('ps.promoted'), 'success'), onError: err })} testID="promote" /></Card>))}</>) : null}
      <Text variant="h2">{t('ps.queue')}</Text>
      {!matches.length ? <Text variant="sm" color={colors.muted}>{t('ps.noMatches')}</Text> : matches.map((m) => (
        <View key={m.id} style={{ gap: 4 }}>
          <MatchCard m={m} onPress={() => router.push(`/match/${m.id}` as never)} />
          {creator && open && queueable(m) ? (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button compact variant="secondary" title={t('ps.up')} disabled={queue.indexOf(m.id) <= 0} onPress={() => act.reorder.mutate(moveInQueue(queue, m.id, -1), { onError: err })} />
              <Button compact variant="secondary" title={t('ps.down')} disabled={queue.indexOf(m.id) === queue.length - 1} onPress={() => act.reorder.mutate(moveInQueue(queue, m.id, 1), { onError: err })} />
            </View>) : null}
        </View>))}
      {creator && !open ? (
        <View style={{ gap: 8 }} testID="closed-actions">
          <Button title={t('ps.reopen')} loading={act.reopen.isPending} onPress={() => act.reopen.mutate(undefined, { onError: err })} testID="reopen-session" />
          <Button variant="secondary" title={t('ps.again')} loading={act.clone.isPending} onPress={() => act.clone.mutate({}, { onSuccess: (n) => router.replace(`/play-session/${n.id}` as never), onError: err })} testID="clone-session" />
        </View>) : null}
      {creator && open ? <Button variant="secondary" title={t('ps.close')} loading={act.close.isPending} onPress={() => act.close.mutate(undefined, { onError: err })} /> : null}
      <PlayerPicker visible={pick} onClose={() => setPick(false)} sideNo={1} sportCode={s.sportCode} scorer onPick={(p) => { if (!p.userId) toast(t('play.scorerNeedsAccount'), 'error'); else act.invite.mutate({ userId: p.userId, role: 'MEMBER' }, { onSuccess: () => toast(t('ps.invited'), 'success'), onError: err }); }} />
    </Screen>
  );
}
