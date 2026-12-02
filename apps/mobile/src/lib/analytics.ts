import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { api } from './api';

/** First-party batched events (PRD §12). BR-43: never any child identifiers; the server derives the user from the token. */
type Ev = { name: string; occurredAt: string; props?: Record<string, string | number | boolean> };
let queue: Ev[] = []; let timer: ReturnType<typeof setTimeout> | undefined;
const FORBIDDEN = new Set(['playerId', 'childId', 'player', 'dob', 'name', 'displayName']);

export async function flushEvents() {
  if (timer) { clearTimeout(timer); timer = undefined; }
  const events = queue.splice(0, 100); if (!events.length) return;
  try { await api.POST('/events' as never, { body: { events } } as never); } catch { /* best effort */ }
}
export function track(name: string, props: Record<string, string | number | boolean | undefined> = {}) {
  const clean: Record<string, string | number | boolean> = { platform: Platform.OS, appVersion: Constants.expoConfig?.version ?? '0' };
  for (const [k, v] of Object.entries(props)) if (v !== undefined && !FORBIDDEN.has(k)) clean[k] = v;
  queue.push({ name, occurredAt: new Date().toISOString(), props: clean });
  if (queue.length >= 20) void flushEvents(); else if (!timer) timer = setTimeout(() => { void flushEvents(); }, 15000);
}
export const _resetEvents = () => { queue = []; if (timer) clearTimeout(timer); timer = undefined; };
export const _queued = () => queue;
