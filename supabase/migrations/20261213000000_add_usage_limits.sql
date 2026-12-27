-- Per-user daily usage counter for the ai-search edge function.
-- One row per user per day. The edge function calls increment_usage() before
-- each AI request and returns 429 when the count passes the daily limit.

create table if not exists public.usage_limits (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null default current_date,
  request_count integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

comment on table public.usage_limits is 'Daily AI request count per user, used for rate limiting.';

alter table public.usage_limits enable row level security;

-- Users may only read their own counters. Writes go through increment_usage().
drop policy if exists "Users can read own usage" on public.usage_limits;
create policy "Users can read own usage"
  on public.usage_limits
  for select
  to authenticated
  using (auth.uid() = user_id);

-- Atomic counter increment. SECURITY DEFINER so the client cannot write the
-- table directly, and auth.uid() comes from the caller's JWT.
create or replace function public.increment_usage()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_count integer;
begin
  if v_user is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  insert into public.usage_limits (user_id, day, request_count, updated_at)
  values (v_user, current_date, 1, now())
  on conflict (user_id, day) do update
    set request_count = public.usage_limits.request_count + 1,
        updated_at = now()
  returning request_count into v_count;

  return v_count;
end;
$$;

revoke all on function public.increment_usage() from public;
revoke all on function public.increment_usage() from anon;
grant execute on function public.increment_usage() to authenticated;
grant execute on function public.increment_usage() to service_role;
