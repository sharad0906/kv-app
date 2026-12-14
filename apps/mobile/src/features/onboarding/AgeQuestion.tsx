import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { Button, Card, Text } from '@kv/ui';

export type AgeResult = 'adult' | 'teen';
/** "Are you 18 or older?" -> No -> "Are you 13 or older?" (under 13 stops: parent-managed). */
export function AgeQuestion({ onResult, loading, error }: { onResult: (r: AgeResult) => void; loading?: boolean; error?: string }) {
  const { t } = useTranslation();
  const [step, setStep] = useState<'adult' | 'teen' | 'under13'>('adult');
  if (step === 'under13') {
    return (
      <Card style={{ gap: 8 }} testID="under13">
        <Text variant="h2">{t('age.under13Title')}</Text>
        <Text variant="sm" color={colors.muted}>{t('age.under13Body')}</Text>
        <Button variant="secondary" title={t('common.back')} onPress={() => setStep('adult')} />
      </Card>
    );
  }
  const adult = step === 'adult';
  return (
    <View style={{ gap: 12 }}>
      <Text variant="h1">{t(adult ? 'age.adultQ' : 'age.teenQ')}</Text>
      <Text variant="sm" color={colors.muted}>{t(adult ? 'age.adultHint' : 'age.teenHint')}</Text>
      <Button title={t('age.yes')} loading={loading} onPress={() => onResult(adult ? 'adult' : 'teen')} />
      <Button variant="secondary" title={t('age.no')} disabled={loading} onPress={() => (adult ? setStep('teen') : setStep('under13'))} />
      {error ? <Text variant="xs" color={colors.danger} accessibilityRole="alert">{error}</Text> : null}
    </View>
  );
}
