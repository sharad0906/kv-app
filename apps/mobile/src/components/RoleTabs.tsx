import { Redirect, Tabs, router, useSegments } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomNav, type IconName } from '@kv/ui';
import type { Schemas } from '@kv/api-client';
import { useMe } from '../api/hooks';
import { useAuth } from '../store/auth';

export type TabDef = { name: string; label: string; icon: IconName };
export const STUDENT_TABS: TabDef[] = [
  { name: 'home', label: 'nav.home', icon: 'home' }, { name: 'discover', label: 'nav.discover', icon: 'search' }, { name: 'sessions', label: 'nav.sessions', icon: 'calendar' },
  { name: 'play', label: 'nav.play', icon: 'ball' }, { name: 'rankings', label: 'nav.rankings', icon: 'trophy' }, { name: 'profile', label: 'nav.profile', icon: 'user' },
];
export const ACADEMY_TABS: TabDef[] = [
  { name: 'home', label: 'nav.overview', icon: 'dashboard' }, { name: 'coaches', label: 'acad.coaches', icon: 'users' }, { name: 'profile', label: 'nav.profile', icon: 'user' },
];
export const COACH_TABS: TabDef[] = [
  { name: 'dashboard', label: 'nav.dashboard', icon: 'dashboard' }, { name: 'schedule', label: 'nav.schedule', icon: 'calendar' }, { name: 'students', label: 'nav.students', icon: 'users' },
  { name: 'rankings', label: 'nav.rankings', icon: 'trophy' }, { name: 'profile', label: 'nav.profile', icon: 'user' },
];

/** Shared tab shell: renders the design-system BottomNav. `requires` guards the group by role. */
export function RoleTabs({ tabs, requires }: { tabs: TabDef[]; requires?: Schemas['Role'][] }) {
  const { t } = useTranslation(); const insets = useSafeAreaInsets();
  const group = useSegments()[0]; const tokens = useAuth((s) => s.tokens); const me = useMe();
  if (!tokens) return <Redirect href="/onboarding/welcome" />;
  if (requires && (me.isLoading || (me.isFetching && !me.data?.roles?.some((r) => requires.includes(r))))) return null; // wait for fresh roles before guarding
  if (requires && me.data && !me.data.roles?.some((r) => requires.includes(r))) return <Redirect href="/" />;
  return (
    <Tabs screenOptions={{ headerShown: false }}
      tabBar={({ state }) => (
        <BottomNav bottomInset={insets.bottom} active={state.routes[state.index]?.name ?? ''}
          items={tabs.map((x) => ({ key: x.name, label: t(x.label), icon: x.icon }))}
          onSelect={(k) => router.navigate(`/${group}/${k}` as never)} />
      )}>
      {tabs.map((x) => <Tabs.Screen key={x.name} name={x.name} />)}
    </Tabs>
  );
}
