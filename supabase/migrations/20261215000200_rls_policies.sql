-- Row Level Security: every table is locked down; access is granted explicitly below.
-- `(select auth.uid())` is wrapped in a sub-select so Postgres evaluates it once per query.

alter table public.cities enable row level security;
alter table public.neighbourhoods enable row level security;
alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.listing_photos enable row level security;
alter table public.favorites enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.reports enable row level security;
alter table public.verification_requests enable row level security;
alter table public.hotel_claims enable row level security;

-- Reference data: readable by everyone, writable by admins.
create policy "cities are public" on public.cities for select to anon, authenticated using (true);
create policy "admins manage cities" on public.cities for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "neighbourhoods are public" on public.neighbourhoods for select to anon, authenticated using (true);
create policy "admins manage neighbourhoods" on public.neighbourhoods for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Profiles hold phone numbers: only the owner and admins read them directly.
-- Public publisher info is served by security-definer RPCs that return safe columns only.
create policy "read own profile" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_admin());
create policy "update own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid()) or public.is_admin())
  with check (id = (select auth.uid()) or public.is_admin());

-- Listings: anyone can browse published listings; owners manage theirs; admins manage all.
create policy "browse published listings" on public.listings for select to anon, authenticated
  using (status = 'published' or owner_id = (select auth.uid()) or public.is_admin());
create policy "publishers create listings" on public.listings for insert to authenticated
  with check (public.is_publisher() and (owner_id = (select auth.uid()) or public.is_admin()));
create policy "owners update listings" on public.listings for update to authenticated
  using (owner_id = (select auth.uid()) or public.is_admin())
  with check (owner_id = (select auth.uid()) or public.is_admin());
create policy "owners delete listings" on public.listings for delete to authenticated
  using (owner_id = (select auth.uid()) or public.is_admin());

-- Photos follow their listing.
create policy "photos visible with listing" on public.listing_photos for select to anon, authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id));
create policy "owners manage photos" on public.listing_photos for all to authenticated
  using (exists (
    select 1 from public.listings l
    where l.id = listing_id and (l.owner_id = (select auth.uid()) or public.is_admin())
  ))
  with check (exists (
    select 1 from public.listings l
    where l.id = listing_id and (l.owner_id = (select auth.uid()) or public.is_admin())
  ));

-- Favorites are private to their user.
create policy "own favorites" on public.favorites for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Conversations are created by the start_conversation() RPC; members read and update read markers.
create policy "members read conversations" on public.conversations for select to authenticated
  using ((select auth.uid()) in (seeker_id, publisher_id));

-- Messages: members read and send; nobody edits or deletes (keeps a trustworthy record).
create policy "members read messages" on public.messages for select to authenticated
  using (public.is_conversation_member(conversation_id));
create policy "members send messages" on public.messages for insert to authenticated
  with check (sender_id = (select auth.uid()) and public.is_conversation_member(conversation_id));

-- Reports: anyone signed in can report; reporters see their own; admins see all.
create policy "create reports" on public.reports for insert to authenticated
  with check (reporter_id = (select auth.uid()) and status = 'open');
create policy "read own reports" on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()) or public.is_admin());

-- Verification requests: users submit for themselves; admins review through review_verification().
-- Documents must sit in the requester's own storage folder ("<uid>/…"), so nobody can
-- point the admins at someone else's files.
create policy "submit own verification" on public.verification_requests for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'pending'
    and reviewer_id is null
    and not exists (
      select 1 from unnest(document_paths) as p(path)
      where p.path not like (select auth.uid())::text || '/%'
    )
  );
create policy "read own verification" on public.verification_requests for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

-- Hotel claims: only on curated hotel listings.
create policy "submit hotel claim" on public.hotel_claims for insert to authenticated
  with check (
    claimant_id = (select auth.uid())
    and status = 'pending'
    and reviewer_id is null
    and not exists (
      select 1 from unnest(document_paths) as p(path)
      where p.path not like (select auth.uid())::text || '/%'
    )
    and exists (select 1 from public.listings l where l.id = listing_id and l.is_curated)
  );
create policy "read own hotel claims" on public.hotel_claims for select to authenticated
  using (claimant_id = (select auth.uid()) or public.is_admin());
