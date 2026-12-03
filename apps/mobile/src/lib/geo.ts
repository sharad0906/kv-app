import { Platform } from 'react-native';

export type GeoResult = { lat: number; lng: number } | 'denied' | 'unsupported' | 'error';
/** Foreground location once: browser geolocation on web, expo-location on native. Never throws. */
export async function getPosition(): Promise<GeoResult> {
  try {
    if (Platform.OS === 'web') {
      if (typeof navigator === 'undefined' || !navigator.geolocation) return 'unsupported';
      return await new Promise<GeoResult>((resolve) => navigator.geolocation.getCurrentPosition(
        (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
        (e) => resolve(e.code === 1 ? 'denied' : 'error'), { timeout: 10000, maximumAge: 300000 }));
    }
    const Location = require('expo-location') as typeof import('expo-location'); // eslint-disable-line @typescript-eslint/no-require-imports
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') return 'denied';
    const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return { lat: p.coords.latitude, lng: p.coords.longitude };
  } catch { return 'error'; }
}
