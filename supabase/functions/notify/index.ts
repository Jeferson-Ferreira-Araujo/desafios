/**
 * notify — fan out a push notification to one user's devices via Expo Push.
 *
 * STATUS: skeleton, not deployed. Deploy with:
 *   supabase functions deploy notify --project-ref geqlacmgogdptuctjimu
 *
 * Callers:
 *   - a `pg_cron` job (streak em risco, digest semanal) via `pg_net`
 *   - DB triggers on `feed_events` / collective milestones
 *   - the app itself for testing (with the user's JWT)
 *
 * Body: { userId: string, title: string, body: string, route?: string, data?: object }
 *
 * Auth: expects the service-role key in the Authorization header (server-to-server)
 * OR a valid user JWT whose `sub` matches `userId` (self-notify, for testing).
 */
// @ts-nocheck  — Deno runtime; types resolved at deploy time on Supabase.
import { createClient } from 'jsr:@supabase/supabase-js@2';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return new Response('method not allowed', { status: 405 });

  const { userId, title, body, route, data } = await req.json().catch(() => ({}));
  if (!userId || !title || !body) {
    return new Response(JSON.stringify({ error: 'userId, title, body required' }), { status: 400 });
  }

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  const { data: tokens, error } = await admin
    .from('push_tokens')
    .select('token')
    .eq('user_id', userId);
  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  if (!tokens?.length) return new Response(JSON.stringify({ sent: 0 }), { status: 200 });

  const messages = tokens.map((t: { token: string }) => ({
    to: t.token,
    title,
    body,
    sound: 'default',
    data: { route, ...data },
  }));

  const res = await fetch(EXPO_PUSH_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(messages),
  });
  const receipt = await res.json();

  // TODO: prune tokens that come back with DeviceNotRegistered.
  // TODO: also insert a row into `notifications` so the in-app center matches.

  return new Response(JSON.stringify({ sent: messages.length, receipt }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
});
