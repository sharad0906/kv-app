import { useEffect, useState } from 'react';
import { Share, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import type { Schemas } from '@kv/api-client';
import { Button, Card, ErrorState, Icon, Pill, SegmentedControl, Skeleton, Text, toast, Avatar, SectionTitle } from '@kv/ui';
import { Screen } from '../../../src/components/Screen';
import { PlayHeader } from '../../../src/features/play/Header';
import { CommentaryList, LangSwitch, ScoreHeader } from '../../../src/features/play/PlayParts';
import { inviteShareText, isPrivateError, startBlocked, waitingFor, mergeFeed, primaryAction, sideName, statusTone, VISIBILITIES, visibilityCapped, visibilityIcon, visibilityOf, type Visibility } from '../../../src/features/play/util';
import { useCommentary, useMatch, useMatchAction } from '../../../src/api/matches';
import { useScorerActions } from '../../../src/api/playSessions';
import { useActivePlayer } from '../../../src/store/player';
import { errorCode } from '../../../src/lib/api';
import { sportLabel } from '../../../src/lib/sport';
import { AwardsStrip } from '../../../src/features/volleyball/Awards';

/** Match hub + summary: setup status, accept/start/score/confirm actions, then the final summary with commentary */
export default function MatchHub() {
  const { t, i18n } = useTranslation(); const { id } = useLocalSearchParams<{ id: string }>(); const q = useMatch(id, true); const m = q.data; const act = useMatchAction(id); const sc = useScorerActions(id);
  const { playerId } = useActivePlayer(); const err = (e: unknown) => toast(errorMessage(errorCode(e), t), 'error');
  const [locale, setLocale] = useState<'en' | 'hi'>(i18n.language === 'hi' ? 'hi' : 'en'); const [lines, setLines] = useState<Schemas['CommentaryLine'][]>([]);
  const started = !!m && m.status !== 'SCHEDULED'; const feed = useCommentary(id, 0, locale, started);
  useEffect(() => { setLines([]); }, [locale]);
  useEffect(() => { if (feed.data) setLines(mergeFeed([], feed.data)); }, [feed.data]);
  if (q.isLoading) return <Screen><PlayHeader title={t('play.summary')} /><Skeleton height={140} round={20} /><Skeleton height={120} round={16} /></Screen>;
  if (q.isError && isPrivateError(errorCode(q.error))) return <Screen><PlayHeader title={t('play.summary')} /><ErrorState message={t('play.privateMatch')} retryLabel={t('common.back')} onRetry={() => router.back()} /></Screen>;
  if (q.isError || !m) return <Screen><PlayHeader title={t('play.summary')} /><ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} /></Screen>;
  const action = primaryAction(m); const final = m.status === 'CONFIRMED' || m.status === 'SUBMITTED' || m.status === 'DISPUTED';
  const mineInvited = (m.slots ?? []).find((s) => s.isMine && s.status === 'INVITED');
  const main = action === 'START' ? { title: t('play.start'), go: () => act.start.mutate(undefined, { onSuccess: () => router.push(`/match/${id}/score` as never), onError: err }) }
    : action === 'SCORE' ? { title: t('play.score'), go: () => router.push(`/match/${id}/score` as never) }
    : action === 'CONFIRM' ? { title: t('play.confirm'), go: () => router.push(`/match/${id}/confirm` as never) }
    : action === 'ACCEPT' && mineInvited ? { title: t('play.accept'), go: () => act.accept.mutate({ playerId: mineInvited.playerId ?? playerId ?? undefined }, { onError: err }) } : null;
  return (
    <Screen onRefresh={() => { void q.refetch(); }} refreshing={q.isRefetching}
      footer={main ? <Button flex title={main.title} loading={act.start.isPending || act.accept.isPending} onPress={main.go} testID="hub-primary" /> : startBlocked(m) ? <Button flex title={t('play.start')} disabled onPress={() => undefined} testID="hub-start-disabled" /> : undefined}>
      <PlayHeader title={t('play.summary')} right={<View style={{ flexDirection: 'row', gap: 6 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }} testID="vis-pill"><Icon name={visibilityIcon(visibilityOf(m))} size={14} color={colors.primary} /><Pill label={t(`play.vis_${visibilityOf(m)}`)} tone="blue" /></View><Pill label={t(`play.status.${m.status}`)} tone={statusTone(m.status)} /></View>} />
      <ScoreHeader slots={m.slots} gamesWon={m.gamesWon} games={m.games} score={m.games?.length ? { side1: m.games[m.games.length - 1].side1, side2: m.games[m.games.length - 1].side2 } : undefined} testID="hub-score" />
      <Text variant="sm" color={colors.muted}>{sportLabel(m.sportCode, t)} · {t(`play.${m.category}`)} · {t(`play.${m.format}`)} · {m.pointsPerGame}{m.deuce ? ' · deuce' : ''}{m.court ? ` · ${t('play.court')} ${m.court}` : ''}</Text>
      {m.me?.isCreator && (m.status === 'SCHEDULED' || m.status === 'LIVE') ? (
        <View style={{ gap: 6 }} testID="visibility-edit">
          <Text variant="sm" weight={700}>{t('play.visibility')}</Text>
          <SegmentedControl<Visibility> value={(m.visibility ?? visibilityOf(m)) as Visibility} onChange={(v) => act.setVisibility.mutate(v, { onError: err })} options={VISIBILITIES.map((v) => ({ value: v, label: t(`play.vis_${v}`) }))} />
          {visibilityCapped(m) ? <Text variant="xs" color={colors.accent} testID="visibility-capped">{t('play.visCapped')}</Text> : null}
        </View>) : null}
      {m.me?.canOptInPublic ? (
        <Card style={{ gap: 6 }} testID="public-consent"><Text weight={800}>{t('play.publicConsent')}</Text>
          <Button compact variant="secondary" title={t('play.allowPublic')} loading={act.publicConsent.isPending} onPress={() => act.publicConsent.mutate(true, { onError: err })} /></Card>) : null}
      {(m as { volleyball?: { mode?: string } }).volleyball?.mode === 'ROTATION' && m.status === 'SCHEDULED' ? <Button variant="secondary" title={t('vb.setLineup')} onPress={() => router.push(`/match/${id}/lineup` as never)} testID="set-lineup" /> : null}
      {m.status === 'LIVE' ? <Button variant="secondary" title={t('play.watchLive')} onPress={() => router.push(`/match/${id}/live` as never)} testID="watch-live" /> : null}
      {mineInvited ? <Button variant="secondary" title={t('play.decline')} loading={act.decline.isPending} onPress={() => act.decline.mutate({ playerId: mineInvited.playerId ?? playerId ?? undefined }, { onError: err })} /> : null}
      {m.me?.isPendingScorer ? (
        <Card style={{ gap: 8, backgroundColor: colors.accentSoft, borderColor: colors.accent }} testID="scorer-invite">
          <Text weight={800}>{t(m.status === 'LIVE' ? 'ps.handoverAsk' : 'ps.scorerAsk')}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button flex compact variant="secondary" title={t('play.decline')} loading={sc.decline.isPending} onPress={() => sc.decline.mutate(undefined, { onError: err })} />
            <Button flex compact title={t('play.accept')} loading={sc.accept.isPending} testID="scorer-accept" onPress={() => sc.accept.mutate(undefined, { onSuccess: () => { if (m.status === 'LIVE') router.push(`/match/${id}/score` as never); }, onError: err })} />
          </View>
        </Card>) : m.pendingScorer ? <Text variant="sm" color={colors.accent} testID="scorer-pending">{t('ps.pendingScorer', { name: m.pendingScorer.displayName ?? '' })}</Text> : null}
      <SectionTitle title={t('play.players')} />
      {(m.slots ?? []).map((s) => (
        <Card key={`${s.sideNo}-${s.slotNo}`} style={{ gap: 6 }} testID="slot-row" onPress={s.playerId && !s.isMine ? () => router.push({ pathname: '/player/[id]', params: { id: s.playerId!, name: s.displayName ?? '', sportCode: m.sportCode, uid: s.userId ?? '' } } as never) : undefined}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Avatar name={s.displayName || '?'} size={32} /><Text weight={700} style={{ flex: 1 }}>{s.displayName || s.invitePhoneMasked || '?'}{s.isMine ? ` (${t('play.you')})` : ''}{s.rating ? ` · ${s.rating}` : ''}</Text>
            <Pill label={t(s.status === 'ACCEPTED' ? 'play.slotAccepted' : s.status === 'DECLINED' ? 'play.slotDeclined' : 'play.slotInvited')} tone={s.status === 'ACCEPTED' ? 'green' : s.status === 'DECLINED' ? 'orange' : 'yellow'} />
          </View>
          {s.parentApproval === 'PENDING' ? <Text variant="xs" color={colors.accent}>{t('play.parentPending')}</Text> : null}
          {s.inviteUrl ? <Button compact variant="secondary" title={t('play.shareInvite')} onPress={() => { void Share.share({ message: inviteShareText(s.inviteUrl!, m.slots?.find((x) => x.isMine)?.displayName ?? '') }); }} /> : null}
        </Card>))}
      {m.status === 'SCHEDULED' && !m.ready ? <Text variant="sm" color={colors.muted} testID="waiting-for">{waitingFor(m).length ? t('play.waitingFor', { names: waitingFor(m).join(', ') }) : t('play.waiting')}</Text> : null}
      <Text variant="sm" color={colors.muted}>{t('play.scorerLabel')}: {m.scorer?.mode === 'USER' ? m.scorer.displayName : t('play.selfScore')}</Text>
      {final ? (
        <>
          {m.winnerSide ? <Card style={{ gap: 4 }}><Text weight={800}>{sideName(m.slots, m.winnerSide as 1 | 2)}</Text><Text variant="sm" color={colors.muted}>{m.rated ? t('play.rated') : t('play.unrated')}{m.resultReason && m.resultReason !== 'COMPLETED' ? ` · ${t(`play.${m.resultReason}`)}` : ''}</Text></Card> : null}
          {m.playerOfMatch ? <Card style={{ gap: 2 }}><Text variant="sm" color={colors.muted}>{t('play.pom')}</Text><Text weight={800}>{m.playerOfMatch.displayName}</Text></Card> : null}
          {m.disputeReason ? <Text variant="sm" color={colors.danger}>{m.disputeReason}</Text> : null}
          {m.ratingDeltas?.length ? (<><Text weight={800}>{t('play.ratingChange')}</Text>{m.ratingDeltas.map((d) => { const s = m.slots?.find((x) => x.playerId === d.playerId); return (
            <View key={d.playerId} style={{ flexDirection: 'row', justifyContent: 'space-between' }} testID="rating-delta"><Text>{s?.displayName ?? ''}</Text><Text weight={800} color={(d.delta ?? 0) >= 0 ? colors.success : colors.danger}>{d.before} → {d.after} ({(d.delta ?? 0) >= 0 ? '+' : ''}{d.delta ?? 0})</Text></View>); })}</>) : null}
        </>
      ) : null}
      {final && m.sportCode === 'VOLLEYBALL' ? <AwardsStrip matchId={m.id} mode={(m as { scoringMode?: 'QUICK' | 'DETAILED' }).scoringMode} /> : null}
      {started ? (<><SectionTitle title={t('play.commentary')} /><LangSwitch value={locale} onChange={setLocale} /><Card><CommentaryList lines={lines} empty={t('play.noCommentary')} /></Card></>) : null}
    </Screen>
  );
}
