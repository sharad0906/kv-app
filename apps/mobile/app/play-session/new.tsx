import { useState } from 'react';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { errorMessage } from '@kv/i18n';
import { Button, Field, SegmentedControl, Text, toast } from '@kv/ui';
import { colors } from '@kv/theme';
import { useMe, useSports } from '../../src/api/hooks';
import { WhichSport, useWhichSport } from '../../src/features/play/WhichSport';
import { Screen } from '../../src/components/Screen';
import { PlayHeader } from '../../src/features/play/Header';
import { useCreatePlaySession } from '../../src/api/playSessions';
import { errorCode } from '../../src/lib/api';

/** Start a session: name, venue, private or public. Members and matches are added on the session screen. */
export default function NewSession() {
  const { t } = useTranslation(); const me = useMe(); const sports = useSports(me.data?.city?.id); const ws = useWhichSport(sports.data, me.data); const [name, setName] = useState(''); const [venue, setVenue] = useState(''); const [vis, setVis] = useState<'PRIVATE' | 'PUBLIC'>('PRIVATE'); const create = useCreatePlaySession();
  return (
    <Screen footer={<Button flex title={t('ps.create')} disabled={name.trim().length < 2} loading={create.isPending} testID="create-session"
      onPress={() => create.mutate({ name: name.trim(), sportCode: ws.sport as never, visibility: vis, ...(venue.trim() ? { venue: venue.trim() } : {}), startsAt: new Date().toISOString() }, { onSuccess: (s) => router.replace(`/play-session/${s.id}` as never), onError: (e) => toast(errorMessage(errorCode(e), t), 'error') })} />}>
      <PlayHeader title={t('ps.startTitle')} />
      <Text variant="sm" color={colors.muted}>{t('ps.startBody')}</Text>
      <WhichSport sports={ws.sports} value={ws.sport} mine={ws.mine} onChange={ws.setSport} />
      <Field label={t('ps.name')} value={name} onChangeText={setName} maxLength={80} testID="session-name" />
      <Field label={t('ps.venue')} value={venue} onChangeText={setVenue} maxLength={80} />
      <Text weight={800}>{t('ps.visibility')}</Text>
      <SegmentedControl value={vis} onChange={setVis} options={[{ value: 'PRIVATE', label: t('ps.private') }, { value: 'PUBLIC', label: t('ps.public') }]} />
      <Text variant="xs" color={colors.muted}>{t(vis === 'PRIVATE' ? 'ps.privateHint' : 'ps.publicHint')}</Text>
    </Screen>
  );
}
