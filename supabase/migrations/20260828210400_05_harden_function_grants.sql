-- Trigger helper functions must never be callable as RPC.
-- Triggers still fire (they run as the table owner); grants don't affect that.
revoke execute on function public.handle_new_user()         from public, anon, authenticated;
revoke execute on function public.bump_participants_count() from public, anon, authenticated;
revoke execute on function public.bump_reactions_count()    from public, anon, authenticated;
revoke execute on function public.bump_comment_count()      from public, anon, authenticated;

revoke execute on function public.contribute_to_collective(uuid, numeric) from public, anon;
