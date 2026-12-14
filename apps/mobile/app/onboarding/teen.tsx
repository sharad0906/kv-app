import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Button, Chip, Field, Text } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { useAgeCheck, useParentInvite } from '../../src/api/teen';
import { errorCode } from '../../src/lib/api';
import { ageOn, maskDob, parseDob } from '../../src/lib/age';
import { useOnboarding } from '../../src/store/onboarding';
import { PHONE_RE } from '../../src/lib/validation';

const GENDERS = ['MALE', 'FEMALE', 'OTHER', 'UNDISCLOSED'] as const;
/** Teen (13-17) details: name, gender, DOB (age bands) and the parent's phone; sends the parent an OTP invite. */
export default function Teen() {
  const { t } = useTranslation(); const invite = useParentInvite(); const check = useAgeCheck();
  const [first, setFirst] = useState(''); const [last, setLast] = useState(''); const [gender, setGender] = useState<(typeof GENDERS)[number]>('UNDISCLOSED');
  const [dob, setDob] = useState(''); const [phone, setPhone] = useState(''); const [errs, setErrs] = useState<Record<string, string>>({}); const [err, setErr] = useState<string | undefined>();
  const submit = async () => {
    const e: Record<string, string> = {}; const iso = parseDob(dob);
    if (!first.trim()) e.first = t('errors.VALIDATION_FAILED'); if (!last.trim()) e.last = t('errors.VALIDATION_FAILED');
    if (!iso) e.dob = t('role.dobInvalid'); else if (ageOn(iso) >= 18) e.dob = t('teen.dobAdult'); else if (ageOn(iso) < 13) e.dob = t('age.under13Body');
    if (!PHONE_RE.test(phone)) e.phone = t('auth.phoneInvalid');
    setErrs(e); if (Object.keys(e).length || !iso) return;
    setErr(undefined);
    try {
      await check.mutateAsync({ over18: false, dob: iso, firstName: first.trim(), lastName: last.trim(), gender });
      await invite.mutateAsync({ parentPhone: phone }); useOnboarding.getState().setParentPhone(phone); router.replace('/onboarding/waiting');
    } catch (x) { setErr(errorMessage(errorCode(x), t)); }
  };
  return (
    <Screen footer={<Button flex title={t('teen.ask')} loading={invite.isPending || check.isPending} onPress={() => void submit()} />}>
      <Text variant="h1" style={{ marginTop: 8 }}>{t('teen.title')}</Text>
      <Text variant="sm" color={colors.muted}>{t('teen.body')}</Text>
      <Field label={t('role.firstName')} value={first} onChangeText={setFirst} error={errs.first} />
      <Field label={t('role.lastName')} value={last} onChangeText={setLast} error={errs.last} />
      <Text variant="xs" weight={600} color={colors.muted}>{t('role.gender')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{GENDERS.map((g) => <Chip key={g} label={t(`gender.${g}`)} active={gender === g} onPress={() => setGender(g)} />)}</View>
      <Field label={t('role.dobLabel')} placeholder="DD/MM/YYYY" value={dob} keyboardType="number-pad" maxLength={10} error={errs.dob} onChangeText={(v) => setDob(maskDob(v))} />
      <Field label={t('teen.parentPhone')} placeholder="9XXXXXXXXX" value={phone} keyboardType="number-pad" maxLength={10} error={errs.phone} onChangeText={(v) => setPhone(v.replace(/\D/g, ''))} />
      {err ? <Text variant="xs" color={colors.danger} accessibilityRole="alert">{err}</Text> : null}
    </Screen>
  );
}
