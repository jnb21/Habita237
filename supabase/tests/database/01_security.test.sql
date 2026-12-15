-- Row Level Security and RPC tests. Run with: npm run db:test
-- Uses the demo users from supabase/seed.sql:
--   ...0001 admin, ...0002 Marie (verified agency), ...0003 Paul (seeker), ...0004 Jean (owner)
begin;
select plan(30);

-- ---------------------------------------------------------------------------
-- Visitors (anon)
-- ---------------------------------------------------------------------------
set local role anon;
set local request.jwt.claims to '{"role":"anon"}';

select is((select count(*)::int from public.listings where status = 'draft'), 0,
  'visitors never see draft listings');
select ok((select count(*) from public.search_listings()) >= 15,
  'visitors can search published listings');
-- search_listings is security definer (RLS does not apply inside), so its own status filter is the guard.
select is((select count(*)::int from public.search_listings(p_query => 'Brouillon')), 0,
  'search never returns draft listings');
select is((select count(*)::int from public.profiles), 0,
  'visitors cannot read profiles (phone numbers)');
select throws_ok($$ select * from public.get_listing_contact(
    (select id from public.listings where title = 'Studio meublé moderne à Akwa')) $$,
  '42501', null, 'visitors cannot fetch contact numbers');
select ok(public.get_listing_detail((select id from public.listings where title = 'Studio meublé moderne à Akwa')) is not null,
  'visitors can open a published listing');
select is(public.get_listing_detail((select id from public.listings where title = 'Brouillon non publié')), null,
  'visitors cannot open a draft');

-- ---------------------------------------------------------------------------
-- Paul, a home seeker
-- ---------------------------------------------------------------------------
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-4000-a000-000000000003","role":"authenticated"}';

select is((select phone from public.profiles where id = '00000000-0000-4000-a000-000000000003'), '+237690000003',
  'a user reads their own profile');
select is((select count(*)::int from public.profiles where id <> '00000000-0000-4000-a000-000000000003'), 0,
  'a user cannot read other profiles');
select throws_ok($$ update public.profiles set is_admin = true where id = '00000000-0000-4000-a000-000000000003' $$,
  '42501', null, 'a user cannot make themselves admin');
select throws_ok($$ update public.profiles set verification_status = 'verified' where id = '00000000-0000-4000-a000-000000000003' $$,
  '42501', null, 'a user cannot give themselves the verified badge');
select throws_ok($$ insert into public.listings (title, property_type, stay_types, price_month, city_id, location)
    values ('Annonce de Paul', 'studio', '{long}', 50000, 'douala', 'SRID=4326;POINT(9.7 4.05)') $$,
  '42501', null, 'a seeker account cannot publish');

update public.listings set title = 'Piraté' where title = 'Appartement 3 chambres à Bonapriso';
select is((select count(*)::int from public.listings where title = 'Piraté'), 0,
  'a user cannot edit someone else''s listing');

select is((select whatsapp from public.get_listing_contact(
    (select id from public.listings where title = 'Studio meublé moderne à Akwa'))), '+237690000002',
  'signed-in users get the publisher WhatsApp');
select is((select count(*)::int from public.messages where conversation_id = '00000000-0000-4000-b000-000000000001'), 2,
  'conversation members read their messages');
select is(public.start_conversation((select id from public.listings where title = 'Studio meublé moderne à Akwa')),
  '00000000-0000-4000-b000-000000000001'::uuid,
  'starting a conversation again returns the existing one');
select throws_ok($$ select public.start_conversation((select id from public.listings where title = 'Hôtel Démo Bonanjo')) $$,
  'P0001', null, 'curated hotels cannot receive chat messages until claimed');
select throws_ok($$ select public.review_verification(gen_random_uuid(), true) $$,
  '42501', null, 'non-admins cannot review verifications');

-- ---------------------------------------------------------------------------
-- Jean, not part of Paul's conversation
-- ---------------------------------------------------------------------------
set local request.jwt.claims to '{"sub":"00000000-0000-4000-a000-000000000004","role":"authenticated"}';

select is((select count(*)::int from public.messages where conversation_id = '00000000-0000-4000-b000-000000000001'), 0,
  'outsiders cannot read a conversation');
select throws_ok($$ insert into public.messages (conversation_id, body)
    values ('00000000-0000-4000-b000-000000000001', 'spam') $$,
  '42501', null, 'outsiders cannot post into a conversation');
select throws_ok($$ insert into public.verification_requests (account_type, document_paths)
    values ('owner', array['00000000-0000-4000-a000-000000000002/verification/id.jpg']) $$,
  '42501', null, 'verification documents must be in your own folder');
select lives_ok($$ insert into public.verification_requests (account_type, document_paths)
    values ('owner', array['00000000-0000-4000-a000-000000000004/verification/id.jpg']) $$,
  'an owner can ask for verification with their own documents');
select is((select verification_status::text from public.profiles where id = '00000000-0000-4000-a000-000000000004'),
  'pending', 'asking for verification marks the profile as pending');

-- ---------------------------------------------------------------------------
-- Marie, a verified agency
-- ---------------------------------------------------------------------------
set local request.jwt.claims to '{"sub":"00000000-0000-4000-a000-000000000002","role":"authenticated"}';

update public.listings set is_curated = true where title = 'Studio à Kotto';
select is((select is_curated from public.listings where title = 'Studio à Kotto'), false,
  'publishers cannot mark their listing as curated');
select lives_ok($$ insert into public.hotel_claims (listing_id, note)
    values ((select id from public.listings where title = 'Hôtel Démo Bonanjo'), 'Je suis la gérante') $$,
  'a user can claim a curated hotel');
select throws_ok($$ insert into public.hotel_claims (listing_id)
    values ((select id from public.listings where title = 'Studio à Kotto')) $$,
  '42501', null, 'only curated listings can be claimed');

-- ---------------------------------------------------------------------------
-- Admin approves the claim: ownership moves to Marie
-- ---------------------------------------------------------------------------
set local request.jwt.claims to '{"sub":"00000000-0000-4000-a000-000000000001","role":"authenticated"}';

select lives_ok($$ select public.review_claim(
    (select id from public.hotel_claims where status = 'pending' limit 1), true, 'Documents OK') $$,
  'admins approve hotel claims');
select is((select owner_id from public.listings where title = 'Hôtel Démo Bonanjo'),
  '00000000-0000-4000-a000-000000000002'::uuid, 'an approved claim transfers the hotel to the claimant');
select is((select is_curated from public.listings where title = 'Hôtel Démo Bonanjo'), false,
  'a claimed hotel is no longer curated');

-- ---------------------------------------------------------------------------
-- Map viewport search
-- ---------------------------------------------------------------------------
select ok(
  (select bool_and(lat between 4.03 and 4.06 and lng between 9.68 and 9.71)
   from public.search_listings(p_min_lat => 4.03, p_min_lng => 9.68, p_max_lat => 4.06, p_max_lng => 9.71)),
  'map search only returns listings inside the visible area');

select * from finish();
rollback;
