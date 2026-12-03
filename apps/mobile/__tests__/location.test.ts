import { filterCities, round2 } from '../src/features/location/nearest';

const cities = [{ id: 'k', name: 'Kochi', state: 'Kerala' }, { id: 'b', name: 'Bengaluru', state: 'Karnataka' }];
describe('location', () => {
  it('rounds coordinates to 2 dp (about 1 km)', () => { expect(round2(9.93126)).toBe(9.93); expect(round2(76.2673)).toBe(76.27); });
  it('filters the picker by name or state', () => { expect(filterCities(cities, 'kar').map((c) => c.id)).toEqual(['b']); expect(filterCities(cities, '')).toHaveLength(2); });
});
