import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors, radius } from '@kv/theme';
import { BottomSheet, Button, Card, Field, Icon, Text, type IconName } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { useOnboarding, type PickedRole } from '../../src/store/onboarding';
import { useAuth } from '../../src/store/auth';
import { ageOn, parseDob } from '../../src/lib/age';

const ROLES: { role: PickedRole; icon: IconName; title: string; sub: string }[] = [
  { role: 'STUDENT', icon: 'user', title: 'role.student', sub: 'role.studentSub' },
  { role: 'PARENT', icon: 'users', title: 'role.parent', sub: 'role.parentSub' },
  { role: 'COACH', icon: 'badge', title: 'role.coach', sub: 'role.coachSub' },
  { role: 'ACADEMY_ADMIN', icon: 'grid', title: 'role.academy', sub: 'role.academySub' },
];

/** S01 Welcome & role */
export default function RoleScreen() {
  const { t } = useTranslation();
  const [role, setRole] = useState<PickedRole>('STUDENT');
  const [dobOpen, setDobOpen] = useState(false);
  const [dob, setDob] = useState(''); const [dobErr, setDobErr] = useState<string | undefined>();
  const signedIn = useAuth((s) => !!s.tokens);

  const go = (d: string | null) => {
    useOnboarding.getState().setRole(role, d);
    router.push(signedIn ? '/onboarding/profile' : '/(auth)/phone');
  };
  const onContinue = () => (role === 'STUDENT' ? setDobOpen(true) : go(null));
  const onDob = () => {
    const iso = parseDob(dob);
    if (!iso) { setDobErr(t('role.dobInvalid')); return; }
    if (ageOn(iso) < 18) { setDobErr(t('role.under18')); return; }
    setDobOpen(false); go(iso);
  };
  return (
    <Screen>
      <View style={{ backgroundColor: colors.navy, borderRadius: radius['2xl'], paddingVertical: 24, paddingHorizontal: 20, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="ball" size={28} color={colors.accent} />
          <Text size={24} weight={800} color={colors.onBrand}>KhelVeer</Text>
        </View>
        <Text size={22} weight={700} color={colors.onBrand} style={{ lineHeight: 29 }}>{t('role.tagline')}</Text>
        <Text variant="sm" weight={600} color={colors.accent}>{t('role.sportsLine')}</Text>
      </View>
      <Text variant="h2">{t('role.title')}</Text>
      {ROLES.map((r) => {
        const on = r.role === role;
        return (
          <Card key={r.role} onPress={() => setRole(r.role)} accessibilityLabel={`${t(r.title)}. ${t(r.sub)}`}
            style={[{ flexDirection: 'row', alignItems: 'center', gap: 12 }, on && { backgroundColor: colors.primarySoft, borderWidth: 2, borderColor: colors.primary }]}>
            <Icon name={r.icon} size={24} color={on ? colors.primary : colors.ink} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text size={15} weight={700}>{t(r.title)}</Text>
              <Text variant="xs" color={colors.muted}>{t(r.sub)}</Text>
            </View>
          </Card>
        );
      })}
      <Button title={t('role.cta')} onPress={onContinue} />
      <Text variant="label" color={colors.muted} style={{ textAlign: 'center' }}>{t('role.footnote')}</Text>
      <BottomSheet visible={dobOpen} onClose={() => setDobOpen(false)} title={t('role.dobTitle')} closeLabel={t('common.close')}>
        <Text variant="sm" color={colors.muted}>{t('role.dobHint')}</Text>
        <Field label={t('role.dobLabel')} placeholder="DD/MM/YYYY" value={dob} keyboardType="number-pad" maxLength={10} error={dobErr}
          onChangeText={(v) => { setDobErr(undefined); const d = v.replace(/\D/g, '').slice(0, 8); setDob([d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/')); }} />
        <Button title={t('common.continue')} onPress={onDob} />
      </BottomSheet>
    </Screen>
  );
}
