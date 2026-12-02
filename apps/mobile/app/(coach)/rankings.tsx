import { RankingsScreen } from '../../src/features/rankings/RankingsScreen';
import { useCoachSelf } from '../../src/api/coach';

/** Coaches default to their own sport so their row is on the board */
export default function CoachRankings() {
  const self = useCoachSelf();
  return <RankingsScreen mine={self.data?.sports?.map((s) => s.sportCode!).filter(Boolean)} />;
}
