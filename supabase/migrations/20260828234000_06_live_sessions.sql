-- ============================================================
-- Live sessions — users broadcast while doing a challenge,
-- others watch (TikTok-style "for you" of current lives).
--
-- Video pixels need a native provider (LiveKit/Mux/…) in a dev build.
-- Presence (viewer count), chat and reactions run on Supabase Realtime
-- and work today. See docs/LIVE.md.
-- ============================================================

create table live_sessions (
  id              uuid primary key default gen_random_uuid(),
  host_id         uuid not null references profiles(id) on delete cascade,
  challenge_id    uuid references challenges(id) on delete set null,
  title           text,
  status          text not null default 'live' check (status in ('live','ended')),
  started_at      timestamptz not null default now(),
  ended_at        timestamptz,
  viewer_count    int not null default 0,
  peak_viewers    int not null default 0,
  reactions_count int not null default 0,
  provider        text,
  provider_room   text
);
create index live_sessions_status_idx on live_sessions(status, started_at desc);
create unique index live_one_active_per_host on live_sessions(host_id) where status = 'live';

create table live_viewers (
  session_id uuid not null references live_sessions(id) on delete cascade,
  user_id    uuid not null references profiles(id) on delete cascade,
  last_seen  timestamptz not null default now(),
  primary key (session_id, user_id)
);

create table live_messages (
  id         uuid primary key default gen_random_uuid(),
  session_id uuid not null references live_sessions(id) on delete cascade,
  user_id    uuid not null references profiles(id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);
create index live_messages_session_idx on live_messages(session_id, created_at);

-- ---------- RLS ----------
alter table live_sessions enable row level security;
alter table live_viewers  enable row level security;
alter table live_messages enable row level security;

create policy "live sessions readable" on live_sessions for select using (true);
create policy "go live as self"        on live_sessions for insert with check (host_id = auth.uid());
create policy "manage own live"        on live_sessions for update using (host_id = auth.uid()) with check (host_id = auth.uid());
create policy "delete own live"        on live_sessions for delete using (host_id = auth.uid());

create policy "live viewers readable"  on live_viewers for select using (true);

create policy "live messages readable" on live_messages for select using (true);
create policy "chat as self"           on live_messages for insert with check (user_id = auth.uid());
create policy "delete own message"     on live_messages for delete using (user_id = auth.uid());

-- ---------- heartbeat / viewer count ----------
create or replace function public.live_heartbeat(p_session_id uuid)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_count int;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  insert into live_viewers (session_id, user_id, last_seen)
  values (p_session_id, v_uid, now())
  on conflict (session_id, user_id) do update set last_seen = now();

  delete from live_viewers
  where session_id = p_session_id
    and last_seen < now() - interval '45 seconds';

  select count(*) into v_count from live_viewers where session_id = p_session_id;

  update live_sessions
     set viewer_count = v_count,
         peak_viewers = greatest(peak_viewers, v_count)
   where id = p_session_id and status = 'live';

  return v_count;
end;
$$;

revoke all on function public.live_heartbeat(uuid) from public, anon;
grant execute on function public.live_heartbeat(uuid) to authenticated;

-- ---------- end a live ----------
create or replace function public.end_live(p_session_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update live_sessions
     set status = 'ended', ended_at = now(), viewer_count = 0
   where id = p_session_id and host_id = auth.uid() and status = 'live';

  delete from live_viewers where session_id = p_session_id;
end;
$$;

revoke all on function public.end_live(uuid) from public, anon;
grant execute on function public.end_live(uuid) to authenticated;

-- ---------- realtime ----------
alter publication supabase_realtime add table live_sessions;
alter publication supabase_realtime add table live_messages;
