import { unwrap } from '@kv/api-client';
import { api } from './api';
import { DEV_TOOLS, USE_FIXTURES } from './config';

export type Purpose = 'AVATAR' | 'CREDENTIAL' | 'VENUE_PHOTO' | 'CHAT_IMAGE' | 'PLAYER_AVATAR';
export type PickedFile = { uri: string; mimeType: string; size: number; name?: string };
export const MAX_BYTES = 10 * 1024 * 1024;
export const ALLOWED = ['image/jpeg', 'image/png', 'application/pdf'] as const;

export function validateFile(f: Pick<PickedFile, 'mimeType' | 'size'>): 'badType' | 'tooBig' | null {
  if (!(ALLOWED as readonly string[]).includes(f.mimeType)) return 'badType';
  if (f.size > MAX_BYTES) return 'tooBig';
  return null;
}

/** Pre-signed upload (POST /uploads, PUT to uploadUrl). Returns the storage key for PATCH/POST bodies. */
export async function uploadFile(purpose: Purpose, f: PickedFile): Promise<string> {
  const res = unwrap(await api.POST('/uploads', { body: { purpose, contentType: f.mimeType as (typeof ALLOWED)[number], sizeBytes: f.size } }));
  if (USE_FIXTURES || !res.uploadUrl) return res.key ?? 'mock-key';
  try {
    const blob = await (await fetch(f.uri)).blob();
    const put = await fetch(res.uploadUrl, { method: 'PUT', headers: res.headers ?? { 'content-type': f.mimeType }, body: blob });
    if (!put.ok) throw new Error('upload failed');
  } catch (e) {
    // Dev stack has no object store (BE note): the key is still valid, so keep going in __DEV__.
    if (!DEV_TOOLS) throw e;
  }
  return res.key!;
}

export async function pickImage(): Promise<PickedFile | null> {
  const IP = await import('expo-image-picker');
  const r = await IP.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
  const a = r.canceled ? null : r.assets[0];
  return a ? { uri: a.uri, mimeType: a.mimeType ?? 'image/jpeg', size: a.fileSize ?? 0, name: a.fileName ?? undefined } : null;
}
export async function pickDocument(): Promise<PickedFile | null> {
  const DP = await import('expo-document-picker');
  const r = await DP.getDocumentAsync({ type: [...ALLOWED], copyToCacheDirectory: true });
  const a = r.canceled ? null : r.assets[0];
  return a ? { uri: a.uri, mimeType: a.mimeType ?? 'application/octet-stream', size: a.size ?? 0, name: a.name } : null;
}
