import { filterCities, nearestCity, round2 } from '../src/features/location/nearest';

const cities = [{ id: 'k', name: 'Kochi', state: 'Kerala', lat: 9.9312, lng: 76.2673 }, { id: 'b', name: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lng: 77.5946 }];
describe('location', () => {
  it('finds the nearest launched city', () => { expect(nearestCity({ lat: 9.97, lng: 76.28 }, cities)?.id).toBe('k'); expect(nearestCity({ lat: 12.9, lng: 77.6 }, cities)?.id).toBe('b'); });
  it('returns null outside the service radius', () => { expect(nearestCity({ lat: 28.61, lng: 77.2 }, cities)).toBeNull(); });
  it('rounds coordinates and filters the picker', () => { expect(round2(9.93126)).toBe(9.93); expect(filterCities(cities, 'kar').map((c) => c.id)).toEqual(['b']); expect(filterCities(cities, '')).toHaveLength(2); });
});
