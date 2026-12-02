import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { registerDevice } from '../api/notifications';

export type PushResult = 'registered' | 'denied' | 'unsupported' | 'error';
/**
 * Ask permission and register the Expo/FCM token with POST /me/devices.
 * Web and simulators (no token) are "unsupported"; a denied permission is reported, never thrown.
 */
export async function registerForPush(): Promise<PushResult> {
  if (Platform.OS === 'web') return 'unsupported';
  try {
    const N = await import('expo-notifications');
    let st = (await N.getPermissionsAsync()).status;
    if (st !== 'granted') st = (await N.requestPermissionsAsync()).status;
    if (st !== 'granted') return 'denied';
    if (Platform.OS === 'android') await N.setNotificationChannelAsync('default', { name: 'default', importance: N.AndroidImportance.DEFAULT });
    const projectId = (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId;
    const tok = await N.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
    await registerDevice(Platform.OS === 'ios' ? 'ios' : 'android', tok.data, Constants.expoConfig?.version);
    return 'registered';
  } catch { return 'error'; }
}
