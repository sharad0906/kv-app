import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import type { Schemas } from '@kv/api-client';
import { Button, Card, Chip, Field, Pill, Text, toast } from '@kv/ui';
import { useAddCredential, useDeleteCredential } from '../../api/coach';
import { errorCode } from '../../lib/api';
import { pickDocument, uploadFile, validateFile, type PickedFile } from '../../lib/upload';
import { ChipRow, Label, WizardShell } from './Shell';
import { sportLabel } from '../../lib/sport';

export const CRED_TYPES = ['NIS', 'SAI', 'FEDERATION_LICENCE', 'PLAYING_CERTIFICATE', 'FIRST_AID', 'POLICE_VERIFICATION', 'OTHER'] as const;

/** Step 4: credentials per sport, pre-signed upload (US-COACH-02) */
export function StepCredentials({ self }: { self: Schemas['CoachSelf'] }) {
  const { t } = useTranslation();
  const add = useAddCredential(); const del = useDeleteCredential();
  const sportCodes = (self.sports ?? []).map((s) => s.sportCode!);
  const [sport, setSport] = useState<string>(sportCodes[0] ?? '');
  const [type, setType] = useState<(typeof CRED_TYPES)[number]>('NIS');
  const [issuer, setIssuer] = useState(''); const [year, setYear] = useState('');
  const [file, setFile] = useState<PickedFile | null>(null); const [busy, setBusy] = useState(false);

  const choose = async () => {
    const f = await pickDocument(); if (!f) return;
    const bad = validateFile(f); if (bad) { toast(t(`coach.cred.${bad}`), 'error'); return; }
    setFile(f);
  };
  const save = async () => {
    if (!file) return; setBusy(true);
    try {
      const fileKey = await uploadFile('CREDENTIAL', file);
      await add.mutateAsync({ sportCode: sport || undefined, type, fileKey, ...(issuer ? { issuer } : {}), ...(year ? { year: Number(year) } : {}) });
      setFile(null); setIssuer(''); setYear('');
    } catch (e) { toast(errorMessage(errorCode(e), t), 'error'); }
    setBusy(false);
  };
  return (
    <WizardShell step={4} pct={self.completenessPct} onNext={() => router.push('/coach-onboarding/5')}>
      <Text variant="sm" color={colors.muted}>{t('coach.cred.hint')}</Text>
      {(self.credentials ?? []).map((c) => (
        <Card key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text weight={700}>{t(`coach.credType.${c.type}`)}{c.sportCode ? ` · ${sportLabel(c.sportCode, t)}` : ''}</Text>
            <Text variant="xs" color={colors.muted}>{[c.issuer, c.year].filter(Boolean).join(' · ')}</Text>
            {c.verified ? <Pill tone="green" label={t('coach.payout.verified')} /> : null}
          </View>
          <Button compact variant="secondary" title={t('coach.cred.delete')} onPress={() => void del.mutateAsync(c.id!).catch((e) => toast(errorMessage(errorCode(e), t), 'error'))} />
        </Card>
      ))}
      <Card style={{ gap: 10 }}>
        <Label>{t('coach.cred.sport')}</Label>
        <ChipRow>{sportCodes.map((c) => <Chip key={c} label={c} active={sport === c} onPress={() => setSport(c)} />)}</ChipRow>
        <Label>{t('coach.cred.type')}</Label>
        <ChipRow>{CRED_TYPES.map((x) => <Chip key={x} label={t(`coach.credType.${x}`)} active={type === x} onPress={() => setType(x)} />)}</ChipRow>
        <Field label={t('coach.cred.issuer')} value={issuer} onChangeText={setIssuer} />
        <Field label={t('coach.cred.year')} value={year} keyboardType="number-pad" maxLength={4} onChangeText={(v) => setYear(v.replace(/\D/g, ''))} />
        <Button variant="secondary" title={file ? t('coach.cred.uploaded') : t('coach.cred.upload')} onPress={choose} />
        <Button title={t('coach.cred.add')} disabled={!file} loading={busy} onPress={save} />
      </Card>
    </WizardShell>
  );
}
