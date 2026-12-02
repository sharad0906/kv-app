import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { Button } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { PlayerSwitcher } from '../../src/components/PlayerSwitcher';
import { Placeholder } from '../../src/components/Placeholder';
import { useLogout } from '../../src/api/hooks';

/** Profile tab: full screen (S08/S21) lands later; hosts family management for now. */
export default function Profile() {
  const { t } = useTranslation(); const logout = useLogout();
  return (
    <View style={{ flex: 1 }}>
      <Screen scroll={false}><PlayerSwitcher /><Button variant="secondary" title={t('family.add')} onPress={() => router.push('/family/add-child')} /></Screen>
      <Placeholder name={t('nav.profile')} />
      <Button variant="secondary" title={t('auth.signOut')} style={{ margin: 16 }} onPress={async () => { await logout(); router.replace('/onboarding/role'); }} />
    </View>
  );
}
