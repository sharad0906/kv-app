import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors, radius } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import type { Schemas } from '@kv/api-client';
import { Button, Card, Chip, EmptyState, ErrorState, Icon, IconChip, PageTitle, Pill, SectionTitle, Skeleton, Text, type IconName } from '@kv/ui';
import { dayLabel } from '../../src/features/dashboard/util';
import { Screen } from '../../src/components/Screen';
import { SlotSheet } from '../../src/features/schedule/SlotSheet';
import { useSchedule } from '../../src/api/schedule';
import { useCoachSelf, useCoachVenues } from '../../src/api/coach';
import { useSports } from '../../src/api/hooks';
import { errorCode } from '../../src/lib/api';
import { istDate, istTimeLabel, todayIst, weekOf } from '../../src/lib/time';

const KIND: Record<string, { icon: IconName; tone: 'blue' | 'peach' | 'green' }> = {
  BATCH_SESSION: { icon: 'users', tone: 'blue' }, ONE_ON_ONE: { icon: 'user', tone: 'peach' }, SLOTS_OPEN: { icon: 'clock', tone: 'green' }, BLOCKED: { icon: 'lock', tone: 'blue' },
};

function Row({ item }: { item: Schemas['ScheduleItem'] }) {
  const { t } = useTranslation();
  const [time, mer] = istTimeLabel(item.startsAt!).split(' ');
  const blocked = item.type === 'BLOCKED'; const full = item.type === 'BATCH_SESSION' && (item.capacity ?? 0) > 0 && (item.enrolled ?? 0) >= (item.capacity ?? 0);
  const pct = item.capacity ? Math.min(100, ((item.enrolled ?? 0) / item.capacity) * 100) : 0; const k = KIND[item.type ?? ''] ?? KIND.BATCH_SESSION;
  return (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'stretch' }} accessible accessibilityLabel={`${time} ${mer}. ${item.title}`} testID="sched-row">
      <View style={{ width: 46, paddingTop: 14, alignItems: 'flex-end' }}><Text size={15} weight={800}>{time}</Text><Text variant="label" weight={700} color={colors.muted}>{mer}</Text></View>
      <Card style={{ flex: 1, padding: 12, gap: 10, ...(blocked ? { backgroundColor: colors.subtle, shadowOpacity: 0 } : {}) }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {blocked ? <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: colors.segment, alignItems: 'center', justifyContent: 'center' }}><Icon name="lock" size={16} color={colors.muted} /></View> : <IconChip icon={k.icon} tone={full ? 'peach' : k.tone} size={36} />}
          <View style={{ flex: 1, gap: 2 }}>
            <Text weight={800} color={blocked ? colors.muted : colors.ink}>{blocked ? `${t('sched.blocked')} · ${item.title}` : item.title}</Text>
            {item.type !== 'BATCH_SESSION' && item.subtitle ? <Text variant="xs" color={colors.muted}>{blocked ? `${item.subtitle} · ${t('sched.notBookable')}` : item.subtitle}</Text> : null}
          </View>
          {item.type === 'SLOTS_OPEN' ? <Pill tone="green" label={t('sched.open', { n: item.slotIds?.length ?? 0 })} /> : null}
          {item.type === 'BATCH_SESSION' ? <Text size={15} weight={800} color={full ? colors.accent : colors.ink}>{item.enrolled ?? 0}/{item.capacity ?? 0}</Text> : null}
          {item.type === 'ONE_ON_ONE' && item.isTrial ? <Pill tone="blue" label={t('sched.trial')} /> : null}
        </View>
        {item.type === 'BATCH_SESSION' ? (
          <View style={{ gap: 6 }}>
            <View style={{ height: 8, borderRadius: 99, backgroundColor: colors.segment, overflow: 'hidden' }}><View style={{ width: `${pct}%`, height: '100%', borderRadius: 99, backgroundColor: full ? colors.accent : colors.primary }} /></View>
            {full ? <Text variant="label" weight={700} color={colors.accent}>{t('sched.full', { n: item.waitlist ?? 0 })}</Text> : null}
          </View>
        ) : null}
      </Card>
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
        <PageTitle title={t('sched.title')} right={
          <Pressable onPress={() => router.push('/batches/new')} accessibilityRole="button" accessibilityLabel={t('sched.newBatch')}
            style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" size={20} color={colors.onBrand} /></Pressable>} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {venues.data?.map((v) => <Chip key={v.id} icon="pin" label={v.name} active={venueId === v.id} onPress={() => setVenueSel(v.id)} />)}
          {(venues.data?.length ?? 0) > 1 ? <Chip label={t('sched.allVenues')} active={venueSel === 'ALL'} onPress={() => setVenueSel('ALL')} /> : null}
          <Chip label={t('sched.centre')} onPress={() => router.push('/venues/new')} />
        </ScrollView>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', backgroundColor: colors.card, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.hairline, padding: 6 }}>
          {week.map((d, i) => {
            const on = d === day;
            return (
              <Pressable key={d} onPress={() => setDay(d)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${t(`days.${i + 1}`)} ${Number(d.slice(8))}`}
                style={{ flex: 1, maxWidth: 48, paddingVertical: 8, borderRadius: 14, alignItems: 'center', backgroundColor: on ? colors.primary : 'transparent' }}>
                <Text size={11} weight={600} color={on ? '#DBE4FF' : colors.muted}>{t(`days.${i + 1}`)}</Text>
                <Text size={16} weight={800} color={on ? colors.onBrand : colors.ink} style={{ marginTop: 2 }}>{Number(d.slice(8))}</Text>
                {d === today ? <View style={{ width: 5, height: 5, borderRadius: 3, marginTop: 3, backgroundColor: on ? colors.onBrand : colors.accent }} /> : <View style={{ height: 8 }} />}
              </Pressable>
            );
          })}
        </View>
        <SectionTitle title={dayLabel(day)} count={items.length || undefined} />
        {sched.isLoading ? <><Skeleton height={72} round={20} /><Skeleton height={72} round={20} /><Skeleton height={72} round={20} /></> : sched.isError ? (
          <ErrorState message={errorMessage(errorCode(sched.error), t)} retryLabel={t('common.retry')} onRetry={() => sched.refetch()} />
        ) : !items.length ? (
          <EmptyState icon="calendar" title={t('sched.empty')} body={t('sched.emptyBody')} actionLabel={t('sched.newBatch')} onAction={() => router.push('/batches/new')} />
        ) : items.map((i, k) => <Row key={`${i.startsAt}-${i.title}-${k}`} item={i} />)}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button flex compact variant="secondary" icon="lock" title={t('sched.timeOff')} onPress={() => setSheet('off')} />
          <Button flex compact icon="plus" title={t('sched.addSlot')} onPress={() => setSheet('slot')} />
        </View>
        <Card onPress={() => router.push('/batches/list')} accessibilityLabel={t('sched.batches')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }} testID="sched-batches">
          <IconChip icon="grid" tone="peach" size={40} /><Text weight={800} style={{ flex: 1 }}>{t('sched.batches')}</Text><Icon name="chevron" size={18} color={colors.muted} />
        </Card>
      </Screen>
      <SlotSheet visible={!!sheet} initialTab={sheet ?? 'slot'} onClose={() => setSheet(null)} date={day} sports={mySports} venues={venues.data ?? []} defaultVenueId={venueId} />
    </>
  );
}
