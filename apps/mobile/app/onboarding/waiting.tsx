import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Button, Card, Field, Text, toast } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { useLogout, useMe } from '../../src/api/hooks';
import { useParentInvite, type TeenMe } from '../../src/api/teen';
import { errorCode } from '../../src/lib/api';
import { useOnboarding } from '../../src/store/onboarding';
import { PHONE_RE } from '../../src/lib/validation';

/** Teen waits for the parent's approval (TEEN_PENDING). Can only resend or change the parent's number. */
export default function Waiting() {
  const { t } = useTranslation(); const me = useMe(); const m = me.data as TeenMe | undefined; const invite = useParentInvite(); const logout = useLogout();
  const known = useOnboarding((s) => s.parentPhone);
  const [edit, setEdit] = useState(!known); const [phone, setPhone] = useState(known ?? ''); const [err, setErr] = useState<string | undefined>();
  useEffect(() => { const id = setInterval(() => { void me.refetch(); }, 5000); return () => clearInterval(id); }, [me]);
  useEffect(() => { if (m?.ageStatus === 'TEEN_ACTIVE') { useOnboarding.getState().clear(); router.replace({ pathname: '/onboarding/location', params: { next: '/onboarding/sports' } } as never); } }, [m?.ageStatus]);
  const send = async (p: string) => {
    if (!PHONE_RE.test(p)) { setErr(t('auth.phoneInvalid')); return; }
    try { await invite.mutateAsync({ parentPhone: p }); useOnboarding.getState().setParentPhone(p); setEdit(false); toast(t('teen.resent'), 'success'); } catch (e) { setErr(errorMessage(errorCode(e), t)); }
  };
  return (
    <Screen>
      <Card style={{ gap: 8, marginTop: 16 }} testID="teen-waiting">
        <Text variant="h1">{t('teen.waitTitle')}</Text>
        {known && !edit ? <Text variant="sm" color={colors.muted}>{t('teen.waitBody', { phone: known })}</Text> : <Text variant="sm" color={colors.muted}>{t('teen.body')}</Text>}
      </Card>
      {edit ? <><Field label={t('teen.parentPhone')} placeholder="9XXXXXXXXX" value={phone} keyboardType="number-pad" maxLength={10} error={err} onChangeText={(v) => { setErr(undefined); setPhone(v.replace(/\D/g, '')); }} />
        <Button title={t('teen.ask')} loading={invite.isPending} onPress={() => void send(phone)} /></> : <>
        <Button variant="secondary" title={t('teen.resend')} loading={invite.isPending} onPress={() => void send(known!)} />
        <Button variant="secondary" title={t('teen.changeNumber')} onPress={() => setEdit(true)} /></>}
      <Button variant="secondary" title={t('auth.signOut')} onPress={async () => { await logout(); router.replace('/onboarding/welcome'); }} />
    </Screen>
  );
}
