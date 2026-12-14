import { Redirect } from 'expo-router';
import { useAuth } from '../src/store/auth';
import { useMe } from '../src/api/hooks';
import { homeFor } from '../src/lib/home';
import { Screen } from '../src/components/Screen';
import { Card, ErrorState, Skeleton, Text } from '@kv/ui';
import { colors } from '@kv/theme';
import { useOnboarding } from '../src/store/onboarding';
import type { TeenMe } from '../src/api/teen';
import { useTranslation } from 'react-i18next';

/** Entry gate: signed-out -> welcome/role; signed-in -> role onboarding or last active role home. */
export default function Index() {
  const { t } = useTranslation();
  const tokens = useAuth((s) => s.tokens);
  const me = useMe();
  if (!tokens) return <Redirect href="/onboarding/welcome" />;
  if (me.isLoading) return <Screen><Skeleton height={120} round={24} /><Skeleton height={60} /></Screen>;
  if (me.isError || !me.data) return <Screen><ErrorState message={t('common.genericError')} retryLabel={t('common.retry')} onRetry={() => me.refetch()} /></Screen>;
  const m = me.data; const tm = m as TeenMe; const invite = useOnboarding.getState().inviteToken;
  const claim = useOnboarding.getState().claimToken;
  if (claim) return <Redirect href={{ pathname: '/teen/claim/[token]', params: { token: claim } } as never} />;
  if (invite) return <Redirect href={{ pathname: '/parent/approve/[token]', params: { token: invite } } as never} />;
  // Guards by ageStatus (D-203/207): pending teens wait for the parent, frozen teens see why, unanswered new users get the 18+ question.
  if (tm.ageStatus === 'TEEN_PENDING') return <Redirect href={'/onboarding/waiting' as never} />;
  if (tm.ageStatus === 'TEEN_SUSPENDED') return <Screen><Card style={{ gap: 8, marginTop: 16 }} testID="teen-suspended"><Text variant="h1">{t('teen.frozenTitle')}</Text><Text variant="sm" color={colors.muted}>{t('teen.frozenBody')}</Text></Card></Screen>;
  if (!m.roles?.length) return <Redirect href={(tm.ageStatus === 'TEEN_ACTIVE' ? '/onboarding/location?next=/onboarding/sports' : tm.ageStatus === null ? '/onboarding/age' : '/onboarding/role') as never} />;
  const role = m.lastActiveRole ?? m.roles[0];
  return <Redirect href={homeFor(role)} />;
}
