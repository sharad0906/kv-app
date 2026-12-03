import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import type { Schemas } from '@kv/api-client';
import { Button, Card, Field, Icon, LogoMark, Skeleton, Text, toast } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { useCities } from '../../src/api/hooks';
import { resolveGeo, useUpdateMe, type GeoResolve } from '../../src/api/settings';
import { useLocationStore } from '../../src/store/location';
import { filterCities, round2 } from '../../src/features/location/nearest';
import { getPosition } from '../../src/lib/geo';
import { track } from '../../src/lib/analytics';
import { errorCode } from '../../src/lib/api';

type Step = 'ask' | 'locating' | 'found' | 'picker' | 'soon';
type Pos = { lat: number; lng: number };
/** "Where do you play?" (after OTP + role, and from Settings > Change city). Falls back to a searchable picker. */
export default function WhereDoYouPlay() {
  const { t } = useTranslation(); const { next, mode } = useLocalSearchParams<{ next?: string; mode?: string }>();
  const cities = useCities(); const upd = useUpdateMe(); const setCity = useLocationStore((s) => s.setCity);
  const [step, setStep] = useState<Step>('ask'); const [found, setFound] = useState<GeoResolve>(); const [pos, setPos] = useState<Pos>(); const [q, setQ] = useState(''); const [note, setNote] = useState<string>();
  const leave = () => { if (mode === 'change') (router.canGoBack() ? router.back() : router.replace('/')); else router.replace((next || '/') as never); };
  const coords = pos ? { lat: round2(pos.lat), lng: round2(pos.lng) } : {};
  const save = (cityId?: string, afterSave: () => void = leave) => upd.mutate({ ...(cityId ? { cityId } : {}), ...coords }, { onSuccess: () => { if (cityId) setCity(cityId); track('city_selected'); afterSave(); }, onError: (e) => toast(errorMessage(errorCode(e), t), 'error') });
  const locate = async () => {
    setStep('locating'); setNote(undefined);
    const r = await getPosition();
    if (typeof r === 'string') { setNote(t(r === 'denied' ? 'loc.denied' : 'loc.failed')); setStep('picker'); return; }
    setPos(r);
    try {
      const g = await resolveGeo(round2(r.lat), round2(r.lng)); setFound(g);
      if (g.supported && g.cityId) setStep('found');
      else { setStep('soon'); track('city_requested'); upd.mutate({ lat: round2(r.lat), lng: round2(r.lng) }); } // keep the position even without a supported city
    } catch (e) { setNote(errorMessage(errorCode(e), t)); setStep('picker'); }
  };
  const list = filterCities(cities.data ?? [], q);
  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: 10, paddingTop: 12 }}>
        <View style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="pin" size={40} color={colors.primary} /></View>
        <Text variant="h1" style={{ textAlign: 'center' }} testID="loc-title">{t('loc.title')}</Text>
        <Text color={colors.muted} style={{ textAlign: 'center' }}>{t('loc.benefit')}</Text>
      </View>
      {step === 'ask' || step === 'locating' ? (
        <View style={{ gap: 10 }}>
          <Button title={t('loc.use')} loading={step === 'locating'} onPress={() => void locate()} />
          <Button variant="secondary" title={t('loc.manual')} onPress={() => setStep('picker')} />
          <Text variant="xs" color={colors.muted} style={{ textAlign: 'center' }}>{t('loc.privacy')}</Text>
        </View>
      ) : null}
      {step === 'found' && found ? (
        <Card style={{ gap: 12, alignItems: 'center' }}>
          <Text weight={800} size={20} testID="loc-found">{t('loc.found', { city: found.cityName })}</Text>
          <Button title={t('loc.confirm')} loading={upd.isPending} onPress={() => save(found.cityId!)} />
          <Button variant="secondary" title={t('loc.change')} onPress={() => setStep('picker')} />
        </Card>
      ) : null}
      {step === 'picker' ? (
        <View style={{ gap: 10 }}>
          {note ? <Text variant="sm" color={colors.warning} weight={600} testID="loc-note">{note}</Text> : null}
          <Field label={t('loc.search')} value={q} onChangeText={setQ} autoCapitalize="none" />
          {cities.isLoading ? <Skeleton height={120} round={16} /> : list.map((c) => (
            <Pressable key={c.id} onPress={() => save(c.id)} accessibilityRole="button" accessibilityLabel={`${c.name}, ${c.state}`} style={{ minHeight: 52, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card }}>
              <Text weight={700}>{c.name}</Text><Text variant="xs" color={colors.muted}>{c.state}</Text>
            </Pressable>
          ))}
          <Pressable onPress={() => { track('city_requested'); setStep('soon'); }} accessibilityRole="button" style={{ minHeight: 52, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.accentSoft }}><Text weight={700}>{t('loc.other')}</Text></Pressable>
        </View>
      ) : null}
      {step === 'soon' ? (
        <Card style={{ gap: 10, alignItems: 'center' }} testID="loc-soon">
          <Text weight={800} size={20} style={{ textAlign: 'center' }}>{t('loc.soonTitle')}</Text>
          <Text variant="sm" color={colors.muted} style={{ textAlign: 'center' }}>{t('loc.soonBody')}</Text>
          {found?.cityId ? <Button variant="secondary" title={t('loc.browse', { city: found.cityName })} loading={upd.isPending} onPress={() => save(found.cityId ?? undefined)} /> : null}
          <Button variant="secondary" title={t('loc.pickSupported')} onPress={() => setStep('picker')} />
          <Button variant="secondary" title={t('loc.continueNoCity')} onPress={leave} />
        </Card>
      ) : null}
    </Screen>
  );
}
