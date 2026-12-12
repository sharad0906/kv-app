import { useState } from 'react';
import { Platform, View } from 'react-native';
import { router } from 'expo-router';
import * as Linking from 'expo-linking';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import type { Schemas } from '@kv/api-client';
import { Button, Card, Field, Pill, SegmentedControl, Text, toast } from '@kv/ui';
import { missingFromError, useSavePayout, useStartKyc, useSubmitSport, ck } from '../../api/coach';
import { useQueryClient } from '@tanstack/react-query';
import { API_URL, DEV_TOOLS } from '../../lib/config';
import { errorCode } from '../../lib/api';
import { WizardShell, Label } from './Shell';
import { sportLabel } from '../../lib/sport';

export const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;
export const UPI_RE = /^[\w.\-]{2,}@[A-Za-z]{2,}$/;
const tone = (s?: string) => (s === 'PASSED' ? 'green' : s === 'FAILED' ? 'orange' : 'yellow') as 'green' | 'orange' | 'yellow';

/** Step 5: KYC, payout account, summary and submit per sport (US-COACH-03) */
export function StepKyc({ self }: { self: Schemas['CoachSelf'] }) {
  const { t } = useTranslation(); const qc = useQueryClient();
  const kyc = useStartKyc(); const payout = useSavePayout(); const submit = useSubmitSport();
  const [ref, setRef] = useState<string | null>(null);
  const [method, setMethod] = useState<'UPI' | 'BANK'>('UPI');
  const [upi, setUpi] = useState(''); const [acc, setAcc] = useState(''); const [ifsc, setIfsc] = useState(''); const [name, setName] = useState('');
  const [missing, setMissing] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);

  const startKyc = async () => {
    try {
      const r = await kyc.mutateAsync();
      // web: open in a new tab so the app tab stays alive
      if (r.redirectUrl) { setRef(r.redirectUrl.split('/').pop() ?? null); toast(t('coach.kyc.opened')); if (Platform.OS === 'web') window.open(r.redirectUrl, '_blank', 'noopener'); else void Linking.openURL(r.redirectUrl); }
    } catch (e) { toast(errorMessage(errorCode(e), t), 'error'); }
  };
  const devPass = async () => {
    if (!ref) return;
    await fetch(`${API_URL}/_dev/kyc/${ref}/pass`, { method: 'POST' });
    await qc.invalidateQueries({ queryKey: ck.self });
  };
  const savePayout = async () => {
    try {
      if (method === 'UPI') await payout.mutateAsync({ method: 'UPI', upiId: upi.trim() });
      else await payout.mutateAsync({ method: 'BANK', accountNumber: acc.trim(), ifsc: ifsc.trim().toUpperCase(), accountName: name.trim() });
    } catch (e) { toast(errorMessage(errorCode(e), t), 'error'); }
  };
  const payoutValid = method === 'UPI' ? UPI_RE.test(upi.trim()) : /^\d{6,18}$/.test(acc.trim()) && IFSC_RE.test(ifsc.trim().toUpperCase()) && name.trim().length > 1;

  const submitAll = async () => {
    setBusy(true); let ok = true; const m: Record<string, string[]> = {};
    for (const s of self.sports ?? []) {
      if (s.status === 'SUBMITTED' || s.status === 'VERIFIED') continue;
      try { await submit.mutateAsync(s.sportCode!); } catch (e) { ok = false; m[s.sportCode!] = missingFromError(e); if (!missingFromError(e).length) toast(errorMessage(errorCode(e), t), 'error'); }
    }
    setMissing(m); setBusy(false);
    if (ok) router.replace('/coach-onboarding/status');
  };
  return (
    <WizardShell step={5} pct={self.completenessPct} onNext={() => void submitAll()} nextLabel={t('coach.submit')} nextLoading={busy}>
      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text variant="h2">{t('coach.kyc.title')}</Text><Pill tone={tone(self.kycStatus)} label={t(`coach.kycStatus.${self.kycStatus ?? 'NOT_STARTED'}`)} />
        </View>
        {self.kycStatus !== 'PASSED' ? <Button variant="secondary" title={t('coach.kyc.start')} loading={kyc.isPending} onPress={startKyc} /> : null}
        {self.kycStatus !== 'PASSED' && ref ? <Button compact variant="secondary" title={t('coach.kyc.refresh')} onPress={() => qc.invalidateQueries({ queryKey: ck.self })} /> : null}
        {DEV_TOOLS && ref && self.kycStatus !== 'PASSED' ? <Button compact variant="secondary" title={t('coach.kyc.devPass')} onPress={devPass} /> : null}
      </Card>
      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text variant="h2">{t('coach.payout.title')}</Text>
          {self.payout?.masked ? <Pill tone={self.payout.verified ? 'green' : 'yellow'} label={self.payout.verified ? t('coach.payout.verified') : t('coach.payout.pending')} /> : null}
        </View>
        {self.payout?.masked ? <Text variant="sm" color={colors.muted}>{t('coach.payout.masked', { masked: self.payout.masked })}</Text> : null}
        <SegmentedControl value={method} onChange={setMethod} options={[{ value: 'UPI', label: t('coach.payout.upi') }, { value: 'BANK', label: t('coach.payout.bank') }]} />
        {method === 'UPI' ? <Field label={t('coach.payout.upiId')} value={upi} autoCapitalize="none" onChangeText={setUpi} /> : (
          <>
            <Field label={t('coach.payout.accountName')} value={name} onChangeText={setName} />
            <Field label={t('coach.payout.accountNumber')} value={acc} keyboardType="number-pad" onChangeText={(v) => setAcc(v.replace(/\D/g, ''))} />
            <Field label={t('coach.payout.ifsc')} value={ifsc} autoCapitalize="characters" maxLength={11} onChangeText={setIfsc} />
          </>
        )}
        <Button variant="secondary" title={t('coach.payout.save')} disabled={!payoutValid} loading={payout.isPending} onPress={savePayout} />
      </Card>
      {(self.sports ?? []).map((s) => {
        const codes = missing[s.sportCode!] ?? s.missingForSubmission ?? [];
        return (
          <Card key={s.sportCode} style={{ gap: 6 }}>
            <Text weight={700}>{sportLabel(s.sportCode, t)}</Text>
            {codes.length ? codes.map((c) => <Text key={c} variant="xs" color={colors.danger}>• {t(`coach.missing.${c}`, { defaultValue: c })}</Text>) : <Label>{s.status === 'SUBMITTED' || s.status === 'VERIFIED' ? t('coach.submitted') : t('coach.ready')}</Label>}
          </Card>
        );
      })}
    </WizardShell>
  );
}
