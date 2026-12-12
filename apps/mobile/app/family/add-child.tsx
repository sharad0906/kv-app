import { useState } from 'react';
import { Linking, Platform, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { BottomSheet, Button, Card, Checkbox, Chip, Field, Icon, Pill, SegmentedControl, Text, toast, sportIcon } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { useAddRole, useMe, useSports } from '../../src/api/hooks';
import { useCreateChild, useGrantConsents, usePlayers, useStartKyc } from '../../src/api/family';
import { API_URL, DEV_TOOLS } from '../../src/lib/config';
import { errorCode } from '../../src/lib/api';
import { maskDob } from '../../src/lib/age';
import { consentPayload, MAX_CHILDREN, validateChild, type ChildErrors, type ChildForm } from '../../src/features/discover/child';

const Bars = ({ n }: { n: number }) => <View style={{ flexDirection: 'row', gap: 6 }}>{[1, 2, 3].map((i) => <View key={i} style={{ flex: 1, height: 4, borderRadius: 9, backgroundColor: i <= n ? colors.primary : colors.border }} />)}</View>;

/** S06 Add child (US-ID-03 · DPDP parental consent) */
export default function AddChild() {
  const { t } = useTranslation(); const qc = useQueryClient();
  const me = useMe(); const players = usePlayers(); const sports = useSports(me.data?.city?.id);
  const addRole = useAddRole(); const kyc = useStartKyc(); const create = useCreateChild(); const grant = useGrantConsents();
  const [ref, setRef] = useState<string | null>(null);
  const passed = me.data?.kycStatus === 'PASSED';
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [f, setF] = useState<ChildForm>({ first: '', last: '', dob: '', sports: [] });
  const [errs, setErrs] = useState<ChildErrors>({}); const [lb, setLb] = useState(true); const [media, setMedia] = useState(false); const [data, setData] = useState(false); const [dataErr, setDataErr] = useState(false);
  const [text, setText] = useState(false); const [added, setAdded] = useState<string>();
  const children = (players.data ?? []).filter((p) => !p.isSelf).length;
  const cur = passed && step === 1 ? 2 : step;
  const err = (k: keyof ChildErrors) => (errs[k] ? t(errs[k] === 'required' ? 'family.req' : errs[k] === 'tooOld' ? 'family.tooOld' : 'family.dobInvalid') : undefined);

  const startKyc = async () => {
    try {
      const r = await kyc.mutateAsync();
      if (r.redirectUrl) { setRef(r.redirectUrl.split('/').pop() ?? null); if (Platform.OS === 'web') window.open(r.redirectUrl, '_blank', 'noopener'); else void Linking.openURL(r.redirectUrl); }
    } catch (e) { toast(errorMessage(errorCode(e), t), 'error'); }
  };
  const devPass = async () => { if (ref) { await fetch(`${API_URL}/_dev/kyc/${ref}/pass`, { method: 'POST' }); await qc.invalidateQueries({ queryKey: ['me'] }); } };

  const submit = async () => {
    const v = validateChild({ ...f, cityId: me.data?.city?.id }); setErrs(v.errors); setDataErr(!data);
    if (!v.body || !data) return;
    try {
      if (!me.data?.roles?.includes('PARENT')) await addRole.mutateAsync({ role: 'PARENT' }); // a student account becomes a parent on first child
      const p = await create.mutateAsync(v.body);
      await grant.mutateAsync({ playerId: p.id!, consents: consentPayload(lb, media) });
      setAdded(p.firstName); setStep(3);
    } catch (e) { toast(errorMessage(errorCode(e), t), 'error'); }
  };
  const busy = create.isPending || grant.isPending;
  const back = <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))} accessibilityRole="button" accessibilityLabel={t('common.back')} style={{ width: 44, height: 44, justifyContent: 'center' }}><Icon name="back" /></Pressable>;
  const head = <><View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>{back}<Text variant="h2">{t('family.title')}</Text></View><Bars n={cur} /><Text variant="xs" weight={600} color={colors.muted}>{t('family.step', { n: cur })} · {t(`family.s${cur}`)}</Text></>;

  if (children >= MAX_CHILDREN && cur !== 3) return <Screen>{head}<Text color={colors.muted}>{t('family.limit')}</Text></Screen>;

  if (cur === 1) return (
    <Screen footer={<Button flex title={t('family.kycStart')} loading={kyc.isPending} onPress={startKyc} />}>
      {head}
      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Icon name="shield" color={colors.primary} /><Text weight={700}>{t('family.s1')}</Text><Pill tone="yellow" label={t(`coach.kycStatus.${me.data?.kycStatus ?? 'NOT_STARTED'}`)} /></View>
        <Text variant="sm" color={colors.muted}>{t('family.kycWhy')}</Text>
        {ref ? <Text variant="sm" weight={600}>{t('family.kycPending')}</Text> : null}
        {ref ? <Button compact variant="secondary" title={t('family.kycCheck')} onPress={() => { void qc.invalidateQueries({ queryKey: ['me'] }); }} /> : null}
        {DEV_TOOLS && ref ? <Button compact variant="secondary" title={t('coach.kyc.devPass')} onPress={devPass} /> : null}
      </Card>
    </Screen>
  );
  if (cur === 3) return (
    <Screen footer={<><Button flex variant="secondary" title={t('common.done')} onPress={() => router.replace('/profile')} /><Button flex title={t('family.bookTrial')} onPress={() => router.replace('/discover')} /></>}>
      <View style={{ alignItems: 'center', gap: 10, paddingTop: 48 }}>
        <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.successSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={36} color={colors.success} /></View>
        <Text variant="h1" testID="child-added">{t('family.done', { name: added })}</Text>
        <Text color={colors.muted} style={{ textAlign: 'center' }}>{t('family.doneBody', { name: added })}</Text>
      </View>
    </Screen>
  );
  const nm = f.first.trim() || t('family.thisChild');
  return (
    <Screen footer={<Button flex title={t('family.give')} loading={busy} onPress={submit} />}>
      {head}
      <Field label={t('family.name')} value={f.first} onChangeText={(v) => setF({ ...f, first: v })} error={err('first')} autoCapitalize="words" />
      <Field label={t('family.last')} value={f.last} onChangeText={(v) => setF({ ...f, last: v })} error={err('last')} autoCapitalize="words" />
      <Field label={t('family.dob')} value={f.dob} onChangeText={(v) => setF({ ...f, dob: maskDob(v) })} error={err('dob')} keyboardType="number-pad" placeholder="DD/MM/YYYY" maxLength={10} />
      <Text variant="xs" weight={600} color={colors.muted}>{t('family.gender')}</Text>
      <SegmentedControl value={f.gender ?? ('' as never)} onChange={(g) => setF({ ...f, gender: g })} options={(['MALE', 'FEMALE', 'OTHER'] as const).map((g) => ({ value: g, label: t(`gender.${g}`) }))} />
      {errs.gender ? <Text variant="xs" color={colors.danger}>{t('family.req')}</Text> : null}
      <Text variant="xs" weight={600} color={colors.muted}>{t('family.sports')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{(sports.data ?? []).map((s) => <Chip key={s.code} icon={sportIcon(s.code)} label={s.name} active={f.sports.includes(s.code)} onPress={() => setF({ ...f, sports: f.sports.includes(s.code) ? f.sports.filter((c) => c !== s.code) : [...f.sports, s.code] })} />)}</View>
      {errs.sports ? <Text variant="xs" color={colors.danger}>{t('family.pickSport')}</Text> : null}
      <Card style={{ gap: 12, borderColor: '#BFD0FA' }}>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Icon name="shield" color={colors.primary} /><Text weight={700}>{t('family.consentTitle')}</Text></View>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}><Checkbox checked={data} onChange={(v) => { setData(v); setDataErr(false); }} label={t('family.c1', { name: nm })} /><Text variant="xs" style={{ flex: 1, lineHeight: 18 }}>{t('family.c1', { name: nm })}</Text></View>
        {dataErr ? <Text variant="xs" color={colors.danger}>{t('family.needData')}</Text> : null}
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}><Checkbox checked={lb} onChange={setLb} label={t('family.c2', { name: nm })} /><Text variant="xs" style={{ flex: 1, lineHeight: 18 }}>{t('family.c2', { name: nm })}</Text></View>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}><Checkbox checked={media} onChange={setMedia} label={t('family.c3')} /><Text variant="xs" style={{ flex: 1, lineHeight: 18 }}>{t('family.c3')}</Text></View>
        <Pressable onPress={() => setText(true)} accessibilityRole="link" style={{ minHeight: 44, justifyContent: 'center' }}><Text variant="sm" weight={600} color={colors.primary}>{t('family.viewText')}</Text></Pressable>
      </Card>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: colors.successSoft, borderRadius: 12, padding: 12 }}><Icon name="lock" size={16} color={colors.success} /><Text variant="xs" weight={600} color="#166534" style={{ flex: 1 }}>{t('family.kycPassed')}</Text></View>
      <BottomSheet visible={text} onClose={() => setText(false)} title={t('family.consentTitle')} closeLabel={t('common.close')}><Text variant="sm">{t('family.consentText')}</Text></BottomSheet>
    </Screen>
  );
}
