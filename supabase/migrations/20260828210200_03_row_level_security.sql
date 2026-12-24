-- ============================================================
-- Row Level Security
-- ============================================================

alter table categories        enable row level security;
alter table achievements      enable row level security;
alter table profiles          enable row level security;
alter table challenges        enable row level security;
alter table participations    enable row level security;
alter table progress_entries  enable row level security;
alter table user_achievements enable row level security;
alter table follows           enable row level security;
alter table feed_events       enable row level security;
alter table reactions         enable row level security;
alter table bookmarks         enable row level security;
alter table comments          enable row level security;
alter table notifications     enable row level security;

-- config: public read, no writes
create policy "categories readable"   on categories   for select using (true);
create policy "achievements readable" on achievements for select using (true);

-- profiles
create policy "profiles readable"  on profiles for select using (true);
create policy "insert own profile" on profiles for insert with check (id = auth.uid());
create policy "update own profile" on profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- challenges
create policy "public challenges readable" on challenges for select
  using (visibility = 'public' or created_by = auth.uid());
create policy "create own challenge" on challenges for insert with check (created_by = auth.uid());
create policy "update own challenge" on challenges for update
  using (created_by = auth.uid()) with check (created_by = auth.uid());
create policy "delete own challenge" on challenges for delete using (created_by = auth.uid());

-- participations
create policy "participations readable" on participations for select using (true);
create policy "join as self" on participations for insert with check (user_id = auth.uid());
create policy "update own participation" on participations for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "leave own participation" on participations for delete using (user_id = auth.uid());

-- progress entries
create policy "progress readable" on progress_entries for select using (true);
create policy "log own progress" on progress_entries for insert with check (user_id = auth.uid());
create policy "edit own progress" on progress_entries for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete own progress" on progress_entries for delete using (user_id = auth.uid());

-- user achievements
create policy "achievements readable (user)" on user_achievements for select using (true);
create policy "unlock own achievement" on user_achievements for insert with check (user_id = auth.uid());
create policy "delete own achievement" on user_achievements for delete using (user_id = auth.uid());

-- follows
create policy "follows readable" on follows for select using (true);
create policy "follow as self" on follows for insert with check (follower_id = auth.uid());
create policy "unfollow as self" on follows for delete using (follower_id = auth.uid());

-- feed events
create policy "feed readable" on feed_events for select using (
  not friends_only
  or actor_id = auth.uid()
  or exists (
    select 1 from follows f
    where f.follower_id = auth.uid() and f.followee_id = feed_events.actor_id
  )
);
create policy "post as self" on feed_events for insert with check (actor_id = auth.uid());
create policy "delete own post" on feed_events for delete using (actor_id = auth.uid());

-- reactions
create policy "reactions readable" on reactions for select using (true);
create policy "react as self" on reactions for insert with check (user_id = auth.uid());
create policy "unreact as self" on reactions for delete using (user_id = auth.uid());

-- bookmarks (private to user)
create policy "own bookmarks readable" on bookmarks for select using (user_id = auth.uid());
create policy "bookmark as self" on bookmarks for insert with check (user_id = auth.uid());
create policy "unbookmark as self" on bookmarks for delete using (user_id = auth.uid());

-- comments
create policy "comments readable" on comments for select using (true);
create policy "comment as self" on comments for insert with check (user_id = auth.uid());
create policy "delete own comment" on comments for delete using (user_id = auth.uid());

-- notifications (private to user)
create policy "own notifications readable" on notifications for select using (user_id = auth.uid());
create policy "insert own notification" on notifications for insert with check (user_id = auth.uid());
create policy "update own notification" on notifications for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete own notification" on notifications for delete using (user_id = auth.uid());
