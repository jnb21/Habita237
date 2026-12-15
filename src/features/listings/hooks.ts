import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { isConfigured } from '@/lib/env';
import { useFilters } from '@/stores/filters';
import { useLocationStore } from '@/stores/location';

import {
  deleteListing,
  getListingDetail,
  getMyListings,
  searchListings,
  setListingStatus,
} from './api';
import { buildSearchArgs, type BBox, type SearchOverrides } from './searchArgs';
import type { ListingStatus } from './types';

const PAGE_SIZE = 20;

export const listingKeys = {
  all: ['listings'] as const,
  search: (args: object) => ['listings', 'search', args] as const,
  feed: (args: object) => ['listings', 'feed', args] as const,
  detail: (id: string) => ['listings', 'detail', id] as const,
  mine: (userId: string | undefined) => ['listings', 'mine', userId] as const,
};

/** Current filters + location, as plain values (stable across renders for query keys). */
function useSearchContext() {
  const filters = useFilters();
  const origin = useLocationStore((s) => s.origin);
  return { filters, origin };
}

/** A horizontal home carousel: a small, fixed query around the user. */
export function useListingsSection(overrides: SearchOverrides, enabled = true) {
  const { filters, origin } = useSearchContext();
  const args = buildSearchArgs(filters, origin, { limit: 10, ...overrides });
  return useQuery({
    queryKey: listingKeys.search(args),
    queryFn: () => searchListings(args),
    enabled: enabled && isConfigured,
  });
}

/** The infinite "All homes" feed, sorted by distance by default. */
export function useListingFeed(overrides: SearchOverrides = {}) {
  const { filters, origin } = useSearchContext();
  const baseArgs = buildSearchArgs(filters, origin, { ...overrides, limit: PAGE_SIZE });
  return useInfiniteQuery({
    queryKey: listingKeys.feed(baseArgs),
    initialPageParam: 0,
    queryFn: ({ pageParam }) => searchListings({ ...baseArgs, p_offset: pageParam }),
    getNextPageParam: (last, pages) => (last.length < PAGE_SIZE ? undefined : pages.length * PAGE_SIZE),
    enabled: isConfigured,
  });
}

/** Listings inside the visible map area. */
export function useMapListings(bbox: BBox | null) {
  const { filters, origin } = useSearchContext();
  const args = bbox ? buildSearchArgs(filters, origin, { bbox, limit: 100 }) : null;
  return useQuery({
    queryKey: listingKeys.search({ map: true, ...args }),
    queryFn: () => searchListings(args!),
    enabled: !!args && isConfigured,
    placeholderData: (prev) => prev,
  });
}

export function useListingDetail(id: string | undefined) {
  return useQuery({
    queryKey: listingKeys.detail(id ?? ''),
    queryFn: () => getListingDetail(id!),
    enabled: !!id && isConfigured,
  });
}

export function useMyListings(userId: string | undefined) {
  return useQuery({
    queryKey: listingKeys.mine(userId),
    queryFn: () => getMyListings(userId!),
    enabled: !!userId && isConfigured,
  });
}

export function useListingStatusMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: ListingStatus }) => setListingStatus(id, status),
    onSettled: () => qc.invalidateQueries({ queryKey: listingKeys.all }),
  });
}

export function useDeleteListingMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteListing(id),
    onSettled: () => qc.invalidateQueries({ queryKey: listingKeys.all }),
  });
}
