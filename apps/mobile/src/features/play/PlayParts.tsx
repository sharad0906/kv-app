import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import type { Schemas } from '@kv/api-client';
import { MatchScoreCard } from './MatchScoreCard';
import { Avatar, BottomSheet, Button, Card, Chip, Field, HeroCard, Icon, Pill, SegmentedControl, Skeleton, Text } from '@kv/ui';
import { lookupUserByPhone, useMatchPlayerSearch, useRecentOpponents } from '../../api/matches';
import { visibilityIcon, visibilityOf, classifyQuery, COLS, gamesLabel, isMoment, phone10, playerIdFromQr, ROWS, sideName, statusTone, validPhone, type Match, type Pick1 } from './util';

/** Big two-sided score with server marker and per-game history. */
export function ScoreHeader({ slots, score, gamesWon, games, serving, gameNo, testID, vb, names }: { vb?: boolean; names?: [string, string]; slots?: Match['slots']; score?: { side1?: number; side2?: number }; gamesWon?: { side1?: number; side2?: number }; games?: Schemas['MatchGameScore'][]; serving?: Schemas['MatchLive']['serving']; gameNo?: number; testID?: string }) {
  const { t } = useTranslation(); const mute = colors.heroOnMuted; const lab = { color: mute, letterSpacing: 0.6 } as const;
  return (
    <HeroCard style={{ gap: 10 }} testID={testID}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        {gameNo ? <Text variant="xs" weight={700} color={mute}>{t(vb ? 'vb.setNo' : 'play.gameNo', { n: gameNo })}</Text> : <View />}
        {games?.length ? <Text variant="xs" color={mute}>{gamesLabel(games)}</Text> : null}
      </View>
      <View style={{ backgroundColor: colors.heroNavyRaised, borderRadius: 16, padding: 14, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text variant="label" weight={700} style={{ flex: 1, ...lab }}>{t('play.colPlayer').toUpperCase()}</Text>
          <Text variant="label" weight={700} style={{ minWidth: 56, textAlign: 'right', ...lab }}>{t(vb ? 'vb.colSets' : 'play.colGames').toUpperCase()}</Text>
          <Text variant="label" weight={700} style={{ minWidth: 72, textAlign: 'right', ...lab }}>{t('play.colPoints').toUpperCase()}</Text>
        </View>
        {([1, 2] as const).map((side) => (
          <View key={side} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 12 }}>{serving?.sideNo === side ? <View accessibilityLabel={t('play.server')} style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent }} /> : null}</View>
            <Text weight={700} color="#fff" style={{ flex: 1 }} numberOfLines={1}>{names?.[side - 1] || sideName(slots, side)}</Text>
            <Text weight={600} color={mute} style={{ minWidth: 56, textAlign: 'right' }}>{gamesWon?.[`side${side}`] ?? 0}</Text>
            <Text size={34} weight={800} color="#fff" style={{ minWidth: 72, textAlign: 'right' }} testID={`score-${side}`}>{score?.[`side${side}`] ?? 0}</Text>
          </View>
        ))}
      </View>
    </HeroCard>
  );
}

export function MomentBanner({ kind }: { kind: 'MATCH_POINT' | 'GAME_POINT' | null }) {
  const { t } = useTranslation(); if (!kind) return null;
  return <View accessibilityRole="alert" style={{ backgroundColor: colors.accent, borderRadius: 12, padding: 10, alignItems: 'center' }}><Text weight={800} color="#fff">{kind === 'MATCH_POINT' ? t('play.matchPoint') : t('play.gamePoint')}</Text></View>;
}

/** 3x3 landing-zone grid (rows FRONT/MID/BACK x cols LEFT/CENTRE/RIGHT). */
export function CourtGrid({ value, onPick }: { value?: { row?: string | null; col?: string | null }; onPick: (row: Schemas['ZoneRow'], col: Schemas['ZoneCol']) => void }) {
  const { t } = useTranslation();
  return (
    <View style={{ gap: 6 }} testID="court-grid">
      {ROWS.map((r) => (
        <View key={r} style={{ flexDirection: 'row', gap: 6 }}>
          {COLS.map((c) => { const on = value?.row === r && value?.col === c; return (
            <Pressable key={c} onPress={() => onPick(r, c)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${t(`play.ROW_${r}`)} ${t(`play.COL_${c}`)}`} testID={`zone-${r}-${c}`}
              style={{ flex: 1, minHeight: 48, borderRadius: 10, borderWidth: 1, borderColor: on ? colors.primary : colors.border, backgroundColor: on ? colors.primary : colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
              <Text variant="sm" weight={700} color={on ? '#fff' : colors.primary}>{t(`play.ROW_${r}`)}{'\n'}{t(`play.COL_${c}`)}</Text>
            </Pressable>); })}
        </View>
      ))}
    </View>
  );
}

/** Auto-scrolling commentary feed; moment lines are highlighted. */
export function CommentaryList({ lines, empty, height = 240 }: { lines: Schemas['CommentaryLine'][]; empty: string; height?: number }) {
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(() => { ref.current?.scrollToEnd({ animated: true }); }, [lines.length]);
  if (!lines.length) return <Text variant="sm" color={colors.muted}>{empty}</Text>;
  return (
    <ScrollView ref={ref} style={{ maxHeight: height }} nestedScrollEnabled testID="commentary" contentContainerStyle={{ gap: 6 }}>
      {lines.map((l) => (
        <View key={l.seq} testID={isMoment(l.kind) ? 'moment-line' : 'line'} style={{ borderRadius: 10, padding: 10, backgroundColor: isMoment(l.kind) ? colors.accentSoft : colors.card, borderWidth: 1, borderColor: isMoment(l.kind) ? colors.accent : colors.border }}>
          <Text variant="sm" weight={isMoment(l.kind) ? 700 : 400}>{l.text}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

export const LangSwitch = ({ value, onChange }: { value: 'en' | 'hi'; onChange: (l: 'en' | 'hi') => void }) => {
  const { t } = useTranslation();
  return <SegmentedControl value={value} onChange={onChange} options={[{ value: 'en', label: t('play.en') }, { value: 'hi', label: t('play.hi') }]} />;
};

export function MatchCard({ m, onPress }: { m: Match; onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <MatchScoreCard m={m} onPress={onPress} testID="match-card"
      headRight={<View testID="vis-badge" accessibilityLabel={t(`play.vis_${visibilityOf(m)}`)} style={{ justifyContent: 'center' }}><Icon name={visibilityIcon(visibilityOf(m))} size={14} color={colors.muted} /></View>}
      hint={m.me?.needsMyAction ? (m.status === 'SUBMITTED' ? t('play.confirm') : t('play.accept')) : undefined} />
  );
}

type Tab = 'SEARCH' | 'PHONE' | 'QR' | 'RECENT';
/** Add-a-player sheet: search by name, invite by phone, QR/player code, or recent opponents. */
export function PlayerPicker({ visible, onClose, sideNo, sportCode, onPick, exclude = [], scorer }: { visible: boolean; onClose: () => void; sideNo: 1 | 2; sportCode?: string; onPick: (p: Pick1) => void; exclude?: string[]; scorer?: boolean }) {
  const { t } = useTranslation(); const [tab, setTab] = useState<Tab>('SEARCH'); const [q, setQ] = useState(''); const [ph, setPh] = useState(''); const [nm, setNm] = useState(''); const [code, setCode] = useState(''); const [lookErr, setLookErr] = useState(false); const [busy, setBusy] = useState(false);
  const find = async () => { setBusy(true); setLookErr(false); try { const u = await lookupUserByPhone(phone10(ph)); onPick({ sideNo, userId: u.userId, label: u.displayName }); setPh(''); onClose(); } catch { setLookErr(true); } finally { setBusy(false); } };
  const kind = classifyQuery(q); const search = useMatchPlayerSearch(tab === 'SEARCH' ? (kind === 'PHONE' ? phone10(q) : q) : '', sportCode); const recent = useRecentOpponents(sportCode);
  const choose = (c: Schemas['PlayerCard'] & { userId?: string | null }) => { onPick({ sideNo, playerId: c.playerId, label: c.displayName, userId: c.userId }); setQ(''); onClose(); };
  const list = (items?: Schemas['PlayerCard'][], loading?: boolean, empty?: string) => (
    loading ? <Skeleton height={56} round={12} /> : (items ?? []).filter((c) => !exclude.includes(c.playerId)).length === 0 ? <Text variant="sm" color={colors.muted}>{empty}</Text> : (
      <View style={{ gap: 8 }}>{(items ?? []).filter((c) => !exclude.includes(c.playerId)).map((c) => (
        <Card key={c.playerId} onPress={() => choose(c)} accessibilityLabel={c.displayName} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} testID="player-result">
          <Avatar name={c.displayName} size="sm" /><View style={{ flex: 1 }}><Text weight={700}>{c.displayName}</Text><Text variant="sm" color={colors.muted}>{[c.cityName, c.rating ? `${c.rating}` : null].filter(Boolean).join(' · ')}</Text></View>
        </Card>))}</View>));
  return (
    <BottomSheet visible={visible} onClose={onClose} title={t('play.pickTitle')} closeLabel={t('common.close')}>
      <SegmentedControl<Tab> value={tab} onChange={setTab} options={[{ value: 'SEARCH', label: t('play.tabSearch') }, { value: 'PHONE', label: t('play.tabPhone') }, { value: 'QR', label: t('play.tabQr') }, { value: 'RECENT', label: t('play.tabRecent') }]} />
      {tab === 'SEARCH' ? (<><Field label={t('play.tabSearch')} placeholder={t('play.searchPh')} value={q} onChangeText={setQ} autoCapitalize="none" testID="picker-search" />{kind === 'TOO_SHORT' ? null : list(search.data, search.isFetching, t('play.noResults'))}</>) : null}
      {tab === 'PHONE' ? (<>
        <Field label={t('play.phonePh')} value={ph} onChangeText={setPh} keyboardType="phone-pad" prefix="+91" maxLength={14} testID="picker-phone" />
        {scorer ? null : <Field label={t('play.phoneName')} value={nm} onChangeText={setNm} maxLength={60} />}
        <Text variant="sm" color={colors.muted}>{scorer ? t('play.lookupHint') : t('play.phoneHint')}</Text>
        {lookErr ? <Text variant="sm" color={colors.danger} accessibilityRole="alert">{t('play.lookupNone')}</Text> : null}
        {scorer ? <Button title={t('play.lookupFind')} disabled={!validPhone(ph)} loading={busy} onPress={() => { void find(); }} testID="lookup-find" /> : <Button title={t('play.phoneAdd')} disabled={!validPhone(ph)} onPress={() => { onPick({ sideNo, invitePhone: phone10(ph), inviteName: nm.trim() || undefined, label: nm.trim() || `+91 ${phone10(ph)}` }); setPh(''); setNm(''); onClose(); }} />}
      </>) : null}
      {tab === 'QR' ? (<>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Icon name="qr" size={20} color={colors.primary} /><Text variant="sm" color={colors.muted} style={{ flex: 1 }}>{t('play.qrHint')}</Text></View>
        <Field label={t('play.qrPh')} value={code} onChangeText={setCode} autoCapitalize="none" testID="picker-code" />
        <QrLookup id={playerIdFromQr(code)} sportCode={sportCode} list={list} />
      </>) : null}
      {tab === 'RECENT' ? list(recent.data, recent.isLoading, t('play.noRecent')) : null}
    </BottomSheet>
  );
}
function QrLookup({ id, sportCode, list }: { id: string | null; sportCode?: string; list: (i?: Schemas['PlayerCard'][], l?: boolean, e?: string) => ReactNode }) {
  const { t } = useTranslation(); const r = useMatchPlayerSearch(id ?? '', sportCode);
  return id ? list(r.data, r.isFetching, t('play.noResults')) : null;
}

export const Row = ({ children, between }: { children: ReactNode; between?: boolean }) => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: between ? 'space-between' : undefined, flexWrap: 'wrap' }}>{children}</View>;
export { Chip };
