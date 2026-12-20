-- ============================================================================
-- I AM REAL! — PH10-A01 Feedback Infrastructure Migration
-- Target: Supabase Postgres (Free Tier)
-- Idempotent / repeatable: safe to re-run in Supabase SQL Editor.
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. Server-managed Administrator UID Allowlist
-- Fail-closed by default (0 rows). Only SQL Editor (`postgres`) or
-- `service_role` can insert/delete rows. Never relies on editable user
-- metadata, email matching, or client-side flags.
-- ----------------------------------------------------------------------------
create table if not exists public.feedback_admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.feedback_admin_users enable row level security;

revoke all on table public.feedback_admin_users from public, anon, authenticated;
grant select on table public.feedback_admin_users to authenticated;
grant select on table public.feedback_admin_users to service_role;

drop policy if exists "Admin user can read own allowlist entry" on public.feedback_admin_users;
create policy "Admin user can read own allowlist entry"
  on public.feedback_admin_users
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 2. Anonymous Playtest Feedback Submissions
-- Stores zero player names, emails, accounts, or IP addresses.
-- `id` is a client-generated UUID v4 enforced unique for idempotent retries.
-- ----------------------------------------------------------------------------
create table if not exists public.feedback_submissions (
  id uuid primary key,
  created_at timestamptz not null default now(),
  schema_version smallint not null check (schema_version in (1, 2)),
  game_version text not null check (char_length(game_version) between 1 and 64),
  answers jsonb not null check (jsonb_typeof(answers) = 'object'),
  ending_route text null check (ending_route is null or char_length(ending_route) <= 64),
  verdicts_completed smallint not null default 0 check (verdicts_completed between 0 and 20),
  accuracy_percent numeric(5, 2) null check (
    accuracy_percent is null or (accuracy_percent >= 0 and accuracy_percent <= 100)
  ),
  shift_duration_seconds integer null check (
    shift_duration_seconds is null or (shift_duration_seconds >= 0 and shift_duration_seconds <= 864000)
  )
);

create index if not exists idx_feedback_submissions_created_at
  on public.feedback_submissions (created_at desc);

create index if not exists idx_feedback_submissions_game_version
  on public.feedback_submissions (game_version);

create index if not exists idx_feedback_submissions_ending_route
  on public.feedback_submissions (ending_route);

alter table public.feedback_submissions enable row level security;

-- Revoke all default privileges; anonymous users get zero direct table access.
revoke all on table public.feedback_submissions from public, anon, authenticated;

-- Authenticated users get SELECT only, strictly gated by exact UID RLS policy below.
grant select on table public.feedback_submissions to authenticated;

-- Server-side function (using SUPABASE_SECRET_KEY) gets SELECT + INSERT for
-- idempotent retry deduplication and new submission persistence.
grant select, insert on table public.feedback_submissions to service_role;

drop policy if exists "Authorized admin UID can read feedback submissions" on public.feedback_submissions;
create policy "Authorized admin UID can read feedback submissions"
  on public.feedback_submissions
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.feedback_admin_users a
      where a.user_id = (select auth.uid())
    )
  );

-- ----------------------------------------------------------------------------
-- 3. Durable Serverless Rate-Limit Buckets (Ephemeral, Service-Only)
-- Stores only rotating daily HMAC hashes + window counters (never raw IPs and
-- never linked to `feedback_submissions`). Zero grants/policies for anon or
-- authenticated users.
-- ----------------------------------------------------------------------------
create table if not exists public.feedback_rate_limits (
  bucket_key text not null,
  window_start timestamptz not null,
  hit_count integer not null default 1 check (hit_count >= 0),
  primary key (bucket_key, window_start)
);

create index if not exists idx_feedback_rate_limits_window_start
  on public.feedback_rate_limits (window_start);

alter table public.feedback_rate_limits enable row level security;

revoke all on table public.feedback_rate_limits from public, anon, authenticated;
grant select, insert, update, delete on table public.feedback_rate_limits to service_role;

create or replace function public.check_feedback_rate_limit(
  p_source_bucket text,
  p_source_window_seconds integer default 900,
  p_source_max_hits integer default 5,
  p_global_window_seconds integer default 300,
  p_global_max_hits integer default 60
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_source_window timestamptz;
  v_global_window timestamptz;
  v_source_hits integer;
  v_global_hits integer;
begin
  if p_source_bucket is null or char_length(p_source_bucket) < 8 or char_length(p_source_bucket) > 128 then
    raise exception 'invalid_rate_limit_bucket';
  end if;

  if p_source_window_seconds <= 0 or p_global_window_seconds <= 0 then
    raise exception 'invalid_rate_limit_window';
  end if;

  -- Prune expired windows older than 2 hours to keep storage footprint tiny.
  delete from public.feedback_rate_limits
  where window_start < (v_now - interval '2 hours');

  v_source_window := to_timestamp(
    floor(extract(epoch from v_now) / p_source_window_seconds) * p_source_window_seconds
  );
  v_global_window := to_timestamp(
    floor(extract(epoch from v_now) / p_global_window_seconds) * p_global_window_seconds
  );

  insert into public.feedback_rate_limits (bucket_key, window_start, hit_count)
  values ('src:' || p_source_bucket, v_source_window, 1)
  on conflict (bucket_key, window_start)
  do update set hit_count = public.feedback_rate_limits.hit_count + 1
  returning hit_count into v_source_hits;

  if v_source_hits > p_source_max_hits then
    return jsonb_build_object(
      'allowed', false,
      'reason', 'source_rate_limit',
      'retry_after_seconds', p_source_window_seconds
    );
  end if;

  insert into public.feedback_rate_limits (bucket_key, window_start, hit_count)
  values ('global', v_global_window, 1)
  on conflict (bucket_key, window_start)
  do update set hit_count = public.feedback_rate_limits.hit_count + 1
  returning hit_count into v_global_hits;

  if v_global_hits > p_global_max_hits then
    return jsonb_build_object(
      'allowed', false,
      'reason', 'global_rate_limit',
      'retry_after_seconds', p_global_window_seconds
    );
  end if;

  return jsonb_build_object(
    'allowed', true,
    'reason', null,
    'retry_after_seconds', 0
  );
end;
$$;

revoke all on function public.check_feedback_rate_limit(text, integer, integer, integer, integer)
  from public, anon, authenticated;
grant execute on function public.check_feedback_rate_limit(text, integer, integer, integer, integer)
  to service_role;

-- ----------------------------------------------------------------------------
-- 4. Enroll Authorized Administrator UID
-- Inserts the Creative Director's confirmed Supabase Auth UID if present in
-- `auth.users` (idempotent; safe if re-run).
-- ----------------------------------------------------------------------------
insert into public.feedback_admin_users (user_id)
select '32d01c54-ccac-42b8-8a14-02ba2fd0c2ce'::uuid
from auth.users
where id = '32d01c54-ccac-42b8-8a14-02ba2fd0c2ce'::uuid
on conflict (user_id) do nothing;

commit;
