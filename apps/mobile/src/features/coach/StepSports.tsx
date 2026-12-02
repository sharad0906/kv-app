import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors, radius } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import type { Schemas } from '@kv/api-client';
import { Card, Chip, ErrorState, Field, Skeleton, Text, toast } from '@kv/ui';
import { useDeleteCoachSport, usePutCoachSport } from '../../api/coach';
import { useSports } from '../../api/hooks';
import { errorCode } from '../../lib/api';
import { ChipRow, Label, WizardShell } from './Shell';

export const LEVELS = ['CLUB', 'DISTRICT', 'STATE', 'NATIONAL', 'PRO', 'INTERNATIONAL'] as const;
export const MAX_COACH_SPORTS = 5;
export type SportDraft = { years: string; level?: (typeof LEVELS)[number]; specs: string[]; headline: string; minAge: string; maxAge: string };
const blank = (): SportDraft => ({ years: '', specs: [], headline: '', minAge: '', maxAge: '' });
export function draftToInput(d: SportDraft): Schemas['CoachSportInput'] | null {
  const years = Number(d.years);
  if (d.years === '' || !Number.isInteger(years) || years < 0 || years > 60) return null;
  const min = Number(d.minAge); const max = Number(d.maxAge);
  if (!d.level) return null; // API requires PLAYING_LEVEL for submission
  if (!d.minAge || !d.maxAge || min > max) return null; // age group is required for submission (API: AGE_GROUP)
  return { yearsCoaching: years, playingLevel: d.level, specialisations: d.specs.slice(0, 5), ...(d.headline ? { headline: d.headline.slice(0, 60) } : {}),
    ...(d.minAge ? { minAge: Number(d.minAge) } : {}), ...(d.maxAge ? { maxAge: Number(d.maxAge) } : {}) };
}

/** Step 2: up to 5 sports with years, level, specialisations, age groups. Sports come from GET /sports. */
export function StepSports({ self }: { self: Schemas['CoachSelf'] }) {
  const { t } = useTranslation();
  const sports = useSports();
  const put = usePutCoachSport(); const del = useDeleteCoachSport();
  const [drafts, setDrafts] = useState<Record<string, SportDraft>>({});
  const [spec, setSpec] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setDrafts((cur) => {
      if (Object.keys(cur).length) return cur;
      const o: Record<string, SportDraft> = {};
      for (const s of self.sports ?? []) o[s.sportCode!] = { years: String(s.yearsCoaching ?? ''), level: s.playingLevel as SportDraft['level'], specs: s.specialisations ?? [], headline: s.headline ?? '', minAge: '', maxAge: '' };
      return o;
    });
  }, [self.sports]);

  const codes = Object.keys(drafts);
  const toggle = (code: string) => setDrafts((d) => {
    if (d[code]) { const { [code]: _x, ...rest } = d; return rest; }
    if (Object.keys(d).length >= MAX_COACH_SPORTS) { toast(t('coach.sports.limit'), 'error'); return d; }
    return { ...d, [code]: blank() };
  });
  const patch = (code: string, p: Partial<SportDraft>) => setDrafts((d) => ({ ...d, [code]: { ...d[code], ...p } }));
  const invalid = codes.length === 0 || codes.some((c) => draftToInput(drafts[c]) === null);

  const next = async () => {
    setBusy(true);
    try {
      for (const c of codes) await put.mutateAsync({ code: c, body: draftToInput(drafts[c])! });
      for (const s of self.sports ?? []) if (!drafts[s.sportCode!]) await del.mutateAsync(s.sportCode!);
      router.push('/coach-onboarding/3');
    } catch (e) { toast(errorMessage(errorCode(e), t), 'error'); }
    setBusy(false);
  };
  return (
    <WizardShell step={2} pct={self.completenessPct} onNext={() => void next()} nextLoading={busy} nextDisabled={invalid}>
      <Text variant="sm" color={colors.muted}>{t('coach.sports.hint')}</Text>
      {sports.isLoading ? <Skeleton height={60} round={radius.lg} /> : sports.isError ? (
        <ErrorState message={errorMessage(errorCode(sports.error), t)} retryLabel={t('common.retry')} onRetry={() => sports.refetch()} />
      ) : (
        <ChipRow>{sports.data?.filter((s) => s.enabled !== false).map((s) => (
          <Pressable key={s.code} onPress={() => toggle(s.code)} accessibilityRole="checkbox" accessibilityState={{ checked: !!drafts[s.code] }} accessibilityLabel={s.name}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, minHeight: 44, borderRadius: radius.pill, borderWidth: 1, borderColor: drafts[s.code] ? colors.primary : colors.border, backgroundColor: drafts[s.code] ? colors.primary : colors.card }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: s.color }} />
            <Text variant="xs" weight={700} color={drafts[s.code] ? colors.onBrand : colors.ink}>{s.name}</Text>
          </Pressable>
        ))}</ChipRow>
      )}
      {codes.map((c) => {
        const d = drafts[c]; const name = sports.data?.find((s) => s.code === c)?.name ?? c;
        return (
          <Card key={c} style={{ gap: 10 }}>
            <Text variant="h2">{name}</Text>
            <Field label={t('coach.sports.years')} value={d.years} keyboardType="number-pad" maxLength={2} onChangeText={(v) => patch(c, { years: v.replace(/\D/g, '') })} />
            <Label>{t('coach.sports.level')}</Label>
            <ChipRow>{LEVELS.map((l) => <Chip key={l} label={t(`coach.level.${l}`)} active={d.level === l} onPress={() => patch(c, { level: l })} />)}</ChipRow>
            <Field label={t('coach.sports.headline')} value={d.headline} maxLength={60} onChangeText={(v) => patch(c, { headline: v })} />
            <Label>{t('coach.sports.specs')}</Label>
            <ChipRow>{d.specs.map((s) => <Chip key={s} active label={`${s} ✕`} onPress={() => patch(c, { specs: d.specs.filter((x) => x !== s) })} />)}</ChipRow>
            {d.specs.length < 5 ? (
              <Field label={t('coach.sports.addSpec')} placeholder={t('coach.sports.specPlaceholder')} value={spec[c] ?? ''} onChangeText={(v) => setSpec((x) => ({ ...x, [c]: v }))} returnKeyType="done"
                onSubmitEditing={() => { const v = (spec[c] ?? '').trim(); if (v) { patch(c, { specs: [...d.specs, v] }); setSpec((x) => ({ ...x, [c]: '' })); } }} />
            ) : null}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}><Field label={t('coach.sports.minAge')} value={d.minAge} keyboardType="number-pad" maxLength={2} onChangeText={(v) => patch(c, { minAge: v.replace(/\D/g, '') })} /></View>
              <View style={{ flex: 1 }}><Field label={t('coach.sports.maxAge')} value={d.maxAge} keyboardType="number-pad" maxLength={2} onChangeText={(v) => patch(c, { maxAge: v.replace(/\D/g, '') })} /></View>
            </View>
          </Card>
        );
      })}
    </WizardShell>
  );
}
