import type { Schemas } from '@kv/api-client';
import { istDate, todayIst } from './time';

export function groupNotifications(items: Schemas['Notification'][], today = todayIst()) {
  const t = items.filter((n) => n.createdAt && istDate(n.createdAt) === today); const e = items.filter((n) => !t.includes(n));
  return [{ key: 'today', items: t }, { key: 'earlier', items: e }].filter((g) => g.items.length);
}
