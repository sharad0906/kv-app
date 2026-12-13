import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { BottomSheet, Button, Chip, Text } from '@kv/ui';
import { POS_SHORT, VB_ACTIONS, QUALITIES, actionBody, chainCredit, chainLabel, pickable, type PlayPos, type Quality, type TouchType, type VbLive, type VbSlot } from './scoring';

type Props = { slots: VbSlot[]; vb?: VbLive; teamNames: [string, string]; busy: boolean; onRally: (body: Record<string, unknown>, done: () => void) => void; onTouch: (type: TouchType, slotNo: number) => void };
type Step = { kind: 'ACTION'; a: (typeof VB_ACTIONS)[number] } | { kind: 'TOUCH'; type: TouchType } | { kind: 'KILL'; actor: VbSlot; assist?: number; dig?: number } | null;

/** Detailed pad (VB-FE-11/15): action buttons, then the player picker; DIG and SET chain buttons build "X digs -> Y sets" before the point-ending action. */
export function VbDetailed({ slots, vb, teamNames, busy, onRally, onTouch }: Props) {
  const { t } = useTranslation(); const [step, setStep] = useState<Step>(null); const [quality, setQuality] = useState<Quality | undefined>();
  const close = () => setStep(null); const rally = (body: Record<string, unknown>) => onRally(body, () => { close(); setQuality(undefined); });
  const pick = (s: VbSlot) => {
    if (!step) return;
    if (step.kind === 'TOUCH') { onTouch(step.type, s.slotNo); close(); return; }
    if (step.kind === 'ACTION') {
      if (step.a.code === 'KILL') { setStep({ kind: 'KILL', actor: s, ...chainCredit(vb?.touches, slots, s.sideNo) }); return; }
      rally(actionBody(step.a, s, { quality }));
    }
  };
  const tap = (a: (typeof VB_ACTIONS)[number]) => {
    const server = a.server ? slots.find((s) => s.slotNo === vb?.servingSlotNo) : undefined;
    if (server) rally(actionBody(a, server, { quality })); else setStep({ kind: 'ACTION', a });
  };
  const chain = chainLabel(vb?.touches, slots, (ty) => t(`vb.touch_${ty}`, { defaultValue: ty.toLowerCase() }));
  const prefer: PlayPos | undefined = step?.kind === 'TOUCH' && step.type === 'SET' ? 'SETTER' : undefined;
  const who = (side: 1 | 2) => pickable(slots, vb, side, prefer);
  return (
    <View style={{ gap: 10 }} testID="vb-detailed">
      <View style={{ borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 10, minHeight: 44, justifyContent: 'center' }} testID="chain"><Text variant="sm" weight={700} color={chain ? colors.ink : colors.muted}>{chain || t('vb.chainEmpty')}</Text></View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(['DIG', 'SET'] as const).map((ty) => <Button key={ty} flex variant="secondary" disabled={busy} title={t(`vb.btn_${ty}`)} onPress={() => setStep({ kind: 'TOUCH', type: ty })} testID={`touch-${ty}`} />)}
      </View>
      <Text variant="xs" weight={700} color={colors.muted}>{t('vb.reception')}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }} testID="quality">{QUALITIES.map((q) => <Chip key={q} label={t(`vb.q_${q}`)} active={quality === q} onPress={() => setQuality(quality === q ? undefined : q)} />)}</View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {VB_ACTIONS.map((a) => (
          <Pressable key={a.code} onPress={() => tap(a)} disabled={busy} accessibilityRole="button" testID={`vb-${a.code}`}
            style={{ width: '48%', minHeight: 56, borderRadius: 14, backgroundColor: a.wins ? colors.success : colors.primarySoft, alignItems: 'center', justifyContent: 'center', opacity: busy ? 0.5 : 1, paddingHorizontal: 6 }}>
            <Text weight={800} color={a.wins ? '#fff' : colors.primary} style={{ textAlign: 'center' }}>{t(`vb.act_${a.code}`)}</Text>
          </Pressable>))}
      </View>
      <BottomSheet visible={!!step && step.kind !== 'KILL'} onClose={close} title={step?.kind === 'TOUCH' ? t(`vb.btn_${step.type}`) : step?.kind === 'ACTION' ? t(`vb.act_${step.a.code}`) : ''} closeLabel={t('common.close')}>
        <Text variant="sm" color={colors.muted}>{t('vb.pickPlayer')}</Text>
        {([1, 2] as const).map((side) => (
          <View key={side} style={{ gap: 6 }}>
            <Text variant="xs" weight={800} color={colors.muted}>{teamNames[side - 1]}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{who(side).map((s) => <Chip key={s.slotNo} label={s.position && POS_SHORT[s.position] ? `${s.name} · ${POS_SHORT[s.position]}` : s.name} onPress={() => pick(s)} />)}</View>
          </View>))}
      </BottomSheet>
      <BottomSheet visible={step?.kind === 'KILL'} onClose={close} title={t('vb.act_KILL')} closeLabel={t('common.close')}>
        {step?.kind === 'KILL' ? (<>
          <Text weight={700}>{step.actor.name}</Text>
          {(['assist', 'dig'] as const).map((k) => (
            <View key={k} style={{ gap: 6 }}>
              <Text variant="xs" weight={800} color={colors.muted}>{t(k === 'assist' ? 'vb.assistBy' : 'vb.digBy')}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {pickable(slots, vb, step.actor.sideNo, k === 'assist' ? 'SETTER' : undefined).filter((s) => s.slotNo !== step.actor.slotNo).map((s) => <Chip key={s.slotNo} label={s.name} active={step[k] === s.slotNo} onPress={() => setStep({ ...step, [k]: step[k] === s.slotNo ? undefined : s.slotNo })} />)}
              </View>
            </View>))}
          <Button title={t('vb.record')} loading={busy} onPress={() => rally(actionBody(VB_ACTIONS[2], step.actor, { assist: step.assist, dig: step.dig, quality }))} testID="vb-record" />
        </>) : null}
      </BottomSheet>
    </View>
  );
}
