import { useEffect, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors, radius } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import type { Schemas } from '@kv/api-client';
import { Button, Chip, ErrorState, Field, Icon, Skeleton, Text, toast, sportIcon } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { MapPin, type LatLng } from '../../src/components/MapPin';
import { useSaveVenue, useVenue } from '../../src/api/coach';
import { useCities, useSports } from '../../src/api/hooks';
import { errorCode } from '../../src/lib/api';
import { pickImage, uploadFile, validateFile } from '../../src/lib/upload';

const FACILITIES = ['PARKING', 'CHANGING_ROOM', 'DRINKING_WATER', 'FLOODLIGHTS', 'WASHROOM', 'FIRST_AID'] as const;
const Row = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;

export function buildVenue(f: { name: string; address: string; area: string; pincode: string; cityId?: string; pin: LatLng; sports: Record<string, string>; facilities: string[]; photoKeys: string[] }): Schemas['VenueInput'] | null {
  const sports = Object.entries(f.sports).filter(([, v]) => v).map(([sportCode, venueType]) => ({ sportCode, venueType }));
  if (!f.name.trim() || !f.address.trim() || !f.cityId || !sports.length) return null;
  if (f.pincode && !/^[1-9][0-9]{5}$/.test(f.pincode)) return null;
  return { name: f.name.trim(), address: f.address.trim(), ...(f.area ? { area: f.area.trim() } : {}), cityId: f.cityId, ...(f.pincode ? { pincode: f.pincode } : {}),
    lat: f.pin.lat, lng: f.pin.lng, sports, facilities: f.facilities as Schemas['VenueInput']['facilities'], photoKeys: f.photoKeys };
}

/** S14 Add/edit venue: form + map pin + photo grid (US-VENUE-01). Venue types come from GET /sports. */
export default function VenueScreen() {
  const { t } = useTranslation();
  const { venueId, from } = useLocalSearchParams<{ venueId: string; from?: string }>();
  const leave = () => (from === 'wizard' ? router.replace('/coach-onboarding/3') : router.back());
  const isNew = venueId === 'new';
  const existing = useVenue(venueId); const cities = useCities(); const sports = useSports(); const save = useSaveVenue(isNew ? undefined : venueId);
  const [f, setF] = useState({ name: '', address: '', area: '', pincode: '', cityId: undefined as string | undefined });
  const [pin, setPin] = useState<LatLng>({ lat: 9.9312, lng: 76.2673 });
  const [sel, setSel] = useState<Record<string, string>>({});
  const [fac, setFac] = useState<string[]>([]);
  const [photos, setPhotos] = useState<{ key: string; uri?: string }[]>([]);
  const [loaded, setLoaded] = useState(isNew);

  useEffect(() => {
    const v = existing.data; if (!v || loaded) return;
    setF({ name: v.name, address: v.address, area: v.area ?? '', pincode: v.pincode ?? '', cityId: v.cityId }); setPin({ lat: v.lat, lng: v.lng });
    setSel(Object.fromEntries(v.sports.map((s) => [s.sportCode, s.venueType]))); setFac(v.facilities ?? []);
    setPhotos((v.photoKeys ?? []).map((k, i) => ({ key: k, uri: v.photoUrls?.[i] }))); setLoaded(true);
  }, [existing.data, loaded]);
  useEffect(() => { if (isNew && !f.cityId && cities.data?.length) { const c = cities.data.find((x) => x.name === 'Kochi') ?? cities.data[0]; setF((x) => ({ ...x, cityId: c.id })); if (c.lat && c.lng) setPin({ lat: c.lat, lng: c.lng }); } }, [isNew, cities.data, f.cityId]);

  const addPhoto = async () => {
    if (photos.length >= 6) return;
    const file = await pickImage(); if (!file) return;
    const bad = validateFile(file); if (bad) { toast(t(`coach.cred.${bad}`), 'error'); return; }
    try { const key = await uploadFile('VENUE_PHOTO', file); setPhotos((p) => [...p, { key, uri: file.uri }]); } catch (e) { toast(errorMessage(errorCode(e), t), 'error'); }
  };
  const body = buildVenue({ ...f, pin, sports: sel, facilities: fac, photoKeys: photos.map((p) => p.key) });
  const onSave = async () => {
    if (!body) { toast(t('venue.invalid'), 'error'); return; }
    try { await save.mutateAsync(body); toast(t('venue.saved'), 'success'); leave(); } catch (e) { toast(errorMessage(errorCode(e), t), 'error'); }
  };

  if (!isNew && existing.isLoading) return <Screen><Skeleton height={48} round={12} /><Skeleton height={48} round={12} /><Skeleton height={180} round={16} /></Screen>;
  if (!isNew && existing.isError) return <Screen><ErrorState message={errorMessage(errorCode(existing.error), t)} retryLabel={t('common.retry')} onRetry={() => existing.refetch()} /></Screen>;
  return (
    <Screen footer={<><Button variant="secondary" title={t('common.cancel')} onPress={leave} /><Button flex title={t('venue.save')} loading={save.isPending} onPress={onSave} /></>}>
      <Text variant="h1" style={{ marginTop: 8 }}>{isNew ? t('venue.titleNew') : t('venue.titleEdit')}</Text>
      <Field label={t('venue.name')} value={f.name} onChangeText={(v) => setF({ ...f, name: v })} />
      <Field label={t('venue.address')} value={f.address} onChangeText={(v) => setF({ ...f, address: v })} multiline />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Field label={t('venue.area')} value={f.area} onChangeText={(v) => setF({ ...f, area: v })} /></View>
        <View style={{ flex: 1 }}><Field label={t('venue.pincode')} value={f.pincode} keyboardType="number-pad" maxLength={6} onChangeText={(v) => setF({ ...f, pincode: v.replace(/\D/g, '') })} /></View>
      </View>
      <Text variant="xs" weight={600} color={colors.muted}>{t('venue.city')}</Text>
      <Row>{cities.data?.map((c) => <Chip key={c.id} label={c.name ?? ''} active={f.cityId === c.id} onPress={() => { setF({ ...f, cityId: c.id }); if (c.lat && c.lng) setPin({ lat: c.lat, lng: c.lng }); }} />)}</Row>
      <Text variant="xs" weight={600} color={colors.muted}>{t('venue.pin')}</Text>
      <MapPin value={pin} onChange={setPin} label={t('venue.pinHint')} />
      <Text variant="xs" weight={600} color={colors.muted}>{t('venue.sports')}</Text>
      {sports.data?.filter((s) => s.enabled !== false).map((s) => (
        <View key={s.code} style={{ gap: 8 }}>
          <Chip icon={sportIcon(s.code)} label={s.name} active={!!sel[s.code]} onPress={() => setSel((x) => (x[s.code] ? Object.fromEntries(Object.entries(x).filter(([k]) => k !== s.code)) : { ...x, [s.code]: s.venueTypes?.[0]?.code ?? '' }))} />
          {sel[s.code] !== undefined ? <Row>{s.venueTypes?.map((vt) => <Chip key={vt.code} label={vt.label ?? vt.code ?? ''} active={sel[s.code] === vt.code} onPress={() => setSel((x) => ({ ...x, [s.code]: vt.code! }))} />)}</Row> : null}
        </View>
      ))}
      <Text variant="xs" weight={600} color={colors.muted}>{t('venue.facilities')}</Text>
      <Row>{FACILITIES.map((x) => <Chip key={x} label={t(`venue.fac.${x}`)} active={fac.includes(x)} onPress={() => setFac((l) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]))} />)}</Row>
      <Text variant="xs" weight={600} color={colors.muted}>{t('venue.photos')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {photos.map((p) => (
          <Pressable key={p.key} accessibilityRole="button" accessibilityLabel={t('venue.removePhoto')} onPress={() => setPhotos((l) => l.filter((x) => x.key !== p.key))}
            style={{ width: '31%', aspectRatio: 1, borderRadius: radius.md, backgroundColor: colors.segment, overflow: 'hidden' }}>
            {p.uri ? <Image source={{ uri: p.uri }} style={{ flex: 1 }} /> : null}
          </Pressable>
        ))}
        {photos.length < 6 ? (
          <Pressable onPress={addPhoto} accessibilityRole="button" accessibilityLabel={t('venue.addPhoto')}
            style={{ width: '31%', aspectRatio: 1, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card }}>
            <Icon name="plus" size={20} color={colors.primary} />
          </Pressable>
        ) : null}
      </View>
    </Screen>
  );
}
