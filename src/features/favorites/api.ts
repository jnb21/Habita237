import { supabase } from '@/lib/supabase';

export async function getFavoriteIds(userId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('favorites')
    .select('listing_id')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((f) => f.listing_id);
}

export async function setFavorite(userId: string, listingId: string, saved: boolean) {
  if (saved) {
    const { error } = await supabase.from('favorites').upsert({ user_id: userId, listing_id: listingId });
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from('favorites')
      .delete()
      .eq('user_id', userId)
      .eq('listing_id', listingId);
    if (error) throw error;
  }
}
