import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors, radius } from '@kv/theme';
import { Button, Text, LogoMark } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { AgeQuestion } from '../../src/features/onboarding/AgeQuestion';
import { useOnboarding } from '../../src/store/onboarding';
import { AGE_BEFORE_OTP } from '../../src/lib/config';

/** S01 Welcome. Phone -> OTP comes first (D-207); with EXPO_PUBLIC_AGE_BEFORE_OTP=1 the age question is asked here instead. */
export default function Welcome() {
  const { t } = useTranslation();
  const asked = useOnboarding((s) => s.isAdult);
  const askFirst = AGE_BEFORE_OTP && asked === null;
  return (
    <Screen>
      <View style={{ backgroundColor: colors.navy, borderRadius: radius['2xl'], paddingVertical: 24, paddingHorizontal: 20, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <LogoMark size={48} />
          <Text size={28} weight={800} color={colors.onBrand}>Whistle-Up</Text>
        </View>
        <Text size={22} weight={700} color={colors.onBrand} style={{ lineHeight: 29 }}>{t('role.tagline')}</Text>
        <Text variant="sm" weight={600} color={colors.accent}>{t('role.sportsLine')}</Text>
      </View>
      {askFirst ? <AgeQuestion onResult={(r) => { useOnboarding.getState().setAdult(r === 'adult'); router.push('/(auth)/phone'); }} />
        : <Button title={t('role.cta')} onPress={() => router.push('/(auth)/phone')} />}
      <Text variant="label" color={colors.muted} style={{ textAlign: 'center' }}>{t('role.footnote')}</Text>
    </Screen>
  );
}
