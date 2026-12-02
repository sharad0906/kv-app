import { Image, View } from 'react-native';
import { colors, size as sz } from '@kv/theme';
import { Text } from './Text';
import { initials } from './format';

export function Avatar({ name, uri, size = 'md' }: { name: string; uri?: string | null; size?: keyof typeof sz.avatar }) {
  const d = sz.avatar[size];
  return (
    <View accessibilityLabel={name} style={{ width: d, height: d, borderRadius: d / 2, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {uri ? <Image source={{ uri }} style={{ width: d, height: d }} /> : <Text weight={800} color={colors.primary} size={Math.round(d * 0.36)}>{initials(name)}</Text>}
    </View>
  );
}
