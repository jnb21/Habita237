-- Habita237 core schema: reference data, profiles, listings, photos, favorites,
-- chat, reports, verification and hotel claims.

create extension if not exists postgis with schema extensions;
create extension if not exists unaccent with schema extensions;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.account_type as enum ('seeker', 'owner', 'agency', 'manager', 'hotel');
create type public.verification_status as enum ('none', 'pending', 'verified', 'rejected');
create type public.property_type as enum ('room', 'studio', 'apartment', 'house', 'villa', 'hotel', 'guesthouse');
create type public.stay_type as enum ('short', 'mid', 'long');
create type public.listing_status as enum ('draft', 'published', 'archived');
create type public.request_status as enum ('pending', 'approved', 'rejected');
create type public.report_reason as enum ('scam', 'wrong_info', 'unavailable', 'offensive', 'duplicate', 'other');
create type public.report_status as enum ('open', 'resolved', 'dismissed');

-- ---------------------------------------------------------------------------
-- Generic helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- True when the statement comes from an app user (anon/authenticated JWT) rather than
-- the service role, a migration, or a trusted security-definer function.
create or replace function public.is_end_user()
returns boolean
language sql
stable
set search_path = ''
as $$
  select current_user in ('anon', 'authenticated');
$$;

-- ---------------------------------------------------------------------------
-- Reference data
-- ---------------------------------------------------------------------------
create table public.cities (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  name text not null,
  region text not null,
  lat double precision not null,
  lng double precision not null,
  sort_order smallint not null default 100
);

create table public.neighbourhoods (
  id bigint generated always as identity primary key,
  city_id text not null references public.cities (id) on delete cascade,
  name text not null,
  lat double precision,
  lng double precision,
  unique (city_id, name)
);
create index neighbourhoods_city_idx on public.neighbourhoods (city_id);

-- ---------------------------------------------------------------------------
-- Profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 80),
  phone text,
  whatsapp text check (whatsapp is null or whatsapp ~ '^\+237[236][0-9]{8}$'),
  account_type public.account_type not null default 'seeker',
  business_name text check (char_length(business_name) <= 100),
  avatar_path text,
  verification_status public.verification_status not null default 'none',
  is_admin boolean not null default false,
  push_token text,
  locale text not null default 'fr' check (locale in ('fr', 'en')),
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- Create a profile when someone signs up (phone OTP gives us the verified phone number).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, phone, whatsapp)
  values (
    new.id,
    case when new.phone is not null and new.phone <> '' then '+' || ltrim(new.phone, '+') end,
    case when new.phone ~ '^\+?237[236][0-9]{8}$' then '+' || ltrim(new.phone, '+') end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = (select auth.uid())), false);
$$;

create or replace function public.is_publisher()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.account_type <> 'seeker' or p.is_admin from public.profiles p where p.id = (select auth.uid())),
    false
  );
$$;

-- Users may edit their own profile, but never their admin flag, badge or verified phone.
create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.is_end_user() and not public.is_admin() then
    if new.is_admin is distinct from old.is_admin
       or new.verification_status is distinct from old.verification_status
       or new.phone is distinct from old.phone
       or new.id is distinct from old.id then
      raise exception 'not allowed to change protected profile fields' using errcode = '42501';
    end if;
    -- Changing what you are (e.g. agency -> owner) resets a verified badge.
    if new.account_type is distinct from old.account_type and old.verification_status = 'verified' then
      new.verification_status := 'none';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_protect_columns
before update on public.profiles
for each row execute function public.protect_profile_columns();

-- ---------------------------------------------------------------------------
-- Listings
-- ---------------------------------------------------------------------------
create table public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 5 and 90),
  description text not null default '' check (char_length(description) <= 3000),
  property_type public.property_type not null,
  stay_types public.stay_type[] not null check (cardinality(stay_types) between 1 and 3),
  price_night integer check (price_night > 0),
  price_month integer check (price_month > 0),
  advance_months smallint check (advance_months between 0 and 24),
  deposit_amount integer check (deposit_amount >= 0),
  bedrooms smallint not null default 1 check (bedrooms between 0 and 50),
  bathrooms smallint not null default 1 check (bathrooms between 0 and 50),
  furnished boolean not null default false,
  amenities text[] not null default '{}' check (cardinality(amenities) <= 30),
  city_id text not null references public.cities (id),
  neighbourhood_id bigint references public.neighbourhoods (id) on delete set null,
  address_hint text check (char_length(address_hint) <= 140),
  location extensions.geography(Point, 4326) not null,
  status public.listing_status not null default 'draft',
  available_from date,
  is_curated boolean not null default false,
  contact_phone text check (contact_phone is null or contact_phone ~ '^\+237[236][0-9]{8}$'),
  contact_whatsapp text check (contact_whatsapp is null or contact_whatsapp ~ '^\+237[236][0-9]{8}$'),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint short_stay_needs_night_price
    check (not ('short' = any (stay_types)) or price_night is not null),
  constraint monthly_stay_needs_month_price
    check (not ('mid' = any (stay_types) or 'long' = any (stay_types)) or price_month is not null)
);

create index listings_location_idx on public.listings using gist (location);
create index listings_status_city_idx on public.listings (status, city_id);
create index listings_owner_idx on public.listings (owner_id);
create index listings_published_at_idx on public.listings (published_at desc) where status = 'published';
create index listings_stay_types_idx on public.listings using gin (stay_types);

create trigger listings_updated_at
before update on public.listings
for each row execute function public.set_updated_at();

create or replace function public.prepare_listing()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Only admins (or trusted server code) curate listings for existing hotels.
  if public.is_end_user() and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.is_curated := false;
      new.owner_id := auth.uid();
    else
      new.is_curated := old.is_curated;
      new.owner_id := old.owner_id;
    end if;
  end if;

  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    new.published_at := now();
  end if;
  return new;
end;
$$;

create trigger listings_prepare
before insert or update on public.listings
for each row execute function public.prepare_listing();

create table public.listing_photos (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  path text not null,
  position smallint not null default 0,
  created_at timestamptz not null default now()
);
create index listing_photos_listing_idx on public.listing_photos (listing_id, position);

create or replace function public.limit_listing_photos()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.listing_photos where listing_id = new.listing_id) >= 10 then
    raise exception 'a listing can have at most 10 photos' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger listing_photos_limit
before insert on public.listing_photos
for each row execute function public.limit_listing_photos();

-- ---------------------------------------------------------------------------
-- Favorites
-- ---------------------------------------------------------------------------
create table public.favorites (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  listing_id uuid not null references public.listings (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);
create index favorites_listing_idx on public.favorites (listing_id);

-- ---------------------------------------------------------------------------
-- Chat
-- ---------------------------------------------------------------------------
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  seeker_id uuid not null references public.profiles (id) on delete cascade,
  publisher_id uuid not null references public.profiles (id) on delete cascade,
  last_message_at timestamptz,
  last_message_preview text,
  last_sender_id uuid,
  seeker_last_read_at timestamptz,
  publisher_last_read_at timestamptz,
  created_at timestamptz not null default now(),
  unique (listing_id, seeker_id),
  check (seeker_id <> publisher_id)
);
create index conversations_seeker_idx on public.conversations (seeker_id, last_message_at desc);
create index conversations_publisher_idx on public.conversations (publisher_id, last_message_at desc);

create table public.messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index messages_conversation_idx on public.messages (conversation_id, created_at desc);

create or replace function public.is_conversation_member(p_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.conversations c
    where c.id = p_conversation_id
      and (select auth.uid()) in (c.seeker_id, c.publisher_id)
  );
$$;

create or replace function public.on_message_inserted()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.conversations c
  set last_message_at = new.created_at,
      last_message_preview = left(new.body, 140),
      last_sender_id = new.sender_id,
      seeker_last_read_at = case when new.sender_id = c.seeker_id then new.created_at else c.seeker_last_read_at end,
      publisher_last_read_at = case when new.sender_id = c.publisher_id then new.created_at else c.publisher_last_read_at end
  where c.id = new.conversation_id;
  return new;
end;
$$;

create trigger messages_after_insert
after insert on public.messages
for each row execute function public.on_message_inserted();

-- ---------------------------------------------------------------------------
-- Trust: reports, verification requests, hotel claims
-- ---------------------------------------------------------------------------
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  reporter_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  reason public.report_reason not null,
  details text check (char_length(details) <= 1000),
  status public.report_status not null default 'open',
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (listing_id, reporter_id)
);
create index reports_status_idx on public.reports (status, created_at desc);

create table public.verification_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  account_type public.account_type not null check (account_type <> 'seeker'),
  business_name text check (char_length(business_name) <= 100),
  document_paths text[] not null check (cardinality(document_paths) between 1 and 5),
  note text check (char_length(note) <= 1000),
  status public.request_status not null default 'pending',
  reviewer_id uuid references public.profiles (id) on delete set null,
  review_note text check (char_length(review_note) <= 1000),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index verification_one_pending_idx on public.verification_requests (user_id) where status = 'pending';
create index verification_status_idx on public.verification_requests (status, created_at);

create or replace function public.on_verification_requested()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set verification_status = 'pending' where id = new.user_id;
  return new;
end;
$$;

create trigger verification_after_insert
after insert on public.verification_requests
for each row execute function public.on_verification_requested();

create table public.hotel_claims (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  claimant_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  document_paths text[] not null default '{}' check (cardinality(document_paths) <= 5),
  note text check (char_length(note) <= 1000),
  status public.request_status not null default 'pending',
  reviewer_id uuid references public.profiles (id) on delete set null,
  review_note text check (char_length(review_note) <= 1000),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index hotel_claims_one_pending_idx on public.hotel_claims (listing_id, claimant_id) where status = 'pending';
create index hotel_claims_status_idx on public.hotel_claims (status, created_at);
