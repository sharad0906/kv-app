import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { Button, Skeleton, Text } from '@kv/ui';
import { GiveLogin } from '../../src/features/family/GiveLogin';
import { useIsTeen } from '../../src/api/teen';
import { Screen } from '../../src/components/Screen';
import { PlayerSwitcher } from '../../src/components/PlayerSwitcher';
import { PlayerProfile } from '../../src/features/player/PlayerProfile';
import { usePlayers } from '../../src/api/family';
import { useActivePlayer } from '../../src/store/player';
import { AccountCard, Settings } from '../../src/features/settings/Settings';
import { useLogout, useMe } from '../../src/api/hooks';
import { mySports, ownFirst, personasOf, playedCodes } from '../../src/features/persona/persona';

/** Profile tab = S07 for the active player; settings (S20) arrive with FE-40 */
export default function Profile() {
  const { t } = useTranslation(); const logout = useLogout(); const teen = useIsTeen(); const players = usePlayers(); const me = useMe(); const { playerId } = useActivePlayer();
  const p = players.data?.find((x) => x.id === playerId) ?? players.data?.find((x) => x.isSelf) ?? players.data?.[0];
  return (
    <Screen onRefresh={() => { void players.refetch(); }} refreshing={players.isRefetching}>
      <Text variant="h1">{t('nav.profile')}</Text>
      <PlayerSwitcher />
      {players.isLoading ? <Skeleton height={120} round={16} /> : p ? <PlayerProfile key={p.id} player={p} own={p.isSelf !== false ? { ...personasOf(me.data), played: ownFirst(playedCodes(me.data), mySports(me.data)), mine: mySports(me.data) } : undefined} /> : null}
      {p ? <GiveLogin player={p} /> : null}
      <AccountCard />
      <Settings />
      <View style={{ gap: 10 }}>
        <Button variant="secondary" title={t('family.add')} onPress={() => router.push('/family/add-child')} />
        {teen ? null : <Button variant="secondary" title={t('sel.applyTitle')} onPress={() => router.push('/selector/apply')} testID="become-selector" />}
        <Button variant="secondary" title={t('auth.signOut')} onPress={async () => { await logout(); router.replace('/onboarding/welcome'); }} />
      </View>
    </Screen>
  );
}
