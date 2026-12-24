-- ============================================================
-- Functions & triggers
-- ============================================================

-- ---------- auto-create profile on signup ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_handle text;
  final_handle text;
begin
  base_handle := nullif(regexp_replace(lower(split_part(coalesce(new.email,''), '@', 1)), '[^a-z0-9_]', '', 'g'), '');
  base_handle := coalesce(base_handle, 'user');
  final_handle := base_handle || '_' || substr(md5(new.id::text), 1, 4);

  insert into public.profiles (id, handle, display_name)
  values (
    new.id,
    final_handle,
    coalesce(
      new.raw_user_meta_data->>'display_name',
      new.raw_user_meta_data->>'full_name',
      initcap(base_handle)
    )
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- denormalised counters ----------
create or replace function public.bump_participants_count()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update challenges set participants_count = participants_count + 1 where id = new.challenge_id;
  elsif tg_op = 'DELETE' then
    update challenges set participants_count = greatest(0, participants_count - 1) where id = old.challenge_id;
  end if;
  return null;
end $$;

create trigger trg_participants_count
  after insert or delete on participations
  for each row execute function public.bump_participants_count();

create or replace function public.bump_reactions_count()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update feed_events set reactions_count = reactions_count + 1 where id = new.feed_event_id;
  elsif tg_op = 'DELETE' then
    update feed_events set reactions_count = greatest(0, reactions_count - 1) where id = old.feed_event_id;
  end if;
  return null;
end $$;

create trigger trg_reactions_count
  after insert or delete on reactions
  for each row execute function public.bump_reactions_count();

create or replace function public.bump_comment_count()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update feed_events set comment_count = comment_count + 1 where id = new.feed_event_id;
  elsif tg_op = 'DELETE' then
    update feed_events set comment_count = greatest(0, comment_count - 1) where id = old.feed_event_id;
  end if;
  return null;
end $$;

create trigger trg_comment_count
  after insert or delete on comments
  for each row execute function public.bump_comment_count();

-- ---------- atomic collective contribution ----------
create or replace function public.contribute_to_collective(
  p_challenge_id uuid,
  p_amount numeric
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_challenge challenges%rowtype;
  v_part participations%rowtype;
  v_old numeric;
  v_new numeric;
  v_milestone numeric;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'amount must be positive';
  end if;

  select * into v_challenge from challenges where id = p_challenge_id;
  if not found or v_challenge.kind <> 'collective' then
    raise exception 'not a collective challenge';
  end if;

  select * into v_part
  from participations
  where challenge_id = p_challenge_id and user_id = v_uid;

  if not found then
    insert into participations (challenge_id, user_id, personal_cadence_kind, personal_cadence_target)
    values (p_challenge_id, v_uid, v_challenge.cadence_kind, v_challenge.cadence_target)
    returning * into v_part;
  end if;

  insert into progress_entries (challenge_id, participation_id, user_id, amount)
  values (p_challenge_id, v_part.id, v_uid, p_amount);

  update challenges
     set collective_progress = collective_progress + p_amount
   where id = p_challenge_id
  returning collective_progress into v_new;

  v_old := v_new - p_amount;

  select m into v_milestone
  from unnest(coalesce(v_challenge.collective_milestones, '{}'::numeric[])) as m
  where m > v_old and m <= v_new
  order by m desc
  limit 1;

  if v_milestone is not null then
    insert into feed_events (kind, challenge_id, actor_id, data)
    values (
      'collective_milestone', p_challenge_id, v_uid,
      jsonb_build_object(
        'milestone', v_milestone,
        'collectiveProgress', v_new,
        'collectiveTarget', v_challenge.collective_target
      )
    );
  end if;

  return jsonb_build_object('progress', v_new, 'milestone', v_milestone);
end;
$$;

revoke all on function public.contribute_to_collective(uuid, numeric) from public, anon;
grant execute on function public.contribute_to_collective(uuid, numeric) to authenticated;
