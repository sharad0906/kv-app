import { Redirect } from 'expo-router';
import { useAuth } from '../src/store/auth';
import { useMe } from '../src/api/hooks';
import { homeFor } from '../src/lib/home';
import { Screen } from '../src/components/Screen';
import { ErrorState, Skeleton } from '@kv/ui';
import { useTranslation } from 'react-i18next';

/** Entry gate: signed-out -> welcome/role; signed-in -> role onboarding or last active role home. */
export default function Index() {
  const { t } = useTranslation();
  const tokens = useAuth((s) => s.tokens);
  const me = useMe();
  if (!tokens) return <Redirect href="/onboarding/role" />;
  if (me.isLoading) return <Screen><Skeleton height={120} round={24} /><Skeleton height={60} /></Screen>;
  if (me.isError || !me.data) return <Screen><ErrorState message={t('common.genericError')} retryLabel={t('common.retry')} onRetry={() => me.refetch()} /></Screen>;
  const m = me.data;
  if (!m.roles?.length) return <Redirect href="/onboarding/role" />;
  const role = m.lastActiveRole ?? m.roles[0];
  if (role === 'STUDENT' && !m.sportCodes?.length) return <Redirect href="/onboarding/sports" />;
  return <Redirect href={homeFor(role)} />;
}
