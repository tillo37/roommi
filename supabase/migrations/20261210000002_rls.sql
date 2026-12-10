-- Jip — Row Level Security. Every table has RLS enabled; nothing is reachable without a policy.
-- `(select auth.uid())` is wrapped in a subselect so Postgres evaluates it once per statement.

-- Helpers (security definer so they can read tables the caller can't, search_path pinned).
create or replace function public.is_lease_party(p_lease uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.leases l
    where l.id = p_lease and (select auth.uid()) in (l.tenant_id, l.landlord_id)
  );
$$;

create or replace function public.is_conversation_party(p_conv uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.conversations c
    where c.id = p_conv and (select auth.uid()) in (c.tenant_id, c.landlord_id)
  );
$$;

create or replace function public.owns_listing(p_listing uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.listings where id = p_listing and owner_id = (select auth.uid()));
$$;

create or replace function public.is_landlord() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'landlord');
$$;

revoke execute on function public.is_lease_party(uuid), public.is_conversation_party(uuid),
  public.owns_listing(uuid), public.is_landlord() from public, anon;
grant execute on function public.is_lease_party(uuid), public.is_conversation_party(uuid),
  public.owns_listing(uuid), public.is_landlord() to authenticated;

alter table public.profiles             enable row level security;
alter table public.listings             enable row level security;
alter table public.listing_photos       enable row level security;
alter table public.viewing_checklists   enable row level security;
alter table public.favorites            enable row level security;
alter table public.viewing_requests     enable row level security;
alter table public.conversations        enable row level security;
alter table public.messages             enable row level security;
alter table public.message_translations enable row level security;
alter table public.leases               enable row level security;
alter table public.payments             enable row level security;
alter table public.deposits             enable row level security;
alter table public.deposit_events       enable row level security;
alter table public.move_out_reports     enable row level security;

-- ── profiles: public display info is readable by signed-in users; edit only yourself ──
create policy "profiles: signed-in users can read" on public.profiles
  for select to authenticated using (true);
create policy "profiles: update own" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
-- Role changes go through a server-side admin flow, not the client.
revoke update (role, phone_verified) on public.profiles from authenticated;

-- ── listings: anyone sees published; owners see and manage their own ──
create policy "listings: read published" on public.listings
  for select to anon, authenticated using (status = 'published');
create policy "listings: owner reads own" on public.listings
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "listings: landlord inserts own" on public.listings
  for insert to authenticated with check (owner_id = (select auth.uid()) and public.is_landlord());
create policy "listings: owner updates" on public.listings
  for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "listings: owner deletes" on public.listings
  for delete to authenticated using (owner_id = (select auth.uid()));

-- ── listing_photos & viewing_checklists: follow the parent listing ──
create policy "listing_photos: read if listing visible" on public.listing_photos
  for select to anon, authenticated using (
    exists (select 1 from public.listings l where l.id = listing_id and (l.status = 'published' or l.owner_id = (select auth.uid())))
  );
create policy "listing_photos: owner writes" on public.listing_photos
  for all to authenticated using (public.owns_listing(listing_id)) with check (public.owns_listing(listing_id));

create policy "viewing_checklists: read if listing visible" on public.viewing_checklists
  for select to anon, authenticated using (
    exists (select 1 from public.listings l where l.id = listing_id and (l.status = 'published' or l.owner_id = (select auth.uid())))
  );
create policy "viewing_checklists: owner writes" on public.viewing_checklists
  for all to authenticated using (public.owns_listing(listing_id)) with check (public.owns_listing(listing_id));

-- ── favorites: private to the user ──
create policy "favorites: own rows" on public.favorites
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ── viewing_requests: tenant creates for a published listing; both parties read; landlord responds ──
create policy "viewing_requests: parties read" on public.viewing_requests
  for select to authenticated using ((select auth.uid()) in (tenant_id, landlord_id));
create policy "viewing_requests: tenant creates" on public.viewing_requests
  for insert to authenticated with check (
    tenant_id = (select auth.uid())
    and status = 'pending' and accepted_slot is null
    and exists (select 1 from public.listings l where l.id = listing_id and l.status = 'published' and l.owner_id = landlord_id)
  );
create policy "viewing_requests: landlord responds" on public.viewing_requests
  for update to authenticated using (landlord_id = (select auth.uid())) with check (landlord_id = (select auth.uid()));
create policy "viewing_requests: tenant cancels" on public.viewing_requests
  for update to authenticated using (tenant_id = (select auth.uid())) with check (tenant_id = (select auth.uid()) and status = 'cancelled');

-- ── conversations: tenant opens one per published listing; parties read ──
create policy "conversations: parties read" on public.conversations
  for select to authenticated using ((select auth.uid()) in (tenant_id, landlord_id));
create policy "conversations: tenant starts" on public.conversations
  for insert to authenticated with check (
    tenant_id = (select auth.uid())
    and exists (select 1 from public.listings l where l.id = listing_id and l.status = 'published' and l.owner_id = landlord_id)
  );

-- ── messages: parties read; you can only send as yourself; immutable ──
create policy "messages: parties read" on public.messages
  for select to authenticated using (public.is_conversation_party(conversation_id));
create policy "messages: party sends as self" on public.messages
  for insert to authenticated with check (sender_id = (select auth.uid()) and public.is_conversation_party(conversation_id));

-- ── message_translations: parties read; written only by the server (service role bypasses RLS) ──
create policy "message_translations: parties read" on public.message_translations
  for select to authenticated using (
    exists (select 1 from public.messages m where m.id = message_id and public.is_conversation_party(m.conversation_id))
  );

-- ── leases / payments / deposits / events / move-out ──
-- Reads: both parties. Money-state writes (payments, deposits, deposit_events) go through server
-- routes using the service role after the state machine validates them, so clients get no write policies.
create policy "leases: parties read" on public.leases
  for select to authenticated using ((select auth.uid()) in (tenant_id, landlord_id));
create policy "leases: landlord creates" on public.leases
  for insert to authenticated with check (landlord_id = (select auth.uid()) and public.owns_listing(listing_id));

create policy "payments: parties read" on public.payments
  for select to authenticated using (public.is_lease_party(lease_id));

create policy "deposits: parties read" on public.deposits
  for select to authenticated using (public.is_lease_party(lease_id));

create policy "deposit_events: parties read" on public.deposit_events
  for select to authenticated using (
    exists (select 1 from public.deposits d where d.id = deposit_id and public.is_lease_party(d.lease_id))
  );

create policy "move_out_reports: parties read" on public.move_out_reports
  for select to authenticated using (public.is_lease_party(lease_id));
create policy "move_out_reports: parties create" on public.move_out_reports
  for insert to authenticated with check (public.is_lease_party(lease_id));
create policy "move_out_reports: parties update" on public.move_out_reports
  for update to authenticated using (public.is_lease_party(lease_id)) with check (public.is_lease_party(lease_id));

-- Realtime: stream new chat messages (RLS still applies to subscribers).
alter publication supabase_realtime add table public.messages;
