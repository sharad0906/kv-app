import { useEffect, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Button, Card, Field, Icon, Text, toast } from '@kv/ui';
import { Screen } from '../src/components/Screen';
import { useCheckin } from '../src/api/attendance';
import { usePlayers } from '../src/api/family';
import { useActivePlayer } from '../src/store/player';
import { parseQr } from '../src/features/attendance/util';
import { errorCode } from '../src/lib/api';

/** Student/parent QR check-in (US-ATT-02): scan the coach's QR, or paste the code when no camera is available */
export default function CheckIn() {
  const { t } = useTranslation(); useLocalSearchParams<{ sessionId?: string }>();
  const players = usePlayers(); const active = useActivePlayer(); const checkin = useCheckin(); const [perm, ask] = useCameraPermissions();
  const [pid, setPid] = useState<string>(); const [code, setCode] = useState(''); const [done, setDone] = useState(false); const [busy, setBusy] = useState(false);
  const list = players.data ?? [];
  useEffect(() => { if (!pid && list.length) setPid(list.find((p) => p.id === active.playerId)?.id ?? list[0].id); }, [list, pid, active.playerId]);
  const submit = (raw: string) => {
    const token = parseQr(raw); if (!token || !pid || busy) { if (!token) toast(t('att.badQr'), 'error'); return; }
    setBusy(true);
    checkin.mutate({ token, playerId: pid }, { onSuccess: () => setDone(true), onError: (e) => { setBusy(false); toast(errorCode(e) === 'QR_EXPIRED' ? t('att.qrExpired') : errorMessage(errorCode(e), t), 'error'); } });
  };
  const back = <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/sessions'))} accessibilityRole="button" accessibilityLabel={t('common.back')} style={{ width: 44, height: 44, justifyContent: 'center' }}><Icon name="back" /></Pressable>;
  if (done) return (
    <Screen footer={<Button flex title={t('common.done')} onPress={() => router.replace('/sessions')} />}>
      <View style={{ alignItems: 'center', gap: 10, paddingTop: 48 }}>
        <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.successSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={36} color={colors.success} /></View>
        <Text variant="h1" testID="checkin-done">{t('att.checkedIn')}</Text>
      </View>
    </Screen>
  );
  const camera = Platform.OS !== 'web' && perm?.granted;
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>{back}<Text variant="h2">{t('sess.checkIn')}</Text></View>
      {list.length > 1 ? <View style={{ gap: 8 }}><Text variant="xs" weight={600} color={colors.muted}>{t('att.forWhom')}</Text>{list.map((p) => <Button key={p.id} variant={p.id === pid ? 'primary' : 'secondary'} title={p.displayName ?? ''} onPress={() => setPid(p.id)} />)}</View> : null}
      {camera ? (
        <View style={{ height: 320, borderRadius: 20, overflow: 'hidden' }}><CameraView style={{ flex: 1 }} barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={(r) => submit(r.data)} /></View>
      ) : Platform.OS !== 'web' ? <Card style={{ gap: 8 }}><Text variant="sm" color={colors.muted}>{t('att.needCamera')}</Text><Button title={t('att.allowCamera')} onPress={() => { void ask(); }} /></Card> : null}
      <Card style={{ gap: 8 }}>
        <Text variant="sm" color={colors.muted}>{t('att.manual')}</Text>
        <Field label={t('att.code')} value={code} onChangeText={setCode} autoCapitalize="none" autoCorrect={false} testID="checkin-code" />
        <Button title={t('sess.checkIn')} loading={busy} disabled={!code.trim()} onPress={() => submit(code)} />
      </Card>
    </Screen>
  );
}
