/**
 * Live client backed by Supabase Realtime.
 *
 * What runs today (no native code):
 *   - discovery of who is live       (select on live_sessions)
 *   - viewer count                   (live_heartbeat RPC + row UPDATE via Realtime)
 *   - live chat                      (live_messages INSERT via Realtime)
 *   - reactions                      (Realtime broadcast, ephemeral)
 *   - "the host ended it"            (live_sessions status UPDATE via Realtime)
 *
 * The video track itself still needs a provider in a dev build — see
 * LiveVideoSurface / docs/LIVE.md.
 */

import { supabase } from '@/lib/supabase';
import { CATEGORY_COLORS } from '@/theme';
import { makeId } from '@/lib/id';
import type {
  LiveClient,
  LiveConnection,
  LiveHandlers,
  LiveMessage,
  LiveSession,
  StartLiveInput,
} from './types';


const HEARTBEAT_MS = 20_000;

function toSession(r: any): LiveSession {
  const challenge = r.challenges ?? null;
  return {
    id: r.id,
    hostId: r.host_id,
    hostName: r.profiles?.display_name ?? 'Host',
    hostAvatarUrl: r.profiles?.avatar_url ?? undefined,
    hostAvatarEmoji: r.profiles?.avatar_emoji ?? undefined,
    challengeId: r.challenge_id ?? undefined,
    challengeTitle: challenge?.title ?? undefined,
    challengeIcon: challenge?.icon ?? undefined,
    challengeColor: challenge ? CATEGORY_COLORS[challenge.category_id] ?? '#2EA65A' : undefined,
    title: r.title ?? undefined,
    status: r.status,
    startedAt: r.started_at,
    viewerCount: r.viewer_count ?? 0,
  };
}

const SELECT =
  '*, profiles!live_sessions_host_id_fkey(display_name, avatar_url, avatar_emoji), challenges(title, icon, category_id)';

class SupabaseLiveClient implements LiveClient {
  async listLives() {
    const { data, error } = await supabase
      .from('live_sessions')
      .select(SELECT)
      .eq('status', 'live')
      .order('viewer_count', { ascending: false });
    if (error) throw error;
    return (data ?? []).map(toSession);
  }

  async getLive(id: string) {
    const { data, error } = await supabase
      .from('live_sessions')
      .select(SELECT)
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    return data ? toSession(data) : null;
  }

  async startLive(input: StartLiveInput) {
    const { data: auth } = await supabase.auth.getUser();
    const uid = auth.user?.id;
    if (!uid) throw new Error('Faça login para transmitir.');

    // close any stale live from this host first (unique index allows one active)
    await supabase
      .from('live_sessions')
      .update({ status: 'ended', ended_at: new Date().toISOString() })
      .eq('host_id', uid)
      .eq('status', 'live');

    const { data, error } = await supabase
      .from('live_sessions')
      .insert({ host_id: uid, challenge_id: input.challengeId ?? null, title: input.title?.trim() || null })
      .select(SELECT)
      .single();
    if (error) throw error;
    return toSession(data);
  }

  async endLive(sessionId: string) {
    const { error } = await supabase.rpc('end_live', { p_session_id: sessionId });
    if (error) throw error;
  }

  connect(sessionId: string, role: 'host' | 'viewer', handlers: LiveHandlers): LiveConnection {
    const channel = supabase.channel(`live:${sessionId}`, {
      config: { broadcast: { self: false } },
    });

    channel
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'live_messages', filter: `session_id=eq.${sessionId}` },
        async (payload: any) => {
          const row = payload.new;
          const { data: p } = await supabase
            .from('profiles')
            .select('display_name, avatar_url, avatar_emoji')
            .eq('id', row.user_id)
            .maybeSingle();
          const msg: LiveMessage = {
            id: row.id,
            sessionId,
            userId: row.user_id,
            userName: p?.display_name ?? 'Alguém',
            userAvatarUrl: p?.avatar_url ?? undefined,
            userAvatarEmoji: p?.avatar_emoji ?? undefined,
            body: row.body,
            createdAt: row.created_at,
          };
          handlers.onMessage?.(msg);
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'live_sessions', filter: `id=eq.${sessionId}` },
        (payload: any) => {
          handlers.onViewerCount?.(payload.new.viewer_count ?? 0);
          if (payload.new.status === 'ended') handlers.onEnded?.();
        },
      )
      .on('broadcast', { event: 'reaction' }, (payload: any) => {
        handlers.onReaction?.(payload.payload?.emoji ?? '👏');
      })
      .subscribe();

    let heartbeat: ReturnType<typeof setInterval> | undefined;
    if (role === 'viewer') {
      const beat = async () => {
        try {
          const { data } = await supabase.rpc('live_heartbeat', { p_session_id: sessionId });
          if (typeof data === 'number') handlers.onViewerCount?.(data);
        } catch {
          /* ignore transient errors */
        }
      };
      void beat();
      heartbeat = setInterval(() => void beat(), HEARTBEAT_MS);
    }

    return {
      sendMessage: async (text: string) => {
        const { data: auth } = await supabase.auth.getUser();
        if (!auth.user) return;
        await supabase.from('live_messages').insert({
          session_id: sessionId,
          user_id: auth.user.id,
          body: text.slice(0, 500),
        });
      },
      sendReaction: (emoji: string) => {
        channel.send({ type: 'broadcast', event: 'reaction', payload: { emoji, id: makeId('r_') } });
      },
      leave: () => {
        if (heartbeat) clearInterval(heartbeat);
        supabase.removeChannel(channel);
      },
    };
  }
}

export const supabaseLiveClient: LiveClient = new SupabaseLiveClient();
