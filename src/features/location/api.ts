import { useQuery } from '@tanstack/react-query';

import { isConfigured } from '@/lib/env';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

export type City = Database['public']['Tables']['cities']['Row'];
export type Neighbourhood = Database['public']['Tables']['neighbourhoods']['Row'];
export type Place = Database['public']['Functions']['search_places']['Returns'][number];

export function useCities() {
  return useQuery({
    queryKey: ['cities'],
    queryFn: async () => {
      const { data, error } = await supabase.from('cities').select('*').order('sort_order').order('name');
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 24 * 60 * 60_000,
    enabled: isConfigured,
  });
}

export function useNeighbourhoods(cityId: string | null | undefined) {
  return useQuery({
    queryKey: ['neighbourhoods', cityId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('neighbourhoods')
        .select('*')
        .eq('city_id', cityId!)
        .order('name');
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!cityId && isConfigured,
    staleTime: 24 * 60 * 60_000,
  });
}

export async function searchPlaces(query: string): Promise<Place[]> {
  const { data, error } = await supabase.rpc('search_places', { p_query: query, p_limit: 6 });
  if (error) throw error;
  return data ?? [];
}

export async function nearestPlaceLabel(lat: number, lng: number) {
  const { data } = await supabase.rpc('nearest_place', { p_lat: lat, p_lng: lng });
  const p = data?.[0];
  if (!p) return { label: null, cityId: null };
  return {
    label: p.neighbourhood_name ? `${p.neighbourhood_name}, ${p.city_name}` : p.city_name,
    cityId: p.city_id,
  };
}
