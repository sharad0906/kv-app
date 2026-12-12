import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { ApiError, type Schemas } from '@kv/api-client';
import { Button, Card, Chip, ErrorState, Field, Pill, Skeleton, Text, Toggle, formatINR, toast, sportIcon } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { TimeField } from '../../src/components/TimeField';
import { blankBatch, buildBatch, serverErrors, type BatchFormState, type Errors } from '../../src/features/schedule/batchForm';
import { useBatch, useBatchStatus, useSaveBatch } from '../../src/api/schedule';
import { useCoachSelf, useCoachVenues } from '../../src/api/coach';
import { useSports } from '../../src/api/hooks';
import { errorCode } from '../../src/lib/api';
import { parseDMY, isoDate, scheduleLabel, toDMY, todayIst } from '../../src/lib/time';

const LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'ELITE'] as const;
const GENDERS = ['OPEN', 'GIRLS', 'BOYS', 'WOMEN', 'MEN'] as const;
const FEES = ['MONTHLY', 'PER_SESSION', 'PACKAGE'] as const;
const DURS = [45, 60, 90, 120];
const Row = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;
const L = ({ children, err }: { children: string; err?: boolean }) => <Text variant="xs" weight={600} color={err ? colors.danger : colors.muted}>{children}</Text>;

/** S15 Create/edit batch (US-BATCH-01/02) */
export default function BatchScreen() {
  const { t } = useTranslation();
  const { batchId } = useLocalSearchParams<{ batchId: string }>(); const isNew = batchId === 'new';
  const existing = useBatch(batchId); const self = useCoachSelf(); const venues = useCoachVenues(); const sports = useSports();
  const save = useSaveBatch(isNew ? undefined : batchId); const status = useBatchStatus(batchId);
  const [f, setF] = useState<BatchFormState>(blankBatch()); const [errs, setErrs] = useState<Errors>({}); const [loaded, setLoaded] = useState(isNew); const [msg, setMsg] = useState<string>();
  const up = <K extends keyof BatchFormState>(k: K, v: BatchFormState[K]) => setF((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    const b = existing.data; if (!b || loaded) return;
    setF({ sportCode: b.sportCode, venueId: b.venueId, title: b.title, level: b.level, minAge: String(b.minAge), maxAge: String(b.maxAge), gender: b.gender, schedule: b.schedule, capacity: String(b.capacity), feeType: b.feeType,
      fee: String(b.feePaise / 100), pkgSessions: String(b.packageSessions ?? ''), pkgDays: String(b.packageValidDays ?? ''), trialAllowed: !!b.trialAllowed, trialFee: String((b.trialFeePaise ?? 0) / 100), startDate: toDMY(b.startDate), endDate: b.endDate ? toDMY(b.endDate) : '' });
    setLoaded(true);
  }, [existing.data, loaded]);
  useEffect(() => { if (isNew) { setF((x) => ({ ...x, sportCode: x.sportCode ?? self.data?.sports?.[0]?.sportCode, venueId: x.venueId ?? venues.data?.[0]?.id })); } }, [isNew, self.data, venues.data]);

  const minAge = Number(f.minAge); const needsPolice = Number.isFinite(minAge) && f.minAge !== '' && minAge < 18 && !self.data?.policeVerified;
  const submit = async (st: 'DRAFT' | 'ACTIVE') => {
    const r = buildBatch(f, st); setErrs(r.errors); setMsg(undefined);
    if (!r.body) { setMsg(t('batch.invalid')); return; }
    try { await save.mutateAsync(r.body); toast(t('batch.saved'), 'success'); router.replace('/(coach)/schedule'); }
    catch (e) {
      if (e instanceof ApiError) { const fields = (e.problem?.errors ?? []).map((x) => x.field ?? ''); setErrs(serverErrors(fields)); }
      setMsg(errorMessage(errorCode(e), t));
    }
  };
  const setStatus = async (s: 'ACTIVE' | 'PAUSED' | 'CLOSED') => {
    let endDate: string | undefined;
    if (s === 'CLOSED') { const p = parseDMY(f.endDate); if (!p || isoDate(p) < todayIst()) { setErrs({ endDate: true }); setMsg(t('batch.closeNeedsEnd')); return; } endDate = isoDate(p); }
    try { await status.mutateAsync({ status: s, endDate }); toast(t('batch.saved'), 'success'); router.replace('/(coach)/schedule'); } catch (e) { setMsg(errorMessage(errorCode(e), t)); }
  };

  if (!isNew && existing.isLoading) return <Screen><Skeleton height={48} round={12} /><Skeleton height={48} round={12} /><Skeleton height={120} round={16} /></Screen>;
  if (!isNew && existing.isError) return <Screen><ErrorState message={errorMessage(errorCode(existing.error), t)} retryLabel={t('common.retry')} onRetry={() => existing.refetch()} /></Screen>;
  if (venues.data && !venues.data.length) return <Screen><ErrorState message={t('batch.noVenue')} retryLabel={t('venue.titleNew')} onRetry={() => router.push('/venues/new')} /></Screen>;

  const venueName = venues.data?.find((v) => v.id === f.venueId)?.name ?? '';
  const sportName = sports.data?.find((s) => s.code === f.sportCode)?.name ?? f.sportCode ?? '';
  const fee = Number(f.fee) || 0; const cap = Number(f.capacity) || 0;
  const unit = f.feeType === 'MONTHLY' ? t('batch.perMonth') : f.feeType === 'PER_SESSION' ? t('batch.perSession') : t('batch.package');
  const published = existing.data?.status === 'ACTIVE' || existing.data?.status === 'PAUSED';

  return (
    <Screen footer={<>
      <Button variant="secondary" title={t('batch.saveDraft')} disabled={save.isPending} onPress={() => submit('DRAFT')} />
      <Button flex title={t('batch.publish')} disabled={needsPolice} loading={save.isPending} onPress={() => submit('ACTIVE')} />
    </>}>
      <Text variant="h1" style={{ marginTop: 8 }}>{isNew ? t('batch.titleNew') : t('batch.titleEdit')}</Text>
      {!isNew && existing.data ? <Pill tone={existing.data.status === 'ACTIVE' ? 'green' : 'yellow'} label={t(`batch.${existing.data.status}`)} /> : null}
      <L err={errs.sportCode}>{t('batch.sport')}</L>
      <Row>{(self.data?.sports ?? []).map((s) => <Chip key={s.sportCode} icon={sportIcon(s.sportCode)} label={sports.data?.find((x) => x.code === s.sportCode)?.name ?? s.sportCode!} active={f.sportCode === s.sportCode} onPress={() => up('sportCode', s.sportCode)} />)}</Row>
      <L err={errs.venueId}>{t('batch.venue')}</L>
      <Row>{venues.data?.map((v) => <Chip key={v.id} label={v.name} active={f.venueId === v.id} onPress={() => up('venueId', v.id)} />)}</Row>
      <Field label={t('batch.name')} value={f.title} maxLength={40} onChangeText={(v) => up('title', v)} error={errs.title ? t('batch.invalid') : undefined} />
      <L>{t('batch.level')}</L><Row>{LEVELS.map((l) => <Chip key={l} label={t(`batch.${l}`)} active={f.level === l} onPress={() => up('level', l)} />)}</Row>
      <L err={errs.age}>{t('batch.ages')}</L>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Field label={t('batch.minAge')} value={f.minAge} keyboardType="number-pad" maxLength={2} onChangeText={(v) => up('minAge', v.replace(/\D/g, ''))} /></View>
        <View style={{ flex: 1 }}><Field label={t('batch.maxAge')} value={f.maxAge} keyboardType="number-pad" maxLength={2} onChangeText={(v) => up('maxAge', v.replace(/\D/g, ''))} /></View>
      </View>
      {needsPolice ? <Card style={{ backgroundColor: colors.warningSoft, borderColor: colors.warning }}><Text variant="sm" color={colors.warningText} accessibilityRole="alert">{t('batch.under18')}</Text></Card> : null}
      <L>{t('batch.gender')}</L><Row>{GENDERS.map((g) => <Chip key={g} label={t(`batch.${g}`)} active={f.gender === g} onPress={() => up('gender', g)} />)}</Row>

      <L err={errs.schedule}>{t('batch.schedule')}</L>
      {f.schedule.map((s, i) => (
        <Card key={i} style={{ gap: 8 }}>
          <Row>{[1, 2, 3, 4, 5, 6, 7].map((d) => <Chip key={d} label={t(`days.${d}`)} active={s.weekday === d} onPress={() => up('schedule', f.schedule.map((x, j) => (j === i ? { ...x, weekday: d } : x)))} />)}</Row>
          <TimeField label={t('batch.time')} value={s.startTime} onChange={(v) => up('schedule', f.schedule.map((x, j) => (j === i ? { ...x, startTime: v } : x)))} />
          <Row>{DURS.map((m) => <Chip key={m} label={`${m} ${t('batch.min')}`} active={s.durationMin === m} onPress={() => up('schedule', f.schedule.map((x, j) => (j === i ? { ...x, durationMin: m } : x)))} />)}</Row>
          {f.schedule.length > 1 ? <Button compact variant="secondary" title={`${t('common.cancel')} ${i + 1}`} onPress={() => up('schedule', f.schedule.filter((_, j) => j !== i))} /> : null}
        </Card>
      ))}
      {f.schedule.length < 7 ? <Button compact variant="secondary" title={t('batch.addDay')} onPress={() => up('schedule', [...f.schedule, { weekday: (f.schedule.at(-1)?.weekday ?? 0) % 7 + 1, startTime: '18:00', durationMin: 60 }])} /> : null}

      <Field label={t('batch.capacity')} value={f.capacity} keyboardType="number-pad" maxLength={2} onChangeText={(v) => up('capacity', v.replace(/\D/g, ''))} error={errs.capacity ? t('batch.invalid') : undefined} />
      <L>{t('batch.feeType')}</L><Row>{FEES.map((x) => <Chip key={x} label={t(`batch.${x}`)} active={f.feeType === x} onPress={() => up('feeType', x)} />)}</Row>
      <Field label={t('batch.fee')} value={f.fee} keyboardType="number-pad" onChangeText={(v) => up('fee', v.replace(/\D/g, ''))} error={errs.fee ? t('batch.invalid') : undefined} />
      {f.feeType === 'PACKAGE' ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Field label={t('batch.pkgSessions')} value={f.pkgSessions} keyboardType="number-pad" onChangeText={(v) => up('pkgSessions', v.replace(/\D/g, ''))} error={errs.package ? t('batch.invalid') : undefined} /></View>
          <View style={{ flex: 1 }}><Field label={t('batch.pkgDays')} value={f.pkgDays} keyboardType="number-pad" onChangeText={(v) => up('pkgDays', v.replace(/\D/g, ''))} /></View>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}><Text weight={600}>{t('batch.trial')}</Text><Toggle label={t('batch.trial')} value={f.trialAllowed} onChange={(v) => up('trialAllowed', v)} /></View>
      {f.trialAllowed ? <Field label={t('batch.trialFee')} value={f.trialFee} keyboardType="number-pad" onChangeText={(v) => up('trialFee', v.replace(/\D/g, ''))} error={errs.trialFee ? t('batch.invalid') : undefined} /> : null}
      <Field label={t('batch.start')} value={f.startDate} keyboardType="number-pad" maxLength={10} placeholder="DD/MM/YYYY" onChangeText={(v) => up('startDate', v)} error={errs.startDate ? t('sched.dateInvalid') : undefined} />
      <Field label={t('batch.end')} value={f.endDate} keyboardType="number-pad" maxLength={10} placeholder="DD/MM/YYYY" onChangeText={(v) => up('endDate', v)} error={errs.endDate ? t('sched.dateInvalid') : undefined} />

      <L>{t('batch.preview')}</L>
      <Card style={{ gap: 6 }} accessibilityLabel={t('batch.preview')}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text weight={700} size={15} style={{ flexShrink: 1 }}>{f.title || '—'}</Text><Pill tone="orange" label={`${formatINR(fee * 100)}${unit}`} /></View>
        <Text variant="xs" color={colors.muted}>{sportName} · {venueName} · {t(`batch.${f.level}`)} · {f.minAge || '?'}–{f.maxAge || '?'}</Text>
        <Text variant="sm" weight={600}>{scheduleLabel(f.schedule, (n) => t(`days.${n}`))}</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}><Pill tone="green" label={t('batch.seatsLeft', { n: cap })} />{f.trialAllowed ? <Pill tone="blue" label={t('batch.trialOn')} /> : null}</View>
      </Card>

      {!isNew && published ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {existing.data?.status === 'PAUSED' ? <Button flex compact variant="secondary" title={t('batch.resume')} onPress={() => setStatus('ACTIVE')} /> : <Button flex compact variant="secondary" title={t('batch.pause')} onPress={() => setStatus('PAUSED')} />}
          <Button flex compact variant="secondary" title={t('batch.close')} onPress={() => setStatus('CLOSED')} />
        </View>
      ) : null}
      {msg ? <Text variant="xs" color={colors.danger} accessibilityRole="alert">{msg}</Text> : null}
    </Screen>
  );
}
