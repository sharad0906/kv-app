import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { BottomSheet, Chip, CoachCard, EmptyState, ErrorState, Icon, Skeleton, SportChip, Text, toast, Button } from '@kv/ui';
import { useCities, useMe, useRequestSport, useSports } from '../../src/api/hooks';
import { defaultFilters, useSearchCoaches, type SearchFilters } from '../../src/api/discovery';
import { FiltersSheet } from '../../src/features/discover/FiltersSheet';
import { CoachMap } from '../../src/features/discover/CoachMap';
import { feeLabel, sportQuickFilters } from '../../src/features/discover/format';
import { useLocationStore } from '../../src/store/location';
import { errorCode } from '../../src/lib/api';

/** S03 Discover coaches (US-DISC-01) */
export default function Discover() {
  const { t } = useTranslation();
  const me = useMe(); const cities = useCities(); const picked = useLocationStore();
  const city = cities.data?.find((c) => c.id === picked.cityId) ?? me.data?.city ?? cities.data?.[0];
  const sports = useSports(city?.id);
  const ordered = useMemo(() => sportQuickFilters(sports.data ?? [], me.data?.sportCodes), [sports.data, me.data?.sportCodes]);
  const [f, setF] = useState<SearchFilters>(defaultFilters());
  const [qText, setQText] = useState(''); const [filters, setFilters] = useState(false); const [cityOpen, setCityOpen] = useState(false); const [map, setMap] = useState(false);
  const [selected, setSelected] = useState<string>();
  const notify = useRequestSport();
  // default sport = the user's first sport, otherwise All
  useEffect(() => { if (f.sportCode === undefined && me.data?.sportCodes?.[0] && !('touched' in (f as object))) setF((x) => ({ ...x, sportCode: me.data!.sportCodes![0] })); }, [me.data?.sportCodes]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const id = setTimeout(() => setF((x) => (x.q === qText ? x : { ...x, q: qText })), 350); return () => clearTimeout(id); }, [qText]);

  const q = useSearchCoaches(f, city?.lat, city?.lng);
  const items = (q.data?.pages ?? []).flatMap((p) => p.items ?? []);
  const sport = ordered.find((s) => s.code === f.sportCode);
  const set = (p: Partial<SearchFilters>) => setF((x) => ({ ...x, ...p }));
  const quick = (label: string, on: boolean, fn: () => void) => <Chip key={label} label={label} active={on} onPress={fn} />;

  const header = (
    <View style={{ gap: 14, paddingBottom: 14 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ gap: 2 }}>
          <Pressable onPress={() => setCityOpen(true)} accessibilityRole="button" accessibilityLabel={`${t('disc.city')}: ${city?.name ?? ''}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 24 }}>
            <Icon name="pin" size={14} color={colors.primary} /><Text variant="xs" weight={600} color={colors.primary}>{city ? `${city.name}, ${city.state}` : '…'} ▾</Text>
          </Pressable>
          <Text variant="h1">{t('disc.title')}</Text>
        </View>
        <Pressable onPress={() => router.push('/notifications')} accessibilityRole="button" accessibilityLabel={t('notif.bell', { n: me.data?.unreadNotifications ?? 0 })} testID="notifications-bell"
          style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="bell" size={20} />
          {(me.data?.unreadNotifications ?? 0) > 0 ? <View style={{ position: 'absolute', top: 8, right: 9, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent }} /> : null}
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 14, minHeight: 48 }}>
        <Icon name="search" size={16} color={colors.muted} />
        <InputLike value={qText} onChange={setQText} placeholder={t('disc.search')} />
        <Pressable onPress={() => setFilters(true)} accessibilityRole="button" accessibilityLabel={t('disc.filters')} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="filter" size={16} /></Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        <SportChip label={t('disc.all')} active={!f.sportCode} onPress={() => { set({ sportCode: undefined }); }} />
        {ordered.map((s) => <SportChip key={s.code} code={s.code} label={s.name} color={s.color} active={f.sportCode === s.code} onPress={() => set({ sportCode: s.code })} />)}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {quick(t('disc.nearMe'), f.sort === 'DISTANCE', () => set({ sort: f.sort === 'DISTANCE' ? 'RELEVANCE' : 'DISTANCE' }))}
        {quick(t('disc.evening'), f.timeOfDay === 'EVENING', () => set({ timeOfDay: f.timeOfDay === 'EVENING' ? undefined : 'EVENING' }))}
        {quick(t('disc.beginner'), f.level === 'BEGINNER', () => set({ level: f.level === 'BEGINNER' ? undefined : 'BEGINNER' }))}
        {quick(t('disc.oneOnOne'), f.mode === 'ONE_ON_ONE', () => set({ mode: f.mode === 'ONE_ON_ONE' ? undefined : 'ONE_ON_ONE' }))}
        <Chip label={t('disc.verified')} active /* always on in Phase 1 */ />
      </ScrollView>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.accentSoft, borderRadius: 14, padding: 14 }}>
        <Icon name="ball" size={28} color={colors.accent} />
        <View style={{ flex: 1 }}><Text weight={700}>{t('disc.promo')}</Text><Text variant="xs" color={colors.muted}>{sport?.cityCoachCount ? t('disc.promoSub', { n: sport.cityCoachCount, sport: sport.name?.toLowerCase() ?? '', city: city?.name ?? '' }) : t('disc.promoSubAll', { city: city?.name ?? '' })}</Text></View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text variant="h2">{sport ? t('disc.top', { sport: sport.name.toLowerCase() }) : t('disc.topAll')}</Text>
        <Pressable onPress={() => setMap((m) => !m)} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}><Text variant="sm" weight={600} color={colors.primary}>{map ? t('disc.list') : t('disc.map')}</Text></Pressable>
      </View>
    </View>
  );
  const open = (id?: string) => id && router.push(`/coaches/${id}`);
  const card = (c: (typeof items)[number]) => (
    <CoachCard key={c.coachId} name={c.displayName!} verified={c.verified} avatarUrl={c.photoUrl} headline={[c.headline, c.yearsCoaching ? `${c.yearsCoaching} yrs` : ''].filter(Boolean).join(' · ')}
      areaLine={[c.area, c.distanceKm != null ? t('disc.km', { n: c.distanceKm }) : ''].filter(Boolean).join(' · ')} rating={c.ratingAvg} reviewCount={c.reviewCount}
      scoreLabel={c.coachScore != null ? t('disc.score', { n: c.coachScore }) : undefined} feeLabel={feeLabel(c, t)} availabilityLine={c.availabilityLine} availabilityTone={c.availabilityTone} onPress={() => open(c.coachId)} />
  );

  let body: React.ReactNode = null;
  if (q.isLoading) body = <View style={{ gap: 14 }}>{[0, 1, 2].map((i) => <Skeleton key={i} height={116} round={16} />)}</View>;
  else if (q.isError) body = <ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => q.refetch()} />;
  else if (!items.length) body = (
    <EmptyState icon="search" title={sport ? t('disc.empty', { sport: sport.name.toLowerCase() }) : t('disc.emptyAll')}
      actionLabel={f.radiusKm < 20 ? t('disc.widen') : t('disc.notify')}
      onAction={() => { if (f.radiusKm < 20) set({ radiusKm: 20 }); else notify.mutate({ sportName: sport?.name ?? '', cityId: city?.id }, { onSuccess: () => toast(t('disc.notified'), 'success'), onError: (e) => toast(errorMessage(errorCode(e), t), 'error') }); }} />
  );

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlatList
        data={map || body ? [] : items} keyExtractor={(c) => c.coachId!} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24 }}
        ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
        ListHeaderComponent={header} renderItem={({ item }) => card(item)}
        ListFooterComponent={map && !body ? (
          <View style={{ gap: 14 }}>
            <CoachMap items={items} center={{ lat: city?.lat ?? 9.93, lng: city?.lng ?? 76.26 }} onSelect={setSelected} />
            {selected && items.find((c) => c.coachId === selected) ? card(items.find((c) => c.coachId === selected)!) : null}
          </View>
        ) : <View>{body}{q.isFetchingNextPage ? <Skeleton height={116} round={16} style={{ marginTop: 14 }} /> : null}</View>}
        onEndReached={() => { if (q.hasNextPage && !q.isFetchingNextPage) void q.fetchNextPage(); }} onEndReachedThreshold={0.4}
        refreshControl={<RefreshControl refreshing={q.isRefetching && !q.isFetchingNextPage} onRefresh={() => { void q.refetch(); }} />}
      />
      <FiltersSheet visible={filters} onClose={() => setFilters(false)} value={f} onApply={setF} venueTypes={sport?.venueTypes ?? []} />
      <BottomSheet visible={cityOpen} onClose={() => setCityOpen(false)} title={t('disc.city')} closeLabel={t('common.close')}>
        {cities.data?.map((c) => <Button key={c.id} variant={c.id === city?.id ? 'primary' : 'secondary'} title={`${c.name}, ${c.state}`} onPress={() => { picked.setCity(c.id!); setCityOpen(false); }} />)}
      </BottomSheet>
    </SafeAreaView>
  );
}

import { TextInput } from 'react-native';
import { fonts } from '@kv/theme';
function InputLike({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={colors.muted} accessibilityLabel={placeholder} maxFontSizeMultiplier={1.3} style={{ flex: 1, fontFamily: fonts[500], fontSize: 14, color: colors.ink, minHeight: 44 }} />;
}
