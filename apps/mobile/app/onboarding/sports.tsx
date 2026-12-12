import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors, radius } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { BottomSheet, Button, EmptyState, ErrorState, Field, Icon, Skeleton, Text, toast } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { useCities, useMe, useRequestSport, useSaveSports, useSports } from '../../src/api/hooks';
import { errorCode } from '../../src/lib/api';
import { useAddPlayerSports, usePlayers } from '../../src/api/family';

/** S02 Pick your sports (US-SPORT-01/02). Everything sport-related comes from GET /sports. */
export default function Sports() {
  const { t } = useTranslation();
  const me = useMe(); const cities = useCities();
  const city = me.data?.city ?? cities.data?.[0];
  const sports = useSports(city?.id);
  const save = useSaveSports(); const reqSport = useRequestSport();
  const { playerId } = useLocalSearchParams<{ playerId?: string }>(); const players = usePlayers(); const addSports = useAddPlayerSports(playerId);
  const owned = playerId ? (players.data?.find((p) => p.id === playerId)?.sports ?? []).map((x) => x.sportCode as string) : [];
  const [sel, setSel] = useState<string[]>([]);
  const [open, setOpen] = useState(false); const [name, setName] = useState('');

  const toggle = (code: string) => owned.includes(code) ? undefined :  setSel((s) => (s.includes(code) ? s.filter((c) => c !== code) : [...s, code]));
  const cta = sel.length === 0 ? t('sports.ctaNone') : sel.length === 1 ? t('sports.ctaOne') : t('sports.cta', { count: sel.length });
  const onSave = async () => {
    if (playerId) {
      try { await addSports.mutateAsync(sel); router.dismissTo('/profile' as never); } catch (e) { toast(errorMessage(errorCode(e), t), 'error'); }
      return;
    }
    try { await save.mutateAsync({ sportCodes: sel, cityId: me.data?.city ? undefined : city?.id }); router.replace('/'); }
    catch (e) { toast(errorMessage(errorCode(e), t), 'error'); }
  };
  const onRequest = async () => {
    if (!name.trim()) return;
    try { await reqSport.mutateAsync({ sportName: name.trim(), cityId: city?.id }); setOpen(false); setName(''); toast(t('sports.requestThanks'), 'success'); }
    catch (e) { toast(errorMessage(errorCode(e), t), 'error'); }
  };

  return (
    <Screen onRefresh={() => sports.refetch()} refreshing={sports.isRefetching}
      footer={<Button flex title={cta} disabled={sel.length === 0} loading={save.isPending || addSports.isPending} onPress={onSave} />}>
      <View style={{ flexDirection: 'row', gap: 6 }}>{[0, 1, 2].map((i) => <View key={i} style={{ flex: 1, height: 4, borderRadius: 9, backgroundColor: i < 2 ? colors.primary : colors.border }} />)}</View>
      <View style={{ gap: 4 }}>
        <Text variant="h1">{t('sports.title')}</Text>
        <Text variant="sm" color={colors.muted}>{t('sports.subtitle')}</Text>
      </View>
      {sports.isLoading ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} width="48%" height={60} round={radius.lg} />)}</View>
      ) : sports.isError ? (
        <ErrorState message={errorMessage(errorCode(sports.error), t)} retryLabel={t('common.retry')} onRetry={() => sports.refetch()} />
      ) : !sports.data?.length ? (
        <EmptyState title={t('sports.empty')} />
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {sports.data.filter((s) => s.enabled !== false).map((s) => {
            const on = sel.includes(s.code) || owned.includes(s.code); const soon = s.availableInCity === false;
            const sub = soon ? t('common.comingSoon') : t(s.cityCoachCount === 1 ? 'sports.coachesInOne' : 'sports.coachesIn', { count: s.cityCoachCount ?? 0, city: city?.name ?? '' });
            return (
              <Pressable key={s.code} onPress={() => toggle(s.code)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${s.name}. ${sub}`}
                style={{ width: '48%', flexGrow: 1, minHeight: 60, borderRadius: radius.lg, padding: on ? 9 : 10, paddingHorizontal: on ? 11 : 12, borderWidth: on ? 2 : 1, borderColor: on ? colors.primary : colors.border, backgroundColor: on ? colors.primarySoft : colors.card, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ width: 34, height: 34, borderRadius: radius.md, backgroundColor: s.color, alignItems: 'center', justifyContent: 'center' }}><Text weight={800} size={14} color={colors.onBrand}>{s.abbr}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text weight={700} numberOfLines={1}>{s.name}</Text>
                  <Text variant="label" weight={400} color={colors.muted} numberOfLines={2}>{sub}</Text>
                </View>
                {on ? <View style={{ position: 'absolute', right: 10, top: '50%', marginTop: -10, width: 20, height: 20, borderRadius: 6, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={14} color={colors.onBrand} /></View> : null}
              </Pressable>
            );
          })}
        </View>
      )}
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={t('sports.request')}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.accentSoft, borderRadius: radius.md, padding: 12, minHeight: 44 }}>
        <Icon name="plus" size={16} color={colors.accent} />
        <Text variant="xs" weight={600} style={{ flex: 1 }}>{t('sports.request')}</Text>
      </Pressable>
      <BottomSheet visible={open} onClose={() => setOpen(false)} title={t('sports.requestTitle')} closeLabel={t('common.close')}>
        <Field label={t('sports.requestName')} value={name} onChangeText={setName} />
        <Button title={t('sports.requestSend')} loading={reqSport.isPending} disabled={!name.trim()} onPress={onRequest} />
      </BottomSheet>
    </Screen>
  );
}
