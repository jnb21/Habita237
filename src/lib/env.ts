/**
 * Public runtime configuration. Only EXPO_PUBLIC_* variables are available in the app bundle,
 * and they must be referenced statically (process.env.EXPO_PUBLIC_X) so Expo can inline them.
 */
export const env = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  supabaseKey: process.env.EXPO_PUBLIC_SUPABASE_KEY ?? '',
};

export const isConfigured = Boolean(env.supabaseUrl && env.supabaseKey);
