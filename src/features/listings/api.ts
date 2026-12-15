import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { LISTING_PHOTOS_BUCKET, supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

import type { SearchArgs } from './searchArgs';
import type { ListingCard, ListingDetail, ListingStatus } from './types';

export async function searchListings(args: SearchArgs): Promise<ListingCard[]> {
  const { data, error } = await supabase.rpc('search_listings', args);
  if (error) throw error;
  return data ?? [];
}

export async function getListingDetail(id: string): Promise<ListingDetail | null> {
  const { data, error } = await supabase.rpc('get_listing_detail', { p_id: id });
  if (error) throw error;
  return (data as unknown as ListingDetail | null) ?? null;
}

export async function getListingContact(
  id: string,
): Promise<{ phone: string | null; whatsapp: string | null }> {
  const { data, error } = await supabase.rpc('get_listing_contact', { p_listing_id: id });
  if (error) throw error;
  return data?.[0] ?? { phone: null, whatsapp: null };
}

export type MyListing = Pick<
  Database['public']['Tables']['listings']['Row'],
  | 'id'
  | 'title'
  | 'status'
  | 'property_type'
  | 'stay_types'
  | 'price_night'
  | 'price_month'
  | 'updated_at'
  | 'city_id'
> & { cover_path: string | null; city_name: string | null };

export async function getMyListings(userId: string): Promise<MyListing[]> {
  const { data, error } = await supabase
    .from('listings')
    .select(
      'id, title, status, property_type, stay_types, price_night, price_month, updated_at, city_id, cities(name), listing_photos(path, position)',
    )
    .eq('owner_id', userId)
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((l) => {
    const photos = [...(l.listing_photos ?? [])].sort((a, b) => a.position - b.position);
    return {
      id: l.id,
      title: l.title,
      status: l.status,
      property_type: l.property_type,
      stay_types: l.stay_types,
      price_night: l.price_night,
      price_month: l.price_month,
      updated_at: l.updated_at,
      city_id: l.city_id,
      city_name: l.cities?.name ?? null,
      cover_path: photos[0]?.path ?? null,
    };
  });
}

export async function setListingStatus(id: string, status: ListingStatus) {
  const { error } = await supabase.from('listings').update({ status }).eq('id', id);
  if (error) throw error;
}

export async function deleteListing(id: string) {
  const { data: photos } = await supabase.from('listing_photos').select('path').eq('listing_id', id);
  const { error } = await supabase.from('listings').delete().eq('id', id);
  if (error) throw error;
  const paths = (photos ?? []).map((p) => p.path).filter((p) => !p.startsWith('http'));
  if (paths.length) await supabase.storage.from(LISTING_PHOTOS_BUCKET).remove(paths);
}

export type ListingInput = {
  title: string;
  description: string;
  property_type: Database['public']['Enums']['property_type'];
  stay_types: Database['public']['Enums']['stay_type'][];
  price_night: number | null;
  price_month: number | null;
  advance_months: number | null;
  deposit_amount: number | null;
  bedrooms: number;
  bathrooms: number;
  furnished: boolean;
  amenities: string[];
  city_id: string;
  neighbourhood_id: number | null;
  address_hint: string | null;
  lat: number;
  lng: number;
  status: ListingStatus;
  available_from: string | null;
  contact_whatsapp: string | null;
  contact_phone?: string | null;
  is_curated?: boolean;
};

/** Insert or update a listing. Location is sent as EWKT, which PostGIS parses into a geography. */
export async function saveListing(input: ListingInput, id?: string): Promise<string> {
  const { lat, lng, ...rest } = input;
  const row = { ...rest, location: `SRID=4326;POINT(${lng} ${lat})` };
  if (id) {
    const { error } = await supabase.from('listings').update(row).eq('id', id);
    if (error) throw error;
    return id;
  }
  const { data, error } = await supabase.from('listings').insert(row).select('id').single();
  if (error) throw error;
  return data.id;
}

/** Resize to 1600px max and JPEG 70%: a typical phone photo drops from ~4 MB to ~250 KB. */
export async function compressPhoto(uri: string): Promise<string> {
  const context = ImageManipulator.manipulate(uri).resize({ width: 1600 });
  const image = await context.renderAsync();
  const result = await image.saveAsync({ compress: 0.7, format: SaveFormat.JPEG });
  return result.uri;
}

export type PhotoDraft = { kind: 'existing'; id: string; path: string } | { kind: 'new'; uri: string };

/**
 * Make the listing's photos match `photos` (order = position): uploads new ones,
 * deletes removed ones, then rewrites positions.
 */
export async function syncListingPhotos(
  userId: string,
  listingId: string,
  photos: PhotoDraft[],
  onProgress?: (done: number, total: number) => void,
) {
  const { data: current, error } = await supabase
    .from('listing_photos')
    .select('id, path')
    .eq('listing_id', listingId);
  if (error) throw error;

  const keepIds = new Set(photos.filter((p) => p.kind === 'existing').map((p) => (p as { id: string }).id));
  const removed = (current ?? []).filter((p) => !keepIds.has(p.id));
  if (removed.length) {
    await supabase
      .from('listing_photos')
      .delete()
      .in(
        'id',
        removed.map((p) => p.id),
      );
    const paths = removed.map((p) => p.path).filter((p) => !p.startsWith('http'));
    if (paths.length) await supabase.storage.from(LISTING_PHOTOS_BUCKET).remove(paths);
  }

  const newOnes = photos.filter((p) => p.kind === 'new');
  let done = 0;
  onProgress?.(done, newOnes.length);

  for (const [position, photo] of photos.entries()) {
    if (photo.kind === 'existing') {
      await supabase.from('listing_photos').update({ position }).eq('id', photo.id);
      continue;
    }
    const compressed = await compressPhoto(photo.uri);
    const body = await (await fetch(compressed)).arrayBuffer();
    const path = `${userId}/${listingId}/${Date.now()}-${position}.jpg`;
    const { error: upErr } = await supabase.storage
      .from(LISTING_PHOTOS_BUCKET)
      .upload(path, body, { contentType: 'image/jpeg', upsert: false });
    if (upErr) throw upErr;
    const { error: insErr } = await supabase
      .from('listing_photos')
      .insert({ listing_id: listingId, path, position });
    if (insErr) throw insErr;
    done += 1;
    onProgress?.(done, newOnes.length);
  }
}

export async function reportListing(
  listingId: string,
  reason: Database['public']['Enums']['report_reason'],
  details: string,
) {
  const { error } = await supabase
    .from('reports')
    .insert({ listing_id: listingId, reason, details: details.trim() || null });
  if (error) throw error;
}
