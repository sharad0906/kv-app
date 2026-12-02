import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '@kv/theme';
import { Text } from './Text';

export function BottomSheet({ visible, onClose, title, children, closeLabel = 'Close' }: { visible: boolean; onClose: () => void; title?: string; children: ReactNode; closeLabel?: string }) {
  const inset = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityLabel={closeLabel} accessibilityRole="button" onPress={onClose} style={{ flex: 1, backgroundColor: colors.overlay }} />
      <View style={{ backgroundColor: colors.card, borderTopLeftRadius: radius['2xl'], borderTopRightRadius: radius['2xl'], maxHeight: '85%', shadowColor: colors.ink, shadowOpacity: 0.12, shadowRadius: 24, shadowOffset: { width: 0, height: -8 }, elevation: 16 }}>
        <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginTop: 10 }} />
        {title ? <Text variant="h2" style={{ paddingHorizontal: 16, paddingTop: 12 }}>{title}</Text> : null}
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 16 + inset.bottom, gap: 12 }}>{children}</ScrollView>
      </View>
    </Modal>
  );
}
