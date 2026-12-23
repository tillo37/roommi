-- Concierge leads: people who ask the team to find them a home, without an account.
-- The table has no policies or grants. Everything goes through the functions below.
create table public.leads (
 id uuid primary key default gen_random_uuid(),
 name text not null check(char_length(name) between 1 and 60),
 contact_method text not null check(contact_method in ('email','kakao','telegram','wechat','whatsapp','phone')),
 contact text not null check(char_length(contact) between 2 and 120),
 language text not null check(language in ('en','ko','vi','zh','uz','mn','ru')),
 university_id text not null references public.universities,
 nationality text not null check(nationality ~ '^[A-Z]{2}$'),
 move_in date not null,
 stay_months int not null check(stay_months between 4 and 48),
 budget_deposit bigint not null check(budget_deposit between 0 and 1000000000),
 budget_monthly bigint not null check(budget_monthly between 10000 and 10000000),
 note text not null default '' check(char_length(note)<=1000),
 status text not null default 'new' check(status in ('new','contacted','viewing_sent','matched','lease_signed','lost')),
 lost_reason text check(lost_reason in ('found_elsewhere','no_fit','budget','no_reply','other')),
 admin_notes text not null default '' check(char_length(admin_notes)<=4000),
 listing_ids uuid[] not null default '{}' check(cardinality(listing_ids)<=10),
 shortlist_token uuid not null unique default gen_random_uuid(),
 created_at timestamptz not null default now(),
 matched_at timestamptz,
 check((status='lost')=(lost_reason is not null))
);
create index leads_created on public.leads(created_at desc);
alter table public.leads enable row level security;
revoke all on table public.leads from public, anon, authenticated;

-- Open to anyone, so it limits repeats per contact and the hourly total, and returns nothing about the lead.
create function public.submit_lead(lead jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
declare who text := trim(lead->>'contact');
begin
 if (lead->>'moveIn')::date < (now() at time zone 'Asia/Seoul')::date then raise exception 'invalid'; end if;
 perform pg_advisory_xact_lock(hashtext('public.submit_lead'));
 if (select count(*) from public.leads l where lower(l.contact)=lower(who) and l.created_at>now()-interval '1 day')>=3
  or (select count(*) from public.leads l where l.created_at>now()-interval '1 hour')>=60
 then raise exception 'rate_limited'; end if;
 insert into public.leads(name,contact_method,contact,language,university_id,nationality,move_in,stay_months,budget_deposit,budget_monthly,note)
 values(trim(lead->>'name'),lead->>'contactMethod',who,lead->>'language',lead->>'universityId',lead->>'nationality',(lead->>'moveIn')::date,
  (lead->>'stayMonths')::int,(lead->>'budgetDeposit')::bigint,(lead->>'budgetMonthly')::bigint,coalesce(trim(lead->>'note'),''));
 return true;
end $$;

-- Works without an account. Shows published homes only, without the street address or the student's details.
create function public.shortlist(token uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('universityId',d.university_id,'moveIn',d.move_in,'stayMonths',d.stay_months,
  'homes',coalesce((select jsonb_agg(to_jsonb(l)||jsonb_build_object(
    'address_ko','',
    'listing_photos',coalesce((select jsonb_agg(to_jsonb(p)) from public.listing_photos p where p.listing_id=l.id),'[]'),
    'viewing_checklists',null,
    'profiles',(select jsonb_build_object('identity_verified',o.identity_verified) from public.profiles o where o.id=l.owner_id)
   ) order by x.n)
   from unnest(d.listing_ids) with ordinality x(id,n) join public.listings l on l.id=x.id and l.status='published'),'[]'))
 from public.leads d where d.shortlist_token=token;
$$;

create function public.admin_leads() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.is_admin() then raise exception 'not_allowed'; end if;
 return coalesce((select jsonb_agg(to_jsonb(l) order by l.created_at desc) from public.leads l),'[]');
end $$;

-- Changes the status, the notes or the picked homes. A null argument leaves that part as it is.
-- from_status makes a click on an outdated page fail instead of moving the lead twice.
create function public.admin_update_lead(lead uuid,from_status text default null,to_status text default null,reason text default null,
 notes text default null,homes uuid[] default null) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if not public.is_admin() then raise exception 'not_allowed'; end if;
 if to_status is not null then
  if not coalesce((to_status='lost' and from_status in ('new','contacted','viewing_sent','matched') and reason is not null)
   or (from_status,to_status) in (('new','contacted'),('contacted','viewing_sent'),('viewing_sent','matched'),('matched','lease_signed'),('lost','contacted')),false)
  then raise exception 'invalid_transition'; end if;
  update public.leads set status=to_status,lost_reason=case when to_status='lost' then reason end,
   matched_at=case when to_status='matched' then now() when to_status='contacted' then null else matched_at end
   where id=lead and status=from_status;
  if not found then raise exception 'invalid_transition'; end if;
 end if;
 -- Counting matches also rejects repeated ids.
 if homes is not null and (select count(*) from public.listings l where l.id=any(homes))<>cardinality(homes) then raise exception 'invalid'; end if;
 update public.leads set admin_notes=coalesce(notes,admin_notes),listing_ids=coalesce(homes,listing_ids) where id=lead;
 if not found then raise exception 'invalid'; end if;
 return true;
end $$;

-- For people who ask us to erase their details.
create function public.admin_delete_lead(lead uuid) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if not public.is_admin() then raise exception 'not_allowed'; end if;
 delete from public.leads where id=lead;
 if not found then raise exception 'invalid'; end if;
 return true;
end $$;

revoke execute on function public.submit_lead(jsonb), public.shortlist(uuid), public.admin_leads(),
 public.admin_update_lead(uuid,text,text,text,text,uuid[]), public.admin_delete_lead(uuid) from public, anon, authenticated;
grant execute on function public.submit_lead(jsonb), public.shortlist(uuid) to anon, authenticated;
grant execute on function public.admin_leads(), public.admin_update_lead(uuid,text,text,text,text,uuid[]), public.admin_delete_lead(uuid) to authenticated;
