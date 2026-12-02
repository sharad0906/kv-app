import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { Button, Field, Icon, Text, LogoMark } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { useSendOtp } from '../../src/api/hooks';
import { errorCode } from '../../src/lib/api';
import { errorMessage } from '@kv/i18n';
import { PHONE_RE } from '../../src/lib/validation';


export default function Phone() {
  const { t } = useTranslation();
  const [phone, setPhone] = useState('');
  const [err, setErr] = useState<string | undefined>();
  const send = useSendOtp();
  const submit = async () => {
    if (!PHONE_RE.test(phone)) { setErr(t('auth.phoneInvalid')); return; }
    setErr(undefined);
    try {
      const r = await send.mutateAsync(phone);
      router.push({ pathname: '/(auth)/otp', params: { phone, resend: String(r?.resendAfterSeconds ?? 30) } });
    } catch (e) { setErr(errorMessage(errorCode(e), t)); }
  };
  return (
    <Screen footer={<Button flex title={t('auth.sendOtp')} loading={send.isPending} disabled={phone.length < 10} onPress={submit} />}>
      <Button compact variant="secondary" title={t('common.back')} onPress={() => router.back()} style={{ alignSelf: 'flex-start' }} />
      <View style={{ gap: 4, marginTop: 8 }}>
        <LogoMark size={56} />
        <Text variant="h1">{t('auth.phoneTitle')}</Text>
        <Text variant="sm" color={colors.muted}>{t('auth.phoneSubtitle')}</Text>
      </View>
      <Field testID="phone-input" label={t('auth.phoneLabel')} prefix="+91" placeholder={t('auth.phonePlaceholder')} value={phone} error={err} autoFocus
        onChangeText={(v) => setPhone(v.replace(/\D/g, '').slice(0, 10))} keyboardType="number-pad" textContentType="telephoneNumber" autoComplete="tel" maxLength={10} onSubmitEditing={submit} />
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <Icon name="lock" size={14} color={colors.muted} /><Text variant="xs" color={colors.muted}>{t('auth.terms')}</Text>
      </View>
    </Screen>
  );
}
