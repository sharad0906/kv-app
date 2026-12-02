import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { Button } from '@kv/ui';
import { Placeholder } from '../../src/components/Placeholder';
import { useLogout } from '../../src/api/hooks';

export default function Profile() {
  const { t } = useTranslation(); const logout = useLogout();
  return (<><Placeholder name={t('nav.profile')} /><Button variant="secondary" title={t('auth.signOut')} style={{ margin: 16 }} onPress={async () => { await logout(); router.replace('/onboarding/role'); }} /></>);
}
