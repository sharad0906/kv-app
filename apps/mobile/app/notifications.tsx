import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Button, Card, EmptyState, ErrorState, Icon, Skeleton, Text, toast } from '@kv/ui';
import type { Schemas } from '@kv/api-client';
import { Screen } from '../src/components/Screen';
import { useNotifications, useReadAll } from '../src/api/notifications';
import { routeForDeepLink } from '../src/lib/deepLink';
import { istDate, istTimeLabel, todayIst } from '../src/lib/time';
import { groupNotifications } from '../src/lib/notifGroup';
import { errorCode } from '../src/lib/api';


/** S26 Notification inbox (US-NOTIF-01) */
export default function Inbox() {
  const { t } = useTranslation(); const q = useNotifications(); const readAll = useReadAll();
  const items = (q.data?.pages ?? []).flatMap((p) => p.items ?? []); const unread = items.some((n) => !n.readAt);
  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/discover'))} accessibilityRole="button" accessibilityLabel={t('common.back')} style={{ width: 44, height: 44, justifyContent: 'center' }}><Icon name="back" /></Pressable>
        <Text variant="h2">{t('notif.title')}</Text>
      </View>
      {unread ? <Pressable onPress={() => readAll.mutate(undefined, { onError: (e) => toast(errorMessage(errorCode(e), t), 'error') })} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}><Text variant="sm" weight={600} color={colors.primary}>{t('notif.markAll')}</Text></Pressable> : null}
    </View>
  );
  if (q.isLoading) return <Screen>{header}{[0, 1, 2, 3].map((i) => <Skeleton key={i} height={72} round={16} />)}</Screen>;
  if (q.isError) return <Screen>{header}<ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} /></Screen>;
  return (
    <Screen onRefresh={() => { void q.refetch(); }} refreshing={q.isRefetching && !q.isFetchingNextPage}>
      {header}
      {!items.length ? <EmptyState icon="bell" title={t('notif.empty')} body={t('notif.emptyBody')} /> : groupNotifications(items).map((g) => (
        <View key={g.key} style={{ gap: 8 }}>
          <Text variant="xs" weight={700} color={colors.muted}>{t(`notif.${g.key}`)}</Text>
          {g.items.map((n) => {
            const route = routeForDeepLink(n.deepLink);
            return (
              <Pressable key={n.id} disabled={!route} onPress={() => route && router.push(route as never)} accessibilityRole={route ? 'button' : undefined} accessibilityLabel={`${n.title}. ${n.body ?? ''}`}>
                <Card style={{ flexDirection: 'row', gap: 10, backgroundColor: n.readAt ? colors.card : colors.primarySoft }}>
                  {!n.readAt ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent, marginTop: 6 }} /> : null}
                  <View style={{ flex: 1, gap: 2 }}><Text weight={700}>{n.title}</Text>{n.body ? <Text variant="sm" color={colors.muted}>{n.body}</Text> : null}<Text variant="label" color={colors.muted}>{n.createdAt ? `${istDate(n.createdAt) === todayIst() ? '' : istDate(n.createdAt) + ' · '}${istTimeLabel(n.createdAt)}` : ''}</Text></View>
                </Card>
              </Pressable>
            );
          })}
        </View>
      ))}
      {q.hasNextPage ? <Button variant="secondary" title={t('common.loadMore')} loading={q.isFetchingNextPage} onPress={() => { void q.fetchNextPage(); }} /> : null}
    </Screen>
  );
}
