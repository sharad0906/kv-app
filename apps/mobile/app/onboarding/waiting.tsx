import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Button, Card, Text, toast } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { useLogout, useMe } from '../../src/api/hooks';
import { useParentInvite, type TeenMe } from '../../src/api/teen';
import { errorCode } from '../../src/lib/api';
import { useOnboarding } from '../../src/store/onboarding';

/** Teen waits for the parent's approval (TEEN_PENDING). Can only resend or change the parent's number. */
export default function Waiting() {
  const { t } = useTranslation(); const me = useMe(); const m = me.data as (TeenMe & { firstName?: string }) | undefined; const resend = useParentInvite(); const logout = useLogout();
  const [busy, setBusy] = useState(false);
  useEffect(() => { const id = setInterval(() => { void me.refetch(); }, 5000); return () => clearInterval(id); }, [me]);
  useEffect(() => { if (m?.ageStatus === 'TEEN_ACTIVE') { useOnboarding.getState().clear(); router.replace({ pathname: '/onboarding/location', params: { next: '/onboarding/sports' } } as never); } }, [m?.ageStatus]);
  const phone = m?.parentInvite?.phone;
  const again = async () => {
    if (!phone) return; setBusy(true);
    try { await resend.mutateAsync({ parentPhone: phone } as never); toast(t('teen.resent'), 'success'); } catch (e) { toast(errorMessage(errorCode(e), t), 'error'); } finally { setBusy(false); }
  };
  return (
    <Screen>
      <Card style={{ gap: 8, marginTop: 16 }} testID="teen-waiting">
        <Text variant="h1">{t('teen.waitTitle')}</Text>
        <Text variant="sm" color={colors.muted}>{t('teen.waitBody', { phone: phone ?? '' })}</Text>
      </Card>
      <Button variant="secondary" title={t('teen.resend')} loading={busy} onPress={() => void again()} />
      <Button variant="secondary" title={t('teen.changeNumber')} onPress={() => router.replace('/onboarding/teen')} />
      <Button variant="secondary" title={t('auth.signOut')} onPress={async () => { await logout(); router.replace('/onboarding/welcome'); }} />
    </Screen>
  );
}
