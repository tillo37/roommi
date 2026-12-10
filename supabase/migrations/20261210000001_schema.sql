-- Jip — core schema. NOT applied yet: run `supabase db push` (or `supabase start` locally) when wiring Supabase.
-- Money is stored as integer KRW (bigint). Timestamps are timestamptz (UTC).

create extension if not exists pgcrypto;

-- ── Enums ──────────────────────────────────────────────────────────────────────
create type public.user_role as enum ('tenant', 'landlord', 'admin');
create type public.language_code as enum ('en', 'ko', 'uz', 'ru', 'zh', 'vi', 'ja', 'mn');
create type public.room_type as enum ('one_room', 'two_room', 'officetel', 'share_house', 'hasuk');
create type public.listing_status as enum ('draft', 'published', 'archived');
create type public.direction as enum ('N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW');
create type public.level3 as enum ('low', 'medium', 'high');
create type public.mold_level as enum ('none', 'minor', 'visible');
create type public.heating_type as enum ('floor_gas', 'floor_electric', 'central', 'aircon_heater');
create type public.internet_type as enum ('included_fiber', 'included_basic', 'tenant_contracts');
create type public.viewing_mode as enum ('in_person', 'video');
create type public.viewing_status as enum ('pending', 'accepted', 'declined', 'cancelled');
create type public.quick_reply_template as enum ('repair_request', 'rent_date', 'move_out_notice', 'viewing_confirm');
create type public.translation_provider as enum ('claude', 'template', 'demo');
create type public.lease_status as enum ('pending_signature', 'active', 'ended');
create type public.deposit_status as enum ('pending', 'held', 'released_to_landlord', 'refund_requested', 'refunded', 'disputed');

-- ── Helpers ────────────────────────────────────────────────────────────────────
create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ── Profiles (1:1 with auth.users) ─────────────────────────────────────────────
create table public.profiles (
  id                 uuid primary key references auth.users (id) on delete cascade,
  role               public.user_role not null default 'tenant',
  display_name       text not null check (char_length(display_name) between 1 and 80),
  preferred_language public.language_code not null default 'en',
  speaks             public.language_code[] not null default '{}',
  avatar_color       text not null default '#2563eb' check (avatar_color ~ '^#[0-9a-fA-F]{6}$'),
  phone_verified     boolean not null default false,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Create a profile on sign-up. Role/name come from sign-up metadata; role defaults to tenant.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name, role, preferred_language)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), split_part(new.email, '@', 1), 'User'),
    case when new.raw_user_meta_data ->> 'role' = 'landlord' then 'landlord'::public.user_role else 'tenant'::public.user_role end,
    coalesce((new.raw_user_meta_data ->> 'preferred_language')::public.language_code, 'en')
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── Listings ───────────────────────────────────────────────────────────────────
create table public.listings (
  id                   uuid primary key default gen_random_uuid(),
  owner_id             uuid not null references public.profiles (id) on delete cascade,
  status               public.listing_status not null default 'draft',
  title                text not null check (char_length(title) between 5 and 100),
  description          text not null check (char_length(description) between 10 and 2000),
  room_type            public.room_type not null,
  address_ko           text not null,
  area_label           text not null,
  district             text not null,
  lat                  double precision not null check (lat between 33 and 39),
  lng                  double precision not null check (lng between 124 and 132),
  deposit              bigint not null check (deposit >= 0),
  monthly_rent         bigint not null check (monthly_rent >= 0),
  maintenance_fee      bigint not null default 0 check (maintenance_fee >= 0),
  maintenance_includes text[] not null default '{}',
  size_m2              numeric(6, 2) not null check (size_m2 > 0),
  floor                smallint not null check (floor >= -1),
  total_floors         smallint not null check (total_floors >= 1),
  is_semi_basement     boolean generated always as (floor < 0) stored,
  available_from       date not null,
  min_lease_months     smallint not null default 12 check (min_lease_months between 1 and 60),
  video_url            text,
  options              text[] not null default '{}',
  pets_allowed         boolean not null default false,
  smoking_allowed      boolean not null default false,
  flags                text[] not null default '{}',
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  constraint listings_floor_le_total check (floor <= total_floors),
  constraint listings_has_price check (deposit > 0 or monthly_rent > 0)
);
create index listings_published_idx on public.listings (status, district, monthly_rent) where status = 'published';
create index listings_owner_idx on public.listings (owner_id);
create index listings_flags_idx on public.listings using gin (flags);
create trigger listings_updated_at before update on public.listings
  for each row execute function public.set_updated_at();

create table public.listing_photos (
  id           uuid primary key default gen_random_uuid(),
  listing_id   uuid not null references public.listings (id) on delete cascade,
  storage_path text not null, -- object path in the `listing-media` bucket: <owner_id>/<listing_id>/<file>
  caption      text,
  position     smallint not null default 0,
  created_at   timestamptz not null default now()
);
create index listing_photos_listing_idx on public.listing_photos (listing_id, position);

create table public.viewing_checklists (
  listing_id               uuid primary key references public.listings (id) on delete cascade,
  sunlight_direction       public.direction not null,
  water_pressure           public.level3 not null,
  mold_humidity            public.mold_level not null,
  noise_level              public.level3 not null,
  nearest_station          text not null,
  walk_minutes_to_station  smallint not null check (walk_minutes_to_station between 0 and 120),
  nearest_bus_stop_minutes smallint not null check (nearest_bus_stop_minutes between 0 and 60),
  heating_type             public.heating_type not null,
  internet                 public.internet_type not null,
  security                 jsonb not null default '{"doorLock":true,"cctv":false,"intercom":false,"securityGuard":false}',
  notes                    text,
  updated_at               timestamptz not null default now()
);
create trigger viewing_checklists_updated_at before update on public.viewing_checklists
  for each row execute function public.set_updated_at();

create table public.favorites (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  listing_id uuid not null references public.listings (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);
create index favorites_listing_idx on public.favorites (listing_id);

-- ── Viewing requests ───────────────────────────────────────────────────────────
create table public.viewing_requests (
  id            uuid primary key default gen_random_uuid(),
  listing_id    uuid not null references public.listings (id) on delete cascade,
  tenant_id     uuid not null references public.profiles (id) on delete cascade,
  landlord_id   uuid not null references public.profiles (id) on delete cascade,
  mode          public.viewing_mode not null,
  slots         timestamptz[] not null check (cardinality(slots) between 1 and 3),
  accepted_slot timestamptz,
  status        public.viewing_status not null default 'pending',
  note          text check (char_length(note) <= 500),
  created_at    timestamptz not null default now(),
  constraint viewing_accepted_slot_proposed check (accepted_slot is null or accepted_slot = any (slots)),
  constraint viewing_accepted_has_slot check ((status = 'accepted') = (accepted_slot is not null))
);
create index viewing_requests_tenant_idx on public.viewing_requests (tenant_id, created_at desc);
create index viewing_requests_landlord_idx on public.viewing_requests (landlord_id, status);

-- ── Chat ───────────────────────────────────────────────────────────────────────
create table public.conversations (
  id              uuid primary key default gen_random_uuid(),
  listing_id      uuid not null references public.listings (id) on delete cascade,
  tenant_id       uuid not null references public.profiles (id) on delete cascade,
  landlord_id     uuid not null references public.profiles (id) on delete cascade,
  created_at      timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  unique (listing_id, tenant_id)
);
create index conversations_tenant_idx on public.conversations (tenant_id, last_message_at desc);
create index conversations_landlord_idx on public.conversations (landlord_id, last_message_at desc);

create table public.messages (
  id                uuid primary key default gen_random_uuid(),
  conversation_id   uuid not null references public.conversations (id) on delete cascade,
  sender_id         uuid not null references public.profiles (id) on delete cascade,
  original_text     text not null check (char_length(original_text) between 1 and 2000),
  original_language public.language_code not null,
  template_id       public.quick_reply_template,
  created_at        timestamptz not null default now()
);
create index messages_conversation_idx on public.messages (conversation_id, created_at);

create or replace function public.touch_conversation() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.conversations set last_message_at = new.created_at where id = new.conversation_id;
  return new;
end $$;
create trigger messages_touch_conversation after insert on public.messages
  for each row execute function public.touch_conversation();

-- One row per (message, target language): the translation cache key.
create table public.message_translations (
  message_id      uuid not null references public.messages (id) on delete cascade,
  target_language public.language_code not null,
  translated_text text not null,
  provider        public.translation_provider not null,
  created_at      timestamptz not null default now(),
  primary key (message_id, target_language)
);

-- ── Leases & (demo) payments ───────────────────────────────────────────────────
create table public.leases (
  id              uuid primary key default gen_random_uuid(),
  listing_id      uuid not null references public.listings (id) on delete restrict,
  tenant_id       uuid not null references public.profiles (id) on delete restrict,
  landlord_id     uuid not null references public.profiles (id) on delete restrict,
  start_date      date not null,
  end_date        date not null,
  deposit         bigint not null check (deposit >= 0),
  monthly_rent    bigint not null check (monthly_rent >= 0),
  maintenance_fee bigint not null default 0 check (maintenance_fee >= 0),
  rent_due_day    smallint not null check (rent_due_day between 1 and 28),
  status          public.lease_status not null default 'pending_signature',
  created_at      timestamptz not null default now(),
  constraint leases_dates check (end_date > start_date),
  constraint leases_parties_differ check (tenant_id <> landlord_id)
);
create index leases_tenant_idx on public.leases (tenant_id);
create index leases_landlord_idx on public.leases (landlord_id);

create table public.payments (
  id           uuid primary key default gen_random_uuid(),
  lease_id     uuid not null references public.leases (id) on delete cascade,
  period_month date not null check (extract(day from period_month) = 1), -- first day of the billed month
  due_date     date not null,
  amount       bigint not null check (amount > 0),
  paid_at      timestamptz,
  receipt_no   text,
  provider_ref text,
  created_at   timestamptz not null default now(),
  unique (lease_id, period_month),
  constraint payments_paid_has_receipt check (paid_at is null or receipt_no is not null)
);
create index payments_due_idx on public.payments (due_date) where paid_at is null;

-- TODO(legal): the platform must not hold tenant funds without a licence (전자금융업/에스크로 registration).
-- These rows only mirror a PG/escrow partner's state.
create table public.deposits (
  id            uuid primary key default gen_random_uuid(),
  lease_id      uuid not null unique references public.leases (id) on delete cascade,
  amount        bigint not null check (amount >= 0),
  status        public.deposit_status not null default 'pending',
  refund_amount bigint check (refund_amount is null or (refund_amount >= 0 and refund_amount <= amount)),
  updated_at    timestamptz not null default now()
);
create trigger deposits_updated_at before update on public.deposits
  for each row execute function public.set_updated_at();

-- Append-only audit / dispute evidence timeline.
create table public.deposit_events (
  id             uuid primary key default gen_random_uuid(),
  deposit_id     uuid not null references public.deposits (id) on delete cascade,
  at             timestamptz not null default now(),
  actor_id       uuid references public.profiles (id) on delete set null,
  from_status    public.deposit_status not null,
  to_status      public.deposit_status not null,
  note           text,
  evidence_paths text[] not null default '{}' -- objects in the `move-out-evidence` bucket
);
create index deposit_events_deposit_idx on public.deposit_events (deposit_id, at);

create table public.move_out_reports (
  lease_id              uuid primary key references public.leases (id) on delete cascade,
  items                 jsonb not null default '[]',
  photo_paths           text[] not null default '{}',
  tenant_confirmed_at   timestamptz,
  landlord_confirmed_at timestamptz,
  proposed_deduction    bigint not null default 0 check (proposed_deduction >= 0),
  updated_at            timestamptz not null default now()
);
create trigger move_out_reports_updated_at before update on public.move_out_reports
  for each row execute function public.set_updated_at();
