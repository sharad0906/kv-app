import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Button, Card, Text } from '@kv/ui';
import { Screen } from '../../../src/components/Screen';
import { useClaimLogin } from '../../../src/api/teen';
import { errorCode } from '../../../src/lib/api';
import { useAuth } from '../../../src/store/auth';
import { useOnboarding } from '../../../src/store/onboarding';

/** Teen opens the parent's give-login link: verify this number (OTP) then take over the managed profile (POST /me/teen/claim-login). */
export default function TeenClaim() {
  const { t } = useTranslation(); const { token } = useLocalSearchParams<{ token: string }>();
  const signedIn = useAuth((s) => !!s.tokens); const claim = useClaimLogin(); const [err, setErr] = useState<string | undefined>(); const [done, setDone] = useState(false);
  if (!signedIn) return (
    <Screen footer={<Button flex title={t('parentApprove.login')} onPress={() => { useOnboarding.getState().setClaim(token ?? null); router.push('/(auth)/phone'); }} />}>
      <Card style={{ gap: 8, marginTop: 16 }}><Text variant="h1">{t('claim.title')}</Text><Text variant="sm" color={colors.muted}>{t('claim.body')}</Text></Card>
    </Screen>
  );
  if (done) return (
    <Screen footer={<Button flex title={t('common.continue')} onPress={() => router.replace('/')} />}>
      <Card style={{ gap: 8, marginTop: 16 }}><Text variant="h1" testID="claim-done">{t('claim.done')}</Text><Text variant="sm" color={colors.muted}>{t('claim.doneBody')}</Text></Card>
    </Screen>
  );
  return (
    <Screen footer={<Button flex title={t('claim.cta')} loading={claim.isPending} onPress={async () => { setErr(undefined); try { await claim.mutateAsync(token!); setDone(true); } catch (e) { setErr(errorMessage(errorCode(e), t)); } }} />}>
      <Card style={{ gap: 8, marginTop: 16 }}><Text variant="h1">{t('claim.title')}</Text><Text variant="sm" color={colors.muted}>{t('claim.body')}</Text></Card>
      {err ? <Text variant="xs" color={colors.danger} accessibilityRole="alert">{err}</Text> : null}
    </Screen>
  );
}
