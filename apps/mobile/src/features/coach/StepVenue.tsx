import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import type { Schemas } from '@kv/api-client';
import { Button, Card, EmptyState, ErrorState, Icon, Skeleton, Text } from '@kv/ui';
import { useCoachVenues } from '../../api/coach';
import { errorCode } from '../../lib/api';
import { WizardShell } from './Shell';

/** Step 3: venues (S14 form lives at /venues/[venueId]) */
export function StepVenue({ self }: { self: Schemas['CoachSelf'] }) {
  const { t } = useTranslation();
  const v = useCoachVenues();
  return (
    <WizardShell step={3} pct={self.completenessPct} onNext={() => router.push('/coach-onboarding/4')} nextDisabled={!v.data?.length}>
      <Text variant="sm" color={colors.muted}>{t('coach.venue.hint')}</Text>
      {v.isLoading ? <Skeleton height={64} round={16} /> : v.isError ? (
        <ErrorState message={errorMessage(errorCode(v.error), t)} retryLabel={t('common.retry')} onRetry={() => v.refetch()} />
      ) : !v.data?.length ? <EmptyState icon="pin" title={t('coach.venue.empty')} body={t('coach.venue.emptyBody')} /> : (
        v.data.map((x) => (
          <Card key={x.id} onPress={() => router.push(`/venues/${x.id}?from=wizard`)} accessibilityLabel={x.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Icon name="pin" size={20} color={colors.primary} />
            <View style={{ flex: 1 }}><Text weight={700}>{x.name}</Text><Text variant="xs" color={colors.muted} numberOfLines={1}>{x.address}</Text></View>
          </Card>
        ))
      )}
      <Button variant="secondary" title={t('coach.venue.add')} onPress={() => router.push('/venues/new?from=wizard')} />
    </WizardShell>
  );
}
