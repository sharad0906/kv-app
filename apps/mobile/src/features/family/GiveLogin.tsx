import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { BottomSheet, Button, Field, Text, toast } from '@kv/ui';
import type { Schemas } from '@kv/api-client';
import { useGiveLogin } from '../../api/teen';
import { errorCode } from '../../lib/api';
import { PHONE_RE } from '../../lib/validation';

type P = Pick<Schemas['Player'], 'id' | 'firstName' | 'displayName' | 'isSelf' | 'age'>;
/** Managed children aged 13-17 can be given their own login (D-203 rule 7). */
export const eligibleForOwnLogin = (p?: Pick<P, 'isSelf' | 'age'>) => !!p && p.isSelf === false && (p.age ?? 0) >= 13 && (p.age ?? 99) < 18;
/** Child profile: "Give {name} their own login". Player keeps id, stats and consents; parent stays linked. */
export function GiveLogin({ player }: { player: P }) {
  const { t } = useTranslation(); const give = useGiveLogin(player.id); const [open, setOpen] = useState(false); const [phone, setPhone] = useState(''); const [err, setErr] = useState<string | undefined>();
  if (!eligibleForOwnLogin(player)) return null;
  const name = player.firstName ?? player.displayName ?? '';
  const submit = async () => {
    if (!PHONE_RE.test(phone)) { setErr(t('auth.phoneInvalid')); return; }
    try { await give.mutateAsync({ phone }); setOpen(false); setPhone(''); toast(t('giveLogin.sent', { name }), 'success'); } catch (e) { setErr(errorMessage(errorCode(e), t)); }
  };
  return (
    <>
      <Button variant="secondary" title={t('giveLogin.cta', { name })} onPress={() => setOpen(true)} testID="give-login" />
      <BottomSheet visible={open} onClose={() => setOpen(false)} title={t('giveLogin.title', { name })} closeLabel={t('common.close')}>
        <Text variant="sm" color={colors.muted}>{t('giveLogin.body', { name })}</Text>
        <Field label={t('giveLogin.phone', { name })} placeholder="9XXXXXXXXX" value={phone} keyboardType="number-pad" maxLength={10} error={err} onChangeText={(v) => { setErr(undefined); setPhone(v.replace(/\D/g, '')); }} />
        <Button title={t('giveLogin.send')} loading={give.isPending} onPress={() => void submit()} />
      </BottomSheet>
    </>
  );
}
