import { useState } from 'react';
import { Image, View } from 'react-native';
import { colors, size as sz } from '@kv/theme';
import { Text } from './Text';
import { initials } from './format';

export function Avatar({ name, uri, size = 'md' }: { name: string; uri?: string | null; size?: keyof typeof sz.avatar | number }) {
  const d = typeof size === 'number' ? size : sz.avatar[size]; const [bad, setBad] = useState(false);
  return (
    <View accessibilityLabel={name} style={{ width: d, height: d, borderRadius: d / 2, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {uri && !bad ? <Image source={{ uri }} onError={() => setBad(true)} style={{ width: d, height: d }} /> : <Text weight={800} color={colors.primary} size={Math.round(d * 0.36)}>{initials(name)}</Text>}
    </View>
  );
}
