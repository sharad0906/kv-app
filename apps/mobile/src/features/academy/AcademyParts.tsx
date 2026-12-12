import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { BottomSheet, Button, Card, Field, Skeleton, Text, formatINR, toast } from '@kv/ui';
import type { Schemas } from '@kv/api-client';
import { useAcademyBatches, useAcademyInvites, useAcademyStudents, useAcademyVenues, useAcademyEarnings, useCreateAcademy, useInviteCoach, useMyAcademy, useRemoveCoach, thisMonthIst, validPhone } from '../../api/academy';
import { useMe } from '../../api/hooks';
import { errorCode } from '../../lib/api';
import { sportLabel } from '../../lib/sport';

/** Shared academy data: loads the academy (or a create form when the owner has none yet) */
export function useAcademyView() {
  const me = useMe(); const a = useMyAcademy(); const e = useAcademyEarnings(a.data?.id, thisMonthIst());
  const none = a.isError && ['NOT_FOUND', 'FORBIDDEN'].includes(errorCode(a.error));
  return { me, a, e, none };
}

export function CreateAcademy() {
  const { t } = useTranslation(); const me = useMe(); const create = useCreateAcademy(); const [name, setName] = useState('');
  return (
    <Card style={{ gap: 10 }} testID="academy-create">
      <Text weight={800} size={18}>{t('acad.createTitle')}</Text><Text variant="sm" color={colors.muted}>{t('acad.createBody')}</Text>
      <Field label={t('acad.name')} value={name} onChangeText={setName} />
      <Button title={t('acad.create')} disabled={name.trim().length < 2 || !me.data?.city?.id} loading={create.isPending} onPress={() => create.mutate({ name: name.trim(), cityId: me.data!.city!.id! }, { onError: (e) => toast(errorMessage(errorCode(e), t), 'error') })} />
    </Card>
  );
}

export function InviteCard({ academyId }: { academyId: string }) {
  const { t } = useTranslation(); const inv = useInviteCoach(); const [phone, setPhone] = useState(''); const [err, setErr] = useState<string>();
  const send = () => { if (!validPhone(phone)) { setErr(t('auth.phoneInvalid')); return; } setErr(undefined); inv.mutate({ academyId, phone }, { onSuccess: () => { toast(t('acad.invited'), 'success'); setPhone(''); }, onError: (e) => setErr(errorMessage(errorCode(e), t)) }); };
  return (
    <Card style={{ gap: 10 }} testID="academy-invite">
      <Text weight={800}>{t('acad.invite')}</Text>
      <Field testID="academy-phone" label={t('auth.phoneLabel')} value={phone} onChangeText={(v) => setPhone(v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={10} error={err} />
      <Button title={t('acad.sendInvite')} loading={inv.isPending} onPress={send} />
    </Card>
  );
}

export function EarningsCard({ e, loading }: { e?: { grossPaise?: number; netPaise?: number; commissionPaise?: number; refundsPaise?: number }; loading?: boolean }) {
  const { t } = useTranslation();
  if (loading) return <Skeleton height={96} round={16} />;
  return (
    <Card style={{ gap: 6 }} testID="academy-earnings">
      <Text variant="xs" weight={600} color={colors.muted}>{t('acad.thisMonth')}</Text>
      <Text size={28} weight={800} color={colors.primary}>{formatINR(e?.netPaise ?? 0)}</Text>
      <Text variant="xs" color={colors.muted}>{t('acad.grossLine', { gross: formatINR(e?.grossPaise ?? 0), fee: formatINR((e?.commissionPaise ?? 0)) })}</Text>
    </Card>
  );
}

export function CoachRow({ c, academyId, earn }: { c: Schemas['CoachMini']; academyId: string; earn?: number }) {
  const { t } = useTranslation(); const remove = useRemoveCoach(); const [ask, setAsk] = useState(false);
  return (
    <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Text weight={800} color={colors.primary}>{c.initials}</Text></View>
      <View style={{ flex: 1 }}><Text weight={700}>{c.displayName}</Text>{earn != null ? <Text variant="xs" color={colors.muted}>{t('acad.netThisMonth', { n: formatINR(earn) })}</Text> : null}</View>
      <Button compact variant="secondary" title={t('acad.remove')} onPress={() => setAsk(true)} />
      <BottomSheet visible={ask} onClose={() => setAsk(false)} title={t('acad.removeTitle', { name: c.displayName })} closeLabel={t('common.close')}>
        <Text variant="sm" color={colors.muted}>{t('acad.removeBody')}</Text>
        <Button variant="accent" title={t('acad.removeConfirm')} loading={remove.isPending} onPress={() => remove.mutate({ academyId, coachId: c.id! }, { onSuccess: () => setAsk(false), onError: (e) => toast(errorMessage(errorCode(e), t), 'error') })} />
        <Button variant="secondary" title={t('common.cancel')} onPress={() => setAsk(false)} />
      </BottomSheet>
    </Card>
  );
}

/** The contract types per-coach earnings rows as a bare object; read the documented fields. */
export const coachNet = (e: { coaches?: unknown[] } | undefined, id?: string) => (e?.coaches as { coachId?: string; netPaise?: number }[] | undefined)?.find((x) => x.coachId === id)?.netPaise;

/** Owner lists (CC-10): centres, batches, students, pending invites */
export function AcademyLists({ academyId }: { academyId: string }) {
  const { t } = useTranslation(); const v = useAcademyVenues(academyId); const b = useAcademyBatches(academyId); const st = useAcademyStudents(academyId); const inv = useAcademyInvites(academyId);
  const block = (title: string, n: number, loading: boolean, rows: { k: string; a: string; b?: string }[], testID: string) => (
    <View style={{ gap: 8 }} testID={testID}>
      <Text variant="h2">{title} ({n})</Text>
      {loading ? <Skeleton height={56} round={16} /> : rows.length ? rows.map((r) => (
        <Card key={r.k} style={{ gap: 2 }}><Text weight={700}>{r.a}</Text>{r.b ? <Text variant="sm" color={colors.muted}>{r.b}</Text> : null}</Card>
      )) : <Text color={colors.muted}>{t('acad.none')}</Text>}
    </View>
  );
  return (
    <>
      {block(t('acad.venues'), v.data?.length ?? 0, v.isLoading, (v.data ?? []).map((x) => ({ k: x.id ?? x.name ?? '', a: x.name ?? '', b: x.address })), 'academy-venues')}
      {block(t('acad.batches'), b.data?.items?.length ?? 0, b.isLoading, (b.data?.items ?? []).map((x) => ({ k: x.id ?? '', a: x.title ?? '', b: `${sportLabel(x.sportCode, t)} · ${formatINR(x.feePaise ?? 0)}` })), 'academy-batches')}
      {block(t('acad.students'), st.data?.items?.length ?? 0, st.isLoading, (st.data?.items ?? []).map((x) => ({ k: x.enrolmentId ?? '', a: x.batchTitle ?? '', b: `${x.coachName ?? ''} · ${x.enrolmentStatus ?? ''}` })), 'academy-students')}
      {block(t('acad.pending'), inv.data?.length ?? 0, inv.isLoading, (inv.data ?? []).map((x) => ({ k: x.id ?? '', a: x.phone ?? '', b: x.status })), 'academy-invites')}
    </>
  );
}
