import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import type { Database } from '@/types/database';

import { env } from './env';

/**
 * Single Supabase client for the app. The publishable (anon) key is safe to ship:
 * every table is protected by Row Level Security in supabase/migrations.
 */
export const supabase = createClient<Database>(
  env.supabaseUrl || 'http://localhost:54321',
  env.supabaseKey || 'missing-key',
  {
    auth: {
      // On web the default (localStorage) is used; AsyncStorage would break static rendering.
      ...(Platform.OS !== 'web' ? { storage: AsyncStorage } : {}),
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  },
);

// Refresh the session only while the app is in the foreground (Supabase's React Native guidance).
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

export const LISTING_PHOTOS_BUCKET = 'listing-photos';
export const AVATARS_BUCKET = 'avatars';
export const VERIFICATION_DOCS_BUCKET = 'verification-docs';

export function publicPhotoUrl(path: string | null | undefined, bucket = LISTING_PHOTOS_BUCKET) {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
