import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { BottomSheet, Button, Card, EmptyState, Field, SegmentedControl, Skeleton, Text } from '@kv/ui';
import { useTeams } from '../../api/teams';
import { teamLine, type Team } from './teams';

/** Pick a saved team: mine, or search another organiser's team by name (D-178). Same sheet pattern as the player picker. */
export function TeamPicker({ visible, onClose, onPick }: { visible: boolean; onClose: () => void; onPick: (t: Team) => void }) {
  const { t } = useTranslation(); const [tab, setTab] = useState<'MINE' | 'SEARCH'>('MINE'); const [q, setQ] = useState(''); const res = useTeams(q, tab === 'MINE');
  const items = res.data ?? [];
  return (
    <BottomSheet visible={visible} onClose={onClose} title={t('vb.pickTeam')} closeLabel={t('common.close')}>
      <SegmentedControl<'MINE' | 'SEARCH'> value={tab} onChange={setTab} options={[{ value: 'MINE', label: t('vb.myTeams') }, { value: 'SEARCH', label: t('vb.findTeam') }]} />
      {tab === 'SEARCH' ? <Field label={t('vb.teamSearch')} value={q} onChangeText={setQ} autoCapitalize="none" testID="team-search" /> : null}
      {res.isLoading && (tab === 'MINE' || q.trim().length >= 2) ? <Skeleton height={56} round={12} /> : res.isError ? <Text variant="sm" color={colors.muted}>{t('vb.teamsUnavailable')}</Text>
        : !items.length ? <EmptyState icon="ball" title={t(tab === 'MINE' ? 'vb.noTeams' : 'vb.noTeamResults')} body={tab === 'MINE' ? t('vb.noTeamsBody') : undefined} /> : (
        <View style={{ gap: 8 }}>{items.map((x) => (
          <Card key={x.id} onPress={() => { onPick(x); onClose(); }} accessibilityLabel={x.name} testID="team-result" style={{ gap: 2 }}>
            <Text weight={700}>{x.name}{x.isMine ? '' : x.ownerName ? ` · ${x.ownerName}` : ''}</Text>
            <Text variant="sm" color={colors.muted} numberOfLines={2}>{t('vb.aSide', { n: x.members.filter((m) => m.role === 'STARTER').length })} · {teamLine(x)}</Text>
          </Card>))}</View>)}
      <Button variant="secondary" compact title={t('vb.manageTeams')} onPress={() => { onClose(); void import('expo-router').then((r) => r.router.push('/teams' as never)); }} />
    </BottomSheet>
  );
}
