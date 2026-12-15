// Permanently deletes the caller's account (required by the App Store and Google Play).
// Removes their files from storage, then the auth user; the database cascades
// to their profile, listings, photos rows, favorites, conversations and requests.
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';

import { adminClient, callerId, corsHeaders, json } from '../_shared/clients.ts';

const BUCKETS = ['listing-photos', 'avatars', 'verification-docs'];

/** Every file path under `prefix/`, walking sub-folders (storage lists one level at a time). */
async function listAll(admin: SupabaseClient, bucket: string, prefix: string): Promise<string[]> {
  const paths: string[] = [];
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await admin.storage.from(bucket).list(prefix, { limit: 100, offset });
    if (error || !data?.length) break;
    for (const item of data) {
      const path = `${prefix}/${item.name}`;
      // Folders have no id.
      if (item.id) paths.push(path);
      else paths.push(...(await listAll(admin, bucket, path)));
    }
    if (data.length < 100) break;
  }
  return paths;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const admin = adminClient();
  const uid = await callerId(req, admin);
  if (!uid) return json({ error: 'unauthorized' }, 401);

  for (const bucket of BUCKETS) {
    const paths = await listAll(admin, bucket, uid);
    for (let i = 0; i < paths.length; i += 100) {
      await admin.storage.from(bucket).remove(paths.slice(i, i + 100));
    }
  }

  const { error } = await admin.auth.admin.deleteUser(uid);
  if (error) return json({ error: error.message }, 500);
  return json({ deleted: true });
});
