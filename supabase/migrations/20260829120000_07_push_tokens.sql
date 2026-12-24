-- ============================================================
-- Push tokens — one row per device that opted in to notifications.
--
-- The server (Edge Function / pg_cron job) reads this table to fan out
-- streak reminders and collective-milestone pushes via the Expo Push API.
-- Written by src/services/notifications.ts -> backend.savePushToken().
-- ============================================================

create table push_tokens (
  token      text primary key,
  user_id    uuid not null references profiles(id) on delete cascade,
  platform   text not null check (platform in ('ios', 'android', 'web')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index push_tokens_user_idx on push_tokens(user_id);

create or replace function set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger push_tokens_touch
  before update on push_tokens
  for each row execute function set_updated_at();

alter table push_tokens enable row level security;

-- A user manages only their own device tokens.
create policy "push_tokens: owner reads"
  on push_tokens for select
  using (user_id = auth.uid());

create policy "push_tokens: owner upserts"
  on push_tokens for insert
  with check (user_id = auth.uid());

create policy "push_tokens: owner updates"
  on push_tokens for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "push_tokens: owner deletes"
  on push_tokens for delete
  using (user_id = auth.uid());
