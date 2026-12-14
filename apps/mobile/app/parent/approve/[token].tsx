import { useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Button, Card, Checkbox, ErrorState, Icon, Skeleton, Text, toast } from '@kv/ui';
import { Screen } from '../../../src/components/Screen';
import { useAddRole, useMe } from '../../../src/api/hooks';
import { useStartKyc, CONSENT_TEXT_VERSION } from '../../../src/api/family';
import { useApproveInvite, useInvite } from '../../../src/api/teen';
import { API_URL, DEV_TOOLS } from '../../../src/lib/config';
import { errorCode } from '../../../src/lib/api';
import { useAuth } from '../../../src/store/auth';
import { useOnboarding } from '../../../src/store/onboarding';

const Row = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>{children}</View>;
/** Parent approval of a teen's account (D-203): log in with the invited phone, pass KYC (BR-40), read the consent, approve. */
export default function ParentApprove() {
  const { t } = useTranslation(); const { token } = useLocalSearchParams<{ token: string }>(); const qc = useQueryClient();
  const signedIn = useAuth((s) => !!s.tokens);
  const me = useMe(); const inv = useInvite(token); const approve = useApproveInvite(token); const kyc = useStartKyc(); const addRole = useAddRole();
  const [ref, setRef] = useState<string | null>(null); const [data, setData] = useState(false); const [lb, setLb] = useState(false); const [media, setMedia] = useState(false); const [needData, setNeedData] = useState(false); const [done, setDone] = useState(false);
  const passed = me.data?.kycStatus === 'PASSED';

  if (!signedIn) return (
    <Screen footer={<Button flex title={t('parentApprove.login')} onPress={() => { useOnboarding.getState().setInvite(token ?? null); router.push('/(auth)/phone'); }} />}>
      <Card style={{ gap: 8, marginTop: 16 }}><Text variant="h1">{t('parentApprove.title')}</Text><Text variant="sm" color={colors.muted}>{t('parentApprove.loginBody')}</Text></Card>
    </Screen>
  );
  if (inv.isLoading || me.isLoading) return <Screen><Skeleton height={120} round={24} /><Skeleton height={60} /></Screen>;
  if (inv.isError || !inv.data) return <Screen><ErrorState message={errorMessage(errorCode(inv.error), t)} retryLabel={t('common.retry')} onRetry={() => { void inv.refetch(); }} /></Screen>;
  const name = inv.data.teenFirstName;
  if (done) return (
    <Screen footer={<Button flex title={t('common.done')} onPress={() => { useOnboarding.getState().setInvite(null); router.replace('/'); }} />}>
      <View style={{ alignItems: 'center', gap: 10, paddingTop: 48 }}>
        <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.successSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={36} color={colors.success} /></View>
        <Text variant="h1" testID="teen-approved">{t('parentApprove.done', { name })}</Text>
        <Text color={colors.muted} style={{ textAlign: 'center' }}>{t('parentApprove.doneBody', { name })}</Text>
      </View>
    </Screen>
  );
  const startKyc = async () => {
    try {
      const r = await kyc.mutateAsync();
      if (r.redirectUrl) { setRef(r.redirectUrl.split('/').pop() ?? null); if (Platform.OS === 'web') window.open(r.redirectUrl, '_blank', 'noopener'); else void Linking.openURL(r.redirectUrl); }
    } catch (e) { toast(errorMessage(errorCode(e), t), 'error'); }
  };
  const devPass = async () => { if (ref) { await fetch(`${API_URL}/_dev/kyc/${ref}/pass`, { method: 'POST' }); await qc.invalidateQueries({ queryKey: ['me'] }); } };
  const submit = async () => {
    setNeedData(!data); if (!data) return;
    try {
      if (!me.data?.roles?.includes('PARENT')) await addRole.mutateAsync({ role: 'PARENT' });
      await approve.mutateAsync({ textVersion: inv.data?.consentTextVersion ?? CONSENT_TEXT_VERSION, consents: [{ type: 'DATA_PROCESSING', granted: true }, { type: 'LEADERBOARD_PUBLIC', granted: lb }, { type: 'MEDIA_PUBLIC', granted: media }] });
      setDone(true);
    } catch (e) { toast(errorMessage(errorCode(e), t), 'error'); }
  };
  if (!passed) return (
    <Screen footer={<Button flex title={t('family.kycStart')} loading={kyc.isPending} onPress={startKyc} />}>
      <Text variant="h1" style={{ marginTop: 8 }}>{t('parentApprove.head', { name })}</Text>
      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Icon name="shield" color={colors.primary} /><Text weight={700}>{t('family.s1')}</Text></View>
        <Text variant="sm" color={colors.muted}>{t('family.kycWhy')}</Text>
        {ref ? <Button compact variant="secondary" title={t('family.kycCheck')} onPress={() => { void qc.invalidateQueries({ queryKey: ['me'] }); }} /> : null}
        {DEV_TOOLS && ref ? <Button compact variant="secondary" title={t('coach.kyc.devPass')} onPress={devPass} /> : null}
      </Card>
    </Screen>
  );
  return (
    <Screen footer={<Button flex title={t('parentApprove.approve')} loading={approve.isPending || addRole.isPending} onPress={() => void submit()} />}>
      <Text variant="h1" style={{ marginTop: 8 }}>{t('parentApprove.head', { name })}</Text>
      <Text variant="sm" color={colors.muted}>{t('parentApprove.sub', { name, age: inv.data.teenAge ?? '' })}</Text>
      <Card style={{ gap: 8 }}><Text weight={700}>{t('family.consentTitle')}</Text><Text variant="sm" color={colors.muted}>{t('parentApprove.consentText', { name })}</Text></Card>
      <Row><Checkbox checked={data} onChange={(v) => { setData(v); setNeedData(false); }} label={t('parentApprove.c1', { name })} /><Text variant="xs" style={{ flex: 1, lineHeight: 18 }}>{t('parentApprove.c1', { name })}</Text></Row>
      {needData ? <Text variant="xs" color={colors.danger} accessibilityRole="alert">{t('family.needData')}</Text> : null}
      <Row><Checkbox checked={lb} onChange={setLb} label={t('parentApprove.c2')} /><Text variant="xs" style={{ flex: 1, lineHeight: 18 }}>{t('parentApprove.c2')}</Text></Row>
      <Row><Checkbox checked={media} onChange={setMedia} label={t('parentApprove.c3')} /><Text variant="xs" style={{ flex: 1, lineHeight: 18 }}>{t('parentApprove.c3')}</Text></Row>
    </Screen>
  );
}
