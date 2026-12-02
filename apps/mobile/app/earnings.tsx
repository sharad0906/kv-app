import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Button, Card, ErrorState, formatINR, Icon, Pill, Skeleton, Text } from '@kv/ui';
import { Screen } from '../src/components/Screen';
import { useEarnings, usePayouts } from '../src/api/dashboard';
import { currentMonth, dayLabel, monthLabel, shiftMonth } from '../src/features/dashboard/util';
import { errorCode } from '../src/lib/api';

const Line = ({ k, v, bold, tone }: { k: string; v: string; bold?: boolean; tone?: string }) => <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text variant={bold ? undefined : 'sm'} weight={bold ? 800 : 600} color={bold ? colors.ink : colors.muted}>{k}</Text><Text variant={bold ? undefined : 'sm'} weight={bold ? 800 : 600} color={tone}>{v}</Text></View>;

/** S23 Earnings & payouts (US-DASH-02) */
export default function Earnings() {
  const { t } = useTranslation(); const [month, setMonth] = useState(currentMonth());
  const e = useEarnings(month); const p = usePayouts(); const x = e.data; const rows = (p.data?.pages ?? []).flatMap((pg) => pg.items ?? []);
  const nav = (d: number, label: string, icon: 'back' | 'plus') => <Pressable onPress={() => setMonth(shiftMonth(month, d))} accessibilityRole="button" accessibilityLabel={label} disabled={d > 0 && month >= currentMonth()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: d > 0 && month >= currentMonth() ? 0.3 : 1 }}>{icon === 'back' ? <Icon name="back" /> : <View style={{ transform: [{ rotate: '180deg' }] }}><Icon name="back" /></View>}</Pressable>;
  return (
    <Screen onRefresh={() => { void e.refetch(); void p.refetch(); }} refreshing={e.isRefetching}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/dashboard'))} accessibilityRole="button" accessibilityLabel={t('common.back')} style={{ width: 44, height: 44, justifyContent: 'center' }}><Icon name="back" /></Pressable>
        <Text variant="h2">{t('earn.title')}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>{nav(-1, t('earn.prev'), 'back')}<Text weight={700} testID="earn-month">{monthLabel(month)}</Text>{nav(1, t('earn.next'), 'plus')}</View>
      {e.isLoading ? <Skeleton height={180} round={16} /> : e.isError ? <ErrorState message={errorMessage(errorCode(e.error), t)} retryLabel={t('common.retry')} onRetry={() => { void e.refetch(); }} /> : (
        <Card style={{ gap: 10 }}>
          <Line k={t('earn.gross')} v={formatINR(x?.grossPaise ?? 0)} />
          <Line k={t('earn.commission')} v={`− ${formatINR(x?.commissionPaise ?? 0)}`} />
          <Line k={t('earn.gst')} v={`− ${formatINR(x?.gstOnCommissionPaise ?? 0)}`} />
          <Line k={t('earn.refunds')} v={`− ${formatINR(x?.refundsPaise ?? 0)}`} />
          <View style={{ height: 1, backgroundColor: colors.border }} />
          <Line bold k={t('earn.net')} v={formatINR(x?.netPaise ?? 0)} tone={(x?.netPaise ?? 0) < 0 ? colors.danger : colors.ink} />
          {x?.commissionFreeUntil ? <Text variant="xs" color={colors.success} weight={600}>{t('earn.commissionFree', { date: dayLabel(x.commissionFreeUntil) })}</Text> : null}
        </Card>
      )}
      <Text variant="h2">{t('earn.payouts')}</Text>
      {p.isLoading ? <Skeleton height={72} round={16} /> : p.isError ? <ErrorState message={errorMessage(errorCode(p.error), t)} retryLabel={t('common.retry')} onRetry={() => { void p.refetch(); }} /> : !rows.length ? <Text color={colors.muted}>{t('earn.noPayouts')}</Text> : rows.map((r) => (
        <Card key={r.id} style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text weight={800}>{formatINR(r.netPaise ?? 0)}</Text><Pill tone={r.status === 'PAID' ? 'green' : r.status === 'FAILED' ? 'orange' : 'yellow'} label={t(`earn.status.${r.status}`, { defaultValue: r.status })} /></View>
          <Text variant="xs" color={colors.muted}>{t('earn.period', { from: dayLabel(r.periodStart!), to: dayLabel(r.periodEnd!) })} · {r.paidAt ? t('earn.paid', { date: dayLabel(r.paidAt.slice(0, 10)) }) : t('earn.scheduled', { date: dayLabel(r.scheduledFor!) })}</Text>
          {r.statementUrl ? <Button compact variant="secondary" title={t('earn.statement')} onPress={() => void Linking.openURL(r.statementUrl!)} /> : null}
        </Card>
      ))}
      {p.hasNextPage ? <Button variant="secondary" title={t('sess.loadMore')} loading={p.isFetchingNextPage} onPress={() => { void p.fetchNextPage(); }} /> : null}
    </Screen>
  );
}
