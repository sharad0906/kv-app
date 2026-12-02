import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { Button, Text } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { AccountCard, Settings } from '../../src/features/settings/Settings';
import { useLogout } from '../../src/api/hooks';

/** Coach profile tab: shortcuts + shared settings (S20) */
export default function Profile() {
  const { t } = useTranslation(); const logout = useLogout();
  return (
    <Screen>
      <Text variant="h1">{t('nav.profile')}</Text>
      <AccountCard />
      <Button variant="secondary" title={t('review.mine')} onPress={() => router.push('/reviews' as never)} />
      <Settings />
      <Button variant="secondary" title={t('auth.signOut')} onPress={async () => { await logout(); router.replace('/onboarding/role'); }} />
    </Screen>
  );
}
