import { useState } from 'react';
import { Pressable, Share, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Button, Card, Chip, Icon, Radio, SegmentedControl, Text, Toggle, toast } from '@kv/ui';
import type { Schemas } from '@kv/api-client';
import { Screen } from '../../src/components/Screen';
import { PlayHeader } from '../../src/features/play/Header';
import { PlayerPicker } from '../../src/features/play/PlayParts';
import { buildCreate, defaultScoringMode, defaultVisibility, memberChips, VISIBILITIES, type Visibility, eligibleScorers, type ScoringMode, inviteShareText, otherSlots, type Category, type Pick1 } from '../../src/features/play/util';
import { useCreateMatch } from '../../src/api/matches';
import { usePlaySession, usePlaySessionActions } from '../../src/api/playSessions';
import { useMe, useSports } from '../../src/api/hooks';
import { useActivePlayer } from '../../src/store/player';
import { errorCode } from '../../src/lib/api';

/** Match setup: sport, type, format, players (search / phone / QR / recent), scorer, then an invite link for non-users */
export default function NewMatch() {
  const { t, i18n } = useTranslation(); const me = useMe(); const sports = useSports(me.data?.city?.id); const { playerId } = useActivePlayer(); const { sessionId } = useLocalSearchParams<{ sessionId?: string }>(); const sess = usePlaySession(sessionId); const queue = usePlaySessionActions(sessionId ?? ''); const direct = useCreateMatch(); const create = sessionId ? queue.queueMatch : direct;
  const MATCH_SPORTS = ['BADMINTON']; /* Phase 2 scoring is badminton only */ const mine = (me.data?.sportCodes ?? []).filter((c) => MATCH_SPORTS.includes(c)); const all = (sports.data ?? []).filter((x) => MATCH_SPORTS.includes(x.code));
  const [sport, setSport] = useState<string | undefined>(); const sportCode = sport ?? 'BADMINTON';
  const [category, setCategory] = useState<Category>('SINGLES'); const [format, setFormat] = useState<Schemas['MatchFormat']>('BEST_OF_3'); const [pts, setPts] = useState<11 | 15 | 21>(21);
  const [deuce, setDeuce] = useState(true); const [fun, setFun] = useState(true);
  const [picks, setPicks] = useState<Record<number, Pick1>>({}); const [slot, setSlot] = useState<number | null>(null);
  const [scorerMode, setScorerMode] = useState<'SELF' | 'USER'>('SELF'); const [modePick, setModePick] = useState<ScoringMode | null>(null); const scoringMode = modePick ?? defaultScoringMode(scorerMode); const [visibility, setVisibility] = useState<Visibility>(defaultVisibility); const [scorer, setScorer] = useState<Pick1 | undefined>(); const [pickScorer, setPickScorer] = useState(false);
  const [err, setErr] = useState<string | null>(null); const [made, setMade] = useState<Schemas['Match'] | null>(null);
  const slots = otherSlots(category); const labels = category === 'SINGLES' ? [t('play.opponent')] : [t('play.partner'), t('play.opponent'), t('play.opponent2')];
  const chosen = slots.map((_, i) => picks[i]).filter(Boolean) as Pick1[];
  const exclude = chosen.map((p) => p.playerId).filter(Boolean) as string[];
  const eligible = eligibleScorers(sess.data, [me.data?.id, ...chosen.map((p) => p.userId)]);
  const submit = () => {
    const r = buildCreate({ sportCode, category, format, pointsPerGame: pts, deuce, fun, locale: i18n.language === 'hi' ? 'hi' : 'en', myPlayerId: playerId ?? undefined, picks: chosen, scorerMode, scorer, scoringMode, visibility, inSession: !!sessionId });
    if (!r.body) { setErr(t(r.error === 'scorer' ? 'play.errScorer' : 'play.errPlayers')); return; } setErr(null);
    create.mutate(r.body, { onSuccess: (m) => { const links = (m.slots ?? []).filter((s) => s.inviteUrl); if (links.length) setMade(m); else { toast(t('play.created'), 'success'); router.replace(`/match/${m.id}` as never); } }, onError: (e) => toast(errorMessage(errorCode(e), t), 'error') });
  };
  if (made) {
    const links = (made.slots ?? []).filter((s) => s.inviteUrl);
    return (
      <Screen footer={<Button flex title={t('play.summary')} onPress={() => router.replace(`/match/${made.id}` as never)} />}>
        <PlayHeader title={t('play.created')} />
        {links.map((s) => (
          <Card key={`${s.sideNo}${s.slotNo}`} style={{ gap: 8 }}>
            <Text weight={700}>{s.displayName || s.invitePhoneMasked}</Text><Text variant="sm" color={colors.muted} selectable>{s.inviteUrl}</Text>
            <Button variant="accent" compact title={t('play.shareInvite')} onPress={() => { void Share.share({ message: inviteShareText(s.inviteUrl!, me.data?.name?.split(' ')[0] ?? 'A friend') }); }} testID="share-invite" />
          </Card>))}
      </Screen>
    );
  }
  return (
    <Screen footer={<Button flex title={t('play.create')} loading={create.isPending} onPress={submit} testID="create-match" />}>
      <PlayHeader title={t('play.setupTitle')} />
      <Text weight={800}>{t('play.sport')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{(all.length ? all : [{ code: sportCode, name: sportCode }]).map((s) => <Chip key={s.code} label={s.name ?? s.code} active={s.code === sportCode} onPress={() => setSport(s.code)} />)}</View>
      <Text weight={800}>{t('play.type')}</Text>
      <SegmentedControl<Category> value={category} onChange={(c) => { setCategory(c); setPicks({}); }} options={(['SINGLES', 'DOUBLES', 'MIXED_DOUBLES'] as const).map((c) => ({ value: c, label: t(`play.${c}`) }))} />
      <Text weight={800}>{t('play.format')}</Text>
      <SegmentedControl value={format} onChange={setFormat} options={(['SINGLE_GAME', 'BEST_OF_3', 'BEST_OF_5'] as const).map((f) => ({ value: f, label: t(`play.${f}`) }))} />
      <Text weight={800}>{t('play.points')}</Text>
      <SegmentedControl<'11' | '15' | '21'> value={`${pts}`} onChange={(v) => setPts(Number(v) as 11 | 15 | 21)} options={(['11', '15', '21'] as const).map((p) => ({ value: p, label: p }))} />
      {([[t('play.deuce'), deuce, setDeuce], [t('play.fun'), fun, setFun]] as const).map(([label, v, set]) => (
        <View key={label} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}><Text style={{ flex: 1 }}>{label}</Text><Toggle value={v} onChange={set} label={label} /></View>))}
      <Text variant="sm" color={colors.muted}>{t('play.funMinor')}</Text>
      <Text weight={800}>{t('play.players')}</Text>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Icon name="user" color={colors.primary} /><Text weight={700}>{me.data?.name ?? t('play.you')}</Text><Text variant="sm" color={colors.muted}>({t('play.you')})</Text></Card>
      {sessionId ? slots.map((s, i) => {
        const chips = memberChips(sess.data, me.data?.id, chosen.map((p) => p.userId).filter((x) => x !== picks[i]?.userId));
        return (
          <View key={i} style={{ gap: 8 }} testID={`slot-${i}`}>
            <Text variant="sm" color={colors.muted}>{labels[i]}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} testID="member-chips">
              {chips.map((c) => <Chip key={c.userId} label={c.pending ? `${c.label} \u00b7 ${t('play.pending')}` : c.label} active={picks[i]?.userId === c.userId} onPress={() => setPicks((x) => ({ ...x, [i]: { sideNo: s.sideNo as 1 | 2, userId: c.userId, label: c.label } }))} />)}
              {picks[i] && !chips.some((c) => c.userId === picks[i]?.userId) ? <Chip label={picks[i]!.label} active onPress={() => undefined} /> : null}
            </View>
            {!chips.length && !picks[i] ? <Text variant="xs" color={colors.muted}>{t('play.noMembers')}</Text> : null}
            <Button compact variant="secondary" title={t('play.addNew')} onPress={() => setSlot(i)} testID={`add-new-${i}`} />
          </View>);
      }) : slots.map((s, i) => (
        <Card key={i} onPress={() => setSlot(i)} accessibilityLabel={labels[i]} testID={`slot-${i}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Icon name={picks[i] ? 'badge' : 'plus'} color={picks[i] ? colors.success : colors.primary} />
          <View style={{ flex: 1 }}><Text variant="sm" color={colors.muted}>{labels[i]}</Text><Text weight={700}>{picks[i]?.label ?? t('play.add')}</Text></View>
          {picks[i] ? <Text variant="sm" weight={700} color={colors.primary}>{t('play.change')}</Text> : null}
        </Card>))}
      <Text weight={800}>{t('play.scorer')}</Text>
      {([['SELF', 'play.scoreSelf', 'play.scoreSelfSub'], ['USER', 'play.scoreFriend', 'play.scoreFriendSub']] as const).map(([mode, title, hint]) => (
        <Pressable key={mode} onPress={() => { setScorerMode(mode); if (mode === 'USER' && !sessionId) setPickScorer(true); }} accessibilityRole="radio" accessibilityState={{ selected: scorerMode === mode }} accessibilityLabel={t(title)} testID={`scorer-${mode}`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 8 }}>
          <Radio selected={scorerMode === mode} label={t(title)} />
          <View style={{ flex: 1 }}><Text weight={700}>{t(title)}</Text><Text variant="xs" color={colors.muted}>{t(hint)}</Text></View>
        </Pressable>))}
      {scorerMode === 'USER' && sessionId ? (<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} testID="session-scorers">{eligible.length ? eligible.map((e) => <Chip key={e.userId} label={`${e.displayName}${e.kind === 'FOLLOWER' ? ' · ' + t('ps.follower') : ''}`} active={scorer?.userId === e.userId} onPress={() => setScorer({ sideNo: 1, label: e.displayName, userId: e.userId })} />) : <Text variant="sm" color={colors.muted}>{t('ps.noScorers')}</Text>}</View>) : null}
      {scorerMode === 'USER' && !sessionId ? <Card onPress={() => setPickScorer(true)} style={{ flexDirection: 'row', gap: 10 }}><Text weight={700} style={{ flex: 1 }}>{scorer?.label ?? t('play.pickScorer')}</Text><Text variant="sm" weight={700} color={colors.primary}>{t('play.change')}</Text></Card> : null}
      <Text weight={800}>{t('play.visibility')}</Text>
      <SegmentedControl<Visibility> value={visibility} onChange={setVisibility} options={VISIBILITIES.map((v) => ({ value: v, label: t(`play.vis_${v}`) }))} />
      <Text variant="xs" color={colors.muted} testID="visibility-hint">{t(`play.visHint_${visibility}`)} {t('play.visMinor')}</Text>
      <Text weight={800}>{t('play.scoringMode')}</Text>
      <SegmentedControl<ScoringMode> value={scoringMode} onChange={setModePick} options={[{ value: 'QUICK', label: t('play.modeQuick') }, { value: 'DETAILED', label: t('play.modeDetailed') }]} />
      <Text variant="xs" color={colors.muted}>{t(scoringMode === 'QUICK' ? 'play.modeQuickHint' : 'play.modeDetailedHint')}</Text>
      {err ? <Text variant="sm" color={colors.danger} accessibilityRole="alert">{err}</Text> : null}
      <PlayerPicker visible={slot !== null} onClose={() => setSlot(null)} sideNo={slot !== null ? (slots[slot].sideNo as 1 | 2) : 2} sportCode={sportCode} exclude={exclude}
        onPick={(p) => { if (sessionId && !p.userId) toast(t('play.needsAccount'), 'error'); else setPicks((x) => ({ ...x, [slot ?? 0]: p })); }} />
      <PlayerPicker visible={pickScorer} onClose={() => setPickScorer(false)} sideNo={1} sportCode={sportCode} exclude={exclude} scorer
        onPick={(p) => { if (!p.userId) toast(t('play.scorerNeedsAccount'), 'error'); else setScorer(p); }} />
    </Screen>
  );
}
