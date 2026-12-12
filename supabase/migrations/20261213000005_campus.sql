-- Campus and lease contract. All clients use their own authenticated session.
create extension if not exists btree_gist with schema extensions;
create table public.universities (
 id text primary key, name_en text not null, name_ko text not null, city text not null,
 cluster text not null, lat float8 not null, lng float8 not null, is_partner boolean not null default false,
 email_domains text[] not null, aliases text[] not null
);
alter table public.universities enable row level security;
create policy campus_read on public.universities for select using (true);
insert into public.universities select * from jsonb_populate_recordset(null::public.universities, $$[{"id":"inha","name_en":"Inha University","name_ko":"인하대학교","city":"Incheon","cluster":"incheon","lat":37.4502,"lng":126.6535,"is_partner":true,"email_domains":["inha.edu","inha.ac.kr"],"aliases":["inha","인하대","인하"]},{"id":"inu","name_en":"Incheon National University (Songdo)","name_ko":"인천대학교 송도캠퍼스","city":"Incheon","cluster":"incheon","lat":37.3751,"lng":126.6328,"is_partner":false,"email_domains":["inu.ac.kr"],"aliases":["inu","incheon national","인천대"]},{"id":"yonsei-intl","name_en":"Yonsei University International Campus","name_ko":"연세대학교 국제캠퍼스","city":"Incheon","cluster":"incheon","lat":37.3818,"lng":126.6694,"is_partner":false,"email_domains":["yonsei.ac.kr"],"aliases":["yonsei international","yonsei songdo","연세대 국제캠퍼스","연세대 송도"]},{"id":"suny-korea","name_en":"SUNY Korea (Incheon Global Campus)","name_ko":"한국뉴욕주립대학교","city":"Incheon","cluster":"incheon","lat":37.3766,"lng":126.6675,"is_partner":true,"email_domains":["sunykorea.ac.kr","stonybrook.edu"],"aliases":["suny","stony brook","igc","incheon global campus","한국뉴욕주립대"]},{"id":"gmu-korea","name_en":"George Mason University Korea","name_ko":"조지메이슨대학교 송도캠퍼스","city":"Incheon","cluster":"incheon","lat":37.3772,"lng":126.6666,"is_partner":false,"email_domains":["gmu.edu"],"aliases":["george mason","gmu","조지메이슨"]},{"id":"ghent-korea","name_en":"Ghent University Global Campus","name_ko":"겐트대학교 글로벌캠퍼스","city":"Incheon","cluster":"incheon","lat":37.3758,"lng":126.6661,"is_partner":false,"email_domains":["ghent.ac.kr","ugent.be"],"aliases":["ghent","겐트"]},{"id":"utah-asia","name_en":"University of Utah Asia Campus","name_ko":"유타대학교 아시아캠퍼스","city":"Incheon","cluster":"incheon","lat":37.3779,"lng":126.6659,"is_partner":false,"email_domains":["utah.edu"],"aliases":["utah","유타대"]},{"id":"yonsei","name_en":"Yonsei University (Sinchon)","name_ko":"연세대학교 신촌캠퍼스","city":"Seoul","cluster":"sinchon","lat":37.5658,"lng":126.9386,"is_partner":false,"email_domains":["yonsei.ac.kr"],"aliases":["yonsei","연세대","sinchon","신촌"]},{"id":"sogang","name_en":"Sogang University","name_ko":"서강대학교","city":"Seoul","cluster":"sinchon","lat":37.5509,"lng":126.941,"is_partner":false,"email_domains":["sogang.ac.kr"],"aliases":["sogang","서강대"]},{"id":"ewha","name_en":"Ewha Womans University","name_ko":"이화여자대학교","city":"Seoul","cluster":"sinchon","lat":37.5619,"lng":126.9468,"is_partner":false,"email_domains":["ewha.ac.kr","ewhain.net"],"aliases":["ewha","이화여대","이대"]},{"id":"korea-univ","name_en":"Korea University (Anam)","name_ko":"고려대학교 안암캠퍼스","city":"Seoul","cluster":"anam","lat":37.5894,"lng":127.0323,"is_partner":false,"email_domains":["korea.ac.kr"],"aliases":["korea university","고려대","고대","anam","안암"]},{"id":"pnu","name_en":"Pusan National University","name_ko":"부산대학교","city":"Busan","cluster":"busan","lat":35.2332,"lng":129.079,"is_partner":false,"email_domains":["pusan.ac.kr"],"aliases":["pusan national","pnu","부산대"]}]$$);

alter table public.profiles add column identity_verified boolean not null default false;
revoke update on public.profiles from authenticated, anon;
grant update(display_name,preferred_language,speaks,avatar_color) on public.profiles to authenticated;
alter table public.listings
 add max_lease_months smallint check(max_lease_months between min_lease_months and 60),
 add accepts_foreign_students boolean not null default false,
 add accepts_semester_lease boolean not null default false check(not accepts_semester_lease or min_lease_months<=6),
 add furnished boolean not null default false,
 add deposit_negotiable boolean not null default false,
 add landlord_languages public.language_code[] not null default '{ko}',
 add constraint residential_term check(min_lease_months>=4) not valid;

create table public.student_profiles (
 user_id uuid primary key references public.profiles on delete cascade,
 university_id text not null references public.universities, degree text not null,
 program_start date not null, program_end date not null check(program_end>program_start),
 visa_type text not null, nationality text not null, budget_deposit bigint not null check(budget_deposit>=0),
 budget_monthly bigint not null check(budget_monthly>=0), arrival_date date, still_abroad boolean not null,
 visa_expiry date, updated_at timestamptz not null default now()
);
alter table public.student_profiles enable row level security;
create policy own_student on public.student_profiles for all to authenticated using(user_id=auth.uid())
 with check(user_id=auth.uid() and not public.is_landlord());
create trigger student_updated before update on public.student_profiles for each row execute function public.set_updated_at();

create type public.academic_term as enum ('semester','year','until_graduation','custom');
alter table public.leases add term_type public.academic_term, add program_end_date date,
 add constraint no_overlapping_lease exclude using gist
 (listing_id with =, daterange(start_date,end_date,'[]') with &&) where (status <> 'ended');
drop policy "leases: landlord creates" on public.leases;
drop policy "move_out_reports: parties create" on public.move_out_reports;
drop policy "move_out_reports: parties update" on public.move_out_reports;
revoke update on public.viewing_requests from authenticated;
grant update(status,accepted_slot) on public.viewing_requests to authenticated;
revoke update on public.moving_requests from authenticated;
grant update(status) on public.moving_requests to authenticated;
create table public.lease_requests (
 id uuid primary key default gen_random_uuid(), listing_id uuid not null references public.listings,
 tenant_id uuid not null references public.profiles, landlord_id uuid not null references public.profiles,
 term_type public.academic_term not null, months int not null check(months between 4 and 48),
 move_in date not null, end_date date not null, program_end_date date not null,
 message text check(length(message)<=1000), status text not null default 'pending' check(status in ('pending','withdrawn','declined','accepted')),
 lease_id uuid unique references public.leases, decline_reason text, created_at timestamptz not null default now(), decided_at timestamptz
);
create unique index one_pending on public.lease_requests(listing_id,tenant_id) where status='pending';
create index requests_owner on public.lease_requests(landlord_id);
create index requests_student on public.lease_requests(tenant_id);
alter table public.lease_requests enable row level security;
create policy parties on public.lease_requests for select to authenticated using(auth.uid() in (tenant_id,landlord_id));

-- Only verified account email is considered. Never expose the address to the landlord.
create function public.applicant_summaries() returns table(user_id uuid,university_id text,degree text,verified boolean)
language sql stable security definer set search_path='' as $$
 select s.user_id,s.university_id,s.degree,coalesce(a.email_confirmed_at is not null and lower(split_part(a.email,'@',2))=any(u.email_domains),false)
 from public.student_profiles s join public.universities u on u.id=s.university_id join auth.users a on a.id=s.user_id
 where s.user_id=auth.uid() or exists(select from public.lease_requests r where r.landlord_id=auth.uid() and r.tenant_id=s.user_id)
$$;

create function public.request_home(home uuid,term public.academic_term,starts date,duration int,note text)
returns public.lease_requests language plpgsql security definer set search_path='' as $$
declare l public.listings; r public.lease_requests; graduation date; ends date;
begin
 select program_end into graduation from public.student_profiles where user_id=auth.uid();
 if graduation is null then raise exception 'not_allowed'; end if;
 select * into l from public.listings where id=home and status='published' and accepts_foreign_students for update;
 if not found or starts<l.available_from or starts<(now() at time zone 'Asia/Seoul')::date then raise exception 'unavailable'; end if;
 if term='semester' and (not l.accepts_semester_lease or duration<>6) or term='year' and duration<>12
 or duration not between greatest(4,l.min_lease_months) and least(48,l.max_lease_months) then raise exception 'invalid'; end if;
 ends:=(starts+make_interval(months=>duration))::date-1;
 if term='until_graduation' and (ends<graduation or (starts+make_interval(months=>duration-1))::date>graduation) then raise exception 'invalid'; end if;
 if exists(select from public.leases where listing_id=home and status<>'ended' and start_date<=ends and end_date>=starts) then raise exception 'unavailable'; end if;
 insert into public.lease_requests(listing_id,tenant_id,landlord_id,term_type,months,move_in,end_date,program_end_date,message)
 values(home,auth.uid(),l.owner_id,term,duration,starts,ends,graduation,note) returning * into r;
 return r;
end $$;

create function public.decide_request(request uuid,decision text,reason text)
returns public.lease_requests language plpgsql security definer set search_path='' as $$
declare r public.lease_requests; l public.listings; new_lease uuid; due int;
begin
 -- Serialize decisions for the whole home before locking individual requests.
 select * into l from public.listings where id=(select listing_id from public.lease_requests where id=request and auth.uid() in (tenant_id,landlord_id)) for update;
 if not found then raise exception 'not_allowed'; end if;
 select * into r from public.lease_requests where id=request for update;
 if r.status<>'pending' then raise exception 'invalid_transition'; end if;
 if decision='accept' and r.landlord_id=auth.uid() then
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
revoke execute on function public.request_home, public.decide_request, public.applicant_summaries from public,anon;
grant execute on function public.request_home, public.decide_request, public.applicant_summaries to authenticated;
grant select on public.universities to authenticated,anon;
grant select,insert,update on public.student_profiles to authenticated;
grant select on public.lease_requests to authenticated;
