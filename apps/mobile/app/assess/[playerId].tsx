import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Button, Card, ErrorState, Field, Icon, Skeleton, Text, toast } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { useSports } from '../../src/api/hooks';
import { useBatchPublic } from '../../src/api/payments';
import { usePlayerAssessments, useSaveAssessment } from '../../src/api/players';
import { buildAssessment, clamp, MAX, MIN, NOTE_MAX, prefill, skillList, step } from '../../src/features/player/assessment';
import { errorCode } from '../../src/lib/api';

/** S21 Assess a player (US-ASSESS-01): template skills + batch custom skills, 1-10 steppers, previous value greyed */
export default function Assess() {
  const { t } = useTranslation(); const { playerId, sportCode, name, batchId } = useLocalSearchParams<{ playerId: string; sportCode: string; name?: string; batchId?: string }>();
  const sports = useSports(); const batch = useBatchPublic(batchId); const hist = usePlayerAssessments(playerId, sportCode, 2); const save = useSaveAssessment();
  const sport = sports.data?.find((s) => s.code === sportCode);
  const skills = skillList(sport?.skills?.map((s) => ({ code: s.code!, label: s.label! })), batch.data?.customSkills);
  const items = (hist.data?.pages ?? []).flatMap((p) => p.items ?? []); const latest = items[0];
  const prev = Object.fromEntries((latest?.scores ?? []).map((s) => [s.skillCode!, s.score!]));
  const [values, setValues] = useState<Record<string, number>>({}); const [note, setNote] = useState(''); const [tried, setTried] = useState(false); const [init, setInit] = useState(false);
  useEffect(() => { if (!init && hist.isSuccess) { setValues(prefill(latest)); if (latest && prefill(latest) && Object.keys(prefill(latest)).length) setNote(latest.note ?? ''); setInit(true); } }, [hist.isSuccess, init, latest]);
  const built = buildAssessment({ playerId: playerId!, sportCode: sportCode!, batchId, skills, values, note });
  const loading = sports.isLoading || hist.isLoading;
  const submit = () => {
    setTried(true); if (!built.body) return;
    save.mutate(built.body, { onSuccess: () => { toast(t('assess.saved'), 'success'); router.back(); }, onError: (e) => toast(errorMessage(errorCode(e), t), 'error') });
  };
  const head = <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/students'))} accessibilityRole="button" accessibilityLabel={t('common.back')} style={{ width: 44, height: 44, justifyContent: 'center' }}><Icon name="back" /></Pressable><View style={{ flex: 1 }}><Text variant="h2">{t('assess.title')}</Text><Text variant="xs" color={colors.muted}>{name} · {sport?.name ?? sportCode}</Text></View></View>;
  if (loading) return <Screen>{head}{[0, 1, 2, 3].map((i) => <Skeleton key={i} height={56} round={12} />)}</Screen>;
  if (sports.isError || hist.isError) return <Screen>{head}<ErrorState message={errorMessage(errorCode(sports.error ?? hist.error), t)} retryLabel={t('common.retry')} onRetry={() => { void sports.refetch(); void hist.refetch(); }} /></Screen>;
  return (
    <Screen footer={<Button flex title={t('assess.save')} testID="assess-save" loading={save.isPending} onPress={submit} />}>
      {head}
      <Text variant="xs" color={colors.muted}>{t('assess.hint')}</Text>
      {skills.map((s) => {
        const v = values[s.code]; const bad = tried && built.errors.missing.includes(s.code);
        return (
          <Card key={s.code} style={{ gap: 6, borderColor: bad ? colors.danger : colors.border }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1 }}><Text weight={700}>{s.label}{s.custom ? ` · ${t('assess.custom')}` : ''}</Text>{prev[s.code] != null ? <Text variant="label" color={colors.muted}>{t('assess.previous', { n: prev[s.code] })}</Text> : null}</View>
              <Pressable onPress={() => setValues((x) => ({ ...x, [s.code]: step(x[s.code], -1) }))} accessibilityRole="button" accessibilityLabel={`${s.label} −`} disabled={(v ?? 0) <= MIN && v != null} style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}><Text weight={800} size={20}>−</Text></Pressable>
              <Text weight={800} size={20} style={{ width: 32, textAlign: 'center' }} accessibilityLabel={`${s.label} ${v ?? t('assess.unset')}`} testID={`score-${s.code}`}>{v ?? '–'}</Text>
              <Pressable onPress={() => setValues((x) => ({ ...x, [s.code]: step(x[s.code], 1) }))} accessibilityRole="button" accessibilityLabel={`${s.label} +`} disabled={(v ?? 0) >= MAX} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}><Text weight={800} size={20} color="#fff">+</Text></Pressable>
            </View>
            {bad ? <Text variant="xs" color={colors.danger}>{t('assess.required')}</Text> : null}
          </Card>
        );
      })}
      <Field label={t('assess.note', { n: NOTE_MAX })} value={note} onChangeText={(v) => setNote(v.slice(0, NOTE_MAX + 20))} multiline error={built.errors.note ? t('assess.noteLong', { n: NOTE_MAX }) : undefined} />
    </Screen>
  );
}
