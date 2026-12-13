import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Button, Card, Chip, ErrorState, SegmentedControl, Skeleton, Text, toast } from '@kv/ui';
import { Screen } from '../../../src/components/Screen';
import { PlayHeader } from '../../../src/features/play/Header';
import { CourtDiagram } from '../../../src/features/volleyball/CourtDiagram';
import { assign, clear, fromPositions, lineupBody, lineupComplete, unplaced, type Lineup, type Starter } from '../../../src/features/volleyball/lineup';
import { POS_SHORT } from '../../../src/features/volleyball/scoring';
import { sideName } from '../../../src/features/play/util';
import { useMatch, useSetLineup } from '../../../src/api/matches';
import { errorCode } from '../../../src/lib/api';

const posTag = (s: object) => { const p = (s as { playingPosition?: string | null }).playingPosition; return p && POS_SHORT[p] ? ` · ${POS_SHORT[p]}` : ''; };
type VbMatch = { volleyball?: { mode?: string; setsToWin?: number }; lineups?: { setNo?: number; side?: number; positions?: { position?: number; slotNo?: number }[] }[] };
/** VB-FE-04: lineup for one set, court diagram positions 1-6. Tap a position, then a starter; tap a filled position to clear it. */
export default function LineupScreen() {
  const { t } = useTranslation(); const { id } = useLocalSearchParams<{ id: string }>(); const q = useMatch(id); const m = q.data; const save = useSetLineup(id);
  const vb = (m as unknown as { volleyball?: VbMatch['volleyball'] & VbMatch } | undefined)?.volleyball; const sets = (vb?.setsToWin ?? 2) * 2 - 1;
  const [setNo, setSetNo] = useState(1); const [side, setSide] = useState<1 | 2 | null>(null); const [l, setL] = useState<Lineup>({}); const [pos, setPos] = useState<number | null>(null);
  const mySide = (side ?? m?.me?.sideNo ?? 1) as 1 | 2; const canBoth = !m?.me?.sideNo;
  const starters: Starter[] = (m?.slots ?? []).filter((s) => s.sideNo === mySide && s.slotNo).map((s) => ({ slotNo: s.slotNo!, label: `${s.displayName ?? s.initials ?? '?'}${posTag(s)}`, role: (s as { role?: string }).role }));
  const placeable = starters.filter((s) => s.role !== 'LIBERO' && s.role !== 'BENCH'); const names = Object.fromEntries(starters.map((s) => [s.slotNo, s.label]));
  useEffect(() => { setL(fromPositions(vb?.lineups?.find((x) => x.setNo === setNo && x.side === mySide)?.positions)); setPos(null); }, [setNo, mySide, m?.id, vb?.lineups?.length]); // eslint-disable-line react-hooks/exhaustive-deps
  if (q.isLoading) return <Screen><PlayHeader title={t('vb.lineupTitle')} /><Skeleton height={260} round={16} /></Screen>;
  if (q.isError || !m) return <Screen><PlayHeader title={t('vb.lineupTitle')} /><ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} /></Screen>;
  const pick = (p: Starter) => { if (pos == null) return; setL((x) => assign(x, pos, p.slotNo)); setPos(null); };
  const todo = unplaced(l, placeable); const ready = lineupComplete(l);
  return (
    <Screen footer={<Button flex title={t('vb.saveLineup')} disabled={!ready} loading={save.isPending} testID="save-lineup"
      onPress={() => save.mutate(lineupBody(setNo, mySide, l), { onSuccess: () => { toast(t('vb.lineupSaved'), 'success'); router.back(); }, onError: (e) => toast(errorMessage(errorCode(e), t), 'error') })} />}>
      <PlayHeader title={t('vb.lineupTitle')} />
      {sets > 1 ? <SegmentedControl<string> value={`${setNo}`} onChange={(v) => setSetNo(Number(v))} options={Array.from({ length: sets }, (_, i) => ({ value: `${i + 1}`, label: t('vb.setN', { n: i + 1 }) }))} /> : null}
      {canBoth ? <SegmentedControl<'1' | '2'> value={`${mySide}`} onChange={(v) => setSide(Number(v) as 1 | 2)} options={[{ value: '1', label: sideName(m.slots, 1) }, { value: '2', label: sideName(m.slots, 2) }]} /> : null}
      <Text variant="sm" color={colors.muted}>{t(pos == null ? 'vb.lineupHintPos' : 'vb.lineupHintPlayer', { pos })}</Text>
      <CourtDiagram lineup={l} names={names} selected={pos} onPick={(p) => (l[p] && pos == null ? setL((x) => clear(x, p)) : setPos(p === pos ? null : p))} />
      <Text weight={800}>{t('vb.starters')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} testID="lineup-players">
        {placeable.map((p) => <Chip key={p.slotNo} label={p.label} active={!todo.some((x) => x.slotNo === p.slotNo)} disabled={pos == null} onPress={() => pick(p)} />)}
      </View>
      {!placeable.length ? <Card><Text variant="sm" color={colors.muted}>{t('vb.noStarters')}</Text></Card> : null}
      <Text variant="xs" color={colors.muted}>{t('vb.lineupRule')}</Text>
    </Screen>
  );
}
