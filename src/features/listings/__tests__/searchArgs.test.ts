import { emptyFilters } from '@/stores/filters';

import { buildSearchArgs } from '../searchArgs';

const akwa = { lat: 4.0511, lng: 9.7004 };

describe('buildSearchArgs', () => {
  it('sends only the location, rounded to about 110 m, when no filter is set', () => {
    expect(buildSearchArgs(emptyFilters, akwa)).toEqual({ p_lat: 4.051, p_lng: 9.7 });
  });

  it('keeps the same cache key when GPS moves a few metres', () => {
    const fewMetresAway = { lat: 4.05112, lng: 9.70046 };
    expect(buildSearchArgs(emptyFilters, fewMetresAway)).toEqual(buildSearchArgs(emptyFilters, akwa));
  });

  it('"Per night" means short stays priced per night', () => {
    const args = buildSearchArgs({ ...emptyFilters, priceMode: 'night', priceMax: 30000 }, akwa);
    expect(args).toMatchObject({ p_stay_type: 'short', p_price_unit: 'night', p_price_max: 30000 });
  });

  it('"Per month" filters on the monthly price without forcing a stay type', () => {
    const args = buildSearchArgs({ ...emptyFilters, priceMode: 'month', priceMin: 50000 }, akwa);
    expect(args.p_stay_type).toBeUndefined();
    expect(args).toMatchObject({ p_price_unit: 'month', p_price_min: 50000 });
  });

  it('ignores one-letter queries and keeps the rest of the filters', () => {
    const args = buildSearchArgs(
      { ...emptyFilters, query: ' a ', propertyTypes: ['studio'], verifiedOnly: true, furnished: true },
      null,
    );
    expect(args).toEqual({ p_property_types: ['studio'], p_verified_only: true, p_furnished: true });
  });

  it('lets a home carousel override filters and pass the map area', () => {
    const args = buildSearchArgs({ ...emptyFilters, propertyTypes: ['room'] }, akwa, {
      propertyTypes: ['hotel', 'guesthouse'],
      bbox: { minLat: 4, minLng: 9.6, maxLat: 4.1, maxLng: 9.8 },
      limit: 10,
    });
    expect(args).toMatchObject({
      p_property_types: ['hotel', 'guesthouse'],
      p_min_lat: 4,
      p_max_lng: 9.8,
      p_limit: 10,
    });
    expect(Object.values(args)).not.toContain(undefined);
  });
});
