import type { Filters } from '@/stores/filters';
import type { Origin } from '@/stores/location';

import type { PropertyType, StayType } from './types';

export type BBox = { minLat: number; minLng: number; maxLat: number; maxLng: number };

/** Arguments of the search_listings RPC (all optional). */
export type SearchArgs = {
  p_lat?: number;
  p_lng?: number;
  p_radius_m?: number;
  p_min_lat?: number;
  p_min_lng?: number;
  p_max_lat?: number;
  p_max_lng?: number;
  p_city_id?: string;
  p_neighbourhood_id?: number;
  p_query?: string;
  p_property_types?: PropertyType[];
  p_stay_type?: StayType;
  p_price_unit?: 'night' | 'month';
  p_price_min?: number;
  p_price_max?: number;
  p_bedrooms_min?: number;
  p_furnished?: boolean;
  p_verified_only?: boolean;
  p_sort?: string;
  p_limit?: number;
  p_offset?: number;
  p_ids?: string[];
};

export type SearchOverrides = {
  propertyTypes?: PropertyType[];
  stayType?: StayType;
  radiusM?: number;
  verifiedOnly?: boolean;
  sort?: Filters['sort'];
  bbox?: BBox;
  limit?: number;
  offset?: number;
};

/**
 * Rounds a coordinate to 3 decimals (about 110 m). Each GPS fix lands a few metres from the last one;
 * without rounding every fix would be a new cache key, and Home would show skeletons instead of the
 * results saved on the phone. Distances shown on cards move by at most about 80 m.
 */
export function roundCoord(value: number | undefined): number | undefined {
  return value === undefined ? undefined : Math.round(value * 1000) / 1000;
}

/**
 * Turns the UI filters + where the user is into RPC arguments.
 * Undefined values are dropped so the RPC defaults apply (and cache keys stay stable).
 */
export function buildSearchArgs(
  filters: Filters,
  origin: Pick<Origin, 'lat' | 'lng'> | null,
  overrides: SearchOverrides = {},
): SearchArgs {
  const stayType: StayType | undefined =
    overrides.stayType ?? (filters.priceMode === 'night' ? 'short' : undefined);
  const propertyTypes = overrides.propertyTypes ?? filters.propertyTypes;
  const query = filters.query.trim();

  const args: SearchArgs = {
    p_lat: roundCoord(origin?.lat),
    p_lng: roundCoord(origin?.lng),
    p_radius_m: overrides.radiusM,
    p_min_lat: overrides.bbox?.minLat,
    p_min_lng: overrides.bbox?.minLng,
    p_max_lat: overrides.bbox?.maxLat,
    p_max_lng: overrides.bbox?.maxLng,
    p_query: query.length >= 2 ? query : undefined,
    p_property_types: propertyTypes.length ? propertyTypes : undefined,
    p_stay_type: stayType,
    p_price_unit: filters.priceMode ?? undefined,
    p_price_min: filters.priceMin ?? undefined,
    p_price_max: filters.priceMax ?? undefined,
    p_bedrooms_min: filters.bedroomsMin ?? undefined,
    p_furnished: filters.furnished ?? undefined,
    p_verified_only: overrides.verifiedOnly ?? (filters.verifiedOnly || undefined),
    p_sort: overrides.sort ?? filters.sort ?? undefined,
    p_limit: overrides.limit,
    p_offset: overrides.offset,
  };

  return Object.fromEntries(Object.entries(args).filter(([, v]) => v !== undefined)) as SearchArgs;
}

/** Map viewport -> bounding box, with a small margin so pins at the edges are included. */
export function regionToBBox(region: {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}): BBox {
  const latPad = (region.latitudeDelta / 2) * 1.05;
  const lngPad = (region.longitudeDelta / 2) * 1.05;
  return {
    minLat: region.latitude - latPad,
    maxLat: region.latitude + latPad,
    minLng: region.longitude - lngPad,
    maxLng: region.longitude + lngPad,
  };
}
