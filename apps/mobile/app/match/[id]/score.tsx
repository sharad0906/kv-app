import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { unwrap } from '@kv/api-client';
import { api } from '../../../src/lib/api';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import type { Schemas } from '@kv/api-client';
import { BottomSheet, Button, Card, Chip, ErrorState, Field, SegmentedControl, Skeleton, Text, toast } from '@kv/ui';
import { Screen } from '../../../src/components/Screen';
import { PlayHeader } from '../../../src/features/play/Header';
import { CourtGrid, MomentBanner, ScoreHeader } from '../../../src/features/play/PlayParts';
import { canScoreMatch, scoringModeOf, waitingFor, bareBody, momentBanner, rallyBody, RESULTS, SHOTS, sideName, sideNameM, type RallyResult } from '../../../src/features/play/util';
import { useMatch, useMatchAction, useMatchLive } from '../../../src/api/matches';
import { PlayerPicker } from '../../../src/features/play/PlayParts';
import { eligibleScorers } from '../../../src/features/play/util';
import { usePlaySession, useScorerActions } from '../../../src/api/playSessions';
import { useMe } from '../../../src/api/hooks';
import { errorCode } from '../../../src/lib/api';
import { VbDetailed } from '../../../src/features/volleyball/VbDetailed';
import { VbPanel } from '../../../src/features/volleyball/VbPanel';
import { vbOf, vbSlots } from '../../../src/features/volleyball/scoring';

/** Scorer pad: score header, last hitter then result (2 taps), optional shot + 3x3 landing zone, multi-undo, submit */
export default function ScorerPad() {
  const { t } = useTranslation(); const { id } = useLocalSearchParams<{ id: string }>();
  const mq = useMatch(id); const lq = useMatchLive(id); const act = useMatchAction(id);
  const meId = useMe().data?.id; const sc = useScorerActions(id); const [handOpen, setHandOpen] = useState(false); const [detailedLocal, setDetailedLocal] = useState(false); const patchMode = useMutation({ mutationFn: async () => unwrap(await api.PATCH('/matches/{id}', { params: { path: { id } }, body: { scoringMode: 'DETAILED' } })) });
  const [hitter, setHitter] = useState<string | undefined>(); const [shot, setShot] = useState<Schemas['ShotType'] | undefined>(); const [zone, setZone] = useState<{ row: Schemas['ZoneRow']; col: Schemas['ZoneCol'] } | null>(null); const [landing, setLanding] = useState<Schemas['Landing'] | null>(null); const clearPick = () => { setShot(undefined); setZone(null); setLanding(null); }; const [detail, setDetail] = useState<string | null>(null); const [submitOpen, setSubmitOpen] = useState(false);
  const m = mq.data; const live = lq.data; const sess = usePlaySession(m?.sessionId ?? undefined); const quickMode = scoringModeOf(m) === 'QUICK' && !detailedLocal; const err = (e: unknown) => toast(errorMessage(errorCode(e), t), 'error');
  const players = (m?.slots ?? []).filter((s) => s.playerId); const isVb = m?.sportCode === 'VOLLEYBALL'; const vb = vbOf(live); const vbs = vbSlots(m?.slots); const names: [string, string] = [sideNameM(m, 1), sideNameM(m, 2)];
  const busy = act.rally.isPending || act.undo.isPending;
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const stop = () => { if (timer.current) { clearInterval(timer.current); timer.current = null; } };
  useEffect(() => stop, []);

  if (mq.isLoading || lq.isLoading) return <Screen><PlayHeader title={t('play.padTitle')} /><Skeleton height={150} round={20} /><Skeleton height={200} round={16} /></Screen>;
  if (mq.isError || !m) return <Screen><PlayHeader title={t('play.padTitle')} /><ErrorState message={errorMessage(errorCode(mq.error), t)} retryLabel={t('common.retry')} onRetry={() => { void mq.refetch(); }} /></Screen>;
  if (m.status === 'SCHEDULED') return (
    <Screen><PlayHeader title={t('play.padTitle')} />
      <ScoreHeader slots={m.slots} score={{ side1: 0, side2: 0 }} vb={isVb} names={isVb ? names : undefined} />
      <Button title={t('play.start')} disabled={!m.ready} loading={act.start.isPending} onPress={() => act.start.mutate(undefined, { onError: err })} testID="start-match" />
      {!m.ready ? <Text variant="sm" color={colors.muted} testID="waiting-for">{waitingFor(m).length ? t('play.waitingFor', { names: waitingFor(m).join(', ') }) : t('play.waiting')}</Text> : null}
    </Screen>);

  if (m.status === 'LIVE' && m.me && !canScoreMatch(m)) return (
    <Screen><PlayHeader title={t('play.padTitle')} /><Card style={{ gap: 8 }} testID="not-scorer"><Text weight={800}>{t('ps.notScorer')}</Text><Button variant="secondary" title={t('play.watchLive')} onPress={() => router.replace(`/match/${id}/live` as never)} /></Card></Screen>);
  const record = (result: RallyResult) => {
    const base = rallyBody(m.slots, hitter, result, live?.serving ? { serverPlayerId: live.serving.serverPlayerId } : undefined); if (!base) return;
    const b: Schemas['RallyCreate'] = { ...base, ...(shot ? { shotType: shot } : {}), ...(landing ? { landing } : zone ? { zoneRow: zone.row, zoneCol: zone.col } : {}) };
    act.rally.mutate(b, { onSuccess: () => { setHitter(undefined); clearPick(); }, onError: err });
  };
  const quick1 = (side: 1 | 2) => act.rally.mutate(bareBody(side), { onSuccess: (l) => { setHitter(undefined); setDetail(quickMode ? null : (l.lastRally?.id ?? null)); }, onError: err });
  const undo = () => act.undo.mutate(1, { onSuccess: () => setDetail(null), onError: err });
  const startRepeat = () => { stop(); timer.current = setInterval(() => { if (!act.undo.isPending) act.undo.mutate(1, { onError: err }); }, 450); };
  const quick = quickMode; const autoResult: RallyResult | null = landing === 'SHORT_SERVE' ? 'SERVICE_FAULT' : landing ? 'UNFORCED_ERROR' : null;
  const pickLanding = (l: Schemas['Landing']) => { setLanding(landing === l ? null : l); setZone(null); };
  const switchDetailed = () => { setDetailedLocal(true); patchMode.mutate(undefined, { onSuccess: () => { void mq.refetch(); } }); };
  const last = live?.lastRally; const banner = momentBanner(live); const over = !!live?.matchOver;
  

  return (
    <Screen footer={<>
      <Pressable onPress={undo} onLongPress={startRepeat} onPressOut={stop} delayLongPress={350} disabled={!live?.rallyCount} accessibilityRole="button" accessibilityLabel={`${t('play.undo')}. ${t('play.undoHint')}`} testID="undo"
        style={{ flex: 1, minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', opacity: live?.rallyCount ? 1 : 0.4 }}>
        <Text weight={700}>{t('play.undo')}</Text><Text variant="xs" color={colors.muted}>{t('play.undoHint')}</Text>
      </Pressable>
      {over ? <Button flex title={t('play.submit')} onPress={() => setSubmitOpen(true)} testID="open-submit" /> : null}
    </>}>
      <PlayHeader title={t('play.padTitle')} right={<Text variant="xs" color={colors.muted}>{t('play.pointsRecorded', { n: live?.rallyCount ?? 0 })}</Text>} />
      <ScoreHeader slots={m.slots} score={live?.score} gamesWon={live?.gamesWon} games={live?.games} serving={live?.serving} gameNo={live?.gameNo} testID="score-header" vb={isVb} names={isVb ? names : undefined} />
      {isVb && !over ? <VbPanel slots={vbs} vb={vb} teamNames={names} teamSize={(m.volleyball?.teamSize as number | undefined) ?? 6} liberoEnabled={!!m.volleyball?.liberoEnabled} detailed={!quickMode} act={act} onError={err} /> : null}
      <MomentBanner kind={banner} />
      {m.pendingScorer ? <Text variant="sm" weight={700} color={colors.accent} testID="handover-pending">{t('ps.pendingScorer', { name: m.pendingScorer.displayName ?? '' })}</Text> : null}
      {m.status === 'LIVE' && (m.me?.canNominateScorer ?? true) ? <Button compact variant="secondary" title={t('ps.handover')} onPress={() => setHandOpen(true)} testID="handover" /> : null}
      {live?.changeEnds ? <View accessibilityRole="alert" style={{ backgroundColor: colors.primarySoft, borderRadius: 12, padding: 10, alignItems: 'center' }}><Text weight={700} color={colors.primary}>{live.changeEnds === 'MID_DECIDER' ? t('play.changeMid') : t('play.changeEnds')}</Text></View> : null}
      {over ? <Card style={{ gap: 6 }}><Text weight={800}>{t('play.matchOver')}</Text><Text variant="sm" color={colors.muted}>{sideNameM(m, (live?.winnerSide as 1 | 2) ?? 1)}</Text></Card> : (
        <>
          {quick ? (
            <View style={{ gap: 12 }} testID="quick-pad">
              {([1, 2] as const).map((side) => (
                <Pressable key={side} onPress={() => quick1(side)} disabled={busy} accessibilityRole="button" accessibilityLabel={t('play.pointFor', { name: sideNameM(m, side) })} testID={`quick-${side}`}
                  style={{ minHeight: 120, borderRadius: 20, backgroundColor: side === 1 ? colors.primary : colors.accent, alignItems: 'center', justifyContent: 'center', padding: 12, opacity: busy ? 0.6 : 1 }}>
                  <Text size={22} weight={800} color="#fff" style={{ textAlign: 'center' }}>{t('play.pointFor', { name: sideNameM(m, side) })}</Text>
                </Pressable>))}
              <Button variant="secondary" compact title={t('play.switchDetailed')} onPress={switchDetailed} testID="switch-detailed" />
            </View>
          ) : isVb ? (
            <VbDetailed slots={vbs} vb={vb} teamNames={names} busy={busy || act.touch.isPending} onTouch={(type, slotNo) => act.touch.mutate({ type, sideNo: vbs.find((x) => x.slotNo === slotNo)?.sideNo ?? 1, slotNo }, { onError: err })} onRally={(body, done) => act.rally.mutate(body, { onSuccess: done, onError: err })} />
          ) : (<>
          <Text variant="xs" weight={700} color={colors.muted}>{t('play.quick')}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {([1, 2] as const).map((s) => <Button key={s} flex compact variant="secondary" disabled={busy} title={t('play.pointFor', { name: sideNameM(m, s) })} onPress={() => quick1(s)} testID={`quick-${s}`} />)}
          </View>
          <Text weight={800}>{t('play.shot')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} testID="shots">{SHOTS.map((x) => <Chip key={x} label={t(`play.${x}`)} active={shot === x} onPress={() => setShot(shot === x ? undefined : x)} />)}</View>
          <Text weight={800}>{t('play.landed')}</Text>
          <View testID="landing" style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {(['OUT_LEFT', 'OUT_LONG', 'OUT_RIGHT'] as const).map((l) => <LandChip key={l} l={l} on={landing === l} onPress={() => pickLanding(l)} />)}
            </View>
            <CourtGrid value={{ row: zone?.row, col: zone?.col }} onPick={(row, col) => { setZone({ row, col }); setLanding(null); }} />
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {(['NET', 'SHORT_SERVE'] as const).map((l) => <LandChip key={l} l={l} on={landing === l} onPress={() => pickLanding(l)} />)}
            </View>
          </View>
          <Text weight={800}>{t('play.lastHitter')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} testID="hitters">
            {players.map((s) => <Chip key={s.playerId!} label={s.displayName || s.initials || '?'} active={hitter === s.playerId} onPress={() => setHitter(s.playerId!)} />)}
          </View>
          <Text weight={800}>{t('play.result')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {RESULTS.map((r) => {
              const needs = r !== 'SERVICE_FAULT' && !hitter; const blocked = !!landing && (r === 'WINNER' || (autoResult !== r && landing === 'SHORT_SERVE')); const ok = !busy && !needs && !blocked; const auto = autoResult === r;
              return <Pressable key={r} onPress={() => record(r)} disabled={!ok} accessibilityRole="button" accessibilityState={{ disabled: !ok, selected: auto }} testID={`result-${r}`}
                style={{ width: '48%', minHeight: 56, borderRadius: 14, borderWidth: auto ? 3 : 0, borderColor: colors.primary, backgroundColor: r === 'WINNER' ? colors.success : colors.primarySoft, alignItems: 'center', justifyContent: 'center', opacity: ok ? 1 : 0.45 }}>
                <Text weight={800} color={r === 'WINNER' ? '#fff' : colors.primary}>{t(`play.${r}`)}</Text></Pressable>;
            })}
          </View>
        </>)}
        </>
      )}
      <HandoverSheet open={handOpen} onClose={() => setHandOpen(false)} items={m.sessionId ? eligibleScorers(sess.data, [meId, ...(m.slots ?? []).map((x) => x.userId)]) : null} busy={sc.handover.isPending}
        onPick={(userId) => sc.handover.mutate(userId, { onSuccess: () => { setHandOpen(false); toast(t('ps.handoverSent'), 'success'); }, onError: err })} />
      <SubmitSheet open={submitOpen} onClose={() => setSubmitOpen(false)} match={m} busy={act.submit.isPending}
        onSubmit={(b) => act.submit.mutate(b, { onSuccess: () => { setSubmitOpen(false); toast(t('play.submitted'), 'success'); router.replace(`/match/${id}` as never); }, onError: err })} />
    </Screen>
  );
}

function SubmitSheet({ open, onClose, match, busy, onSubmit }: { open: boolean; onClose: () => void; match: Schemas['Match']; busy: boolean; onSubmit: (b: Schemas['MatchSubmit']) => void }) {
  const { t } = useTranslation(); const [reason, setReason] = useState<Schemas['MatchResultReason']>('COMPLETED'); const [win, setWin] = useState<1 | 2>(1); const [pom, setPom] = useState<string | undefined>(); const [note, setNote] = useState('');
  const played = reason === 'COMPLETED';
  return (
    <BottomSheet visible={open} onClose={onClose} title={t('play.submitTitle')} closeLabel={t('common.close')}>
      <SegmentedControl value={reason} onChange={setReason} options={(['COMPLETED', 'RETIREMENT', 'WALKOVER'] as const).map((r) => ({ value: r, label: t(`play.${r}`) }))} />
      {!played ? (<><Text weight={700}>{t('play.winnerSide')}</Text><SegmentedControl<'1' | '2'> value={`${win}`} onChange={(v) => setWin(Number(v) as 1 | 2)} options={([1, 2] as const).map((s) => ({ value: `${s}` as '1' | '2', label: sideName(match.slots, s) }))} /></>) : null}
      <Text weight={700}>{t('play.pickPom')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{(match.slots ?? []).filter((s) => s.playerId).map((s) => <Chip key={s.playerId!} label={s.displayName || s.initials || '?'} active={pom === s.playerId} onPress={() => setPom(pom === s.playerId ? undefined : s.playerId!)} />)}</View>
      <Field label={t('play.note')} value={note} onChangeText={setNote} maxLength={200} />
      <Button title={t('play.submit')} loading={busy} testID="submit-result" onPress={() => onSubmit({ resultReason: reason, ...(played ? {} : { winnerSide: win }), ...(pom ? { playerOfMatchId: pom } : {}), ...(note.trim() ? { note: note.trim() } : {}) })} />
    </BottomSheet>
  );
}

function HandoverSheet({ open, onClose, items, busy, onPick }: { open: boolean; onClose: () => void; items: ReturnType<typeof eligibleScorers> | null; busy: boolean; onPick: (userId: string) => void }) {
  const { t } = useTranslation();
  if (items === null) return <PlayerPicker visible={open} onClose={onClose} sideNo={1} scorer onPick={(p) => { if (p.userId) onPick(p.userId); else toast(t('play.scorerNeedsAccount'), 'error'); }} />;
  return (
    <BottomSheet visible={open} onClose={onClose} title={t('ps.handover')} closeLabel={t('common.close')}>
      <Text variant="sm" color={colors.muted}>{t('ps.handoverBody')}</Text>
      {items.length ? items.map((e) => <Button key={e.userId} variant="secondary" disabled={busy} title={`${e.displayName}${e.kind === 'FOLLOWER' ? ' · ' + t('ps.follower') : ''}`} onPress={() => onPick(e.userId)} testID="handover-pick" />) : <Text variant="sm">{t('ps.noScorers')}</Text>}
    </BottomSheet>
  );
}

const LandChip = ({ l, on, onPress }: { l: Schemas['Landing']; on: boolean; onPress: () => void }) => {
  const { t } = useTranslation();
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} testID={`land-${l}`} style={{ flex: 1, minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: on ? colors.danger : colors.border, backgroundColor: on ? colors.danger : '#fff', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
    <Text variant="xs" weight={700} color={on ? '#fff' : colors.danger} style={{ textAlign: 'center' }}>{t(`play.land_${l}`)}</Text></Pressable>;
};
