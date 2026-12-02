import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { colors, radius } from '@kv/theme';
import { Text } from './Text';

type ToastState = { msg: string | null; tone: 'info' | 'error' | 'success'; show(msg: string, tone?: 'info' | 'error' | 'success'): void; hide(): void };
export const useToast = create<ToastState>((set) => ({ msg: null, tone: 'info', show: (msg, tone = 'info') => set({ msg, tone }), hide: () => set({ msg: null }) }));
export const toast = (msg: string, tone?: 'info' | 'error' | 'success') => useToast.getState().show(msg, tone);

export function ToastHost() {
  const { msg, tone, hide } = useToast(); const inset = useSafeAreaInsets();
  useEffect(() => { if (!msg) return; const t = setTimeout(hide, 3500); return () => clearTimeout(t); }, [msg, hide]);
  if (!msg) return null;
  const bg = tone === 'error' ? colors.danger : tone === 'success' ? colors.success : colors.navy;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: 96 + inset.bottom }}>
      <Pressable onPress={hide} accessibilityRole="alert" accessibilityLiveRegion="polite" accessibilityLabel={msg} style={{ backgroundColor: bg, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 12, minHeight: 44, justifyContent: 'center' }}>
        <Text variant="sm" weight={600} color={colors.onBrand}>{msg}</Text>
      </Pressable>
    </View>
  );
}
