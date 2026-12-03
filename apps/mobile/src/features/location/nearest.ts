export type CityLike = { id?: string; name?: string; state?: string; lat?: number; lng?: number };
const rad = (d: number) => (d * Math.PI) / 180;
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const dLat = rad(b.lat - a.lat); const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}
/** Nearest launched city within maxKm; null means "unsupported area" (falls back to the picker). */
export function nearestCity<T extends CityLike>(pos: { lat: number; lng: number }, cities: T[] = [], maxKm = 60): T | null {
  let best: T | null = null; let bd = Infinity;
  for (const c of cities) { if (c.lat == null || c.lng == null) continue; const d = distanceKm(pos, { lat: c.lat, lng: c.lng }); if (d < bd) { bd = d; best = c; } }
  return best && bd <= maxKm ? best : null;
}
export const round2 = (n: number) => Math.round(n * 100) / 100;
export const filterCities = <T extends CityLike>(cities: T[] = [], q: string) => { const s = q.trim().toLowerCase(); return s ? cities.filter((c) => `${c.name} ${c.state}`.toLowerCase().includes(s)) : cities; };
