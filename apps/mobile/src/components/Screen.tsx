import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@kv/theme';

/** Page chrome: bg colour, 16px gutters, optional sticky footer (CTA bar) and pull-to-refresh. */
export function Screen({ children, footer, onRefresh, refreshing, scroll = true }: { children: ReactNode; footer?: ReactNode; onRefresh?: () => void; refreshing?: boolean; scroll?: boolean }) {
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      {scroll ? (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16, gap: 14 }}
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}>{children}</ScrollView>
      ) : <View style={{ flex: 1, paddingHorizontal: 16, paddingTop: 8, gap: 14 }}>{children}</View>}
      {footer ? <View style={{ backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 28, flexDirection: 'row', gap: 10 }}>{footer}</View> : null}
    </SafeAreaView>
  );
}
