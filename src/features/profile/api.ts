import { supabase } from '@/lib/supabase';

/** Deletes the signed-in user's account and data (required by the App Store and Google Play). */
export async function deleteMyAccount() {
  const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
  if (error) throw error;
}
