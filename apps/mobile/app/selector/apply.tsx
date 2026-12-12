import { useState } from 'react';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Button, Card, Field, Text, toast } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { PlayHeader } from '../../src/features/play/Header';
import { useApplySelector } from '../../src/api/selector';
import { errorCode } from '../../src/lib/api';

/** Become a selector: organisation name; an admin verifies, then the selector workspace opens on the admin web. */
export default function ApplySelector() {
  const { t } = useTranslation(); const [org, setOrg] = useState(''); const apply = useApplySelector(); const [done, setDone] = useState(false);
  const ok = org.trim().length >= 2;
  return (
    <Screen footer={done ? <Button flex title={t('common.back')} onPress={() => router.back()} /> : <Button flex title={t('sel.apply')} disabled={!ok} loading={apply.isPending} testID="apply-selector"
      onPress={() => apply.mutate(org.trim(), { onSuccess: () => setDone(true), onError: (e) => toast(errorMessage(errorCode(e), t), 'error') })} />}>
      <PlayHeader title={t('sel.applyTitle')} />
      {done ? <Card style={{ gap: 6 }} testID="apply-done"><Text weight={800}>{t('sel.applied')}</Text><Text variant="sm" color={colors.muted}>{t('sel.appliedBody')}</Text></Card> : (<>
        <Text variant="sm" color={colors.muted}>{t('sel.applyBody')}</Text>
        <Field label={t('sel.org')} value={org} onChangeText={setOrg} maxLength={80} testID="selector-org" />
      </>)}
    </Screen>
  );
}
