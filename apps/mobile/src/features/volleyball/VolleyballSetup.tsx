import { useState, type ReactNode } from 'react';
import { Pressable, Share, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { BottomSheet, Button, Card, Chip, Field, Icon, Radio, SegmentedControl, Text, Toggle, toast } from '@kv/ui';
import type { Schemas } from '@kv/api-client';
import { Screen } from '../../components/Screen';
import { PlayHeader } from '../play/Header';
import { PlayerPicker } from '../play/PlayParts';
import { defaultScoringMode, defaultVisibility, inviteShareText, VISIBILITIES, type Pick1, type ScoringMode, type Visibility } from '../play/util';
import { useCreateMatch } from '../../api/matches';
import { usePlaySession, usePlaySessionActions } from '../../api/playSessions';
import { useMe } from '../../api/hooks';
import { useActivePlayer } from '../../store/player';
import { errorCode } from '../../lib/api';
import { MAX_BENCH, POINTS, TEAM_SIZES, SETS_TO_WIN, bestOf, buildVolleyballCreate, canRotate, defaultForm, onSide, settle, startersNeeded, subLimit, switchVariant, unratedReason, type Member, type Role, type Variant, type VbForm } from './setup';

type Target = { side: 1 | 2; role: Role } | null;
const Group = ({ title, children }: { title: string; children: ReactNode }) => <View style={{ gap: 8 }}><Text weight={800}>{title}</Text>{children}</View>;

/** VB-FE-03: volleyball match setup. The "Which sport?" step is rendered by the caller and passed in as `header`. */
export function VolleyballSetup({ header, sessionId, sport }: { header: ReactNode; sessionId?: string; sport: string }) {
  const { t, i18n } = useTranslation(); const me = useMe(); const { playerId } = useActivePlayer(); const sess = usePlaySession(sessionId); const queue = usePlaySessionActions(sessionId ?? ''); const direct = useCreateMatch(); const create = sessionId ? queue.queueMatch : direct;
  const [f, setF] = useState<VbForm>(defaultForm()); const set = (p: Partial<VbForm>) => setF((x) => settle({ ...x, ...p }));
  const [ms, setMs] = useState<Member[]>([]); const [target, setTarget] = useState<Target>(null); const [guestFor, setGuestFor] = useState<Target>(null); const [guest, setGuest] = useState('');
  const [fun, setFun] = useState(true); const [scorerMode, setScorerMode] = useState<'SELF' | 'USER'>('SELF'); const [modePick, setModePick] = useState<ScoringMode | null>(null); const scoringMode = modePick ?? defaultScoringMode(scorerMode);
  const [visibility, setVisibility] = useState<Visibility>(defaultVisibility); const [scorer, setScorer] = useState<Pick1 | undefined>(); const [pickScorer, setPickScorer] = useState(false);
  const [err, setErr] = useState<string | null>(null); const [made, setMade] = useState<Schemas['Match'] | null>(null);
  const exclude = ms.map((m) => m.playerId).filter(Boolean) as string[]; const unrated = unratedReason(f, ms);
  const add = (m: Member) => setMs((x) => [...x, m]); const remove = (m: Member) => setMs((x) => x.filter((y) => y !== m));
  const submit = () => {
    const r = buildVolleyballCreate(f, ms, { myPlayerId: playerId ?? undefined, fun, locale: i18n.language === 'hi' ? 'hi' : 'en', scorerMode, scorerUserId: scorer?.userId ?? undefined, scoringMode, visibility, inSession: !!sessionId });
    if (!r.body) { setErr(t(r.error === 'scorer' ? 'play.errScorer' : r.error === 'duplicate' ? 'vb.errDuplicate' : 'vb.errPlayers')); return; } setErr(null);
    create.mutate(r.body as never, { onSuccess: (m) => { const links = (m.slots ?? []).filter((s) => s.inviteUrl); if (links.length) setMade(m); else { toast(t('play.created'), 'success'); router.replace(`/match/${m.id}` as never); } }, onError: (e) => toast(errorMessage(errorCode(e), t), 'error') });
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
  const sideCard = (side: 1 | 2) => {
    const starters = onSide(ms, side, 'STARTER'); const need = startersNeeded(f, ms, side); const bench = onSide(ms, side, 'BENCH'); const lib = onSide(ms, side, 'LIBERO')[0];
    const row = (m: Member) => <Card key={`${m.role}-${m.label}-${m.playerId ?? m.guestName ?? m.invitePhone}`} onPress={() => remove(m)} accessibilityLabel={`${m.label} ${t('vb.remove')}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Icon name="badge" color={colors.success} /><Text weight={700} style={{ flex: 1 }}>{m.label}{m.guestName ? ` · ${t('vb.guest')}` : ''}</Text><Text variant="sm" weight={700} color={colors.primary}>{t('vb.remove')}</Text></Card>;
    const addRow = (role: Role, label: string, id: string) => (
      <View key={id} style={{ flexDirection: 'row', gap: 8 }}>
        <Button flex compact variant="secondary" title={label} onPress={() => setTarget({ side, role })} testID={`add-${id}`} />
        <Button compact variant="secondary" title={t('vb.addGuest')} onPress={() => { setGuest(''); setGuestFor({ side, role }); }} testID={`guest-${id}`} />
      </View>);
    return (
      <Group title={side === 1 ? t('vb.yourTeam') : t('vb.opponents')}>
        {side === 1 ? <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Icon name="user" color={colors.primary} /><Text weight={700}>{me.data?.name ?? t('play.you')}</Text><Text variant="sm" color={colors.muted}>({t('play.you')})</Text></Card> : null}
        {starters.map(row)}
        {need > 0 ? addRow('STARTER', t('vb.addStarter', { n: need }), `starter-${side}`) : null}
        {bench.map(row)}
        {bench.length < MAX_BENCH && need === 0 ? addRow('BENCH', t('vb.addBench', { n: bench.length, max: MAX_BENCH }), `bench-${side}`) : null}
        {f.liberoEnabled ? (lib ? row(lib) : need === 0 ? addRow('LIBERO', t('vb.addLibero'), `libero-${side}`) : null) : null}
      </Group>);
  };
  return (
    <Screen footer={<Button flex title={t('play.create')} loading={create.isPending} onPress={submit} testID="create-match" />}>
      <PlayHeader title={t('play.setupTitle')} />
      {header}
      <Group title={t('vb.variant')}>
        <SegmentedControl<Variant> value={f.variant} onChange={(v) => setF(switchVariant(f, v))} options={[{ value: 'INDOOR', label: t('vb.INDOOR') }, { value: 'BEACH', label: t('vb.BEACH') }]} />
        <Text variant="xs" color={colors.muted}>{t('vb.variantHint')}</Text>
      </Group>
      <Group title={t('vb.teamSize')}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} testID="team-size">{TEAM_SIZES.map((n) => <Chip key={n} label={t('vb.aSide', { n })} active={f.teamSize === n} onPress={() => { set({ teamSize: n }); setMs([]); }} />)}</View>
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
      <PlayerPicker visible={!!target} onClose={() => setTarget(null)} sideNo={target?.side ?? 2} sportCode={sport} exclude={[...exclude, ...(playerId ? [playerId] : [])]}
        onPick={(p) => { if (sessionId && !p.userId) { toast(t('play.needsAccount'), 'error'); return; } if (target) add({ sideNo: target.side, role: target.role, label: p.label, playerId: p.playerId, userId: p.userId, invitePhone: p.invitePhone, inviteName: p.inviteName }); }} />
      <PlayerPicker visible={pickScorer} onClose={() => setPickScorer(false)} sideNo={1} sportCode={sport} exclude={exclude} scorer onPick={(p) => { if (!p.userId) toast(t('play.scorerNeedsAccount'), 'error'); else setScorer(p); }} />
      <BottomSheet visible={!!guestFor} onClose={() => setGuestFor(null)} title={t('vb.addGuest')} closeLabel={t('common.close')}>
        <Field label={t('vb.guestName')} value={guest} onChangeText={setGuest} maxLength={40} testID="guest-name" />
        <Text variant="sm" color={colors.muted}>{t('vb.guestHint')}</Text>
        <Button title={t('vb.addGuest')} disabled={guest.trim().length < 2} onPress={() => { if (guestFor) add({ sideNo: guestFor.side, role: guestFor.role, label: guest.trim(), guestName: guest.trim() }); setGuestFor(null); }} testID="guest-add" />
      </BottomSheet>
    </Screen>
  );
}
