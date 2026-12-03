import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage, initI18n } from '@kv/i18n';
import type { Schemas } from '@kv/api-client';
import { Avatar, BottomSheet, Button, Card, Chip, Pill, SegmentedControl, Text, Toggle, toast } from '@kv/ui';
import { useMe, useLogout } from '../../api/hooks';
import { usePlayers, useGrantConsents } from '../../api/family';
import { useDeleteAccount, useFavourites, useNotifPrefs, usePlayerConsents, useSavePrefs, useUpdateMe } from '../../api/settings';
import { errorCode } from '../../lib/api';
import { consentPayload } from '../discover/child';

const CATS = ['REMINDERS', 'PAYMENTS', 'ATTENDANCE', 'ASSESSMENTS', 'MESSAGES', 'MARKETING'] as const;
const Row = ({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 44 }}><Text style={{ flex: 1 }}>{label}</Text><Toggle label={label} value={value} onChange={onChange} /></View>
);
const H = ({ children }: { children: string }) => <Text variant="h2" style={{ fontSize: 14 }}>{children}</Text>;

function ConsentRow({ p }: { p: Schemas['Player'] }) {
  const { t } = useTranslation(); const q = usePlayerConsents(p.id); const grant = useGrantConsents();
  const on = (k: Schemas['ConsentType']) => !!q.data?.find((c) => c.type === k)?.granted;
  const set = (lb: boolean, media: boolean) => grant.mutate({ playerId: p.id!, consents: consentPayload(lb, media) }, { onSuccess: () => { void q.refetch(); }, onError: (e) => toast(errorMessage(errorCode(e), t), 'error') });
  return (
    <Card style={{ gap: 6 }}>
      <Text weight={700}>{p.displayName}</Text>
      <Row label={t('set.leaderboard')} value={on('LEADERBOARD_PUBLIC')} onChange={(v) => set(v, on('MEDIA_PUBLIC'))} />
      <Row label={t('set.media')} value={on('MEDIA_PUBLIC')} onChange={(v) => set(on('LEADERBOARD_PUBLIC'), v)} />
    </Card>
  );
}

/** S20 settings sections (US-AUTH-03, US-CHILD-02) */
export function Settings() {
  const { t } = useTranslation(); const me = useMe(); const upd = useUpdateMe(); const players = usePlayers(); const favs = useFavourites();
  const prefs = useNotifPrefs(); const savePrefs = useSavePrefs(); const del = useDeleteAccount(); const logout = useLogout(); const [confirm, setConfirm] = useState(false);
  const roles = me.data?.roles ?? []; const lang = (me.data?.language ?? 'en') as 'en' | 'hi'; const kids = (players.data ?? []).filter((x) => !x.isSelf);
  const prefOn = (c: string) => prefs.data?.find((x) => x.category === c)?.enabled ?? true;
  const setPref = (c: (typeof CATS)[number], v: boolean) => savePrefs.mutate(CATS.map((k) => ({ category: k, enabled: k === c ? v : prefOn(k) })), { onError: (e) => toast(errorMessage(errorCode(e), t), 'error') });
  return (
    <View style={{ gap: 12 }}>
      <Button variant="secondary" title={t('chat.title')} onPress={() => router.push('/chat' as never)} />
      {roles.length > 1 ? (<><H>{t('set.role')}</H><View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>{roles.map((r) => <Chip key={r} label={t(`set.roles.${r}`)} active={(me.data?.lastActiveRole ?? roles[0]) === r} onPress={() => upd.mutate({ lastActiveRole: r }, { onSuccess: () => router.replace('/') })} />)}</View></>) : null}
      <H>{t('set.city')}</H>
      <Button variant="secondary" title={`${me.data?.city?.name ?? t('set.cityNone')} · ${t('set.cityChange')}`} onPress={() => router.push({ pathname: '/onboarding/location', params: { mode: 'change' } } as never)} />
      <H>{t('set.language')}</H>
      <SegmentedControl value={lang} onChange={(l) => upd.mutate({ language: l }, { onSuccess: () => { initI18n(l); }, onError: (e) => toast(errorMessage(errorCode(e), t), 'error') })} options={[{ value: 'en', label: 'English' }, { value: 'hi', label: 'हिन्दी' }]} />
      {kids.length ? (<><H>{t('set.family')}</H>{kids.map((k) => <ConsentRow key={k.id} p={k} />)}</>) : null}
      <H>{t('set.saved')}</H>
      {!favs.data?.length ? <Text variant="sm" color={colors.muted}>{t('set.noSaved')}</Text> : favs.data.map((c) => (
        <Pressable key={c.coachId} onPress={() => router.push(`/coaches/${c.coachId}` as never)} accessibilityRole="button" accessibilityLabel={c.displayName} style={{ minHeight: 44, justifyContent: 'center' }}><Text weight={600}>{c.displayName}</Text></Pressable>
      ))}
      <H>{t('set.prefs')}</H>
      {CATS.map((c) => <Row key={c} label={t(`set.cat.${c}`)} value={prefOn(c)} onChange={(v) => setPref(c, v)} />)}
      <Button variant="secondary" title={t('set.delete')} onPress={() => setConfirm(true)} />
      <BottomSheet visible={confirm} onClose={() => setConfirm(false)} title={t('set.deleteTitle')} closeLabel={t('common.close')}>
        <Text variant="sm" color={colors.muted}>{t('set.deleteBody')}</Text>
        <Button variant="accent" title={t('set.deleteConfirm')} loading={del.isPending} onPress={() => del.mutate(undefined, { onSuccess: async () => { setConfirm(false); await logout(); router.replace('/onboarding/role'); }, onError: (e) => toast(errorMessage(errorCode(e), t), 'error') })} />
        <Button variant="secondary" title={t('common.cancel')} onPress={() => setConfirm(false)} />
      </BottomSheet>
    </View>
  );
}

/** Account identity card (name, phone, city, roles, verification) shown at the top of the Profile tab */
export function AccountCard() {
  const { t } = useTranslation(); const me = useMe(); const m = me.data;
  return (
    <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }} testID="account-card">
      <Avatar name={m?.name ?? ''} uri={m?.avatarUrl} size="lg" />
      <View style={{ flex: 1, gap: 3 }}>
        <Text size={18} weight={800} testID="account-name">{m?.name ?? ' '}</Text>
        <Text variant="xs" color={colors.muted}>{[m?.phoneMasked, m?.city?.name].filter(Boolean).join(' · ')}</Text>
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
          {(m?.roles ?? []).map((r) => <Pill key={r} tone="blue" label={t(`set.roles.${r}`)} />)}
          {m?.kycStatus === 'PASSED' ? <Pill tone="green" label={t('set.verified')} /> : null}
        </View>
      </View>
    </Card>
  );
}
