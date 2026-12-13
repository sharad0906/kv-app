import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Chip, Text, sportIcon } from '@kv/ui';
import { sportLabel } from '../../lib/sport';
import { defaultScoringSport, mineFirst, mySportOrder, scoringSports } from './scoringSports';

/** D-172 "Which sport?" step at the top of every create flow. Renders nothing when only one sport scores. */
export function WhichSport({ sports, value, mine = [], onChange }: { sports: { code: string; name?: string | null }[]; value?: string; mine?: string[]; onChange: (code: string) => void }) {
  const { t } = useTranslation(); if (sports.length < 2) return null;
  return (
    <View style={{ gap: 8 }} testID="which-sport">
      <Text weight={800}>{t('play.whichSport')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {sports.map((s) => <Chip key={s.code} icon={sportIcon(s.code)} label={s.name ?? sportLabel(s.code, t)} active={s.code === value} tag={mine.includes(s.code) ? t('play.yourSport') : undefined} onPress={() => onChange(s.code)} />)}
      </View>
    </View>
  );
}

/** Scoring-enabled sports, the user's own sports in D-173 order, and the selected sport (default = the user's own). */
export function useWhichSport(all: { code: string; name?: string | null; scoringEnabled?: boolean | null }[] | undefined, me: { sportCodes?: string[] | null; playedSports?: { sportCode?: string }[] | null; players?: { enrolledSports?: { sportCode?: string }[] | null }[] | null } | undefined) {
  const [pick, setPick] = useState<string | undefined>(); const sports = scoringSports(all);
  const mine = mySportOrder({ enrolled: [...new Set((me?.players ?? []).flatMap((p) => (p.enrolledSports ?? []).map((e) => e.sportCode as string)))].filter(Boolean), played: (me?.playedSports ?? []).map((s) => s.sportCode as string).filter(Boolean), chosen: (me?.sportCodes ?? []) as string[] });
  const codes = sports.map((s) => s.code); const sport = pick && codes.includes(pick) ? pick : defaultScoringSport(codes, { enrolled: mine }) ?? 'BADMINTON';
  return { sports: mineFirst(codes, mine).map((c) => sports.find((s) => s.code === c)!), mine: mine.filter((c) => codes.includes(c)), sport, setSport: setPick };
}
