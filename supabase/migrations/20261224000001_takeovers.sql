-- Lease takeover (양도): a tenant offers the rest of a lease, a student asks for it and the landlord decides.
-- A claim is a lease request that points at the takeover, so it uses the same decision function.
create table public.lease_takeovers (
 id uuid primary key default gen_random_uuid(), lease_id uuid not null references public.leases on delete cascade,
 listing_id uuid not null references public.listings, tenant_id uuid not null references public.profiles, landlord_id uuid not null references public.profiles,
 handover date not null, end_date date not null check(end_date>handover), months int not null check(months between 4 and 48),
 note text not null default '' check(length(note)<=1000), photo_paths text[] not null default '{}' check(cardinality(photo_paths)<=6),
 status text not null default 'open' check(status in ('open','done','cancelled')), created_at timestamptz not null default now()
);
create unique index one_open_takeover on public.lease_takeovers(lease_id) where status='open';
create index takeovers_listing on public.lease_takeovers(listing_id);
alter table public.lease_takeovers enable row level security;
create policy takeover_parties on public.lease_takeovers for select to authenticated using((select auth.uid()) in (tenant_id,landlord_id));
revoke all on table public.lease_takeovers from anon, authenticated;
grant select on public.lease_takeovers to authenticated;
alter table public.lease_requests add takeover_id uuid references public.lease_takeovers on delete cascade;
create index requests_takeover on public.lease_requests(takeover_id) where takeover_id is not null;

-- Landlords often archive a home once it is rented. Its tenants still need to see which home their lease is for.
create policy "listings: tenants read" on public.listings for select to authenticated
 using (exists(select from public.leases r where r.listing_id=listings.id and r.tenant_id=(select auth.uid())));

-- Tenants can add photos of the home as it looks now, in their own folder.
create policy "listing-media: tenant uploads to own folder" on storage.objects for insert to authenticated with check (
 bucket_id='listing-media' and (storage.foldername(name))[1]=(select auth.uid())::text
 and exists(select from public.leases r where r.tenant_id=(select auth.uid()) and r.status='active'));

-- The handover falls on the first day of a rental month, so no installment is split between two people.
create function public.post_takeover(rental uuid,starts date,details text,photos text[]) returns public.lease_takeovers
language plpgsql security definer set search_path='' as $$
declare r public.leases; t public.lease_takeovers; passed int; total int;
begin
 -- Lock the home first, like decide_request, so two changes to one lease can't overlap.
 perform from public.listings where id=(select listing_id from public.leases where id=rental and tenant_id=auth.uid()) for update;
 select * into r from public.leases where id=rental and tenant_id=auth.uid() and status='active' for update;
 if not found then raise exception 'not_allowed'; end if;
 select i into passed from generate_series(1,48) i where (r.start_date+make_interval(months=>i))::date=starts;
 select max(i) into total from generate_series(1,48) i where (r.start_date+make_interval(months=>i))::date-1<=r.end_date;
 if passed is null or total is null or total-passed<4 or starts<=(now() at time zone 'Asia/Seoul')::date
  or exists(select from unnest(photos) p where p is null or p !~ ('^'||auth.uid()||'/[0-9a-f-]+\.(jpg|png|webp)$')) then raise exception 'invalid'; end if;
 if exists(select from public.payments where lease_id=rental and paid_at is not null and period_month>=date_trunc('month',starts))
  or exists(select from public.listings where id=r.listing_id and suspended) then raise exception 'unavailable'; end if;
 insert into public.lease_takeovers(lease_id,listing_id,tenant_id,landlord_id,handover,end_date,months,note,photo_paths)
  values(r.id,r.listing_id,r.tenant_id,r.landlord_id,starts,r.end_date,total-passed,coalesce(trim(details),''),coalesce(photos,'{}')) returning * into t;
 return t;
end $$;

create function public.cancel_takeover(takeover uuid) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 perform from public.listings where id=(select listing_id from public.lease_takeovers where id=takeover and tenant_id=auth.uid()) for update;
 update public.lease_takeovers set status='cancelled' where id=takeover and tenant_id=auth.uid() and status='open';
 if not found then raise exception 'invalid_transition'; end if;
 update public.lease_requests set status='declined',decline_reason='takeover_cancelled',decided_at=now() where takeover_id=takeover and status='pending';
 return true;
end $$;

-- Open offers, plus closed ones the reader asked for, so they can still see what they asked for.
-- Someone lives in these homes: leaves out the tenant's name, and blanks the street address.
create function public.takeovers() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object(
  'id',t.id,'status',t.status,'handover',t.handover,'endDate',t.end_date,'months',t.months,'mine',t.tenant_id=auth.uid(),
  'note',t.note,'photoUrls',t.photo_paths,'deposit',r.deposit,'monthlyRent',r.monthly_rent,'maintenanceFee',r.maintenance_fee,
  'home',to_jsonb(l)||jsonb_build_object(
   'address_ko','',
   'listing_photos',coalesce((select jsonb_agg(to_jsonb(p)) from public.listing_photos p where p.listing_id=l.id),'[]'),
   'viewing_checklists',(select to_jsonb(c) from public.viewing_checklists c where c.listing_id=l.id),
   'profiles',(select jsonb_build_object('identity_verified',o.identity_verified) from public.profiles o where o.id=l.owner_id))
  ) order by t.handover,t.created_at),'[]')
 from public.lease_takeovers t join public.leases r on r.id=t.lease_id join public.listings l on l.id=t.listing_id
 where auth.uid() is not null and ((t.status='open' and t.handover>=(now() at time zone 'Asia/Seoul')::date and not l.suspended)
  or exists(select from public.lease_requests q where q.takeover_id=t.id and q.tenant_id=auth.uid()));
$$;

create function public.claim_takeover(takeover uuid,details text) returns public.lease_requests
language plpgsql security definer set search_path='' as $$
declare t public.lease_takeovers; r public.lease_requests; graduation date;
begin
 select program_end into graduation from public.student_profiles where user_id=auth.uid();
 if graduation is null then raise exception 'not_allowed'; end if;
 perform from public.listings where id=(select listing_id from public.lease_takeovers where id=takeover) for update;
 select * into t from public.lease_takeovers where id=takeover;
 if not found or t.status<>'open' or t.handover<(now() at time zone 'Asia/Seoul')::date
  or exists(select from public.listings where id=t.listing_id and suspended) then raise exception 'unavailable'; end if;
 if auth.uid() in (t.tenant_id,t.landlord_id) then raise exception 'not_allowed'; end if;
 if exists(select from public.lease_requests where takeover_id=takeover and tenant_id=auth.uid() and status='declined') then raise exception 'declined_before'; end if;
 insert into public.lease_requests(listing_id,tenant_id,landlord_id,term_type,months,move_in,end_date,program_end_date,message,takeover_id)
  values(t.listing_id,auth.uid(),t.landlord_id,'custom',t.months,t.handover,t.end_date,graduation,nullif(trim(details),''),t.id) returning * into r;
 return r;
end $$;

-- Ends the old lease the day before the handover. The new one keeps its terms and takes over the installments that are left.
create function public.hand_over_lease(r public.lease_requests) returns uuid
language plpgsql security definer set search_path='' as $$
declare t public.lease_takeovers; old public.leases; new_lease uuid;
begin
 select * into t from public.lease_takeovers where id=r.takeover_id for update;
 select * into old from public.leases where id=t.lease_id for update;
 if t.status<>'open' or old.status<>'active' or old.landlord_id<>r.landlord_id or r.move_in<(now() at time zone 'Asia/Seoul')::date
  or exists(select from public.payments where lease_id=old.id and paid_at is not null and period_month>=date_trunc('month',r.move_in))
 then raise exception 'unavailable'; end if;
 update public.leases set end_date=r.move_in-1 where id=old.id;
 insert into public.leases(listing_id,tenant_id,landlord_id,start_date,end_date,deposit,monthly_rent,maintenance_fee,rent_due_day,status,term_type,program_end_date)
  values(old.listing_id,r.tenant_id,r.landlord_id,r.move_in,r.end_date,old.deposit,old.monthly_rent,old.maintenance_fee,old.rent_due_day,'active',r.term_type,r.program_end_date)
  returning id into new_lease;
 update public.payments set lease_id=new_lease,due_date=greatest(due_date,r.move_in) where lease_id=old.id and period_month>=date_trunc('month',r.move_in);
 insert into public.deposits(lease_id,amount) values(new_lease,old.deposit);
 update public.lease_takeovers set status='done' where id=t.id;
 return new_lease;
end $$;

-- Same as before, with a branch for takeovers.
create or replace function public.decide_request(request uuid,decision text,reason text)
returns public.lease_requests language plpgsql security definer set search_path='' as $$
declare r public.lease_requests; l public.listings; new_lease uuid; due int;
begin
 -- Serialize decisions for the whole home before locking individual requests.
 select * into l from public.listings where id=(select listing_id from public.lease_requests where id=request and auth.uid() in (tenant_id,landlord_id)) for update;
 if not found then raise exception 'not_allowed'; end if;
 select * into r from public.lease_requests where id=request for update;
 if r.status<>'pending' then raise exception 'invalid_transition'; end if;
 if decision='accept' and r.landlord_id=auth.uid() and r.takeover_id is not null then
  if l.owner_id<>auth.uid() or l.suspended then raise exception 'unavailable'; end if;
  new_lease:=public.hand_over_lease(r);
  update public.lease_requests set status='declined',decline_reason='listing_taken',decided_at=now()
   where listing_id=l.id and id<>request and status='pending' and move_in<=r.end_date and end_date>=r.move_in;
  r.status:='accepted';
 elsif decision='accept' and r.landlord_id=auth.uid() then
  if l.status<>'published' or l.owner_id<>auth.uid() or not l.accepts_foreign_students or r.move_in<l.available_from
    or r.move_in<(now() at time zone 'Asia/Seoul')::date or r.months<l.min_lease_months or r.months>l.max_lease_months
    or (r.term_type='semester' and not l.accepts_semester_lease) then raise exception 'unavailable'; end if;
  due:=least(extract(day from r.move_in)::int,28);
  insert into public.leases(listing_id,tenant_id,landlord_id,start_date,end_date,deposit,monthly_rent,maintenance_fee,rent_due_day,status,term_type,program_end_date)
   values(l.id,r.tenant_id,r.landlord_id,r.move_in,r.end_date,l.deposit,l.monthly_rent,l.maintenance_fee,due,'active',r.term_type,r.program_end_date)
   returning id into new_lease;
  insert into public.payments(lease_id,period_month,due_date,amount)
   select new_lease,d,greatest(r.move_in,d+due-1),l.monthly_rent+l.maintenance_fee from
    (select (date_trunc('month',r.move_in)+make_interval(months=>i))::date d from generate_series(0,r.months-1) i) periods
   where l.monthly_rent+l.maintenance_fee>0;
  insert into public.deposits(lease_id,amount) values(new_lease,l.deposit);
  update public.lease_requests set status='declined',decline_reason='listing_taken',decided_at=now()
   where listing_id=l.id and id<>request and status='pending' and move_in<=r.end_date and end_date>=r.move_in;
  r.status:='accepted';
 elsif decision='decline' and r.landlord_id=auth.uid() then
  r.status:='declined';
  r.decline_reason:=case when reason in ('dates_dont_work','listing_taken','prefer_longer_lease') then reason else 'other' end;
 elsif decision='withdraw' and r.tenant_id=auth.uid() then r.status:='withdrawn';
 else raise exception 'not_allowed'; end if;
 update public.lease_requests set status=r.status,decline_reason=r.decline_reason,lease_id=new_lease,decided_at=now() where id=request returning * into r;
 return r;
end $$;

revoke execute on function public.post_takeover(uuid,date,text,text[]), public.cancel_takeover(uuid), public.takeovers(),
 public.claim_takeover(uuid,text), public.hand_over_lease(public.lease_requests) from public, anon, authenticated;
grant execute on function public.post_takeover(uuid,date,text,text[]), public.cancel_takeover(uuid), public.takeovers(),
 public.claim_takeover(uuid,text) to authenticated;
