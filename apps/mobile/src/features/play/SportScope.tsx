import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Chip, sportIcon } from '@kv/ui';
import { sportLabel } from '../../lib/sport';

/** Scoring, sessions and tournaments are badminton-only for now: badminton is selected, other sports show a disabled "Coming soon" chip. */
export function SportScope({ sports, onPick }: { sports: { code: string; name?: string | null }[]; onPick?: (code: string) => void }) {
  const { t } = useTranslation(); const bad = sports.find((s) => s.code === 'BADMINTON') ?? { code: 'BADMINTON', name: undefined }; const list = [bad, ...sports.filter((s) => s.code !== 'BADMINTON')];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} testID="sport-scope">
      {list.map((s) => s.code === 'BADMINTON'
        ? <Chip key={s.code} icon={sportIcon(s.code)} label={s.name ?? sportLabel(s.code, t)} active onPress={() => onPick?.(s.code)} />
        : <Chip key={s.code} icon={sportIcon(s.code)} label={s.name ?? sportLabel(s.code, t)} disabled tag={t('play.comingSoon')} />)}
    </View>
  );
}
