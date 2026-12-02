import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import type { Schemas } from '@kv/api-client';
import { BottomSheet, Button, Chip, Field, Text, Toggle } from '@kv/ui';
import { defaultFilters, type SearchFilters } from '../../api/discovery';

const Row = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;
const L = ({ children }: { children: string }) => <Text variant="xs" weight={600} color={colors.muted}>{children}</Text>;
const LEVELS: Schemas['Level'][] = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'ELITE'];
const GENDERS: Schemas['BatchGender'][] = ['OPEN', 'GIRLS', 'BOYS', 'WOMEN', 'MEN'];

/** S03 filters (US-DISC-01). "Verified only" is fixed on in Phase 1. */
export function FiltersSheet({ visible, onClose, value, onApply, venueTypes }: { visible: boolean; onClose: () => void; value: SearchFilters; onApply: (f: SearchFilters) => void; venueTypes: { code?: string; label?: string }[] }) {
  const { t } = useTranslation(); const [f, setF] = useState(value);
  useEffect(() => { if (visible) setF(value); }, [visible, value]);
  const up = <K extends keyof SearchFilters>(k: K, v: SearchFilters[K]) => setF((x) => ({ ...x, [k]: v }));
  const pick = <K extends keyof SearchFilters>(k: K, v: SearchFilters[K]) => up(k, f[k] === v ? (undefined as SearchFilters[K]) : v);
  return (
    <BottomSheet visible={visible} onClose={onClose} title={t('disc.filters')} closeLabel={t('common.close')}>
      <Text variant="xs" color={colors.muted}>{t('disc.verifiedNote')}</Text>
      <L>{t('disc.distance')}</L><Row>{([2, 5, 10, 20] as const).map((k) => <Chip key={k} label={t('disc.km', { n: k })} active={f.radiusKm === k} onPress={() => up('radiusKm', k)} />)}</Row>
      <Field label={t('disc.maxFee')} value={f.feeMaxRupees ? String(f.feeMaxRupees) : ''} keyboardType="number-pad" onChangeText={(v) => up('feeMaxRupees', v ? Number(v.replace(/\D/g, '')) : undefined)} />
      <L>{t('disc.level')}</L><Row>{LEVELS.map((l) => <Chip key={l} label={t(`batch.${l}`)} active={f.level === l} onPress={() => pick('level', l)} />)}</Row>
      <Field label={t('disc.age')} value={f.age != null ? String(f.age) : ''} keyboardType="number-pad" maxLength={2} onChangeText={(v) => up('age', v ? Number(v.replace(/\D/g, '')) : undefined)} />
      <L>{t('disc.gender')}</L><Row>{GENDERS.map((g) => <Chip key={g} label={t(`batch.${g}`)} active={f.gender === g} onPress={() => pick('gender', g)} />)}</Row>
      <L>{t('disc.timeOfDay')}</L><Row>{(['MORNING', 'AFTERNOON', 'EVENING'] as const).map((k) => <Chip key={k} label={t(`disc.${k}`)} active={f.timeOfDay === k} onPress={() => pick('timeOfDay', k)} />)}</Row>
      <L>{t('disc.days')}</L><Row>{(['WEEKDAYS', 'WEEKEND'] as const).map((k) => <Chip key={k} label={t(`disc.${k}`)} active={f.days === k} onPress={() => pick('days', k)} />)}</Row>
      {venueTypes.length ? <><L>{t('disc.venueType')}</L><Row>{venueTypes.map((v) => <Chip key={v.code} label={v.label ?? v.code ?? ''} active={f.venueType === v.code} onPress={() => pick('venueType', v.code)} />)}</Row></> : null}
      <L>{t('disc.mode')}</L><Row>{(['BATCH', 'ONE_ON_ONE'] as const).map((k) => <Chip key={k} label={t(`disc.${k}`)} active={f.mode === k} onPress={() => pick('mode', k)} />)}</Row>
      <L>{t('disc.sort')}</L><Row>{(['RELEVANCE', 'DISTANCE', 'FEE_ASC', 'RATING'] as const).map((k) => <Chip key={k} label={t(`disc.${k}`)} active={f.sort === k} onPress={() => up('sort', k)} />)}</Row>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 }}><Text weight={600}>{t('disc.rating4')}</Text><Toggle label={t('disc.rating4')} value={f.minRating4} onChange={(v) => up('minRating4', v)} /></View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 }}><Text weight={600}>{t('disc.trialOnly')}</Text><Toggle label={t('disc.trialOnly')} value={f.trialOnly} onChange={(v) => up('trialOnly', v)} /></View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button variant="secondary" title={t('disc.reset')} onPress={() => setF({ ...defaultFilters(), sportCode: value.sportCode, q: value.q })} />
        <Button flex title={t('disc.apply')} onPress={() => { onApply(f); onClose(); }} />
      </View>
    </BottomSheet>
  );
}
