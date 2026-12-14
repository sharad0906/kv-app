import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { Button, Text, LogoMark } from '@kv/ui';
import { errorMessage } from '@kv/i18n';
import { Screen } from '../../src/components/Screen';
import { OtpInput } from '../../src/components/OtpInput';
import { useSendOtp, useVerifyOtp } from '../../src/api/hooks';
import { errorCode } from '../../src/lib/api';
import { useAgeCheck } from '../../src/api/teen';
import { useOnboarding } from '../../src/store/onboarding';

export default function Otp() {
  const { t } = useTranslation();
  const { phone, resend } = useLocalSearchParams<{ phone: string; resend?: string }>();
  const [otp, setOtp] = useState('');
  const [err, setErr] = useState<string | undefined>();
  const [left, setLeft] = useState(Number(resend ?? 30));
  const checkAge = useAgeCheck(); const verify = useVerifyOtp(); const send = useSendOtp();
  useEffect(() => { if (left <= 0) return; const id = setTimeout(() => setLeft((s) => s - 1), 1000); return () => clearTimeout(id); }, [left]);

  const submit = async (code = otp) => {
    if (code.length !== 6) return;
    setErr(undefined);
    try {
      const tk = await verify.mutateAsync({ phone: phone!, otp: code });
      const ob = useOnboarding.getState();
      if (ob.inviteToken) { const tkn = ob.inviteToken; ob.setInvite(null); router.replace({ pathname: '/parent/approve/[token]', params: { token: tkn } } as never); return; }
      if (ob.claimToken) { const tkn = ob.claimToken; ob.setClaim(null); router.replace({ pathname: '/teen/claim/[token]', params: { token: tkn } } as never); return; }
      if (!tk.isNewUser) { router.replace('/'); return; }
      // New user: "18 or older?" comes after OTP (D-207) unless it was already answered before login (config).
      if (ob.isAdult === null) { router.replace('/onboarding/age'); return; }
      if (!ob.isAdult) { router.replace('/onboarding/teen'); return; }
      await checkAge.mutateAsync({ over18: true });
      router.replace('/onboarding/role');
    } catch (e) { setErr(errorMessage(errorCode(e), t)); setOtp(''); }
  };
  const again = async () => {
    try { const r = await send.mutateAsync(phone!); setLeft(r?.resendAfterSeconds ?? 30); setErr(undefined); } catch (e) { setErr(errorMessage(errorCode(e), t)); }
  };
  return (
    <Screen footer={<Button flex title={t('auth.verify')} loading={verify.isPending} disabled={otp.length < 6} onPress={() => submit()} />}>
      <Button compact variant="secondary" title={t('auth.changeNumber')} onPress={() => router.back()} style={{ alignSelf: 'flex-start' }} />
      <View style={{ gap: 4, marginTop: 8 }}>
        <LogoMark size={56} />
        <Text variant="h1">{t('auth.otpTitle')}</Text>
        <Text variant="sm" color={colors.muted}>{t('auth.otpSubtitle', { phone })}</Text>
      </View>
      <OtpInput value={otp} autoFocus error={!!err} onChange={(v) => { setOtp(v); if (v.length === 6) void submit(v); }} />
      {err ? <Text variant="xs" color={colors.danger} accessibilityRole="alert">{err}</Text> : null}
      {left > 0 ? <Text variant="sm" color={colors.muted}>{t('auth.resendIn', { s: left })}</Text> : (
        <Pressable onPress={again} accessibilityRole="button" accessibilityLabel={t('auth.resend')} style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text variant="sm" weight={700} color={colors.primary}>{t('auth.resend')}</Text>
        </Pressable>
      )}
    </Screen>
  );
}
