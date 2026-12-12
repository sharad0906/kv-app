import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Avatar, Card, ErrorState, GradientBox, LogoMark, Skeleton, StatTile, Text, formatINR } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { CreateAcademy, coachNet, AcademyLists, EarningsCard, InviteCard, useAcademyView } from '../../src/features/academy/AcademyParts';
import { errorCode } from '../../src/lib/api';

/** Academy owner home (US-ACAD-01): hero, coaches, earnings, invite */
export default function AcademyHome() {
  const { t } = useTranslation(); const { me, a, e, none } = useAcademyView(); const ac = a.data;
  return (
    <Screen onRefresh={() => { void a.refetch(); void e.refetch(); }} refreshing={a.isRefetching}>
      <GradientBox style={{ padding: 14, gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><LogoMark size={32} /><Text weight={800} color="#fff">Whistle-Up</Text></View>
          <Avatar name={me.data?.name ?? ''} uri={me.data?.avatarUrl} />
        </View>
        <Text size={24} weight={800} color="#fff" testID="academy-name">{ac?.name ?? t('acad.title')}</Text>
        <Text variant="sm" color="#DCE6F8">{[me.data?.name, ac?.city?.name].filter(Boolean).join(' · ')}</Text>
      </GradientBox>
      {a.isLoading ? <><Skeleton height={96} round={16} /><Skeleton height={120} round={16} /></> : none ? <CreateAcademy /> : a.isError ? <ErrorState message={errorMessage(errorCode(a.error), t)} retryLabel={t('common.retry')} onRetry={() => { void a.refetch(); }} /> : (
        <>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><StatTile label={t('acad.coaches')} value={String(ac?.coaches?.length ?? 0)} /></View>
            <View style={{ flex: 1 }}><StatTile label={t('acad.gross')} value={formatINR(e.data?.grossPaise ?? 0)} sub={t('acad.thisMonth')} /></View>
          </View>
          <EarningsCard e={e.data} loading={e.isLoading} />
          <Text variant="h2">{t('acad.coaches')}</Text>
          {(ac?.coaches ?? []).map((c) => (
            <Card key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Avatar name={c.displayName ?? ''} uri={c.photoUrl} /><Text weight={700} style={{ flex: 1 }}>{c.displayName}</Text>
              <Text weight={800} color={colors.primary}>{formatINR(coachNet(e.data, c.id) ?? 0)}</Text>
            </Card>
          ))}
          {ac?.coaches?.length ? null : <Text color={colors.muted}>{t('acad.noCoaches')}</Text>}
          {ac?.id ? <InviteCard academyId={ac.id} /> : null}
          {ac?.id ? <AcademyLists academyId={ac.id} /> : null}
          <Card onPress={() => router.push('/(academy)/coaches' as never)} accessibilityLabel={t('acad.manage')} style={{ alignItems: 'center' }}><Text weight={700} color={colors.primary}>{t('acad.manage')}</Text></Card>
        </>
      )}
    </Screen>
  );
}
