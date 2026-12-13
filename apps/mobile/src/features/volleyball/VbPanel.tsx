import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { BottomSheet, Button, Card, Chip, SegmentedControl, Text } from '@kv/ui';
import { CourtDiagram } from './CourtDiagram';
import { inChoices, onCourtOf, outChoices, subBody, subsLeft, timeoutLimit, timeoutsUsed, timeoutState, type SubKind, type VbLive, type VbSlot } from './scoring';

type Act = { timeout: { mutate: (s: 1 | 2, o?: { onError?: (e: unknown) => void }) => void; isPending: boolean }; substitute: { mutate: (b: ReturnType<typeof subBody>, o?: { onSuccess?: () => void; onError?: (e: unknown) => void }) => void; isPending: boolean } };

/** Rotation court per team (or the on-court names in FIXED), timeouts used, and for the scorer the Timeout and Substitution controls. Read-only without `act` (live screen). */
export function VbPanel({ slots, vb, teamNames, teamSize, liberoEnabled, detailed, act, onError, testID = 'vb-panel' }: { slots: VbSlot[]; vb?: VbLive; teamNames: [string, string]; teamSize: number; liberoEnabled?: boolean; detailed: boolean; act?: Act; onError?: (e: unknown) => void; testID?: string }) {
  const { t } = useTranslation(); const [sub, setSub] = useState(false);
  const names = Object.fromEntries(slots.map((s) => [s.slotNo, s.name])); const lim = timeoutLimit(vb);
  const court = (side: 1 | 2) => {
    const oc = onCourtOf(vb, side); if (!oc.length) return null;
    const lineup = Object.fromEntries(oc.filter((o) => o.position).map((o) => [o.position!, o.slotNo])); const tags = Object.fromEntries(oc.filter((o) => o.position && slots.find((s) => s.slotNo === o.slotNo)?.role === 'LIBERO').map((o) => [o.position!, t('vb.liberoTag')]));
    return (
      <View key={side} style={{ gap: 6 }} testID={`court-side-${side}`}>
        <Text variant="xs" weight={800} color={colors.muted}>{teamNames[side - 1]}</Text>
        {oc.every((o) => o.position) ? <CourtDiagram lineup={lineup} names={names} tags={tags} compact /> : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{oc.map((o) => <Chip key={o.slotNo} label={names[o.slotNo] ?? '?'} active={vb?.servingSlotNo === o.slotNo} />)}</View>}
      </View>);
  };
  return (
    <View style={{ gap: 10 }} testID={testID}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {([1, 2] as const).map((side) => { const st = timeoutState(vb, side, detailed);
          return act ? <Button key={side} flex compact variant="secondary" disabled={st === 'BLOCKED' || act.timeout.isPending} testID={`timeout-${side}`} title={`${t('vb.timeout')} · ${teamNames[side - 1]} ${timeoutsUsed(vb, side)}/${lim}`} onPress={() => act.timeout.mutate(side, { onError })} />
            : <Text key={side} variant="sm" color={colors.muted} style={{ flex: 1 }} testID={`timeouts-${side}`}>{teamNames[side - 1]}: {t('vb.timeoutsUsed', { n: timeoutsUsed(vb, side), max: lim })}</Text>; })}
      </View>
      {([1, 2] as const).some((s) => timeoutState(vb, s, detailed) === 'WARN') && act ? <Text variant="xs" color={colors.warningText} testID="timeout-warn">{t('vb.timeoutWarn')}</Text> : null}
      {([1, 2] as const).map(court)}
      {act && detailed ? <Button compact variant="secondary" title={t('vb.subTitle')} onPress={() => setSub(true)} testID="open-sub" /> : null}
      {act && detailed ? <SubSheet open={sub} onClose={() => setSub(false)} slots={slots} vb={vb} teamNames={teamNames} teamSize={teamSize} libero={!!liberoEnabled} busy={act.substitute.isPending} onSubmit={(b) => act.substitute.mutate(b, { onSuccess: () => setSub(false), onError })} /> : null}
    </View>
  );
}

/** Substitution or libero swap: side, kind, who goes out, who comes in. The server enforces the rules (D-169); this only offers the legal choices. */
function SubSheet({ open, onClose, slots, vb, teamNames, teamSize, libero, busy, onSubmit }: { open: boolean; onClose: () => void; slots: VbSlot[]; vb?: VbLive; teamNames: [string, string]; teamSize: number; libero: boolean; busy: boolean; onSubmit: (b: ReturnType<typeof subBody>) => void }) {
  const { t } = useTranslation(); const [side, setSide] = useState<1 | 2>(1); const [kind, setKind] = useState<SubKind>('SUB'); const [out, setOut] = useState<VbSlot | undefined>(); const [inn, setInn] = useState<VbSlot | undefined>();
  const outs = outChoices(slots, vb, side, kind); const ins = inChoices(slots, vb, side, kind, out); const left = subsLeft(vb, side, teamSize); const blocked = kind === 'SUB' && left === 0;
  const reset = () => { setOut(undefined); setInn(undefined); };
  return (
    <BottomSheet visible={open} onClose={onClose} title={t('vb.subTitle')} closeLabel={t('common.close')}>
      <SegmentedControl<'1' | '2'> value={`${side}`} onChange={(v) => { setSide(Number(v) as 1 | 2); reset(); }} options={[{ value: '1', label: teamNames[0] }, { value: '2', label: teamNames[1] }]} />
      {libero ? <SegmentedControl<SubKind> value={kind} onChange={(k) => { setKind(k); reset(); }} options={[{ value: 'SUB', label: t('vb.kindSub') }, { value: 'LIBERO', label: t('vb.kindLibero') }]} /> : null}
      <Text variant="xs" color={colors.muted} testID="subs-left">{kind === 'SUB' ? t('vb.subsLeft', { n: left }) : t('vb.liberoFree')}</Text>
      <Text weight={800}>{t('vb.subOut')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} testID="sub-out">{outs.length ? outs.map((s) => <Chip key={s.slotNo} label={s.name} active={out?.slotNo === s.slotNo} onPress={() => { setOut(s); setInn(undefined); }} />) : <Text variant="sm" color={colors.muted}>{t('vb.subNone')}</Text>}</View>
      <Text weight={800}>{t('vb.subIn')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} testID="sub-in">{out && ins.length ? ins.map((s) => <Chip key={s.slotNo} label={s.name} active={inn?.slotNo === s.slotNo} onPress={() => setInn(s)} />) : <Text variant="sm" color={colors.muted}>{out ? t('vb.subNone') : t('vb.subPickOut')}</Text>}</View>
      {blocked ? <Card><Text variant="sm" color={colors.danger}>{t('vb.subLimit')}</Text></Card> : null}
      <Button title={t('vb.subConfirm')} disabled={!out || !inn || blocked} loading={busy} onPress={() => onSubmit(subBody(side, kind, out!.slotNo, inn!.slotNo))} testID="sub-confirm" />
    </BottomSheet>
  );
}
