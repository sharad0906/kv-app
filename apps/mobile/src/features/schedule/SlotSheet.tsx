import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { errorMessage } from '@kv/i18n';
import { ApiError, type Schemas } from '@kv/api-client';
import { BottomSheet, Button, Chip, Field, SegmentedControl, Text, toast, sportIcon } from '@kv/ui';
import { colors } from '@kv/theme';
import { TimeField } from '../../components/TimeField';
import { useCreateSlots, useTimeOff } from '../../api/schedule';
import { errorCode } from '../../lib/api';
import { istToIso, parseDMY, isoDate, toDMY, todayIst } from '../../lib/time';

const DURATIONS = [30, 45, 60, 90] as const;
const Row = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;

/** Pure builders (unit-tested) */
export function buildSlotBody(f: { sportCode?: string; venueId?: string; date: string; time: string; duration: (typeof DURATIONS)[number]; buffer: string; price: string; repeatUntil: string }) {
  const startsAt = istToIso(f.date, f.time); const price = Number(f.price);
  if (!f.sportCode || !f.venueId || !startsAt || f.price === '' || !Number.isFinite(price) || price < 0) return null;
  let repeat: string | undefined;
  if (f.repeatUntil) { const p = parseDMY(f.repeatUntil); if (!p) return null; repeat = isoDate(p); }
  const buffer = f.buffer ? Number(f.buffer) : undefined; if (buffer != null && (buffer < 0 || buffer > 30)) return null;
  return { sportCode: f.sportCode, venueId: f.venueId, startsAt, durationMin: f.duration, ...(buffer != null ? { bufferMin: buffer } : {}), pricePaise: Math.round(price * 100), ...(repeat ? { repeatWeeklyUntil: repeat } : {}) };
}
export function buildTimeOffBody(f: { fromDate: string; fromTime: string; toDate: string; toTime: string; reason: string; venueId?: string }): { ok: true; body: { from: string; to: string; reason: string; venueId?: string } } | { ok: false; error: 'dateInvalid' | 'toBeforeFrom' | 'reason' } {
  const from = istToIso(f.fromDate, f.fromTime); const to = istToIso(f.toDate, f.toTime);
  if (!from || !to) return { ok: false, error: 'dateInvalid' };
  if (new Date(to) <= new Date(from)) return { ok: false, error: 'toBeforeFrom' };
  if (!f.reason.trim()) return { ok: false, error: 'reason' };
  return { ok: true, body: { from, to, reason: f.reason.trim(), ...(f.venueId ? { venueId: f.venueId } : {}) } };
}

/** S16 Slot / block-time sheet (US-SLOT-01) */
export function SlotSheet({ visible, onClose, initialTab = 'slot', date, sports, venues, defaultVenueId }: {
  visible: boolean; onClose: () => void; initialTab?: 'slot' | 'off'; date: string; sports: { code: string; name: string }[]; venues: Schemas['Venue'][]; defaultVenueId?: string;
}) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<'slot' | 'off'>(initialTab);
  const [sport, setSport] = useState<string | undefined>(sports[0]?.code); const [venue, setVenue] = useState<string | undefined>(defaultVenueId ?? venues[0]?.id);
  const [d, setD] = useState(toDMY(date)); const [time, setTime] = useState('18:00'); const [dur, setDur] = useState<(typeof DURATIONS)[number]>(60);
  const [buffer, setBuffer] = useState(''); const [price, setPrice] = useState(''); const [repeat, setRepeat] = useState('');
  const [toD, setToD] = useState(toDMY(date)); const [toTime, setToTime] = useState('19:00'); const [reason, setReason] = useState('');
  const [err, setErr] = useState<string>();
  const slots = useCreateSlots(); const off = useTimeOff();
  useEffect(() => { if (visible) { setTab(initialTab); setD(toDMY(date)); setToD(toDMY(date)); setErr(undefined); setSport((s) => s ?? sports[0]?.code); setVenue((v) => v ?? defaultVenueId ?? venues[0]?.id); } }, [visible, initialTab, date, sports, venues, defaultVenueId]);

  const fail = (e: unknown) => {
    const code = errorCode(e);
    setErr(e instanceof ApiError && (code === 'SLOT_OVERLAP' || code === 'SLOT_UNAVAILABLE') ? `${t('sched.clash')}${e.problem?.errors?.length ? ` (${e.problem.errors.map((x) => x.message ?? x.field).filter(Boolean).join(', ')})` : ''}` : errorMessage(code, t));
  };
  const saveSlot = async () => {
    const body = buildSlotBody({ sportCode: sport, venueId: venue, date: d, time, duration: dur, buffer, price, repeatUntil: repeat });
    if (!body) { setErr(t('batch.invalid')); return; }
    try { const r = await slots.mutateAsync(body); toast(t('sched.slotsCreated', { n: r.length }), 'success'); onClose(); } catch (e) { fail(e); }
  };
  const saveOff = async () => {
    const r = buildTimeOffBody({ fromDate: d, fromTime: time, toDate: toD, toTime, reason, venueId: venue });
    if (!r.ok) { setErr(r.error === 'reason' ? t('batch.invalid') : t(`sched.${r.error}`)); return; }
    try { const x = await off.mutateAsync(r.body); toast(x.cancelledSessionIds?.length ? t('sched.cancelled', { n: x.cancelledSessionIds.length }) : t('sched.saved'), 'success'); onClose(); } catch (e) { fail(e); }
  };
  return (
    <BottomSheet visible={visible} onClose={onClose} closeLabel={t('common.close')} title={tab === 'slot' ? t('sched.sheetSlot') : t('sched.sheetOff')}>
      <SegmentedControl value={tab} onChange={(v) => { setTab(v); setErr(undefined); }} options={[{ value: 'slot', label: t('sched.addSlot') }, { value: 'off', label: t('sched.timeOff') }]} />
      {tab === 'slot' ? (
        <>
          <Row>{sports.map((s) => <Chip key={s.code} icon={sportIcon(s.code)} label={s.name} active={sport === s.code} onPress={() => setSport(s.code)} />)}</Row>
          <Row>{venues.map((v) => <Chip key={v.id} label={v.name} active={venue === v.id} onPress={() => setVenue(v.id)} />)}</Row>
          <Field label={t('sched.date')} value={d} onChangeText={setD} keyboardType="number-pad" maxLength={10} />
          <TimeField label={t('batch.time')} value={time} onChange={setTime} />
          <Row>{DURATIONS.map((m) => <Chip key={m} label={`${m} ${t('batch.min')}`} active={dur === m} onPress={() => setDur(m)} />)}</Row>
          <Field label={t('sched.buffer')} value={buffer} onChangeText={(v) => setBuffer(v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={2} />
          <Field label={t('sched.price')} value={price} onChangeText={(v) => setPrice(v.replace(/\D/g, ''))} keyboardType="number-pad" />
          <Field label={t('sched.repeat')} value={repeat} onChangeText={setRepeat} keyboardType="number-pad" maxLength={10} placeholder="DD/MM/YYYY" />
        </>
      ) : (
        <>
          <Row><Chip label={t('sched.allVenues')} active={!venue} onPress={() => setVenue(undefined)} />{venues.map((v) => <Chip key={v.id} label={v.name} active={venue === v.id} onPress={() => setVenue(v.id)} />)}</Row>
          <Text variant="xs" weight={600} color={colors.muted}>{t('sched.from')}</Text>
          <Field label={t('sched.date')} value={d} onChangeText={setD} keyboardType="number-pad" maxLength={10} />
          <TimeField label={t('batch.time')} value={time} onChange={setTime} />
          <Text variant="xs" weight={600} color={colors.muted}>{t('sched.to')}</Text>
          <Field label={t('sched.date')} value={toD} onChangeText={setToD} keyboardType="number-pad" maxLength={10} />
          <TimeField label={t('batch.time')} value={toTime} onChange={setToTime} />
          <Field label={t('sched.reason')} value={reason} onChangeText={setReason} />
        </>
      )}
      {err ? <Text variant="xs" color={colors.danger} accessibilityRole="alert">{err}</Text> : null}
      <Button title={tab === 'slot' ? t('sched.addSlot') : t('sched.timeOff')} loading={slots.isPending || off.isPending} onPress={tab === 'slot' ? saveSlot : saveOff} />
    </BottomSheet>
  );
}
export { todayIst };
