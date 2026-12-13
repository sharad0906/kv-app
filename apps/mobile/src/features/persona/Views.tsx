import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { sportIcon, Button, Card, Chip, HeroCard, Pill, ScoreTable, SegmentedControl, Text } from '@kv/ui';
import type { Schemas } from '@kv/api-client';
import { cardRows, cardVenue, gamesLabel, liveContext, sideName } from '../play/util';
import { LiveDot } from '../play/MatchScoreCard';
import type { View as HomeView } from './persona';
import { sportLabel } from '../../lib/sport';

/** "Training | Playing" switch, only for people who are both. */
export const ViewSwitch = ({ value, onChange }: { value: HomeView; onChange: (v: HomeView) => void }) => {
  const { t } = useTranslation();
  return <SegmentedControl<HomeView> value={value} onChange={onChange} options={[{ value: 'TRAINING', label: t('persona.training') }, { value: 'PLAYING', label: t('persona.playing') }]} />;
};

/** Sport chips for one view; shown only when there is a choice. */
export function SportChips({ codes, active, onPick, names, mine }: { codes: string[]; active?: string; onPick: (c: string) => void; names?: Record<string, string>; mine?: string[] }) {
  const { t } = useTranslation(); if (codes.length < 2) return null;
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} testID="sport-chips">{codes.map((c) => <Chip key={c} icon={sportIcon(c)} label={names?.[c] ?? sportLabel(c, t)} active={c === active} tag={mine?.[0] === c ? t('play.yourSport') : undefined} onPress={() => onPick(c)} />)}</View>;
}

/** Scoring is a task, not a persona: a card when I am scoring or nominated to score. */
export function ScorerTaskCard({ tasks }: { tasks?: Schemas['Me']['scorerTasks'] }) {
  const { t } = useTranslation(); const m = tasks?.next; if (!tasks?.count || !m || (m.status === 'LIVE' && !m.me?.isPendingScorer)) return null; const live = m.status === 'LIVE'; /* a live match I am scoring is the Resume card */
  return (
    <Card style={{ gap: 6, backgroundColor: colors.primarySoft, borderColor: colors.primary }} testID="scorer-task">
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text weight={800}>{t('persona.scoreTask')}{tasks.count > 1 ? ` (${tasks.count})` : ''}</Text><Pill label={t(`play.status.${m.status}`)} tone={live ? 'orange' : 'blue'} /></View>
      <Text variant="sm">{sideName(m.slots, 1)} {t('play.vs')} {sideName(m.slots, 2)}{live ? ` · ${gamesLabel(m.games)}` : ''}</Text>
      <Button compact title={m.me?.isPendingScorer ? t('persona.respond') : live ? t('play.score') : t('play.start')} onPress={() => router.push(m.me?.isPendingScorer ? `/match/${m.id}` : `/match/${m.id}/score` as never)} />
    </Card>
  );
}

/** Dark hero at the top of Home while I am scoring a live match: LIVE pill, title, score table, Resume button. */
export function ResumeScoringCard({ match }: { match?: Schemas['Match'] }) {
  const { t } = useTranslation(); if (!match) return null;
  const rows = cardRows(match); const max = match.format === 'BEST_OF_5' ? 5 : match.format === 'BEST_OF_3' ? 3 : 1; const go = () => router.push(`/match/${match.id}/score` as never);
  const where = cardVenue(match); const fmt = [t(`play.${match.format}`), match.pointsPerGame].filter(Boolean).join(' \u00b7 ');
  return (
    <HeroCard>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.danger, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }} accessibilityLabel={t('play.liveBadge')}>
          <LiveDot /><Text variant="xs" weight={800} color="#fff">{t('play.liveBadge')} {'\u00b7'}</Text><Text variant="xs" weight={800} color="#fff">{t('persona.resumeScoring')}</Text>
        </View>
        <Text variant="xs" color={colors.heroOnMuted}>{t('play.gameOf', { n: Math.min(Math.max((match.games ?? []).length, 1), max), max })}</Text>
      </View>
      <View style={{ gap: 2 }}>
        <Text size={20} weight={800} color="#fff" numberOfLines={1}>{liveContext(match, t('play.friendly'))}</Text>
        <Text variant="sm" color={colors.heroOnMuted} numberOfLines={2}>{[where, fmt].filter(Boolean).join(' \u00b7 ')}</Text>
      </View>
      <ScoreTable dark labels={{ player: t('play.colPlayer'), games: t('play.colGames'), points: t('play.colPoints') }} rows={rows.map((r) => ({ name: r.name, games: r.gamesWon, points: r.current, lead: r.lead }))} />
      <Button variant="light" icon="play" title={t('persona.resumeBtn')} onPress={go} testID="resume-scoring" />
    </HeroCard>
  );
}
