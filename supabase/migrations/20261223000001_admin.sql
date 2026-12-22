-- Admin area. Reads go through one summary function, so the table policies stay limited to the parties.
-- Admins are appointed in SQL only: update public.profiles set role = 'admin' where id = '<user id>';
alter table public.listings add column suspended boolean not null default false;

create function public.is_admin() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from public.profiles where id=(select auth.uid()) and role='admin');
$$;

-- Owners can update their listings directly, so a trigger keeps a hidden listing hidden.
create function public.guard_listing_moderation() returns trigger
language plpgsql set search_path='' as $$
begin
 if (select auth.uid()) is null or public.is_admin() then return new; end if;
 if tg_op='INSERT' then
  if new.suspended then raise exception 'not_allowed'; end if;
 elsif new.suspended<>old.suspended or (old.suspended and new.status<>old.status) then
  raise exception 'not_allowed';
 end if;
 return new;
end $$;
create trigger listings_moderation before insert or update on public.listings
 for each row execute function public.guard_listing_moderation();

-- Omits email addresses, messages, budgets and visa details: the admin pages do not need them.
create function public.admin_snapshot() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.is_admin() then raise exception 'not_allowed'; end if;
 return jsonb_build_object(
  'accounts',coalesce((select jsonb_agg(jsonb_build_object(
    'id',p.id,'role',p.role,'displayName',p.display_name,'identityVerified',p.identity_verified,'createdAt',p.created_at,
    'universityId',s.university_id,'degreeLevel',s.degree,'nationality',s.nationality,
    'studentVerified',coalesce(a.email_confirmed_at is not null and lower(split_part(a.email,'@',2))=any(u.email_domains),false)
   ) order by p.created_at desc)
   from public.profiles p join auth.users a on a.id=p.id
   left join public.student_profiles s on s.user_id=p.id left join public.universities u on u.id=s.university_id),'[]'),
  'listings',coalesce((select jsonb_agg(jsonb_build_object(
    'id',l.id,'ownerId',l.owner_id,'title',l.title,'areaLabel',l.area_label,'roomType',l.room_type,'status',l.status,'suspended',l.suspended,
    'deposit',l.deposit,'monthlyRent',l.monthly_rent,'maintenanceFee',l.maintenance_fee,'createdAt',l.created_at
   ) order by l.created_at desc) from public.listings l),'[]'),
  'requests',coalesce((select jsonb_agg(jsonb_build_object(
    'id',r.id,'listingId',r.listing_id,'tenantId',r.tenant_id,'landlordId',r.landlord_id,'termType',r.term_type,'months',r.months,
    'moveIn',r.move_in,'status',r.status,'createdAt',r.created_at,'decidedAt',r.decided_at
   ) order by r.created_at desc) from public.lease_requests r),'[]'),
  'activeLeases',(select count(*) from public.leases where status='active' and end_date>=(now() at time zone 'Asia/Seoul')::date),
  'pendingViewings',(select count(*) from public.viewing_requests where status='pending')
 );
end $$;

-- Hiding applies to published homes only, so restoring one always publishes it again.
create function public.admin_suspend_listing(home uuid,hide boolean) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if not public.is_admin() then raise exception 'not_allowed'; end if;
 update public.listings set suspended=hide,
  status=case when hide then 'archived'::public.listing_status else 'published'::public.listing_status end
  where id=home and suspended<>hide and (not hide or status='published');
 if not found then raise exception 'invalid_transition'; end if;
 return true;
end $$;

create function public.admin_verify_landlord(account uuid,verified boolean) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if not public.is_admin() then raise exception 'not_allowed'; end if;
 update public.profiles set identity_verified=verified where id=account and role='landlord';
 if not found then raise exception 'invalid'; end if;
 return true;
end $$;

revoke execute on function public.is_admin(), public.guard_listing_moderation(), public.admin_snapshot(),
 public.admin_suspend_listing(uuid,boolean), public.admin_verify_landlord(uuid,boolean) from public, anon, authenticated;
grant execute on function public.is_admin(), public.admin_snapshot(),
 public.admin_suspend_listing(uuid,boolean), public.admin_verify_landlord(uuid,boolean) to authenticated;
