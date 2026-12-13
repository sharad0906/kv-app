import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { errorMessage } from '@kv/i18n';
import { colors } from '@kv/theme';
import { Button, ErrorState, Field, Skeleton, Text, toast } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { PlayHeader } from '../../src/features/play/Header';
import { RosterEditor } from '../../src/features/volleyball/RosterEditor';
import { membersToTeamBody, validateTeam, teamToMembers } from '../../src/features/volleyball/teams';
import { useTeam, useTeamActions } from '../../src/api/teams';
import { useActivePlayer } from '../../src/store/player';
import { errorCode } from '../../src/lib/api';
import type { Member } from '../../src/features/volleyball/setup';

/** VB-FE-05: create or edit a team: name + players (search, phone, QR, recent, guests) with roles starter / bench / libero. */
export default function TeamEditor() {
  const { t } = useTranslation(); const { id } = useLocalSearchParams<{ id: string }>(); const isNew = id === 'new'; const q = useTeam(isNew ? undefined : id); const act = useTeamActions(id);
  const { playerId } = useActivePlayer(); const [name, setName] = useState(''); const [ms, setMs] = useState<Member[]>([]); const [err, setErr] = useState<string | null>(null); const [loaded, setLoaded] = useState(isNew);
  useEffect(() => { if (q.data && !loaded) { setName(q.data.name); setMs(teamToMembers(q.data, 1)); setLoaded(true); } }, [q.data, loaded]);
  const submit = () => {
    const bad = validateTeam(name, ms); if (bad) { setErr(t(`vb.teamErr_${bad}`)); return; } setErr(null);
    act.save.mutate(membersToTeamBody(name, 'VOLLEYBALL', ms), { onSuccess: () => { toast(t('vb.teamSaved'), 'success'); router.back(); }, onError: (e) => toast(errorMessage(errorCode(e), t), 'error') });
  };
  if (!isNew && q.isLoading) return <Screen><PlayHeader title={t('vb.editTeam')} /><Skeleton height={160} round={16} /></Screen>;
  if (!isNew && q.isError) return <Screen><PlayHeader title={t('vb.editTeam')} /><ErrorState message={t('vb.teamsUnavailable')} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} /></Screen>;
  return (
    <Screen footer={<Button flex title={t('vb.saveTeam')} loading={act.save.isPending} onPress={submit} testID="save-team" />}>
      <PlayHeader title={t(isNew ? 'vb.createTeam' : 'vb.editTeam')} />
      <Field label={t('vb.teamName')} value={name} onChangeText={setName} maxLength={40} testID="team-name" />
      <Text weight={800}>{t('vb.teamPlayers')}</Text>
      <RosterEditor side={1} ms={ms} onChange={setMs} libero sportCode="VOLLEYBALL" exclude={playerId ? [] : []} />
      <Text variant="xs" color={colors.muted}>{t('vb.teamRule')}</Text>
      {err ? <Text variant="sm" color={colors.danger} accessibilityRole="alert">{err}</Text> : null}
      {!isNew ? <Button variant="secondary" title={t('vb.deleteTeam')} loading={act.remove.isPending} onPress={() => act.remove.mutate(undefined, { onSuccess: () => router.back(), onError: (e) => toast(errorMessage(errorCode(e), t), 'error') })} testID="delete-team" /> : null}
    </Screen>
  );
}
