import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { BottomSheet, Button, Card, Chip, Field, Icon, Text, toast } from '@kv/ui';
import { PlayerPicker } from '../play/PlayParts';
import { PLAY_POSITIONS, POS_SHORT } from './scoring';
import { MAX_BENCH, onSide, type Member, type Role } from './setup';

type Target = { role: Role } | null;
/** Roster of one side or one saved team: starters, bench, libero. Players come from the same picker as badminton (search, phone, QR, recent) plus guests (name only). */
export function RosterEditor({ side, ms, onChange, need, maxStarters = 9, libero, sportCode, exclude = [], needsAccount, playersOnly, lead }: {
  side: 1 | 2; ms: Member[]; onChange: (next: Member[]) => void; need?: number; maxStarters?: number; libero: boolean; sportCode: string; exclude?: string[]; needsAccount?: boolean; playersOnly?: boolean; lead?: ReactNode }) {
  const { t } = useTranslation(); const [target, setTarget] = useState<Target>(null); const [guestFor, setGuestFor] = useState<Target>(null); const [guest, setGuest] = useState(''); const [posFor, setPosFor] = useState<Member | null>(null);
  const mine = ms.filter((m) => m.sideNo === side); const starters = onSide(ms, side, 'STARTER'); const bench = onSide(ms, side, 'BENCH'); const lib = onSide(ms, side, 'LIBERO')[0];
  const open = need === undefined ? starters.length < maxStarters : need > 0; const startersDone = need === undefined ? true : need === 0;
  const add = (m: Member) => onChange([...ms, m]); const remove = (m: Member) => onChange(ms.filter((y) => y !== m));
  const row = (m: Member, i: number) => <Card key={`${m.role}-${i}-${m.playerId ?? m.guestName ?? m.invitePhone}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Icon name="badge" color={colors.success} /><Text weight={700} style={{ flex: 1 }}>{m.label}{m.guestName ? ` · ${t('vb.guest')}` : ''}{m.role !== 'STARTER' ? ` · ${t(`vb.role_${m.role}`)}` : ''}</Text><Pressable onPress={() => setPosFor(m)} accessibilityRole="button" accessibilityLabel={t('vb.position')} testID="set-position" style={{ minHeight: 32, borderRadius: 10, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 8, justifyContent: 'center' }}><Text variant="xs" weight={800} color={m.position ? colors.primary : colors.muted}>{m.position ? POS_SHORT[m.position] : t('vb.position')}</Text></Pressable><Pressable onPress={() => remove(m)} accessibilityRole="button" accessibilityLabel={`${m.label} ${t('vb.remove')}`} testID="remove-member" style={{ minHeight: 32, justifyContent: 'center' }}><Text variant="sm" weight={700} color={colors.primary}>{t('vb.remove')}</Text></Pressable></Card>;
  const addRow = (role: Role, label: string, id: string) => (
    <View key={id} style={{ flexDirection: 'row', gap: 8 }}>
      <Button flex compact variant="secondary" title={label} onPress={() => setTarget({ role })} testID={`add-${id}`} />
      <Button compact variant="secondary" title={t('vb.addGuest')} onPress={() => { setGuest(''); setGuestFor({ role }); }} testID={`guest-${id}`} />
    </View>);
  return (
    <View style={{ gap: 8 }}>
      {lead}{starters.map(row)}
      {open ? addRow('STARTER', need === undefined ? t('vb.addPlayer') : t('vb.addStarter', { n: need }), `starter-${side}`) : null}
      {bench.map(row)}
      {bench.length < MAX_BENCH && startersDone ? addRow('BENCH', t('vb.addBench', { n: bench.length, max: MAX_BENCH }), `bench-${side}`) : null}
      {libero ? (lib ? row(lib, 0) : startersDone ? addRow('LIBERO', t('vb.addLibero'), `libero-${side}`) : null) : null}
      <PlayerPicker visible={!!target} onClose={() => setTarget(null)} sideNo={side} sportCode={sportCode} exclude={[...exclude, ...(ms.map((m) => m.playerId).filter(Boolean) as string[])]}
        onPick={(p) => { if (playersOnly && !p.playerId) { toast(t('vb.teamNoInvite'), 'error'); return; } if (needsAccount && !p.userId) { toast(t('play.needsAccount'), 'error'); return; } if (target) add({ sideNo: side, role: target.role, label: p.label, playerId: p.playerId, userId: p.userId, invitePhone: p.invitePhone, inviteName: p.inviteName }); }} />
      <BottomSheet visible={!!guestFor} onClose={() => setGuestFor(null)} title={t('vb.addGuest')} closeLabel={t('common.close')}>
        <Field label={t('vb.guestName')} value={guest} onChangeText={setGuest} maxLength={40} testID="guest-name" />
        <Text variant="sm" color={colors.muted}>{t('vb.guestHint')}</Text>
        <Button title={t('vb.addGuest')} disabled={guest.trim().length < 2} onPress={() => { if (guestFor) add({ sideNo: side, role: guestFor.role, label: guest.trim(), guestName: guest.trim() }); setGuestFor(null); }} testID="guest-add" />
      </BottomSheet>
      <BottomSheet visible={!!posFor} onClose={() => setPosFor(null)} title={t('vb.position')} closeLabel={t('common.close')}>
        <Text variant="sm" color={colors.muted}>{t('vb.positionHint')}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} testID="positions">
          {PLAY_POSITIONS.map((p) => <Chip key={p} label={t(`vb.pos_${p}`)} active={posFor?.position === p} onPress={() => { const next = posFor?.position === p ? undefined : p; if (posFor) onChange(ms.map((x) => (x === posFor ? { ...x, position: next } : x))); setPosFor(null); }} />)}
        </View>
      </BottomSheet>
      {mine.length === 0 && need === undefined ? <Text variant="xs" color={colors.muted}>{t('vb.teamEmpty')}</Text> : null}
    </View>
  );
}
