import { useEffect, useState } from 'react';
import { FlatList, Image, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Button, Field, Icon, Skeleton, Text, toast } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { useMarkRead, useMessages, useSendMessage, useThreads } from '../../src/api/chat';
import { ReportSheet, type ReportTarget } from '../../src/features/reviews/ReportSheet';
import { errorCode } from '../../src/lib/api';
import { pickImage, uploadFile, validateFile } from '../../src/lib/upload';
import { istTimeLabel } from '../../src/lib/time';

/** S25 chat thread (US-CHAT-01): newest-first list, images, masked notice (BR-50), report */
export default function Thread() {
  const { t } = useTranslation(); const { threadId } = useLocalSearchParams<{ threadId: string }>();
  const threads = useThreads(); const th = threads.data?.items?.find((x) => x.id === threadId);
  const q = useMessages(threadId); const send = useSendMessage(threadId); const read = useMarkRead();
  const [text, setText] = useState(''); const [report, setReport] = useState<ReportTarget>();
  const msgs = (q.data?.pages ?? []).flatMap((p) => p.items ?? []);
  const unreadIn = msgs.some((m) => !m.mine && !m.readAt);
  useEffect(() => { if (threadId && unreadIn && !read.isPending) read.mutate(threadId); }, [threadId, unreadIn]); // eslint-disable-line react-hooks/exhaustive-deps
  const fail = (e: unknown) => toast(errorCode(e) === 'FORBIDDEN' ? t('chat.blockedToast') : errorMessage(errorCode(e), t), 'error');
  const submit = () => { const b = text.trim(); if (!b) return; send.mutate({ body: b }, { onSuccess: () => setText(''), onError: fail }); };
  const attach = async () => {
    const f = await pickImage(); if (!f) return;
    const bad = validateFile(f); if (bad) { toast(t(`coach.cred.${bad}`), 'error'); return; }
    try { send.mutate({ imageKey: await uploadFile('CHAT_IMAGE', f) }, { onError: fail }); } catch (e) { fail(e); }
  };
  const blocked = !!th?.blocked;
  return (
    <Screen scroll={false}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/chat'))} accessibilityRole="button" accessibilityLabel={t('common.back')} style={{ width: 44, height: 44, justifyContent: 'center' }}><Icon name="back" /></Pressable>
        <Text variant="h2" style={{ flex: 1 }}>{th?.counterpart?.name ?? t('chat.title')}</Text>
        <Pressable onPress={() => threadId && setReport({ targetType: 'CHAT_THREAD', targetId: threadId })} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}><Text variant="sm" weight={600} color={colors.muted}>{t('report.cta')}</Text></Pressable>
      </View>
      {q.isLoading ? <Skeleton height={200} round={16} /> : (
        <FlatList inverted data={msgs} keyExtractor={(m) => m.id!} style={{ flex: 1 }} contentContainerStyle={{ gap: 8, paddingVertical: 8 }}
          onEndReached={() => { if (q.hasNextPage && !q.isFetchingNextPage) void q.fetchNextPage(); }}
          ListEmptyComponent={<Text color={colors.muted} style={{ textAlign: 'center', transform: [{ scaleY: -1 }] }}>{t('chat.noMessages')}</Text>}
          renderItem={({ item: m }) => (
            <View style={{ alignSelf: m.mine ? 'flex-end' : 'flex-start', maxWidth: '80%', backgroundColor: m.mine ? colors.primary : colors.card, borderRadius: 16, padding: 10, gap: 4, borderWidth: m.mine ? 0 : 1, borderColor: colors.border }}>
              {m.imageUrl ? <Image source={{ uri: m.imageUrl }} accessibilityLabel={t('chat.image')} style={{ width: 200, height: 150, borderRadius: 10 }} /> : null}
              {m.body ? <Text color={m.mine ? colors.onBrand : colors.ink}>{m.body}</Text> : null}
              {m.masked ? <Text variant="label" color={m.mine ? colors.onBrand : colors.muted}>{t('chat.masked')}</Text> : null}
              <Text variant="label" color={m.mine ? colors.onBrand : colors.muted}>{m.createdAt ? istTimeLabel(m.createdAt) : ''}{m.mine && m.readAt ? ` · ${t('chat.seen')}` : ''}</Text>
            </View>
          )} />
      )}
      {blocked ? <Text color={colors.warning} weight={600} testID="chat-blocked">{t('chat.blocked')}</Text> : (
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end', paddingBottom: 8 }}>
          <Pressable onPress={() => void attach()} accessibilityRole="button" accessibilityLabel={t('chat.attach')} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" /></Pressable>
          <View style={{ flex: 1 }}><Field label={t('chat.message')} value={text} onChangeText={setText} maxLength={2000} onSubmitEditing={submit} /></View>
          <Button compact title={t('chat.send')} disabled={!text.trim()} loading={send.isPending} onPress={submit} />
        </View>
      )}
      <ReportSheet target={report} onClose={() => setReport(undefined)} />
    </Screen>
  );
}
