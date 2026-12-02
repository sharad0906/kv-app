import { useEffect } from 'react';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../store/auth';
import { registerForPush } from './push';
import { routeForDeepLink } from './deepLink';

/** Registers the device once signed in and routes notification taps through routeForDeepLink. Mount once in the root layout. */
export function usePush() {
  const authed = useAuth((s) => !!s.tokens);
  useEffect(() => { if (authed) void registerForPush(); }, [authed]);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let sub: { remove(): void } | undefined; let dead = false;
    void import('expo-notifications').then((N) => {
      if (dead) return;
      sub = N.addNotificationResponseReceivedListener((r) => {
        const link = (r.notification.request.content.data as { deepLink?: string } | undefined)?.deepLink;
        const route = routeForDeepLink(link); router.push((route ?? '/notifications') as never);
      });
    });
    return () => { dead = true; sub?.remove(); };
  }, []);
}
