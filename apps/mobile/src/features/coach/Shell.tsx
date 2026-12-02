import type { ReactNode } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { Button, Text } from '@kv/ui';
import { Screen } from '../../components/Screen';

/** S12 wizard chrome: 5-segment progress (as S02/S06), title, completeness, Save & exit + Next. */
export function WizardShell({ step, pct, children, onNext, nextLabel, nextLoading, nextDisabled }: {
  step: number; pct?: number; children: ReactNode; onNext: () => void; nextLabel?: string; nextLoading?: boolean; nextDisabled?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <Screen footer={<>
      <Button variant="secondary" title={t('coach.saveExit')} onPress={() => router.replace('/')} />
      <Button flex title={nextLabel ?? t('coach.next')} loading={nextLoading} disabled={nextDisabled} onPress={onNext} />
    </>}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {[1, 2, 3, 4, 5].map((i) => <View key={i} style={{ flex: 1, height: 4, borderRadius: 9, backgroundColor: i <= step ? colors.primary : colors.border }} />)}
      </View>
      <View style={{ gap: 4 }}>
        <Text variant="xs" weight={600} color={colors.muted}>{t('coach.stepOf', { n: step })}{pct != null ? ` · ${t('coach.completeness', { pct })}` : ''}</Text>
        <Text variant="h1">{t(`coach.steps.${step}`)}</Text>
      </View>
      {children}
    </Screen>
  );
}

export function ChipRow({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;
}
export function Label({ children }: { children: string }) {
  return <Text variant="xs" weight={600} color={colors.muted}>{children}</Text>;
}
