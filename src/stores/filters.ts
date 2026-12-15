import { create } from 'zustand';

import type { PropertyType } from '@/features/listings/types';

export type SortKey = 'distance' | 'newest' | 'price_asc' | 'price_desc';
export type PriceMode = 'night' | 'month' | null;

export type Filters = {
  query: string;
  propertyTypes: PropertyType[];
  priceMode: PriceMode;
  priceMin: number | null;
  priceMax: number | null;
  bedroomsMin: number | null;
  furnished: boolean | null;
  verifiedOnly: boolean;
  sort: SortKey | null;
};

export const emptyFilters: Filters = {
  query: '',
  propertyTypes: [],
  priceMode: null,
  priceMin: null,
  priceMax: null,
  bedroomsMin: null,
  furnished: null,
  verifiedOnly: false,
  sort: null,
};

type FiltersState = Filters & {
  set: (patch: Partial<Filters>) => void;
  togglePropertyType: (t: PropertyType) => void;
  reset: () => void;
};

export const useFilters = create<FiltersState>((set) => ({
  ...emptyFilters,
  set: (patch) => set(patch),
  togglePropertyType: (t) =>
    set((s) => ({
      propertyTypes: s.propertyTypes.includes(t)
        ? s.propertyTypes.filter((x) => x !== t)
        : [...s.propertyTypes, t],
    })),
  reset: () => set(emptyFilters),
}));

/** Number of active filters, for the "Filters (2)" badge. Query and sort are not counted. */
export function countActiveFilters(f: Filters): number {
  return (
    (f.propertyTypes.length ? 1 : 0) +
    (f.priceMode ? 1 : 0) +
    (f.priceMin != null || f.priceMax != null ? 1 : 0) +
    (f.bedroomsMin != null ? 1 : 0) +
    (f.furnished != null ? 1 : 0) +
    (f.verifiedOnly ? 1 : 0)
  );
}
