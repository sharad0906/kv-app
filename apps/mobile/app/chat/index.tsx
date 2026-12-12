import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Avatar, Card, EmptyState, ErrorState, Icon, Skeleton, Text } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { useThreads } from '../../src/api/chat';
import { errorCode } from '../../src/lib/api';
import { istDate, istTimeLabel, todayIst } from '../../src/lib/time';
import { sportLabel } from '../../src/lib/sport';

/** S25 chat list (US-CHAT-01) */
export default function ChatList() {
  const { t } = useTranslation(); const q = useThreads(); const items = q.data?.items ?? [];
  return (
    <Screen onRefresh={() => { void q.refetch(); }} refreshing={q.isRefetching}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} accessibilityRole="button" accessibilityLabel={t('common.back')} style={{ width: 44, height: 44, justifyContent: 'center' }}><Icon name="back" /></Pressable>
        <Text variant="h2">{t('chat.title')}</Text>
      </View>
      {q.isLoading ? [0, 1, 2].map((i) => <Skeleton key={i} height={68} round={16} />) : q.isError ? <ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} /> : !items.length ? <EmptyState icon="user" title={t('chat.empty')} body={t('chat.emptyBody')} /> : items.map((th) => (
        <Pressable key={th.id} onPress={() => router.push({ pathname: '/chat/[threadId]', params: { threadId: th.id! } } as never)} accessibilityRole="button" accessibilityLabel={`${th.counterpart?.name}. ${th.lastMessage ?? ''}${th.unread ? `. ${t('chat.unread', { n: th.unread })}` : ''}`}>
          <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Avatar name={th.counterpart?.name ?? ''} uri={th.counterpart?.avatarUrl ?? undefined} />
            <View style={{ flex: 1 }}>
              <Text weight={th.unread ? 800 : 700}>{th.counterpart?.name}{th.sportCode ? ` · ${sportLabel(th.sportCode, t)}` : ''}</Text>
              <Text variant="sm" color={colors.muted} numberOfLines={1}>{th.lastMessage ?? ''}</Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 4 }}>
              <Text variant="label" color={colors.muted}>{th.lastMessageAt ? (istDate(th.lastMessageAt) === todayIst() ? istTimeLabel(th.lastMessageAt) : istDate(th.lastMessageAt)) : ''}</Text>
              {th.unread ? <View testID="unread-badge" style={{ minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}><Text variant="label" weight={700} color="#fff">{th.unread}</Text></View> : null}
            </View>
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}
