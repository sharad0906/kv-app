import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { PlayHeader } from '../../src/features/play/Header';

/** Tournaments arrive with P2-B (list, join, bracket); until then a friendly pointer to Start a match. */
export default function Tournaments() {
  const { t } = useTranslation();
  return (
    <Screen>
      <PlayHeader title={t('play.tournaments')} />
      <EmptyState icon="trophy" title={t('play.tournaments')} body={t('play.tournamentsSoon')} actionLabel={t('play.startMatch')} onAction={() => router.push('/match/new')} />
    </Screen>
  );
}
