import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button, Card, Text } from '@kv/ui';
import { Screen } from '../../src/components/Screen';

/** Placeholder until FE-30 (S08); links to S13 so the verification state is reachable. */
export default function Dashboard() {
  const { t } = useTranslation();
  return (
    <Screen>
      <Text variant="h1" style={{ marginTop: 8 }}>{t('nav.dashboard')}</Text>
      <Card style={{ gap: 10 }}><Text weight={700}>{t('coach.status.title')}</Text><Button variant="secondary" title={t('coach.status.title')} onPress={() => router.push('/coach-onboarding/status')} /></Card>
    </Screen>
  );
}
