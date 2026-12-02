import { useEffect, useState } from 'react';
import { Slot } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { I18nextProvider } from 'react-i18next';
import { ToastHost } from '@kv/ui';
import { fontMap } from '../src/lib/fonts';
import { setupI18n } from '../src/lib/i18n';
import { useAuth } from '../src/store/auth';
import { Intro, shouldShowIntro } from '../src/components/Intro';
import { usePush } from "../src/lib/usePush";

void SplashScreen.preventAutoHideAsync();
const i18n = setupI18n();
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } });

export default function RootLayout() {
  const [fontsLoaded] = useFonts(fontMap);
  const ready = useAuth((s) => s.ready); const [intro, setIntro] = useState(shouldShowIntro);
  useEffect(() => { void useAuth.getState().hydrate(); }, []);
  usePush();
  useEffect(() => { if (fontsLoaded && ready) void SplashScreen.hideAsync(); }, [fontsLoaded, ready]);
  if (!fontsLoaded || !ready) return null;
  return (
    <SafeAreaProvider>
      <I18nextProvider i18n={i18n}>
        <QueryClientProvider client={queryClient}>
          <StatusBar style="dark" />
          <Slot />
          <ToastHost />
          {intro ? <Intro onDone={() => setIntro(false)} /> : null}
        </QueryClientProvider>
      </I18nextProvider>
    </SafeAreaProvider>
  );
}
