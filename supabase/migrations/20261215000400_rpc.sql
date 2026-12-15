-- RPC functions used by the app. Security-definer functions always filter explicitly
-- and never return phone numbers except through get_listing_contact().

-- ---------------------------------------------------------------------------
-- Discovery
-- ---------------------------------------------------------------------------
create or replace function public.search_listings(
  p_lat double precision default null,
  p_lng double precision default null,
  p_radius_m integer default null,
  p_min_lat double precision default null,
  p_min_lng double precision default null,
  p_max_lat double precision default null,
  p_max_lng double precision default null,
  p_city_id text default null,
  p_neighbourhood_id bigint default null,
  p_query text default null,
  p_property_types public.property_type[] default null,
  p_stay_type public.stay_type default null,
  p_price_unit text default null,
  p_price_min integer default null,
  p_price_max integer default null,
  p_bedrooms_min integer default null,
  p_furnished boolean default null,
  p_verified_only boolean default false,
  p_sort text default null,
  p_limit integer default 20,
  p_offset integer default 0,
  p_ids uuid[] default null
)
returns table (
  id uuid,
  title text,
  property_type public.property_type,
  stay_types public.stay_type[],
  price_night integer,
  price_month integer,
  bedrooms smallint,
  bathrooms smallint,
  furnished boolean,
  city_id text,
  city_name text,
  neighbourhood_name text,
  lat double precision,
  lng double precision,
  distance_m double precision,
  cover_path text,
  publisher_verified boolean,
  is_curated boolean,
  published_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  with params as (
    select
      case
        when p_lat is not null and p_lng is not null
          then extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography
      end as origin,
      case
        when p_min_lat is not null and p_min_lng is not null and p_max_lat is not null and p_max_lng is not null
          then extensions.st_makeenvelope(p_min_lng, p_min_lat, p_max_lng, p_max_lat, 4326)::extensions.geography
      end as bbox,
      nullif(btrim(p_query), '') as q,
      coalesce(
        p_sort,
        case when p_lat is not null and p_lng is not null then 'distance' else 'newest' end
      ) as sort_key
  ),
  matches as (
    select
      l.*,
      c.name as city_name,
      n.name as neighbourhood_name,
      pr.verification_status = 'verified' as publisher_verified,
      case when params.origin is not null then extensions.st_distance(l.location, params.origin) end as distance_m,
      case
        when p_price_unit = 'night' or (p_price_unit is null and p_stay_type = 'short') then l.price_night
        when p_price_unit = 'month' or (p_price_unit is null and p_stay_type in ('mid', 'long')) then l.price_month
        else coalesce(l.price_month, l.price_night)
      end as effective_price,
      params.sort_key
    from public.listings l
    cross join params
    join public.cities c on c.id = l.city_id
    left join public.neighbourhoods n on n.id = l.neighbourhood_id
    join public.profiles pr on pr.id = l.owner_id
    where l.status = 'published'
      and (p_ids is null or l.id = any (p_ids))
      and (p_radius_m is null or params.origin is null
           or extensions.st_dwithin(l.location, params.origin, p_radius_m))
      and (params.bbox is null or extensions.st_intersects(l.location, params.bbox))
      and (p_city_id is null or l.city_id = p_city_id)
      and (p_neighbourhood_id is null or l.neighbourhood_id = p_neighbourhood_id)
      and (p_property_types is null or cardinality(p_property_types) = 0
           or l.property_type = any (p_property_types))
      and (p_stay_type is null or p_stay_type = any (l.stay_types))
      and (p_bedrooms_min is null or l.bedrooms >= p_bedrooms_min)
      and (p_furnished is null or l.furnished = p_furnished)
      and (not coalesce(p_verified_only, false) or pr.verification_status = 'verified')
      and (
        params.q is null
        or extensions.unaccent(
             l.title || ' ' || c.name || ' ' || coalesce(n.name, '') || ' ' || coalesce(l.address_hint, '')
           ) ilike '%' || extensions.unaccent(params.q) || '%'
      )
  )
  select
    m.id,
    m.title,
    m.property_type,
    m.stay_types,
    m.price_night,
    m.price_month,
    m.bedrooms,
    m.bathrooms,
    m.furnished,
    m.city_id,
    m.city_name,
    m.neighbourhood_name,
    extensions.st_y(m.location::extensions.geometry) as lat,
    extensions.st_x(m.location::extensions.geometry) as lng,
    m.distance_m,
    (
      select ph.path from public.listing_photos ph
      where ph.listing_id = m.id
      order by ph.position, ph.created_at
      limit 1
    ) as cover_path,
    m.publisher_verified,
    m.is_curated,
    m.published_at
  from matches m
  where (p_price_unit is null or m.effective_price is not null)
    and (p_price_min is null or m.effective_price >= p_price_min)
    and (p_price_max is null or m.effective_price <= p_price_max)
  order by
    case when m.sort_key = 'distance' then m.distance_m end asc nulls last,
    case when m.sort_key = 'price_asc' then m.effective_price end asc nulls last,
    case when m.sort_key = 'price_desc' then m.effective_price end desc nulls last,
    m.published_at desc nulls last,
    m.id
  limit least(greatest(coalesce(p_limit, 20), 1), 100)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

-- Cities first, then neighbourhoods; accent-insensitive ("yaounde" finds "Yaoundé").
create or replace function public.search_places(p_query text, p_limit integer default 8)
returns table (
  kind text,
  city_id text,
  neighbourhood_id bigint,
  name text,
  city_name text,
  lat double precision,
  lng double precision
)
language sql
stable
set search_path = ''
as $$
  select * from (
    select 'city'::text, c.id, null::bigint, c.name, c.name, c.lat, c.lng
    from public.cities c
    where extensions.unaccent(c.name) ilike extensions.unaccent(btrim(p_query)) || '%'
    union all
    select 'neighbourhood'::text, n.city_id, n.id, n.name, c.name, coalesce(n.lat, c.lat), coalesce(n.lng, c.lng)
    from public.neighbourhoods n
    join public.cities c on c.id = n.city_id
    where extensions.unaccent(n.name) ilike '%' || extensions.unaccent(btrim(p_query)) || '%'
  ) places (kind, city_id, neighbourhood_id, name, city_name, lat, lng)
  where char_length(btrim(p_query)) >= 2
  order by kind = 'neighbourhood', name
  limit least(greatest(coalesce(p_limit, 8), 1), 20);
$$;

-- "Near you · Akwa, Douala": nearest neighbourhood within 8 km, otherwise the nearest city.
create or replace function public.nearest_place(p_lat double precision, p_lng double precision)
returns table (
  city_id text,
  city_name text,
  neighbourhood_id bigint,
  neighbourhood_name text
)
language sql
stable
set search_path = ''
as $$
  with origin as (
    select extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography as g
  ),
  nb as (
    select n.id, n.name, n.city_id,
      extensions.st_distance(
        extensions.st_setsrid(extensions.st_makepoint(n.lng, n.lat), 4326)::extensions.geography, origin.g
      ) as dist
    from public.neighbourhoods n, origin
    where n.lat is not null and n.lng is not null
    order by dist
    limit 1
  ),
  ct as (
    select c.id, c.name,
      extensions.st_distance(
        extensions.st_setsrid(extensions.st_makepoint(c.lng, c.lat), 4326)::extensions.geography, origin.g
      ) as dist
    from public.cities c, origin
    order by dist
    limit 1
  )
  select
    case when nb.dist <= 8000 then nb.city_id else ct.id end,
    case when nb.dist <= 8000 then (select c2.name from public.cities c2 where c2.id = nb.city_id) else ct.name end,
    case when nb.dist <= 8000 then nb.id end,
    case when nb.dist <= 8000 then nb.name end
  from ct
  left join nb on true;
$$;

-- Full listing page, with publisher info that is safe to show publicly.
create or replace function public.get_listing_detail(p_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', l.id,
    'owner_id', l.owner_id,
    'title', l.title,
    'description', l.description,
    'property_type', l.property_type,
    'stay_types', l.stay_types,
    'price_night', l.price_night,
    'price_month', l.price_month,
    'advance_months', l.advance_months,
    'deposit_amount', l.deposit_amount,
    'bedrooms', l.bedrooms,
    'bathrooms', l.bathrooms,
    'furnished', l.furnished,
    'amenities', l.amenities,
    'city_id', l.city_id,
    'city_name', c.name,
    'neighbourhood_id', l.neighbourhood_id,
    'neighbourhood_name', n.name,
    'address_hint', l.address_hint,
    'lat', extensions.st_y(l.location::extensions.geometry),
    'lng', extensions.st_x(l.location::extensions.geometry),
    'status', l.status,
    'available_from', l.available_from,
    'is_curated', l.is_curated,
    'contact_phone', case when l.owner_id = (select auth.uid()) or public.is_admin() then l.contact_phone end,
    'contact_whatsapp', case when l.owner_id = (select auth.uid()) or public.is_admin() then l.contact_whatsapp end,
    'has_phone', coalesce(l.contact_phone, pr.phone) is not null,
    'has_whatsapp', coalesce(l.contact_whatsapp, pr.whatsapp) is not null,
    'published_at', l.published_at,
    'updated_at', l.updated_at,
    'photos', coalesce((
      select jsonb_agg(
        jsonb_build_object('id', ph.id, 'path', ph.path, 'position', ph.position)
        order by ph.position, ph.created_at
      )
      from public.listing_photos ph
      where ph.listing_id = l.id
    ), '[]'::jsonb),
    'publisher', jsonb_build_object(
      'id', pr.id,
      'full_name', pr.full_name,
      'business_name', pr.business_name,
      'account_type', pr.account_type,
      'verified', pr.verification_status = 'verified',
      'avatar_path', pr.avatar_path,
      'member_since', pr.created_at
    )
  )
  from public.listings l
  join public.cities c on c.id = l.city_id
  left join public.neighbourhoods n on n.id = l.neighbourhood_id
  join public.profiles pr on pr.id = l.owner_id
  where l.id = p_id
    and (l.status = 'published' or l.owner_id = (select auth.uid()) or public.is_admin());
$$;

-- Phone and WhatsApp of a published listing: signed-in users only (limits number scraping).
create or replace function public.get_listing_contact(p_listing_id uuid)
returns table (phone text, whatsapp text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'sign in to see contact details' using errcode = '28000';
  end if;
  return query
    select coalesce(l.contact_phone, pr.phone), coalesce(l.contact_whatsapp, pr.whatsapp, l.contact_phone, pr.phone)
    from public.listings l
    join public.profiles pr on pr.id = l.owner_id
    where l.id = p_listing_id
      and (l.status = 'published' or l.owner_id = (select auth.uid()) or public.is_admin());
end;
$$;

-- ---------------------------------------------------------------------------
-- Chat
-- ---------------------------------------------------------------------------
create or replace function public.start_conversation(p_listing_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_owner uuid;
  v_curated boolean;
  v_status public.listing_status;
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'sign in to send a message' using errcode = '28000';
  end if;

  select l.owner_id, l.is_curated, l.status into v_owner, v_curated, v_status
  from public.listings l where l.id = p_listing_id;

  if not found or v_status <> 'published' then
    raise exception 'listing not available' using errcode = 'P0002';
  end if;
  if v_curated then
    raise exception 'this hotel cannot receive messages yet' using errcode = 'P0001';
  end if;
  if v_owner = v_uid then
    raise exception 'you cannot message your own listing' using errcode = 'P0001';
  end if;

  insert into public.conversations (listing_id, seeker_id, publisher_id)
  values (p_listing_id, v_uid, v_owner)
  on conflict (listing_id, seeker_id) do update set listing_id = excluded.listing_id
  returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.my_conversations(p_conversation_id uuid default null)
returns table (
  id uuid,
  listing_id uuid,
  listing_title text,
  cover_path text,
  property_type public.property_type,
  other_id uuid,
  other_name text,
  other_business_name text,
  other_verified boolean,
  i_am_publisher boolean,
  last_message_at timestamptz,
  last_message_preview text,
  unread boolean,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    c.id,
    c.listing_id,
    l.title,
    (
      select ph.path from public.listing_photos ph
      where ph.listing_id = l.id order by ph.position, ph.created_at limit 1
    ),
    l.property_type,
    o.id,
    o.full_name,
    o.business_name,
    o.verification_status = 'verified',
    c.publisher_id = me.uid,
    c.last_message_at,
    c.last_message_preview,
    c.last_message_at is not null
      and c.last_sender_id is distinct from me.uid
      and c.last_message_at > coalesce(
        case when c.publisher_id = me.uid then c.publisher_last_read_at else c.seeker_last_read_at end,
        '-infinity'::timestamptz
      ),
    c.created_at
  from (select (select auth.uid()) as uid) me
  join public.conversations c on me.uid in (c.seeker_id, c.publisher_id)
  join public.listings l on l.id = c.listing_id
  join public.profiles o on o.id = case when c.publisher_id = me.uid then c.seeker_id else c.publisher_id end
  where p_conversation_id is null or c.id = p_conversation_id
  order by coalesce(c.last_message_at, c.created_at) desc;
$$;

create or replace function public.mark_conversation_read(p_conversation_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.conversations c
  set seeker_last_read_at = case when c.seeker_id = (select auth.uid()) then now() else c.seeker_last_read_at end,
      publisher_last_read_at = case when c.publisher_id = (select auth.uid()) then now() else c.publisher_last_read_at end
  where c.id = p_conversation_id
    and (select auth.uid()) in (c.seeker_id, c.publisher_id);
$$;

-- ---------------------------------------------------------------------------
-- Admin moderation
-- ---------------------------------------------------------------------------
create or replace function public.review_verification(p_request_id uuid, p_approve boolean, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_type public.account_type;
  v_business text;
begin
  if not public.is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;

  update public.verification_requests r
  set status = case when p_approve then 'approved' else 'rejected' end::public.request_status,
      reviewer_id = (select auth.uid()),
      review_note = p_note,
      reviewed_at = now()
  where r.id = p_request_id and r.status = 'pending'
  returning r.user_id, r.account_type, r.business_name into v_user, v_type, v_business;

  if v_user is null then
    raise exception 'request not found or already reviewed' using errcode = 'P0002';
  end if;

  update public.profiles p
  set verification_status = case when p_approve then 'verified' else 'rejected' end::public.verification_status,
      account_type = case when p_approve then v_type else p.account_type end,
      business_name = case when p_approve then coalesce(v_business, p.business_name) else p.business_name end
  where p.id = v_user;
end;
$$;

create or replace function public.review_claim(p_claim_id uuid, p_approve boolean, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_listing uuid;
  v_claimant uuid;
begin
  if not public.is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;

  update public.hotel_claims h
  set status = case when p_approve then 'approved' else 'rejected' end::public.request_status,
      reviewer_id = (select auth.uid()),
      review_note = p_note,
      reviewed_at = now()
  where h.id = p_claim_id and h.status = 'pending'
  returning h.listing_id, h.claimant_id into v_listing, v_claimant;

  if v_listing is null then
    raise exception 'claim not found or already reviewed' using errcode = 'P0002';
  end if;

  if p_approve then
    -- The hotel now manages its own page.
    update public.listings set owner_id = v_claimant, is_curated = false where id = v_listing;

    update public.profiles p
    set account_type = 'hotel',
        verification_status = 'verified',
        business_name = coalesce(p.business_name, (select l.title from public.listings l where l.id = v_listing))
    where p.id = v_claimant;

    update public.hotel_claims h
    set status = 'rejected', review_note = 'Another claim was approved',
        reviewer_id = (select auth.uid()), reviewed_at = now()
    where h.listing_id = v_listing and h.status = 'pending';
  end if;
end;
$$;

create or replace function public.resolve_report(
  p_report_id uuid,
  p_status public.report_status,
  p_archive_listing boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_listing uuid;
begin
  if not public.is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;
  if p_status = 'open' then
    raise exception 'choose resolved or dismissed' using errcode = '22023';
  end if;

  update public.reports r
  set status = p_status, resolved_by = (select auth.uid()), resolved_at = now()
  where r.id = p_report_id
  returning r.listing_id into v_listing;

  if v_listing is null then
    raise exception 'report not found' using errcode = 'P0002';
  end if;

  if p_archive_listing then
    update public.listings set status = 'archived' where id = v_listing;
  end if;
end;
$$;

-- Admin RPCs are useless to visitors; keep them off the anonymous API surface.
revoke execute on function public.review_verification(uuid, boolean, text) from anon, public;
revoke execute on function public.review_claim(uuid, boolean, text) from anon, public;
revoke execute on function public.resolve_report(uuid, public.report_status, boolean) from anon, public;
revoke execute on function public.start_conversation(uuid) from anon, public;
revoke execute on function public.mark_conversation_read(uuid) from anon, public;
revoke execute on function public.my_conversations(uuid) from anon, public;
revoke execute on function public.get_listing_contact(uuid) from anon, public;
grant execute on function public.review_verification(uuid, boolean, text) to authenticated;
grant execute on function public.review_claim(uuid, boolean, text) to authenticated;
grant execute on function public.resolve_report(uuid, public.report_status, boolean) to authenticated;
grant execute on function public.start_conversation(uuid) to authenticated;
grant execute on function public.mark_conversation_read(uuid) to authenticated;
grant execute on function public.my_conversations(uuid) to authenticated;
grant execute on function public.get_listing_contact(uuid) to authenticated;
