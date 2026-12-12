create table public.ai_usage (
 user_id uuid references public.profiles on delete cascade,
 day date not null,
 calls int not null,
 primary key(user_id,day)
);
alter table public.ai_usage enable row level security;
create function public.reserve_ai_call() returns boolean language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then return false; end if;
 insert into public.ai_usage values(auth.uid(),current_date,1)
 on conflict(user_id,day) do update set calls=public.ai_usage.calls+1 where public.ai_usage.calls<60;
 return found;
end $$;
revoke execute on function public.reserve_ai_call from public,anon;
grant execute on function public.reserve_ai_call to authenticated;
