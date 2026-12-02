import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Button, ErrorState, Icon, Skeleton, Text } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { useSessionQr } from '../../src/api/attendance';
import { qrPayload } from '../../src/features/attendance/util';
import { errorCode } from '../../src/lib/api';

/** Coach "Show QR" (US-ATT-02): rotating token (BR-45), live checked-in count */
export default function ShowQr() {
  const { t } = useTranslation(); const { sessionId } = useLocalSearchParams<{ sessionId: string }>(); const q = useSessionQr(sessionId); const d = q.data;
  const back = <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/dashboard'))} accessibilityRole="button" accessibilityLabel={t('common.back')} style={{ width: 44, height: 44, justifyContent: 'center' }}><Icon name="back" /></Pressable>;
  return (
    <Screen footer={<Button flex variant="secondary" title={t('dash.markAttendance')} onPress={() => router.replace(`/attendance/${sessionId}`)} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>{back}<Text variant="h2">{t('dash.qr')}</Text></View>
      {q.isLoading ? <Skeleton height={280} round={16} /> : q.isError ? <ErrorState message={errorCode(q.error) === 'QR_NOT_AVAILABLE' ? t('att.qrWindow') : errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} /> : (
        <View style={{ alignItems: 'center', gap: 16, paddingTop: 16 }}>
          <View style={{ backgroundColor: '#fff', padding: 20, borderRadius: 20, borderWidth: 1, borderColor: colors.border }} accessibilityLabel={t('dash.qr')}><QRCode value={qrPayload(d!.token!)} size={240} /></View>
          <Text size={22} weight={800} testID="qr-count">{t('dash.checkedIn', { n: d?.checkedIn ?? 0, total: d?.expected ?? 0 })}</Text>
          <Text variant="sm" color={colors.muted} style={{ textAlign: 'center' }}>{t('att.qrHint')}</Text>
        </View>
      )}
    </Screen>
  );
}
