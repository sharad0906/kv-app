import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { BottomSheet, Button, Card, EmptyState, Field, Icon, Skeleton, Text, toast } from '@kv/ui';
import { Screen } from '../src/components/Screen';
import { useCoachSelf } from '../src/api/coach';
import { useCoachReviews } from '../src/api/discovery';
import { useReplyReview } from '../src/api/reviews';
import { ReportSheet, type ReportTarget } from '../src/features/reviews/ReportSheet';
import { errorCode } from '../src/lib/api';

/** Coach: my reviews with one-time reply (US-REVIEW-02) */
export default function MyReviews() {
  const { t } = useTranslation(); const self = useCoachSelf(); const q = useCoachReviews(self.data?.id, undefined, 50); const reply = useReplyReview();
  const [target, setTarget] = useState<string>(); const [text, setText] = useState(''); const [report, setReport] = useState<ReportTarget>();
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/dashboard'))} accessibilityRole="button" accessibilityLabel={t('common.back')} style={{ width: 44, height: 44, justifyContent: 'center' }}><Icon name="back" /></Pressable>
        <Text variant="h2">{t('review.mine')}</Text>
      </View>
      {self.isLoading || q.isLoading ? <Skeleton height={100} round={16} /> : !q.data?.items?.length ? <EmptyState icon="trophy" title={t('review.none')} /> : q.data.items.map((r) => (
        <Card key={r.id} style={{ gap: 8 }}>
          <Text color={colors.accent}>{'★'.repeat(r.stars ?? 0)} <Text variant="xs" color={colors.muted}>{r.authorLabel}</Text></Text>
          {r.body ? <Text variant="sm">“{r.body}”</Text> : null}
          {r.coachReply ? <Text variant="xs" color={colors.muted}>↳ {r.coachReply}</Text> : (
            <View style={{ flexDirection: 'row', gap: 8 }}><Button compact title={t('review.reply')} onPress={() => { setText(''); setTarget(r.id); }} /><Button compact variant="secondary" title={t('report.cta')} onPress={() => setReport({ targetType: 'REVIEW', targetId: r.id! })} /></View>
          )}
        </Card>
      ))}
      <BottomSheet visible={!!target} onClose={() => setTarget(undefined)} title={t('review.reply')} closeLabel={t('common.close')}>
        <Field label={t('review.replyLabel')} value={text} onChangeText={setText} multiline maxLength={300} />
        <Button title={t('review.replySend')} disabled={!text.trim()} loading={reply.isPending} onPress={() => reply.mutate({ id: target!, body: text.trim() }, { onSuccess: () => { setTarget(undefined); void q.refetch(); }, onError: (e) => toast(errorMessage(errorCode(e), t), 'error') })} />
      </BottomSheet>
      <ReportSheet target={report} onClose={() => setReport(undefined)} />
    </Screen>
  );
}
