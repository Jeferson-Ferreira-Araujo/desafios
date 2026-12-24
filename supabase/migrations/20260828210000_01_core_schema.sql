-- ============================================================
-- Desafios — core schema
-- ============================================================

create extension if not exists "pgcrypto";

-- ---------- enums ----------
create type metric_kind as enum ('check','quantity','duration','distance','money','percent');
create type cadence_kind as enum ('daily','weekly','specific_days','total');
create type challenge_kind as enum ('personal','collective');
create type challenge_visibility as enum ('public','unlisted','private');
create type participation_status as enum ('active','completed','abandoned');
create type mood as enum ('great','good','ok','hard','very_hard');
create type feed_event_kind as enum (
  'progress_logged','streak_milestone','joined','collective_milestone',
  'challenge_completed','community_post'
);
create type post_media as enum ('text','photo','audio','feeling');

-- ---------- config tables ----------
create table categories (
  id          text primary key,
  label       text not null,
  icon        text not null,
  color       text not null,
  sort_order  int  not null default 0
);

create table achievements (
  id          text primary key,
  label       text not null,
  emoji       text,
  icon        text,
  color       text,
  description text
);

-- ---------- profiles (1:1 with auth.users) ----------
create table profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  handle          text unique not null,
  display_name    text not null,
  avatar_emoji    text not null default '🙂',
  avatar_url      text,
  bio             text,
  interests       text[] not null default '{}',
  member_since    date not null default current_date,
  points          int  not null default 0,
  totals          jsonb not null default '{}',
  category_counts jsonb not null default '{}',
  created_at      timestamptz not null default now()
);

-- ---------- challenges ----------
create table challenges (
  id                     uuid primary key default gen_random_uuid(),
  kind                   challenge_kind not null,
  title                  text not null,
  description            text,
  emoji                  text not null default '🎯',
  icon                   text not null default 'flag',
  category_id            text not null references categories(id),
  visibility             challenge_visibility not null default 'public',

  metric_kind            metric_kind not null,
  metric_unit            text not null,
  metric_step            numeric not null default 1,

  cadence_kind           cadence_kind not null,
  cadence_target         numeric not null,
  cadence_days_of_week   int[],

  duration_days          int,
  timing                 text,
  benefits               text[] not null default '{}',

  collective_target      numeric,
  collective_unit        text,
  collective_milestones  numeric[],
  collective_about       text,
  collective_progress    numeric not null default 0,

  created_by             uuid references profiles(id) on delete set null,
  created_at             timestamptz not null default now(),

  participants_count     int not null default 0,
  active_today_count     int not null default 0
);
create index challenges_category_idx  on challenges(category_id);
create index challenges_kind_idx       on challenges(kind);
create index challenges_created_at_idx on challenges(created_at desc);

-- ---------- participations ----------
create table participations (
  id                       uuid primary key default gen_random_uuid(),
  challenge_id             uuid not null references challenges(id) on delete cascade,
  user_id                  uuid not null references profiles(id) on delete cascade,
  joined_at                timestamptz not null default now(),
  status                   participation_status not null default 'active',
  personal_cadence_kind    cadence_kind not null,
  personal_cadence_target  numeric not null,
  streak                   int not null default 0,
  best_streak              int not null default 0,
  completed_at             timestamptz,
  unique (challenge_id, user_id)
);
create index participations_user_idx on participations(user_id);

-- ---------- progress entries (append-only) ----------
create table progress_entries (
  id                uuid primary key default gen_random_uuid(),
  challenge_id      uuid not null references challenges(id) on delete cascade,
  participation_id  uuid not null references participations(id) on delete cascade,
  user_id           uuid not null references profiles(id) on delete cascade,
  entry_date        date not null default current_date,
  amount            numeric not null check (amount > 0),
  note              text,
  mood              mood,
  created_at        timestamptz not null default now()
);
create index progress_challenge_idx on progress_entries(challenge_id);
create index progress_user_idx      on progress_entries(user_id);
create index progress_part_date_idx on progress_entries(participation_id, entry_date);

-- ---------- achievements unlocked ----------
create table user_achievements (
  user_id        uuid not null references profiles(id) on delete cascade,
  achievement_id text not null references achievements(id) on delete cascade,
  unlocked_at    timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

-- ---------- social graph ----------
create table follows (
  follower_id uuid not null references profiles(id) on delete cascade,
  followee_id uuid not null references profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);

-- ---------- feed ----------
create table feed_events (
  id              uuid primary key default gen_random_uuid(),
  kind            feed_event_kind not null,
  challenge_id    uuid references challenges(id) on delete cascade,
  actor_id        uuid not null references profiles(id) on delete cascade,
  created_at      timestamptz not null default now(),
  data            jsonb not null default '{}',
  reactions_count int not null default 0,
  comment_count   int not null default 0,
  friends_only    boolean not null default false
);
create index feed_created_idx   on feed_events(created_at desc);
create index feed_challenge_idx on feed_events(challenge_id);
create index feed_actor_idx     on feed_events(actor_id);

create table reactions (
  feed_event_id uuid not null references feed_events(id) on delete cascade,
  user_id       uuid not null references profiles(id) on delete cascade,
  created_at    timestamptz not null default now(),
  primary key (feed_event_id, user_id)
);

create table bookmarks (
  feed_event_id uuid not null references feed_events(id) on delete cascade,
  user_id       uuid not null references profiles(id) on delete cascade,
  created_at    timestamptz not null default now(),
  primary key (feed_event_id, user_id)
);

create table comments (
  id            uuid primary key default gen_random_uuid(),
  feed_event_id uuid not null references feed_events(id) on delete cascade,
  user_id       uuid not null references profiles(id) on delete cascade,
  body          text not null check (char_length(body) between 1 and 2000),
  created_at    timestamptz not null default now()
);
create index comments_feed_idx on comments(feed_event_id);

-- ---------- notifications ----------
create table notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references profiles(id) on delete cascade,
  title      text not null,
  body       text not null,
  route      text,
  read       boolean not null default false,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on notifications(user_id, created_at desc);
