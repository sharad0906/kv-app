import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { Button, Card, Icon, Text, type IconName } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { useOnboarding, type PickedRole } from '../../src/store/onboarding';

const ROLES: { key: string; role: PickedRole; playerOnly?: boolean; icon: IconName; title: string; sub: string }[] = [
  { key: 'STUDENT', role: 'STUDENT', icon: 'user', title: 'role.student', sub: 'role.studentSub' },
  { key: 'PLAYER', role: 'STUDENT', playerOnly: true, icon: 'ball', title: 'role.player', sub: 'role.playerSub' },
  { key: 'PARENT', role: 'PARENT', icon: 'users', title: 'role.parent', sub: 'role.parentSub' },
  { key: 'COACH', role: 'COACH', icon: 'badge', title: 'role.coach', sub: 'role.coachSub' },
  { key: 'ACADEMY_ADMIN', role: 'ACADEMY_ADMIN', icon: 'grid', title: 'role.academy', sub: 'role.academySub' },
];

/** Role pick (after OTP and the 18+ answer, D-207). DOB is asked on the profile step. */
export default function RoleScreen() {
  const { t } = useTranslation();
  const [pick, setPick] = useState('STUDENT'); const choice = ROLES.find((r) => r.key === pick) ?? ROLES[0];
  const onContinue = () => { useOnboarding.getState().setRole(choice.role, null, !!choice.playerOnly); router.push('/onboarding/profile'); };
  return (
    <Screen footer={<Button flex title={t('common.continue')} onPress={onContinue} />}>
      <Text variant="h2" style={{ marginTop: 8 }}>{t('role.title')}</Text>
      {ROLES.map((r) => {
        const on = r.key === pick;
        return (
          <Card key={r.key} onPress={() => setPick(r.key)} accessibilityLabel={`${t(r.title)}. ${t(r.sub)}`}
            style={[{ flexDirection: 'row', alignItems: 'center', gap: 12 }, on && { backgroundColor: colors.primarySoft, borderWidth: 2, borderColor: colors.primary }]}>
            <Icon name={r.icon} size={24} color={on ? colors.primary : colors.ink} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text size={15} weight={700}>{t(r.title)}</Text>
              <Text variant="xs" color={colors.muted}>{t(r.sub)}</Text>
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}
