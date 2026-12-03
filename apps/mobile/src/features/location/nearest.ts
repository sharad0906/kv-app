export type CityLike = { id?: string; name?: string; state?: string; lat?: number; lng?: number };
export const round2 = (n: number) => Math.round(n * 100) / 100;
export const filterCities = <T extends CityLike>(cities: T[] = [], q: string) => { const s = q.trim().toLowerCase(); return s ? cities.filter((c) => `${c.name} ${c.state}`.toLowerCase().includes(s)) : cities; };
