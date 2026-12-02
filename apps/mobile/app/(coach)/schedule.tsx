import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors, radius } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import type { Schemas } from '@kv/api-client';
import { Button, Chip, EmptyState, ErrorState, Icon, Pill, Skeleton, Text } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { SlotSheet } from '../../src/features/schedule/SlotSheet';
import { useSchedule } from '../../src/api/schedule';
import { useCoachSelf, useCoachVenues } from '../../src/api/coach';
import { useSports } from '../../src/api/hooks';
import { errorCode } from '../../src/lib/api';
import { istDate, istTimeLabel, todayIst, weekOf } from '../../src/lib/time';

const toneColor = (t?: string) => (t === 'success' ? colors.success : t === 'accent' ? colors.accent : t === 'muted' ? colors.border : colors.primary);

function Row({ item }: { item: Schemas['ScheduleItem'] }) {
  const { t } = useTranslation();
  const [time, mer] = istTimeLabel(item.startsAt!).split(' ');
  const blocked = item.type === 'BLOCKED'; const full = item.type === 'BATCH_SESSION' && (item.capacity ?? 0) > 0 && (item.enrolled ?? 0) >= (item.capacity ?? 0);
  const border = full ? colors.accent : toneColor(item.tone ?? (item.type === 'SLOTS_OPEN' ? 'success' : blocked ? 'muted' : 'primary'));
  const pct = item.capacity ? Math.min(100, ((item.enrolled ?? 0) / item.capacity) * 100) : 0;
  return (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'stretch' }} accessible accessibilityLabel={`${time} ${mer}. ${item.title}`}>
      <View style={{ width: 52, paddingTop: 12 }}><Text variant="xs" weight={700} color={colors.muted}>{time}{'\n'}{mer}</Text></View>
      <View style={{ flex: 1, backgroundColor: blocked ? colors.subtle : colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, borderLeftWidth: 4, borderLeftColor: border, padding: 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, minHeight: 24 }}>
          <Text weight={blocked ? 700 : 700} color={blocked ? colors.muted : colors.ink} style={{ flexShrink: 1 }}>{blocked ? `${t('sched.blocked')} · ${item.title}` : item.title}</Text>
          {item.type === 'SLOTS_OPEN' ? <Pill tone="green" label={t('sched.open', { n: item.slotIds?.length ?? 0 })} /> : null}
          {item.type === 'BATCH_SESSION' ? <Text variant="xs" weight={700}>{item.enrolled ?? 0}/{item.capacity ?? 0}</Text> : null}
          {item.type === 'ONE_ON_ONE' && item.isTrial ? <Pill tone="blue" label={t('sched.trial')} /> : null}
        </View>
        {item.type === 'BATCH_SESSION' ? (
          <>
            <View style={{ height: 8, borderRadius: 99, backgroundColor: colors.border, overflow: 'hidden', marginTop: 8 }}><View style={{ width: `${pct}%`, height: '100%', borderRadius: 99, backgroundColor: full ? colors.accent : colors.primary }} /></View>
            {full ? <Text variant="label" color={colors.accent} style={{ marginTop: 6 }}>{t('sched.full', { n: item.waitlist ?? 0 })}</Text> : null}
          </>
        ) : item.subtitle ? <Text variant="xs" color={colors.muted} style={{ marginTop: 2 }}>{blocked ? `${item.subtitle} · ${t('sched.notBookable')}` : item.subtitle}</Text> : null}
      </View>
    </View>
  );
}

/** S09 Schedule & availability (pixel-match) */
export default function ScheduleScreen() {
  const { t } = useTranslation();
  const today = todayIst();
  const [day, setDay] = useState(today); const [venueSel, setVenueSel] = useState<string | 'ALL' | undefined>();
  const [sheet, setSheet] = useState<null | 'slot' | 'off'>(null);
  const week = useMemo(() => weekOf(day), [day]);
  const venues = useCoachVenues(); const self = useCoachSelf(); const sports = useSports();
  const venueId = venueSel === 'ALL' ? undefined : (venueSel ?? venues.data?.[0]?.id); // mock opens on the first centre
  const sched = useSchedule(week[0], week[6], venueId);
  const items = (sched.data ?? []).filter((i) => istDate(i.startsAt!) === day).sort((a, b) => a.startsAt!.localeCompare(b.startsAt!));
  const mySports = (self.data?.sports ?? []).map((s) => ({ code: s.sportCode!, name: sports.data?.find((x) => x.code === s.sportCode)?.name ?? s.sportCode! }));

  return (
    <>
      <Screen onRefresh={() => { void sched.refetch(); void venues.refetch(); }} refreshing={sched.isRefetching}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text variant="h1">{t('sched.title')}</Text>
          <Pressable onPress={() => router.push('/batches/new')} accessibilityRole="button" accessibilityLabel={t('sched.newBatch')}
            style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" size={20} color={colors.onBrand} /></Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {venues.data?.map((v) => <Chip key={v.id} label={v.name} active={venueId === v.id} onPress={() => setVenueSel(v.id)} />)}
          {(venues.data?.length ?? 0) > 1 ? <Chip label={t('sched.allVenues')} active={venueSel === 'ALL'} onPress={() => setVenueSel('ALL')} /> : null}
          <Chip label={t('sched.centre')} onPress={() => router.push('/venues/new')} />
        </ScrollView>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {week.map((d, i) => {
            const on = d === day;
            return (
              <Pressable key={d} onPress={() => setDay(d)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${t(`days.${i + 1}`)} ${Number(d.slice(8))}`}
                style={{ width: 44, paddingVertical: 8, borderRadius: radius.md, alignItems: 'center', backgroundColor: on ? colors.primary : colors.card, borderWidth: 1, borderColor: on ? colors.primary : colors.border }}>
                <Text size={11} weight={600} color={on ? '#DBE4FF' : colors.muted}>{t(`days.${i + 1}`)}</Text>
                <Text size={16} weight={700} color={on ? colors.onBrand : colors.ink} style={{ marginTop: 2 }}>{Number(d.slice(8))}</Text>
              </Pressable>
            );
          })}
        </View>
        {sched.isLoading ? <><Skeleton height={64} round={16} /><Skeleton height={64} round={16} /><Skeleton height={64} round={16} /></> : sched.isError ? (
          <ErrorState message={errorMessage(errorCode(sched.error), t)} retryLabel={t('common.retry')} onRetry={() => sched.refetch()} />
        ) : !items.length ? (
          <EmptyState icon="calendar" title={t('sched.empty')} body={t('sched.emptyBody')} actionLabel={t('sched.newBatch')} onAction={() => router.push('/batches/new')} />
        ) : items.map((i, k) => <Row key={`${i.startsAt}-${i.title}-${k}`} item={i} />)}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button flex compact variant="secondary" title={t('sched.timeOff')} onPress={() => setSheet('off')} />
          <Button flex compact title={t('sched.addSlot')} onPress={() => setSheet('slot')} />
        </View>
        <Pressable onPress={() => router.push('/batches/list')} accessibilityRole="link" accessibilityLabel={t('sched.batches')} style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text variant="sm" weight={700} color={colors.primary}>{t('sched.batches')}</Text>
        </Pressable>
      </Screen>
      <SlotSheet visible={!!sheet} initialTab={sheet ?? 'slot'} onClose={() => setSheet(null)} date={day} sports={mySports} venues={venues.data ?? []} defaultVenueId={venueId} />
    </>
  );
}
