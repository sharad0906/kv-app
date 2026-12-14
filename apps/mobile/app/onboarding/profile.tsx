import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Button, Chip, Field, Text } from '@kv/ui';
import type { Schemas } from '@kv/api-client';
import { Screen } from '../../src/components/Screen';
import { useAddRole } from '../../src/api/hooks';
import { errorCode } from '../../src/lib/api';
import { useOnboarding } from '../../src/store/onboarding';
import { ageOn, maskDob, parseDob } from '../../src/lib/age';

const GENDERS: Schemas['Gender'][] = ['MALE', 'FEMALE', 'OTHER', 'UNDISCLOSED'];
const schema = z.object({ firstName: z.string().trim().min(1).max(40), lastName: z.string().trim().min(1).max(40), gender: z.enum(['MALE', 'FEMALE', 'OTHER', 'UNDISCLOSED']), dob: z.string().optional() });
type Form = z.infer<typeof schema>;

/** After OTP: applies the role chosen on S01 (POST /me/roles). Players give name, gender and DOB (moved here from S01, D-207; 18+ enforced, a teen DOB is blocked). */
export default function Profile() {
  const { t } = useTranslation();
  const { role, playerOnly } = useOnboarding();
  const [dobTxt, setDobTxt] = useState(''); const [dobErr, setDobErr] = useState<string | undefined>();
  const add = useAddRole();
  const [err, setErr] = useState<string | undefined>();
  const started = useRef(false); const finished = useRef(false);
  const { control, handleSubmit, formState: { errors } } = useForm<Form>({ resolver: zodResolver(schema), defaultValues: { firstName: '', lastName: '', gender: 'UNDISCLOSED' } });

  const finish = (r: NonNullable<typeof role>) => {
    finished.current = true; // clear() resets role; don't bounce back to S01
    useOnboarding.getState().clear();
    const nextRoute = r === 'STUDENT' && playerOnly ? '/(student)/home' : r === 'STUDENT' ? '/onboarding/sports' : r === 'COACH' ? '/coach-onboarding/1' : r === 'ACADEMY_ADMIN' ? '/(academy)/home' : '/(student)/home';
    router.replace({ pathname: '/onboarding/location', params: { next: nextRoute } } as never);
  };
  const apply = async (selfPlayer?: Schemas['PlayerCreate']) => {
    if (!role) return;
    setErr(undefined);
    try { await add.mutateAsync({ role, selfPlayer, ...(playerOnly ? { playerOnly: true } : {}) }); finish(role); } catch (e) { setErr(errorMessage(errorCode(e), t)); }
  };
  useEffect(() => {
    if (finished.current) return;
    if (!role) { router.replace('/onboarding/role'); return; }
    // Coach role is created by POST /coach/profile in the wizard (step 1), not /me/roles.
    if (role === 'COACH') { finish('COACH'); return; }
    if (role !== 'STUDENT' && !started.current) { started.current = true; void apply(); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);

  if (role !== 'STUDENT') {
    return <Screen>{err ? <><Text color={colors.danger}>{err}</Text><Button title={t('common.retry')} onPress={() => apply()} /></> : <Text color={colors.muted}>{t('common.loading')}</Text>}</Screen>;
  }
  return (
    <Screen footer={<Button flex title={t('common.continue')} loading={add.isPending}
      onPress={() => void handleSubmit((v) => {
        const iso = parseDob(dobTxt);
        if (!iso) { setDobErr(t('role.dobInvalid')); return; }
        if (ageOn(iso) < 18) { setDobErr(t('role.dobMismatch')); return; }
        return apply({ firstName: v.firstName, lastName: v.lastName, gender: v.gender, dob: iso });
      })()} />}>
      <Text variant="h1" style={{ marginTop: 8 }}>{t(playerOnly ? 'role.player' : 'role.student')}</Text>
      <Controller control={control} name="firstName" render={({ field }) => <Field label={t('role.firstName')} value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={errors.firstName ? t('errors.VALIDATION_FAILED') : undefined} />} />
      <Controller control={control} name="lastName" render={({ field }) => <Field label={t('role.lastName')} value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={errors.lastName ? t('errors.VALIDATION_FAILED') : undefined} />} />
      <Text variant="xs" weight={600} color={colors.muted}>{t('role.gender')}</Text>
      <Controller control={control} name="gender" render={({ field }) => (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{GENDERS.map((g) => <Chip key={g} label={t(`gender.${g}`)} active={field.value === g} onPress={() => field.onChange(g)} />)}</View>
      )} />
      <Field label={t('role.dobLabel')} placeholder="DD/MM/YYYY" value={dobTxt} keyboardType="number-pad" maxLength={10} error={dobErr}
        onChangeText={(v) => { setDobErr(undefined); setDobTxt(maskDob(v)); }} />
      {err ? <Text variant="xs" color={colors.danger} accessibilityRole="alert">{err}</Text> : null}
    </Screen>
  );
}
