import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import type { Schemas } from '@kv/api-client';
import { Card, ErrorState, Pill, Skeleton, Text } from '@kv/ui';
import { Screen } from '../../../src/components/Screen';
import { PlayHeader } from '../../../src/features/play/Header';
import { CommentaryList, LangSwitch, MomentBanner, ScoreHeader } from '../../../src/features/play/PlayParts';
import { lastSeq, mergeFeed, momentBanner, sideNameM, statusTone } from '../../../src/features/play/util';
import { useCommentary, useMatch, useMatchLive } from '../../../src/api/matches';
import { errorCode } from '../../../src/lib/api';
import { VbPanel } from '../../../src/features/volleyball/VbPanel';
import { vbOf, vbSlots } from '../../../src/features/volleyball/scoring';

/** Live match view: score, game history, auto-scrolling commentary with highlights, en/hi switch. Polls every 3 s. */
export default function LiveMatch() {
  const { t, i18n } = useTranslation(); const { id } = useLocalSearchParams<{ id: string }>();
  const mq = useMatch(id); const lq = useMatchLive(id); const [locale, setLocale] = useState<'en' | 'hi'>(i18n.language === 'hi' ? 'hi' : 'en');
  const [lines, setLines] = useState<Schemas['CommentaryLine'][]>([]); const after = lastSeq(lines);
  const live = lq.data;
  const feed = useCommentary(id, after, locale, true);
  useEffect(() => { setLines([]); }, [locale]); // a new language refetches from seq 0
  useEffect(() => { if (feed.data) setLines((p) => mergeFeed(p, feed.data)); }, [feed.data]);
  if (lq.isLoading || mq.isLoading) return <Screen><PlayHeader title={t('play.liveTitle')} /><Skeleton height={150} round={20} /><Skeleton height={160} round={16} /></Screen>;
  if (lq.isError || !live) return <Screen><PlayHeader title={t('play.liveTitle')} /><ErrorState message={errorMessage(errorCode(lq.error), t)} retryLabel={t('common.retry')} onRetry={() => { void lq.refetch(); }} /></Screen>;
  const m = mq.data; const isVb = m?.sportCode === 'VOLLEYBALL'; const names: [string, string] = [sideNameM(m, 1), sideNameM(m, 2)];
  return (
    <Screen>
      <PlayHeader title={t('play.liveTitle')} right={<Pill label={t(`play.status.${live.status}`)} tone={statusTone(live.status)} />} />
      <ScoreHeader slots={m?.slots} score={live.score} gamesWon={live.gamesWon} games={live.games} serving={live.serving} gameNo={live.gameNo} testID="live-score" vb={isVb} names={isVb ? names : undefined} />
      <MomentBanner kind={momentBanner(live)} />
      {isVb && m ? <VbPanel slots={vbSlots(m.slots)} vb={vbOf(live)} teamNames={names} teamSize={(m.volleyball?.teamSize as number | undefined) ?? 6} detailed /> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text weight={800}>{t('play.commentary')}</Text></View>
      <LangSwitch value={locale} onChange={setLocale} />
      <Card style={{ gap: 8 }}><CommentaryList lines={lines} empty={t('play.noCommentary')} height={320} /></Card>
      <Text variant="xs" color={colors.muted}>{m?.funCommentary && m.commentaryTone !== 'KIND' ? t('play.fun_on') : ''}</Text>
    </Screen>
  );
}
