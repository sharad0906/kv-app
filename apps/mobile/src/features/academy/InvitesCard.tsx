import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Button, Card, Text, toast } from '@kv/ui';
import { useCoachInvites, useRespondInvite } from '../../api/academy';
import { errorCode } from '../../lib/api';

/** Coach side: pending academy invites addressed to my phone, accept or decline */
export function InvitesCard() {
  const { t } = useTranslation(); const q = useCoachInvites(); const respond = useRespondInvite(); const items = (q.data ?? []).filter((i) => !i.status || i.status === 'PENDING');
  if (!items.length) return null;
  return (
    <View testID="academy-invites">
      {items.map((i) => (
        <Card key={i.id} style={{ gap: 8, backgroundColor: colors.primarySoft }}>
          <Text weight={800}>{t('acad.inviteFrom', { name: (i.academy as { name?: string } | undefined)?.name ?? t('acad.anAcademy') })}</Text>
          <Text variant="sm" color={colors.muted}>{t('acad.inviteBody')}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button compact title={t('acad.accept')} loading={respond.isPending} onPress={() => respond.mutate({ id: i.id!, accept: true }, { onSuccess: () => toast(t('acad.joined'), 'success'), onError: (e) => toast(errorMessage(errorCode(e), t), 'error') })} />
            <Button compact variant="secondary" title={t('acad.decline')} onPress={() => respond.mutate({ id: i.id!, accept: false })} />
          </View>
        </Card>
      ))}
    </View>
  );
}
