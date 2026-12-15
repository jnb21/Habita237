import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Platform } from 'react-native';

import { useAuth } from '@/features/auth/AuthProvider';
import { searchListings } from '@/features/listings/api';

import { getFavoriteIds, setFavorite } from './api';

const favoritesKey = (userId: string | undefined) => ['favorites', userId] as const;

export function useFavoriteIds() {
  const { userId } = useAuth();
  return useQuery({
    queryKey: favoritesKey(userId),
    queryFn: () => getFavoriteIds(userId!),
    enabled: !!userId,
  });
}

export function useFavoriteListings() {
  const ids = useFavoriteIds().data;
  return useQuery({
    queryKey: ['favorites', 'listings', ids],
    queryFn: async () => {
      const rows = await searchListings({ p_ids: ids!, p_limit: 100, p_sort: 'newest' });
      // Keep the order in which they were saved (most recent first).
      const order = new Map(ids!.map((id, i) => [id, i]));
      return rows.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
    },
    enabled: !!ids && ids.length > 0,
  });
}

/** Optimistic heart toggle. Visitors are sent to sign in first. */
export function useToggleFavorite() {
  const { userId } = useAuth();
  const qc = useQueryClient();
  const mutation = useMutation({
    mutationFn: ({ listingId, saved }: { listingId: string; saved: boolean }) =>
      setFavorite(userId!, listingId, saved),
    onMutate: async ({ listingId, saved }) => {
      await qc.cancelQueries({ queryKey: favoritesKey(userId) });
      const previous = qc.getQueryData<string[]>(favoritesKey(userId));
      qc.setQueryData<string[]>(favoritesKey(userId), (ids = []) =>
        saved ? [listingId, ...ids.filter((x) => x !== listingId)] : ids.filter((x) => x !== listingId),
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => qc.setQueryData(favoritesKey(userId), ctx?.previous),
    onSettled: () => qc.invalidateQueries({ queryKey: ['favorites'] }),
  });

  return (listingId: string, currentlySaved: boolean) => {
    if (!userId) {
      router.push('/sign-in');
      return;
    }
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    mutation.mutate({ listingId, saved: !currentlySaved });
  };
}
