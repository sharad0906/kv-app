import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { Button, Text } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { AccountCard, Settings } from '../../src/features/settings/Settings';
import { useLogout } from '../../src/api/hooks';

export default function AcademyProfile() {
  const { t } = useTranslation(); const logout = useLogout();
  return (
    <Screen>
      <Text variant="h1">{t('nav.profile')}</Text>
      <AccountCard />
      <Settings />
      <Button variant="secondary" title={t('auth.signOut')} onPress={async () => { await logout(); router.replace('/onboarding/welcome'); }} />
    </Screen>
  );
}
