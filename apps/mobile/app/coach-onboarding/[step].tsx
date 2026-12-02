import { Redirect, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ErrorState, Skeleton } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { useCoachSelf } from '../../src/api/coach';
import { StepBasics } from '../../src/features/coach/StepBasics';
import { StepSports } from '../../src/features/coach/StepSports';
import { StepVenue } from '../../src/features/coach/StepVenue';
import { StepCredentials } from '../../src/features/coach/StepCredentials';
import { StepKyc } from '../../src/features/coach/StepKyc';
import StatusScreen from '../../src/features/coach/Status';

/** S12 wizard: /coach-onboarding/1..5 and /coach-onboarding/status (S13). Progress is saved server-side after each step. */
export default function CoachStep() {
  const { t } = useTranslation();
  const { step } = useLocalSearchParams<{ step: string }>();
  const q = useCoachSelf();
  if (q.isLoading) return <Screen><Skeleton height={24} width="60%" /><Skeleton height={56} round={12} /><Skeleton height={56} round={12} /></Screen>;
  if (q.isError) return <Screen><ErrorState message={t('common.genericError')} retryLabel={t('common.retry')} onRetry={() => q.refetch()} /></Screen>;
  if (step === 'status') return <StatusScreen self={q.data ?? null} refetch={() => q.refetch()} refreshing={q.isRefetching} />;
  const self = q.data ?? null;
  if (step === '1') return <StepBasics self={self} />;
  if (!self) return <Redirect href="/coach-onboarding/1" />; // later steps need the profile created in step 1
  switch (step) {
    case '2': return <StepSports self={self} />;
    case '3': return <StepVenue self={self} />;
    case '4': return <StepCredentials self={self} />;
    case '5': return <StepKyc self={self} />;
    default: return <Redirect href="/coach-onboarding/1" />;
  }
}
