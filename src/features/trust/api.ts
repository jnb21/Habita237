import { compressPhoto } from '@/features/listings/api';
import { supabase, VERIFICATION_DOCS_BUCKET } from '@/lib/supabase';
import type { Database } from '@/types/database';

type Tables = Database['public']['Tables'];
export type VerificationRequest = Tables['verification_requests']['Row'];
export type AccountType = Database['public']['Enums']['account_type'];
export type ReportStatus = Database['public']['Enums']['report_status'];

/**
 * Uploads ID / business documents to the private bucket, under `<uid>/<folder>/`.
 * Photos are compressed first; only the owner and admins can read them.
 */
export async function uploadPrivateDocs(userId: string, folder: string, uris: string[]): Promise<string[]> {
  const paths: string[] = [];
  for (const [i, uri] of uris.entries()) {
    const compressed = await compressPhoto(uri);
    const body = await (await fetch(compressed)).arrayBuffer();
    const path = `${userId}/${folder}/${Date.now()}-${i}.jpg`;
    const { error } = await supabase.storage
      .from(VERIFICATION_DOCS_BUCKET)
      .upload(path, body, { contentType: 'image/jpeg', upsert: false });
    if (error) throw error;
    paths.push(path);
  }
  return paths;
}

/** Short-lived link to view a private document (admins, or the owner). */
export async function signedDocUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(VERIFICATION_DOCS_BUCKET).createSignedUrl(path, 300);
  if (error) throw error;
  return data.signedUrl;
}

export async function getLatestVerification(userId: string): Promise<VerificationRequest | null> {
  const { data, error } = await supabase
    .from('verification_requests')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function submitVerification(input: {
  account_type: AccountType;
  business_name: string | null;
  document_paths: string[];
  note: string | null;
}) {
  const { error } = await supabase.from('verification_requests').insert(input);
  if (error) throw error;
}

export async function submitHotelClaim(input: {
  listing_id: string;
  document_paths: string[];
  note: string | null;
}) {
  const { error } = await supabase.from('hotel_claims').insert(input);
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

const PERSON = 'full_name, business_name, phone, account_type, verification_status';

export async function adminPendingVerifications() {
  const { data, error } = await supabase
    .from('verification_requests')
    .select(`*, user:profiles!verification_requests_user_id_fkey(${PERSON})`)
    .eq('status', 'pending')
    .order('created_at');
  if (error) throw error;
  return data ?? [];
}

export async function adminOpenReports() {
  const { data, error } = await supabase
    .from('reports')
    .select(
      `*, listing:listings(id, title, status, owner:profiles!listings_owner_id_fkey(${PERSON})), reporter:profiles!reports_reporter_id_fkey(full_name, phone)`,
    )
    .eq('status', 'open')
    .order('created_at');
  if (error) throw error;
  return data ?? [];
}

export async function adminPendingClaims() {
  const { data, error } = await supabase
    .from('hotel_claims')
    .select(`*, listing:listings(id, title), claimant:profiles!hotel_claims_claimant_id_fkey(${PERSON})`)
    .eq('status', 'pending')
    .order('created_at');
  if (error) throw error;
  return data ?? [];
}

export async function adminCounts() {
  const count = async (table: 'verification_requests' | 'hotel_claims' | 'reports', status: string) => {
    const { count: n, error } = await supabase
      .from(table)
      .select('id', { count: 'exact', head: true })
      .eq('status', status as never);
    if (error) throw error;
    return n ?? 0;
  };
  const [verifications, reports, claims] = await Promise.all([
    count('verification_requests', 'pending'),
    count('reports', 'open'),
    count('hotel_claims', 'pending'),
  ]);
  return { verifications, reports, claims };
}

export async function reviewVerification(id: string, approve: boolean, note?: string) {
  const { error } = await supabase.rpc('review_verification', {
    p_request_id: id,
    p_approve: approve,
    p_note: note?.trim() || undefined,
  });
  if (error) throw error;
}

export async function reviewClaim(id: string, approve: boolean, note?: string) {
  const { error } = await supabase.rpc('review_claim', {
    p_claim_id: id,
    p_approve: approve,
    p_note: note?.trim() || undefined,
  });
  if (error) throw error;
}

export async function resolveReport(
  id: string,
  status: Exclude<ReportStatus, 'open'>,
  archiveListing = false,
) {
  const { error } = await supabase.rpc('resolve_report', {
    p_report_id: id,
    p_status: status,
    p_archive_listing: archiveListing,
  });
  if (error) throw error;
}

/** Postgres unique violation: "you already did this". */
export function isDuplicateError(error: unknown) {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === '23505';
}
