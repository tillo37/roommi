-- Moving help: tenants' requests for moving quotes (not applied automatically — see README).

create table public.moving_requests (
  id                       uuid primary key default gen_random_uuid(),
  tenant_id                uuid not null references public.profiles (id) on delete cascade,
  lease_id                 uuid references public.leases (id) on delete set null,
  from_address             text not null check (char_length(from_address) between 2 and 200),
  to_address               text not null check (char_length(to_address) between 2 and 200),
  move_date                date not null,
  home_size                text not null check (home_size in ('goshiwon', 'one_room', 'two_room')),
  service                  text not null check (service in ('van_only', 'van_helper', 'semi_packing', 'full_packing', 'storage')),
  distance                 text not null check (distance in ('same_city', 'nearby_city', 'long_distance')),
  floors_without_elevator  smallint not null default 0 check (floors_without_elevator between 0 and 30),
  storage_days             smallint check (storage_days between 1 and 365),
  contact_language         public.language_code not null,
  note                     text check (char_length(note) <= 500),
  estimate_min             integer not null check (estimate_min >= 0),
  estimate_max             integer not null check (estimate_max >= estimate_min),
  status                   text not null default 'submitted' check (status in ('submitted', 'cancelled')),
  created_at               timestamptz not null default now()
);
create index moving_requests_tenant_idx on public.moving_requests (tenant_id, created_at desc);

alter table public.moving_requests enable row level security;

-- Only the tenant sees and manages their own requests. Partner movers will get access through a
-- server-side integration (service role), never directly.
create policy "moving_requests: owner reads" on public.moving_requests
  for select to authenticated using (tenant_id = (select auth.uid()));
create policy "moving_requests: owner creates" on public.moving_requests
  for insert to authenticated with check (
    tenant_id = (select auth.uid())
    and status = 'submitted'
    and (lease_id is null or exists (
      select 1 from public.leases l where l.id = lease_id and l.tenant_id = (select auth.uid())
    ))
  );
create policy "moving_requests: owner cancels" on public.moving_requests
  for update to authenticated using (tenant_id = (select auth.uid()))
  with check (tenant_id = (select auth.uid()) and status = 'cancelled');
