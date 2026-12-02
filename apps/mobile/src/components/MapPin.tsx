import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Field } from '@kv/ui';

export type LatLng = { lat: number; lng: number };
/** Web fallback (react-native-maps is native only): numeric lat/lng fields. */
export function MapPin({ value, onChange }: { value: LatLng; onChange: (v: LatLng) => void; label: string }) {
  const { t } = useTranslation();
  const num = (s: string, fb: number) => { const n = Number(s); return Number.isFinite(n) ? n : fb; };
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <View style={{ flex: 1 }}><Field label={t('venue.lat')} value={String(value.lat)} keyboardType="numeric" onChangeText={(s) => onChange({ ...value, lat: num(s, value.lat) })} /></View>
      <View style={{ flex: 1 }}><Field label={t('venue.lng')} value={String(value.lng)} keyboardType="numeric" onChangeText={(s) => onChange({ ...value, lng: num(s, value.lng) })} /></View>
    </View>
  );
}
