import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import type { Schemas } from '@kv/api-client';
import { Button, Card, EmptyState, Pill, Text, type PillTone } from '@kv/ui';
import { Screen } from '../../components/Screen';
import { sportLabel } from '../../lib/sport';

const TONE: Record<string, PillTone> = { DRAFT: 'blue', SUBMITTED: 'yellow', VERIFIED: 'green', REJECTED: 'orange', SUSPENDED: 'orange' };

/** S13 Verification status: one card per coached sport (Draft / In review / Verified / Rejected + reason) */
export default function StatusScreen({ self, refetch, refreshing }: { self: Schemas['CoachSelf'] | null; refetch: () => void; refreshing?: boolean }) {
  const { t } = useTranslation();
  const sports = self?.sports ?? [];
  return (
    <Screen onRefresh={refetch} refreshing={refreshing} footer={<Button flex title={t('coach.status.home')} onPress={() => router.replace('/(coach)/dashboard')} />}>
      <Text variant="h1" style={{ marginTop: 8 }}>{t('coach.status.title')}</Text>
      <Text variant="sm" color={colors.muted}>{t('coach.status.sla')}</Text>
      {!sports.length ? (
        <EmptyState icon="shield" title={t('coach.status.empty')} body={t('coach.status.emptyBody')} actionLabel={t('coach.status.continue')} onAction={() => router.replace('/coach-onboarding/1')} />
      ) : sports.map((s) => {
        const st = s.status ?? 'DRAFT';
        return (
          <Card key={s.sportCode} style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text variant="h2">{sportLabel(s.sportCode, t)}</Text><Pill tone={TONE[st] ?? 'blue'} label={t(`coach.status.${st}`)} />
            </View>
            {st === 'REJECTED' && s.rejectionReason ? <Text variant="sm" color={colors.danger}>{t('coach.status.reason', { reason: s.rejectionReason })}</Text> : null}
            {st === 'REJECTED' || st === 'DRAFT' ? <Button compact variant="secondary" title={st === 'REJECTED' ? t('coach.status.fix') : t('coach.status.continue')} onPress={() => router.push(st === 'REJECTED' ? '/coach-onboarding/4' : '/coach-onboarding/5')} /> : null}
          </Card>
        );
      })}
    </Screen>
  );
}
