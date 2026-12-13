import { useState, type ReactNode } from 'react';
import { Pressable, Share, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Button, Card, Chip, Field, Icon, Radio, SegmentedControl, Text, Toggle, toast } from '@kv/ui';
import type { Schemas } from '@kv/api-client';
import { Screen } from '../../components/Screen';
import { PlayHeader } from '../play/Header';
import { PlayerPicker } from '../play/PlayParts';
import { RosterEditor } from './RosterEditor';
import { TeamPicker } from './TeamPicker';
import { fitsMatch, membersToTeamBody, teamToMembers, type Team } from './teams';
import { useCreateTeam } from '../../api/teams';
import { defaultScoringMode, defaultVisibility, inviteShareText, VISIBILITIES, type Pick1, type ScoringMode, type Visibility } from '../play/util';
import { useCreateMatch } from '../../api/matches';
import { usePlaySession, usePlaySessionActions } from '../../api/playSessions';
import { useMe } from '../../api/hooks';
import { useActivePlayer } from '../../store/player';
import { errorCode } from '../../lib/api';
import { POINTS, TEAM_SIZES, SETS_TO_WIN, bestOf, buildVolleyballCreate, canRotate, defaultForm, onSide, settle, startersNeeded, subLimit, unratedReason, type Member, type VbForm } from './setup';

const Group = ({ title, children }: { title: string; children: ReactNode }) => <View style={{ gap: 8 }}><Text weight={800}>{title}</Text>{children}</View>;

/** VB-FE-03: volleyball match setup. The "Which sport?" step is rendered by the caller and passed in as `header`. */
export function VolleyballSetup({ header, sessionId, sport }: { header: ReactNode; sessionId?: string; sport: string }) {
  const { t, i18n } = useTranslation(); const me = useMe(); const { playerId } = useActivePlayer(); const sess = usePlaySession(sessionId); const queue = usePlaySessionActions(sessionId ?? ''); const direct = useCreateMatch(); const create = sessionId ? queue.queueMatch : direct;
  const [f, setF] = useState<VbForm>(defaultForm()); const set = (p: Partial<VbForm>) => setF((x) => settle({ ...x, ...p }));
  const [ms, setMs] = useState<Member[]>([]); const [names, setNames] = useState<{ 1: string; 2: string }>({ 1: '', 2: '' }); const [saveTeam, setSaveTeam] = useState<{ 1: boolean; 2: boolean }>({ 1: false, 2: false }); const [saved, setSaved] = useState<{ 1?: string; 2?: string }>({}); const [teamFor, setTeamFor] = useState<1 | 2 | null>(null); const mkTeam = useCreateTeam();
  const [fun, setFun] = useState(true); const [scorerMode, setScorerMode] = useState<'SELF' | 'USER'>('SELF'); const [modePick, setModePick] = useState<ScoringMode | null>(null); const scoringMode = modePick ?? defaultScoringMode(scorerMode);
  const [visibility, setVisibility] = useState<Visibility>(defaultVisibility); const [scorer, setScorer] = useState<Pick1 | undefined>(); const [pickScorer, setPickScorer] = useState(false);
  const [err, setErr] = useState<string | null>(null); const [made, setMade] = useState<Schemas['Match'] | null>(null);
  const unrated = unratedReason(f, ms);
  const setSide = (side: 1 | 2, next: Member[]) => setMs((x) => [...x.filter((m) => m.sideNo !== side), ...next.filter((m) => m.sideNo === side)]);
  const pickTeam = (side: 1 | 2, team: Team) => {
    let list = teamToMembers(team, side); if (side === 1 && playerId) list = list.filter((m) => m.playerId !== playerId);
    const n = list.filter((m) => m.role === 'STARTER').length; if (n !== f.teamSize - (side === 1 ? 1 : 0)) { toast(t('vb.teamNoFit', { n: team.members.filter((m) => m.role === 'STARTER').length, size: f.teamSize }), 'error'); return; }
    if (!f.liberoEnabled) list = list.filter((m) => m.role !== 'LIBERO'); setSide(side, list); setNames((x) => ({ ...x, [side]: team.name })); setSaved((x) => ({ ...x, [side]: team.id })); setSaveTeam((x) => ({ ...x, [side]: false }));
  };
  const submit = () => {
    const r = buildVolleyballCreate(f, ms, { myPlayerId: playerId ?? undefined, fun, locale: i18n.language === 'hi' ? 'hi' : 'en', scorerMode, scorerUserId: scorer?.userId ?? undefined, scoringMode, visibility, inSession: !!sessionId, teamNames: { side1: names[1].trim() || undefined, side2: names[2].trim() || undefined } });
    if (!r.body) { setErr(t(r.error === 'scorer' ? 'play.errScorer' : r.error === 'duplicate' ? 'vb.errDuplicate' : 'vb.errPlayers')); return; } setErr(null);
    const toSave = ([1, 2] as const).filter((sd) => saveTeam[sd] && !saved[sd] && names[sd].trim().length >= 2);
    create.mutate(r.body as never, { onSuccess: (m) => { for (const sd of toSave) { const mine = ms.filter((x) => x.sideNo === sd); const all: Member[] = sd === 1 && playerId ? [{ sideNo: 1, role: 'STARTER', label: me.data?.name ?? '', playerId }, ...mine] : mine; mkTeam.mutate(membersToTeamBody(names[sd], 'VOLLEYBALL', all), { onError: () => toast(t('vb.teamSaveFailed'), 'error') }); } const links = (m.slots ?? []).filter((s) => s.inviteUrl); if (links.length) setMade(m); else { toast(t('play.created'), 'success'); router.replace(`/match/${m.id}` as never); } }, onError: (e) => toast(errorMessage(errorCode(e), t), 'error') });
  };
  if (made) {
    const links = (made.slots ?? []).filter((s) => s.inviteUrl);
    return (
      <Screen footer={<Button flex title={t('play.summary')} onPress={() => router.replace(`/match/${made.id}` as never)} />}>
        <PlayHeader title={t('play.created')} />
        {links.map((s) => (<Card key={`${s.sideNo}${s.slotNo}`} style={{ gap: 8 }}><Text weight={700}>{s.displayName || s.invitePhoneMasked}</Text><Text variant="sm" color={colors.muted} selectable>{s.inviteUrl}</Text>
          <Button variant="accent" compact title={t('play.shareInvite')} onPress={() => { void Share.share({ message: inviteShareText(s.inviteUrl!, me.data?.name?.split(' ')[0] ?? 'A friend') }); }} testID="share-invite" /></Card>))}
      </Screen>
    );
  }
  const sideCard = (side: 1 | 2) => (
    <Group title={side === 1 ? t('vb.yourTeam') : t('vb.opponents')}>
      <Button compact variant="secondary" title={saved[side] ? t('vb.changeTeam') : t('vb.pickTeam')} onPress={() => setTeamFor(side)} testID={`pick-team-${side}`} />
      <Field label={t('vb.teamName')} value={names[side]} onChangeText={(v) => { setNames((x) => ({ ...x, [side]: v })); }} maxLength={40} testID={`team-name-${side}`} />
      <RosterEditor side={side} ms={ms} onChange={(n) => { setSide(side, n); setSaved((x) => ({ ...x, [side]: undefined })); }} need={startersNeeded(f, ms, side)} libero={f.liberoEnabled} sportCode={sport} exclude={playerId ? [playerId] : []} needsAccount={!!sessionId}
        lead={side === 1 ? <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Icon name="user" color={colors.primary} /><Text weight={700}>{me.data?.name ?? t('play.you')}</Text><Text variant="sm" color={colors.muted}>({t('play.you')})</Text></Card> : undefined} />
      {!saved[side] ? <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}><Text style={{ flex: 1 }}>{t('vb.saveThisTeam')}</Text><Toggle value={saveTeam[side]} onChange={(v) => setSaveTeam((x) => ({ ...x, [side]: v }))} label={t('vb.saveThisTeam')} /></View> : <Text variant="xs" color={colors.muted}>{t('vb.usingSaved')}</Text>}
    </Group>);
  return (
    <Screen footer={<Button flex title={t('play.create')} loading={create.isPending} onPress={submit} testID="create-match" />}>
      <PlayHeader title={t('play.setupTitle')} />
      {header}
      <Group title={t('vb.teamSize')}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} testID="team-size">{TEAM_SIZES.map((n) => <Chip key={n} label={t('vb.aSide', { n })} active={f.teamSize === n} onPress={() => { set({ teamSize: n }); setMs([]); setSaved({}); }} />)}</View>
        <Text variant="xs" color={colors.muted}>{t('vb.teamSizeHint', { subs: subLimit(f.teamSize) })}</Text>
      </Group>
      {canRotate(f.teamSize) ? (
        <Group title={t('vb.mode')}>
          <SegmentedControl<'ROTATION' | 'FIXED'> value={f.mode} onChange={(mode) => set({ mode })} options={[{ value: 'ROTATION', label: t('vb.ROTATION') }, { value: 'FIXED', label: t('vb.FIXED') }]} />
          <Text variant="xs" color={colors.muted}>{t(f.mode === 'ROTATION' ? 'vb.rotationHint' : 'vb.fixedHint')}</Text>
        </Group>) : <Text variant="xs" color={colors.muted}>{t('vb.fixedOnly')}</Text>}
      <Group title={t('play.format')}>
        <SegmentedControl<'1' | '2' | '3'> value={`${f.setsToWin}` as '1'} onChange={(v) => set({ setsToWin: Number(v) as 1 | 2 | 3 })} options={SETS_TO_WIN.map((n) => ({ value: `${n}` as '1', label: t('vb.bestOf', { n: bestOf(n) }) }))} />
        <Text weight={800}>{t('vb.pointsPerSet')}</Text>
        <SegmentedControl<'25' | '21' | '15'> value={`${f.pointsPerSet}` as '25'} onChange={(v) => set({ pointsPerSet: Number(v) as 15 | 21 | 25 })} options={POINTS.map((p) => ({ value: `${p}` as '25', label: `${p}` }))} />
        <Text variant="xs" color={colors.muted}>{t('vb.formatHint')}</Text>
      </Group>
      {f.mode === 'ROTATION' ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}><View style={{ flex: 1 }}><Text>{t('vb.libero')}</Text><Text variant="xs" color={colors.muted}>{t('vb.liberoHint')}</Text></View><Toggle value={f.liberoEnabled} onChange={(v) => { set({ liberoEnabled: v }); if (!v) setMs((x) => x.filter((m) => m.role !== 'LIBERO')); }} label={t('vb.libero')} /></View>) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}><Text style={{ flex: 1 }}>{t('play.fun')}</Text><Toggle value={fun} onChange={setFun} label={t('play.fun')} /></View>
      {sessionId && sess.data ? <Text variant="xs" color={colors.muted}>{t('vb.sessionHint')}</Text> : null}
      {sideCard(1)}{sideCard(2)}
      {unrated ? <Text variant="sm" color={colors.warningText} testID="unrated-hint">{t(unrated === 'SIZE' ? 'vb.unratedSize' : 'vb.unratedGuests')}</Text> : null}
      <Group title={t('play.scorer')}>
        {([['SELF', 'play.scoreSelf', 'play.scoreSelfSub'], ['USER', 'play.scoreFriend', 'play.scoreFriendSub']] as const).map(([mode, title, hint]) => (
          <Pressable key={mode} onPress={() => { setScorerMode(mode); if (mode === 'USER') setPickScorer(true); }} accessibilityRole="radio" accessibilityState={{ selected: scorerMode === mode }} accessibilityLabel={t(title)} testID={`scorer-${mode}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 8 }}>
            <Radio selected={scorerMode === mode} label={t(title)} /><View style={{ flex: 1 }}><Text weight={700}>{t(title)}</Text><Text variant="xs" color={colors.muted}>{t(hint)}</Text></View>
          </Pressable>))}
        {scorerMode === 'USER' ? <Card onPress={() => setPickScorer(true)} style={{ flexDirection: 'row', gap: 10 }}><Text weight={700} style={{ flex: 1 }}>{scorer?.label ?? t('play.pickScorer')}</Text><Text variant="sm" weight={700} color={colors.primary}>{t('play.change')}</Text></Card> : null}
      </Group>
      <Group title={t('play.visibility')}><SegmentedControl<Visibility> value={visibility} onChange={setVisibility} options={VISIBILITIES.map((v) => ({ value: v, label: t(`play.vis_${v}`) }))} /></Group>
      <Group title={t('play.scoringMode')}>
        <SegmentedControl<ScoringMode> value={scoringMode} onChange={setModePick} options={[{ value: 'QUICK', label: t('play.modeQuick') }, { value: 'DETAILED', label: t('play.modeDetailed') }]} />
        <Text variant="xs" color={colors.muted}>{t(scoringMode === 'QUICK' ? 'vb.modeQuickHint' : 'vb.modeDetailedHint')}</Text>
      </Group>
      {err ? <Text variant="sm" color={colors.danger} accessibilityRole="alert">{err}</Text> : null}
      <PlayerPicker visible={pickScorer} onClose={() => setPickScorer(false)} sideNo={1} sportCode={sport} exclude={[]} scorer onPick={(p) => { if (!p.userId) toast(t('play.scorerNeedsAccount'), 'error'); else setScorer(p); }} />
      <TeamPicker visible={teamFor !== null} onClose={() => setTeamFor(null)} onPick={(x) => { if (teamFor) pickTeam(teamFor, x); }} />
    </Screen>
  );
}
