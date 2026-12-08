-- First-party product analytics (Promotion Plan Step 0): clients insert
-- events fire-and-forget; there is deliberately NO select policy, so the
-- table is read only via service_role (Supabase dashboard / SQL editor).
-- No cookies, no third-party trackers; anon_id is a random localStorage uuid.

create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  event text not null check (char_length(event) between 1 and 64),
  path text,
  referrer text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  anon_id text,
  user_id text,
  created_at timestamptz not null default now()
);

alter table public.analytics_events enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'analytics_events' and policyname = 'analytics_events insert'
  ) then
    create policy "analytics_events insert"
      on public.analytics_events for insert
      to anon, authenticated
      with check (char_length(coalesce(path, '')) <= 512 and char_length(coalesce(referrer, '')) <= 1024);
  end if;
end $$;

create index if not exists analytics_events_created_at_idx
  on public.analytics_events (created_at desc);
