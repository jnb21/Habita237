-- Local demo data only (runs on `supabase db reset`, never on the hosted project).
-- Sign in locally with these test numbers (code 123456, see supabase/config.jsonc):
--   6 90 00 00 01  Admin (owner account, admin rights)
--   6 90 00 00 02  Marie, verified agency "Immo Wouri" (Douala)
--   6 90 00 00 03  Paul, home seeker
-- 6 90 00 00 04 (Jean, unverified owner in Yaoundé) has no test code.
-- Demo hotels are fictional ("Démo"): real hotels are added by admins or imported from a CSV.

insert into auth.users (
  instance_id, id, aud, role, phone, phone_confirmed_at, encrypted_password,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  phone_change, phone_change_token, email_change_token_current, reauthentication_token
)
select
  '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.phone, now(), '',
  '{"provider":"phone","providers":["phone"]}', '{}', now() - interval '90 days', now(),
  '', '', '', '', '', '', '', ''
from (values
  ('00000000-0000-4000-a000-000000000001'::uuid, '237690000001'),
  ('00000000-0000-4000-a000-000000000002'::uuid, '237690000002'),
  ('00000000-0000-4000-a000-000000000003'::uuid, '237690000003'),
  ('00000000-0000-4000-a000-000000000004'::uuid, '237690000004')
) as u (id, phone);

insert into auth.identities (id, provider_id, user_id, identity_data, provider, created_at, updated_at, last_sign_in_at)
select gen_random_uuid(), u.id::text, u.id,
  jsonb_build_object('sub', u.id::text, 'phone', u.phone, 'phone_verified', true),
  'phone', now(), now(), now()
from auth.users u
where u.id::text like '00000000-0000-4000-a000-%';

-- Profiles were created by the on_auth_user_created trigger; fill them in.
update public.profiles set full_name = 'Admin Habita', account_type = 'owner', verification_status = 'verified',
  is_admin = true, onboarded = true
where id = '00000000-0000-4000-a000-000000000001';
update public.profiles set full_name = 'Marie Ngo', account_type = 'agency', business_name = 'Immo Wouri',
  verification_status = 'verified', onboarded = true
where id = '00000000-0000-4000-a000-000000000002';
update public.profiles set full_name = 'Paul Mbarga', account_type = 'seeker', onboarded = true
where id = '00000000-0000-4000-a000-000000000003';
update public.profiles set full_name = 'Jean Fotso', account_type = 'owner', onboarded = true
where id = '00000000-0000-4000-a000-000000000004';

-- Helper for readable inserts below.
create temporary table demo_listings (
  owner text, title text, description text, ptype public.property_type, stays public.stay_type[],
  night int, month int, advance smallint, deposit int, beds smallint, baths smallint, furnished boolean,
  amenities text[], city text, quartier text, hint text, dlat double precision, dlng double precision,
  curated boolean default false, phone text default null, days_ago int default 3
);

insert into demo_listings values
  -- Douala, Immo Wouri (verified agency)
  ('2', 'Studio meublé moderne à Akwa', 'Studio lumineux, entièrement meublé, au cœur d''Akwa. Climatisation, wifi fibre, gardien 24h/24. Idéal pour séjours d''affaires.', 'studio', '{short,mid}', 25000, 350000, 1, 0, 0, 1, true, '{wifi,ac,security,water,prepaid_meter}', 'douala', 'Akwa', 'Derrière l''hôtel de ville', 0.0010, 0.0012, false, null, 1),
  ('2', 'Appartement 3 chambres à Bonapriso', 'Bel appartement de standing, 3 chambres dont 2 autoclimatisées, salon spacieux, cuisine équipée, parking sécurisé.', 'apartment', '{long}', null, 450000, 6, 450000, 3, 2, false, '{parking,security,water,generator,fenced}', 'douala', 'Bonapriso', 'Rue Njo-Njo', -0.0008, 0.0010, false, null, 2),
  ('2', 'Villa avec piscine à Bonamoussadi', 'Villa duplex 5 chambres, piscine, grand jardin, groupe électrogène, forage. Quartier calme et résidentiel.', 'villa', '{mid,long}', null, 1200000, 6, 1200000, 5, 4, true, '{pool,parking,security,generator,water,fenced,ac}', 'douala', 'Bonamoussadi', 'Près du carrefour Kotto', 0.0015, -0.0010, false, null, 4),
  ('2', 'Chambre moderne à Makepe', 'Chambre moderne avec douche interne, compteur prépayé individuel. Proche des transports.', 'room', '{long}', null, 45000, 6, 0, 1, 1, false, '{water,prepaid_meter}', 'douala', 'Makepe', 'Makepe Missoké', -0.0012, 0.0005, false, null, 6),
  ('2', 'Appartement meublé à Bonanjo', 'Deux chambres meublées, vue sur le Wouri, à 5 minutes des banques et administrations.', 'apartment', '{short,mid,long}', 45000, 650000, 3, 300000, 2, 2, true, '{wifi,ac,security,parking,generator}', 'douala', 'Bonanjo', 'Face à la pharmacie du Centre', 0.0006, -0.0008, false, null, 1),
  ('2', 'Studio à Kotto', 'Studio neuf, cuisine américaine, carrelage, eau courante et forage.', 'studio', '{long}', null, 80000, 6, 80000, 0, 1, false, '{water,prepaid_meter,fenced}', 'douala', 'Kotto', 'Kotto Bloc', 0.0004, 0.0007, false, null, 9),
  ('2', 'Maison familiale à Logpom', 'Maison de plain-pied, 4 chambres, cour clôturée, parking pour 2 voitures.', 'house', '{long}', null, 300000, 6, 300000, 4, 2, false, '{parking,fenced,water,security}', 'douala', 'Logpom', 'Logpom Basson', -0.0005, -0.0011, false, null, 12),
  -- Yaoundé, Jean (unverified owner)
  ('4', 'Studio étudiant à Ngoa-Ekellé', 'Studio propre près de l''université de Yaoundé I. Eau et électricité incluses.', 'studio', '{long}', null, 60000, 3, 0, 0, 1, false, '{water,prepaid_meter}', 'yaounde', 'Ngoa-Ekellé', 'Montée de l''université', 0.0008, 0.0004, false, null, 5),
  ('4', 'Appartement 2 chambres à Bastos', 'Appartement de standing dans le quartier des ambassades, sécurité 24h/24.', 'apartment', '{mid,long}', null, 550000, 3, 550000, 2, 2, true, '{security,parking,ac,generator,wifi}', 'yaounde', 'Bastos', 'Près de l''ambassade', -0.0006, 0.0009, false, null, 3),
  ('4', 'Chambre meublée à Biyem-Assi', 'Chambre meublée dans une maison calme, cuisine partagée, idéale pour stagiaires.', 'room', '{short,mid}', 10000, 90000, 1, 0, 1, 1, true, '{wifi,water}', 'yaounde', 'Biyem-Assi', 'Carrefour Biyem-Assi', 0.0010, -0.0006, false, null, 8),
  ('4', 'Maison à Odza', 'Grande maison neuve, 3 chambres, cour, quartier en plein développement.', 'house', '{long}', null, 200000, 6, 200000, 3, 2, false, '{fenced,water,parking}', 'yaounde', 'Odza', 'Odza Borne 10', -0.0010, 0.0010, false, null, 15),
  -- Admin-curated demo hotels (fictional names, fictional numbers)
  ('1', 'Hôtel Démo Bonanjo', 'Hôtel d''affaires fictif pour la démo : chambres climatisées, restaurant, wifi.', 'hotel', '{short}', 45000, null, null, null, 1, 1, true, '{wifi,ac,restaurant,parking,security,generator}', 'douala', 'Bonanjo', 'Boulevard de la Liberté', -0.0010, 0.0004, true, '+237690000101', 20),
  ('1', 'Résidence Démo Akwa', 'Appart-hôtel fictif pour la démo, studios et suites à la nuitée.', 'guesthouse', '{short,mid}', 30000, 550000, null, null, 1, 1, true, '{wifi,ac,security,generator}', 'douala', 'Akwa', 'Rue Joss', -0.0004, -0.0006, true, '+237690000102', 20),
  ('1', 'Hôtel Démo Bastos', 'Hôtel fictif pour la démo, avec piscine et salle de conférence.', 'hotel', '{short}', 65000, null, null, null, 1, 1, true, '{wifi,ac,pool,restaurant,parking,security}', 'yaounde', 'Bastos', 'Rue des ambassades', 0.0005, -0.0004, true, '+237690000103', 20),
  ('1', 'Auberge Démo Kribi Plage', 'Auberge fictive pour la démo, face à la mer.', 'guesthouse', '{short}', 20000, null, null, null, 1, 1, true, '{wifi,restaurant,beach}', 'kribi', 'Mpangou', 'Route de la plage', 0.0003, 0.0003, true, '+237690000104', 20);

insert into public.listings (
  owner_id, title, description, property_type, stay_types, price_night, price_month, advance_months,
  deposit_amount, bedrooms, bathrooms, furnished, amenities, city_id, neighbourhood_id, address_hint,
  location, status, is_curated, contact_phone, contact_whatsapp, available_from
)
select
  ('00000000-0000-4000-a000-00000000000' || d.owner)::uuid,
  d.title, d.description, d.ptype, d.stays, d.night, d.month, d.advance, d.deposit, d.beds, d.baths,
  d.furnished, d.amenities, d.city, n.id, d.hint,
  extensions.st_setsrid(extensions.st_makepoint(n.lng + d.dlng, n.lat + d.dlat), 4326)::extensions.geography,
  'published', d.curated, d.phone, d.phone, current_date
from demo_listings d
join public.neighbourhoods n on n.city_id = d.city and n.name = d.quartier;

-- Spread the publication dates so "New this week" and sorting look realistic.
update public.listings l
set published_at = now() - make_interval(days => d.days_ago),
    created_at = now() - make_interval(days => d.days_ago)
from demo_listings d
where l.title = d.title;

-- A draft that must never show up in search.
insert into public.listings (owner_id, title, property_type, stay_types, price_month, city_id, location, status)
values ('00000000-0000-4000-a000-000000000002', 'Brouillon non publié', 'studio', '{long}', 70000, 'douala',
  extensions.st_setsrid(extensions.st_makepoint(9.70, 4.05), 4326)::extensions.geography, 'draft');

-- Paul saved two homes.
insert into public.favorites (user_id, listing_id)
select '00000000-0000-4000-a000-000000000003', id from public.listings
where title in ('Studio meublé moderne à Akwa', 'Appartement 2 chambres à Bastos');

-- A conversation between Paul and Immo Wouri.
insert into public.conversations (id, listing_id, seeker_id, publisher_id)
select '00000000-0000-4000-b000-000000000001', id,
  '00000000-0000-4000-a000-000000000003', '00000000-0000-4000-a000-000000000002'
from public.listings where title = 'Studio meublé moderne à Akwa';

insert into public.messages (conversation_id, sender_id, body, created_at) values
  ('00000000-0000-4000-b000-000000000001', '00000000-0000-4000-a000-000000000003',
   'Bonjour, le studio est-il disponible à partir du 1er du mois ?', now() - interval '2 hours'),
  ('00000000-0000-4000-b000-000000000001', '00000000-0000-4000-a000-000000000002',
   'Bonjour Paul, oui il est disponible. Voulez-vous le visiter demain ?', now() - interval '90 minutes');

drop table demo_listings;
