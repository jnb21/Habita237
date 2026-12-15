/// <reference types="node" />
/**
 * Import existing hotels as curated listings from a CSV file you compiled yourself
 * (by hand, or from each hotel's own public information — not scraped from booking sites).
 *
 *   SUPABASE_URL=https://xxxx.supabase.co SUPABASE_SERVICE_ROLE_KEY=... \
 *     npm run import:hotels -- path/to/hotels.csv [--dry-run]
 *
 * The service-role key bypasses Row Level Security: keep it on your computer, never in the app.
 * Columns (header row required, see scripts/hotels.example.csv):
 *   name, property_type (hotel|guesthouse), city, neighbourhood, address_hint, lat, lng,
 *   phone, whatsapp, price_night, description, amenities (separated by ;)
 * Rows whose name already exists as a curated listing in the same city are skipped.
 */
import { readFileSync } from 'node:fs';

import { createClient } from '@supabase/supabase-js';

import { toE164 } from '../src/lib/phone.ts';
import type { Database } from '../src/types/database.ts';

type Row = Record<string, string>;
type PropertyType = Database['public']['Enums']['property_type'];

/** Minimal RFC 4180 CSV parser: quoted fields, "" escapes, commas and newlines inside quotes. */
export function parseCsv(text: string): Row[] {
  const records: string[][] = [];
  let field = '';
  let record: string[] = [];
  let quoted = false;
  const src = text.replace(/^﻿/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      record.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      record.push(field);
      records.push(record);
      record = [];
      field = '';
    } else field += ch;
  }
  if (field || record.length) {
    record.push(field);
    records.push(record);
  }
  const [header, ...rows] = records.filter((r) => r.some((c) => c.trim()));
  if (!header) return [];
  const keys = header.map((h) => h.trim().toLowerCase());
  return rows.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? '').trim()])));
}

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const file = args.find((a) => !a.startsWith('--'));
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
  if (!file || !url || !key) {
    console.error(
      'Usage: SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… npm run import:hotels -- hotels.csv [--dry-run]',
    );
    process.exit(1);
  }

  const supabase = createClient<Database>(url, key, { auth: { persistSession: false } });

  const [{ data: cities }, { data: hoods }, { data: admins }] = await Promise.all([
    supabase.from('cities').select('id, name'),
    supabase.from('neighbourhoods').select('id, name, city_id'),
    supabase.from('profiles').select('id').eq('is_admin', true).order('created_at').limit(1),
  ]);
  const ownerId = process.env.ADMIN_USER_ID ?? admins?.[0]?.id;
  if (!ownerId) {
    console.error(
      'No admin profile found: set is_admin = true on your profile first (or pass ADMIN_USER_ID).',
    );
    process.exit(1);
  }

  const rows = parseCsv(readFileSync(file, 'utf8'));
  let inserted = 0;
  let skipped = 0;
  const problems: string[] = [];

  for (const [index, row] of rows.entries()) {
    const line = index + 2;
    const city = cities?.find((c) => c.id === fold(row.city) || fold(c.name) === fold(row.city));
    const lat = Number(row.lat);
    const lng = Number(row.lng);
    const price = Number((row.price_night ?? '').replace(/\D/g, ''));
    const type = (row.property_type || 'hotel') as PropertyType;
    const phone = row.phone ? toE164(row.phone) : null;
    const whatsapp = row.whatsapp ? toE164(row.whatsapp) : null;

    const errors = [
      row.name?.length >= 5 && row.name.length <= 90 ? null : 'name must be 5-90 characters',
      city ? null : `unknown city "${row.city}"`,
      Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0 ? null : 'lat/lng required',
      price > 0 ? null : 'price_night required',
      type === 'hotel' || type === 'guesthouse' ? null : 'property_type must be hotel or guesthouse',
      phone || whatsapp ? null : 'a valid +237 phone or whatsapp is required',
    ].filter(Boolean);
    if (errors.length || !city) {
      problems.push(`line ${line} (${row.name || '?'}): ${errors.join(', ')}`);
      continue;
    }

    const { data: existing } = await supabase
      .from('listings')
      .select('id')
      .eq('is_curated', true)
      .eq('city_id', city.id)
      .ilike('title', row.name)
      .limit(1);
    if (existing?.length) {
      skipped++;
      continue;
    }

    const hood = row.neighbourhood
      ? hoods?.find((n) => n.city_id === city.id && fold(n.name) === fold(row.neighbourhood))
      : undefined;
    const listing: Database['public']['Tables']['listings']['Insert'] = {
      owner_id: ownerId,
      title: row.name,
      description: row.description ?? '',
      property_type: type,
      stay_types: ['short'],
      price_night: price,
      bedrooms: 1,
      bathrooms: 1,
      furnished: true,
      amenities: (row.amenities ?? '')
        .split(';')
        .map((a) => a.trim())
        .filter(Boolean),
      city_id: city.id,
      neighbourhood_id: hood?.id ?? null,
      address_hint: row.address_hint || null,
      location: `SRID=4326;POINT(${lng} ${lat})`,
      status: 'published',
      is_curated: true,
      contact_phone: phone,
      contact_whatsapp: whatsapp,
    };

    if (dryRun) {
      console.log(`[dry-run] ${listing.title} — ${city.name}${hood ? `, ${hood.name}` : ''} — ${price} FCFA`);
      inserted++;
      continue;
    }
    const { error } = await supabase.from('listings').insert(listing);
    if (error) problems.push(`line ${line} (${row.name}): ${error.message}`);
    else inserted++;
  }

  console.log(
    `${dryRun ? 'Would insert' : 'Inserted'} ${inserted}, skipped ${skipped} already present, ${problems.length} with problems.`,
  );
  for (const p of problems) console.log(`  - ${p}`);
  if (problems.length) process.exitCode = 1;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
