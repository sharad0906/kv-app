import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { Card, CoachCard, Icon, Text } from '@kv/ui';
import type { Schemas } from '@kv/api-client';
import { SectionHead } from './HomeSections';
import { startState } from './startState';

export function CoachStart({ self, venues, batches, name }: { self?: Schemas['CoachSelf'] | null; venues: number; batches: number; name: string }) {
  const { t } = useTranslation(); const st = startState(self, venues, batches); const sport = self?.sports?.[0];
  return (
    <View style={{ gap: 14 }} testID="coach-start">
      <SectionHead title={t('cstart.track')} />
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {(['s0', 's1', 's2', 's3'] as const).map((k, i) => (
            <View key={k} style={{ alignItems: 'center', flex: 1, gap: 4 }}>
              <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: i <= st.stage ? colors.primary : colors.border, alignItems: 'center', justifyContent: 'center' }}>{i < st.stage ? <Icon name="check" size={14} color="#fff" /> : <Text variant="xs" weight={800} color={i === st.stage ? '#fff' : colors.muted}>{i + 1}</Text>}</View>
              <Text variant="label" weight={i === st.stage ? 800 : 500} color={i <= st.stage ? colors.ink : colors.muted} style={{ textAlign: 'center' }}>{t(`cstart.${k}`)}</Text>
            </View>
          ))}
        </View>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden' }}><View style={{ width: `${st.pct}%`, height: 8, backgroundColor: colors.success }} /></View>
        <Text variant="xs" color={colors.muted}>{t(`cstart.stage${st.stage}`)}</Text>
      </Card>
      <SectionHead title={t('cstart.checklist')} />
      <Card style={{ gap: 4, paddingVertical: 6 }}>
        {st.steps.map((x) => (
          <Pressable key={x.key} onPress={() => router.push(x.href as never)} accessibilityRole="button" accessibilityLabel={t(`cstart.${x.key}`)} accessibilityState={{ checked: x.done }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
            <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: x.done ? colors.success : colors.border, backgroundColor: x.done ? colors.success : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{x.done ? <Icon name="check" size={13} color="#fff" /> : null}</View>
            <View style={{ flex: 1 }}><Text weight={700} color={x.done ? colors.muted : colors.ink}>{t(`cstart.${x.key}`)}</Text><Text variant="xs" color={colors.muted}>{t(`cstart.${x.key}Sub`)}</Text></View>
            <Text weight={800} color={colors.muted}>›</Text>
          </Pressable>
        ))}
      </Card>
      <SectionHead title={t('cstart.preview')} />
      <CoachCard name={self?.displayName ?? name} avatarUrl={self?.photoUrl} verified={st.stage >= 2} headline={sport?.headline ?? t('cstart.sampleHeadline')} areaLine={t('cstart.sampleArea')} rating={4.8} reviewCount={12} feeLabel={t('cstart.sampleFee')} availabilityLine={t('cstart.sampleSeats')} availabilityTone="success" />
      <Text variant="xs" color={colors.muted}>{t('cstart.previewNote')}</Text>
      <SectionHead title={t('cstart.tips')} />
      <Card style={{ gap: 10 }}>{(['tip1', 'tip2', 'tip3'] as const).map((k) => <Text key={k} variant="sm">• {t(`cstart.${k}`)}</Text>)}</Card>
    </View>
  );
}
