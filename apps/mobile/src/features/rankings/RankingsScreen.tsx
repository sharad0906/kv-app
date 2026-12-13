import { useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Avatar, ChangeChip, LeaderHeader, RankBadge, initials, BottomSheet, Button, Chip, EmptyState, ErrorState, Skeleton, SegmentedControl, Text } from '@kv/ui';
import type { Schemas } from '@kv/api-client';
import { useMe, useSports } from '../../api/hooks';
import { useLeaderboard } from '../../api/rankings';
import { PLAYER_BOARD_SPORTS, boardSports, enrolledCodes, mySports, playedCodes } from '../persona/persona';
import { AGE_BANDS, changeMark, pinnedMe, podium, type LbType, type Scope, type Sel } from './util';
import { errorCode } from '../../lib/api';

type Entry = Schemas['LeaderboardEntry'];
const Row = ({ e, me, onOpen }: { e: Entry; me?: boolean; onOpen?: (e: Entry) => void }) => {
  const c = changeMark(e.rankChange); const mine = me || e.isMe;
  return (
    <Pressable disabled={!onOpen || !!e.isPrivate} onPress={() => onOpen?.(e)} accessibilityRole={onOpen ? 'button' : undefined} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.hairline, ...(mine ? { backgroundColor: colors.primarySoft, marginHorizontal: -14, paddingHorizontal: 14 } : {}) }} accessibilityLabel={`${e.rank}. ${e.displayName}. ${e.score}`}>
      <RankBadge rank={e.rank} me={mine} />
      <Avatar name={e.isPrivate ? '?' : e.displayName ?? ''} uri={e.isPrivate ? null : e.avatarUrl} size="sm" />
      <View style={{ flex: 1 }}><Text weight={700} numberOfLines={1}>{e.displayName}{mine ? ' (you)' : ''}</Text><Text variant="label" color={colors.muted} numberOfLines={1}>{e.subtitle}</Text></View>
      <Text weight={600} style={{ minWidth: 48, textAlign: 'right' }}>{e.score}</Text><View style={{ width: 76 }}><ChangeChip value={e.ratingChange ?? e.rankChange} /></View>
    </Pressable>
  );
};

/** S10 Rankings (US-RANK-01), shared by the student and coach tab groups */
export function RankingsScreen({ mine }: { mine?: string[] }) {
  const { t } = useTranslation(); const me = useMe(); const sports = useSports(me.data?.city?.id);
  const [sel, setSel] = useState<Sel>({ type: 'COACH', scope: 'CITY' }); const [pick, setPick] = useState(false);
  const allCodes = (sports.data ?? []).map((x) => x.code); const chosen = (me.data?.sportCodes ?? []) as string[]; const allowed = boardSports(sel.type, allCodes, mine ?? enrolledCodes(me.data), playedCodes(me.data), chosen);
  // allowed is already in preference order (own sports first), so default to its first entry
  useEffect(() => { const c = sel.sportCode && allowed.includes(sel.sportCode) ? sel.sportCode : allowed[0]; if (c && c !== sel.sportCode) setSel((x) => ({ ...x, sportCode: c })); }, [allowed.join(','), sel.type, sel.sportCode]); // eslint-disable-line react-hooks/exhaustive-deps
  const openPlayer = (e: Entry) => router.push({ pathname: '/player/[id]', params: { id: e.entityId!, name: e.displayName ?? '', sportCode: sel.sportCode ?? 'BADMINTON' } } as never);
  const soon = sel.type === 'PLAYER' && !!sel.sportCode && !PLAYER_BOARD_SPORTS.includes(sel.sportCode);
  const city = me.data?.city; const q = useLeaderboard(soon ? { ...sel, sportCode: undefined } : sel, city); const d = q.data?.pages[0];
  const items = (q.data?.pages ?? []).flatMap((p) => p.items ?? []); const { rest } = podium(items); const pinned = pinnedMe(d?.me, items);
  const sport = sports.data?.find((s) => s.code === sel.sportCode); const set = (p: Partial<Sel>) => setSel((s) => ({ ...s, ...p }));
  const scopes: { k: Scope; label: string }[] = [{ k: 'CITY', label: city?.name ?? t('rank.city') }, { k: 'STATE', label: city?.state ?? t('rank.state') }, { k: 'INDIA', label: t('rank.india') }];
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} refreshControl={<RefreshControl refreshing={q.isRefetching && !q.isFetchingNextPage} onRefresh={() => { void q.refetch(); }} />}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text variant="h1">{t('rank.title')}</Text>
          <Pressable disabled={allowed.length < 2} onPress={() => setPick(true)} accessibilityRole="button" accessibilityLabel={`${t('rank.sport')}: ${sport?.name ?? ''}`} testID="sport-picker" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.primary, borderRadius: 99, paddingHorizontal: 14, minHeight: 36 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#fff' }} /><Text variant="xs" weight={700} color="#fff">{sport?.name ?? '…'}{allowed.length > 1 ? ' ▾' : ''}</Text>
          </Pressable>
        </View>
        <SegmentedControl<LbType> value={sel.type} onChange={(type) => set({ type })} options={(['COACH', 'PROGRESS', 'PLAYER', 'ACADEMY'] as const).map((k) => ({ value: k, label: t(`rank.${k}`) }))} />
        {soon ? null : <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {scopes.map((s) => <Chip key={s.k} label={s.label} active={sel.scope === s.k} onPress={() => set({ scope: s.k })} />)}
          {!soon && (sel.type === 'PROGRESS' || sel.type === 'PLAYER') ? <>
            <Chip label={t('rank.women')} active={sel.gender === 'FEMALE'} onPress={() => set({ gender: sel.gender === 'FEMALE' ? undefined : 'FEMALE' })} />
            <Chip label={t('rank.men')} active={sel.gender === 'MALE'} onPress={() => set({ gender: sel.gender === 'MALE' ? undefined : 'MALE' })} />
            {AGE_BANDS.map((a) => <Chip key={a} label={a === 'OPEN' ? t('rank.open') : a.replace('U', 'U-')} active={sel.ageBand === a} onPress={() => set({ ageBand: sel.ageBand === a ? undefined : a })} />)}
          </> : null}
        </ScrollView>}
        {soon ? <EmptyState icon="trophy" title={t('rank.playerSoonFor', { sport: sport?.name ?? '' })} body={t('rank.playerSoonBody', { sport: sport?.name ?? '' })} /> : q.isLoading || sports.isLoading ? <><Skeleton height={150} round={16} /><Skeleton height={180} round={16} /></> : q.isError ? <ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} /> : !items.length ? <EmptyState icon="trophy" title={t('rank.empty')} body={t(`rank.emptyBody${sel.type}`)} /> : (
          <>
            <View style={{ backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 4, overflow: 'hidden' }}>
              <LeaderHeader player={t('play.colPlayer')} rating={t('lb.rating')} change={t('lb.change')} vsWeek={t('lb.vsWeek')} />
              <View testID="podium">{items.slice(0, 3).map((e) => <Row key={e.entityId} e={e} onOpen={sel.type === 'PLAYER' ? openPlayer : undefined} />)}</View>
              {rest.map((e) => <Row key={e.entityId} e={e} onOpen={sel.type === 'PLAYER' ? openPlayer : undefined} />)}
              {pinned ? <><View style={{ height: 1, backgroundColor: colors.border }} /><Row e={pinned} me /></> : null}
              {!rest.length && !pinned ? <Text variant="sm" color={colors.muted} style={{ paddingVertical: 12 }}>{t('rank.onlyTop')}</Text> : null}
            </View>
            {q.hasNextPage ? <Button variant="secondary" title={t('sess.loadMore')} loading={q.isFetchingNextPage} onPress={() => { void q.fetchNextPage(); }} /> : null}
          </>
        )}
        {soon ? null : <Text variant="label" color={colors.muted} style={{ textAlign: 'center' }}>{d?.formulaNote ?? t(sel.type === 'PROGRESS' ? 'rank.progressNote' : sel.type === 'PLAYER' ? 'rank.playerNote' : 'rank.formula')}</Text>}
      </ScrollView>
      <BottomSheet visible={pick} onClose={() => setPick(false)} title={t('rank.sport')} closeLabel={t('common.close')}>
        {(sports.data ?? []).filter((s) => allowed.includes(s.code)).map((s) => <Button key={s.code} variant={s.code === sel.sportCode ? 'primary' : 'secondary'} title={s.code === allowed[0] && allowed.length > 1 && mySports(me.data).includes(s.code) ? `${s.name} \u00b7 ${t('play.yourSport')}` : s.name} onPress={() => { set({ sportCode: s.code }); setPick(false); }} />)}
      </BottomSheet>
    </SafeAreaView>
  );
}
