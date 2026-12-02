import { useRef, type ComponentRef } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, fonts, radius } from '@kv/theme';
import { Text } from '@kv/ui';

/** 6 visual boxes over one hidden input so iOS/Android one-time-code autofill and SMS paste work. */
export function OtpInput({ value, onChange, error, length = 6, autoFocus }: { value: string; onChange: (v: string) => void; error?: boolean; length?: number; autoFocus?: boolean }) {
  const { t } = useTranslation();
  const ref = useRef<ComponentRef<typeof TextInput>>(null);
  return (
    <Pressable onPress={() => ref.current?.focus()} accessibilityRole="none" style={{ flexDirection: 'row', gap: 10, justifyContent: 'space-between' }}>
      {Array.from({ length }).map((_, i) => {
        const active = i === Math.min(value.length, length - 1);
        return (
          <View key={i} accessibilityLabel={t('auth.otpBoxLabel', { n: i + 1 })}
            style={{ flex: 1, height: 52, borderRadius: radius.md, borderWidth: error || active ? 2 : 1, borderColor: error ? colors.danger : active ? colors.focus : colors.border, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }}>
            <Text size={22} weight={800}>{value[i] ?? ''}</Text>
          </View>
        );
      })}
      <TextInput ref={ref} testID="otp-input" accessibilityLabel={t('auth.otpTitle')} value={value} autoFocus={autoFocus}
        onChangeText={(v) => onChange(v.replace(/\D/g, '').slice(0, length))} keyboardType="number-pad" maxLength={length}
        textContentType="oneTimeCode" autoComplete="sms-otp" importantForAutofill="yes"
        style={{ position: 'absolute', opacity: 0, width: '100%', height: '100%', fontFamily: fonts[600] }} />
    </Pressable>
  );
}
