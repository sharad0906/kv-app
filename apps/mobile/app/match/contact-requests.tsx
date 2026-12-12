import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Button, Card, EmptyState, ErrorState, Pill, Skeleton, Text, toast } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { PlayHeader } from '../../src/features/play/Header';
import { useMyContactRequests, useRespondContact } from '../../src/api/selector';
import { errorCode } from '../../src/lib/api';

/** Contact requests from selectors: the player (or a parent for a minor) accepts or declines. Nothing is shared until accepted. */
export default function ContactRequests() {
  const { t } = useTranslation(); const q = useMyContactRequests(); const respond = useRespondContact(); const items = q.data ?? [];
  const go = (id: string, accept: boolean) => respond.mutate({ id, accept }, { onSuccess: () => toast(t(accept ? 'sel.accepted' : 'sel.declined'), 'success'), onError: (e) => toast(errorMessage(errorCode(e), t), 'error') });
  return (
    <Screen onRefresh={() => { void q.refetch(); }} refreshing={q.isRefetching}>
      <PlayHeader title={t('sel.title')} />
      <Text variant="sm" color={colors.muted}>{t('sel.intro')}</Text>
      {q.isLoading ? [0, 1].map((i) => <Skeleton key={i} height={110} round={16} />) : q.isError ? <ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} />
        : !items.length ? <EmptyState icon="users" title={t('sel.none')} /> : items.map((r) => (
          <Card key={r.id} style={{ gap: 8 }} testID="contact-request">
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text weight={800}>{r.selector?.orgName ?? t('sel.aSelector')}</Text><Pill label={t(`sel.s_${r.status}`)} tone={r.status === 'ACCEPTED' ? 'green' : r.status === 'DECLINED' ? 'orange' : 'yellow'} /></View>
            <Text variant="sm" color={colors.muted}>{t('sel.about', { name: r.player?.displayName ?? '' })}{r.player?.isMinor ? ` · ${t('sel.minor')}` : ''}</Text>
            {r.message ? <Text variant="sm">“{r.message}”</Text> : null}
            {r.status === 'PENDING' ? (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Button flex compact variant="secondary" title={t('play.decline')} disabled={respond.isPending} onPress={() => go(r.id!, false)} testID="contact-decline" />
                <Button flex compact title={t('play.accept')} disabled={respond.isPending} onPress={() => go(r.id!, true)} testID="contact-accept" />
              </View>) : null}
          </Card>))}
    </Screen>
  );
}
