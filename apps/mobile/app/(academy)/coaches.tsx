import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { Skeleton, Text } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { CoachRow, coachNet, CreateAcademy, InviteCard, useAcademyView } from '../../src/features/academy/AcademyParts';

/** Academy coaches: roster with remove (confirm), invite by phone */
export default function AcademyCoaches() {
  const { t } = useTranslation(); const { a, e, none } = useAcademyView(); const ac = a.data;
  return (
    <Screen onRefresh={() => { void a.refetch(); }} refreshing={a.isRefetching}>
      <Text variant="h1">{t('acad.coaches')}</Text>
      {a.isLoading ? <Skeleton height={120} round={16} /> : none ? <CreateAcademy /> : (
        <>
          {ac?.id ? <InviteCard academyId={ac.id} /> : null}
          {(ac?.coaches ?? []).map((c) => <CoachRow key={c.id} c={c} academyId={ac!.id!} earn={coachNet(e.data, c.id)} />)}
          {ac?.coaches?.length ? null : <Text color={colors.muted}>{t('acad.noCoaches')}</Text>}
        </>
      )}
    </Screen>
  );
}
