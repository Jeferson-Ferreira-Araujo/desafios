import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, Icon, Text } from '@/components/ui';
import { analytics } from '@/services/analytics';
import { useParticipation } from '@/store/participation';
import { repository } from '@/data/repository';
import { radius, spacing } from '@/theme';
import { LiveVideoSurface } from './LiveVideoSurface';
import { FloatingReactions, type FloatingReactionsHandle } from './FloatingReactions';
import { liveClient, LIVE_REACTIONS } from './liveClient';
import type { LiveConnection, LiveMessage, LiveSession } from './types';

export function LiveViewer({
  session,
  isActive,
  onClose,
}: {
  session: LiveSession;
  isActive: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const isJoined = useParticipation((s) =>
    session.challengeId ? s.participations.some((p) => p.challengeId === session.challengeId) : true,
  );
  const join = useParticipation((s) => s.join);

  const [viewers, setViewers] = useState(session.viewerCount);
  const [messages, setMessages] = useState<LiveMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [ended, setEnded] = useState(false);
  const conn = useRef<LiveConnection | null>(null);
  const reactionsRef = useRef<FloatingReactionsHandle | null>(null);

  useEffect(() => {
    if (!isActive) return;
    analytics.track({ name: 'live_viewed', sessionId: session.id });
    setMessages([]);
    setEnded(false);
    const c = liveClient.connect(session.id, 'viewer', {
      onViewerCount: setViewers,
      onMessage: (m) => setMessages((prev) => [...prev.slice(-40), m]),
      onReaction: (emoji) => reactionsRef.current?.push(emoji),
      onEnded: () => setEnded(true),
    });
    conn.current = c;
    return () => {
      c.leave();
      conn.current = null;
    };
  }, [isActive, session.id]);

  function send() {
    const text = draft.trim();
    if (!text) return;
    conn.current?.sendMessage(text);
    setDraft('');
  }

  function react(emoji: string) {
    conn.current?.sendReaction(emoji);
    reactionsRef.current?.push(emoji);
  }

  async function joinChallenge() {
    if (!session.challengeId) return;
    const c = await repository.getChallenge(session.challengeId);
    if (c) {
      join(c);
      analytics.track({ name: 'challenge_joined', challengeId: c.id, kind: c.kind });
    }
  }

  const recent = messages.slice(-6);

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <LiveVideoSurface
        role="viewer"
        active={isActive}
        hostName={session.hostName}
        hostAvatarUrl={session.hostAvatarUrl}
        hostAvatarEmoji={session.hostAvatarEmoji}
      />

      {/* top overlay */}
      <LinearGradient
        colors={['rgba(0,0,0,0.55)', 'transparent']}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, paddingTop: insets.top + spacing(2), paddingHorizontal: spacing(4), paddingBottom: spacing(6) }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing(2) }}>
          <Avatar url={session.hostAvatarUrl} emoji={session.hostAvatarEmoji} name={session.hostName} size={38} ring />
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong" tone="onPrimary">{session.hostName}</Text>
            {session.title ? (
              <Text variant="caption" style={{ color: 'rgba(255,255,255,0.75)' }} numberOfLines={1}>
                {session.title}
              </Text>
            ) : null}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#E5484D', paddingHorizontal: spacing(2), paddingVertical: 3, borderRadius: radius.sm }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#fff' }} />
            <Text variant="caption" tone="onPrimary" style={{ fontWeight: '700' }}>AO VIVO</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
            <Icon name="eye" size={14} color="#fff" />
            <Text variant="caption" tone="onPrimary">{viewers}</Text>
          </View>
          <Pressable onPress={onClose} hitSlop={8}>
            <Icon name="close" size={24} color="#fff" />
          </Pressable>
        </View>

        {session.challengeTitle ? (
          <Pressable
            onPress={() => session.challengeId && router.push(`/challenge/${session.challengeId}`)}
            style={{ flexDirection: 'row', alignSelf: 'flex-start', alignItems: 'center', gap: 6, marginTop: spacing(2), backgroundColor: 'rgba(255,255,255,0.16)', paddingHorizontal: spacing(2.5), paddingVertical: spacing(1.5), borderRadius: radius.pill }}
          >
            {session.challengeIcon ? <Icon name={session.challengeIcon} size={13} color="#fff" /> : null}
            <Text variant="caption" tone="onPrimary">{session.challengeTitle}</Text>
          </Pressable>
        ) : null}
      </LinearGradient>

      {ended && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.7)', alignItems: 'center', justifyContent: 'center', gap: spacing(3) }}>
          <Text variant="title" tone="onPrimary">A transmissão terminou</Text>
          <Pressable onPress={onClose} style={{ backgroundColor: '#fff', borderRadius: radius.pill, paddingVertical: spacing(2.5), paddingHorizontal: spacing(5) }}>
            <Text variant="heading" tone="primary">Voltar</Text>
          </Pressable>
        </View>
      )}

      <FloatingReactions innerRef={reactionsRef} />

      {/* bottom overlay */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}
      >
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.6)']}
          style={{ paddingHorizontal: spacing(4), paddingTop: spacing(8), paddingBottom: insets.bottom + spacing(3), gap: spacing(2) }}
        >
          {recent.map((m) => (
            <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing(2) }}>
              <Avatar url={m.userAvatarUrl} emoji={m.userAvatarEmoji} name={m.userName} size={22} />
              <Text variant="caption" style={{ color: '#fff', flex: 1 }}>
                <Text variant="caption" style={{ color: 'rgba(255,255,255,0.7)' }}>{m.userName} </Text>
                {m.body}
              </Text>
            </View>
          ))}

          {session.challengeId && !isJoined ? (
            <Pressable
              onPress={joinChallenge}
              style={{ alignSelf: 'flex-start', backgroundColor: '#2EA65A', borderRadius: radius.pill, paddingVertical: spacing(2), paddingHorizontal: spacing(4), marginTop: spacing(1) }}
            >
              <Text variant="label" tone="onPrimary">Participar do desafio</Text>
            </Pressable>
          ) : null}

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing(2), marginTop: spacing(1) }}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Manda um incentivo…"
              placeholderTextColor="rgba(255,255,255,0.6)"
              onSubmitEditing={send}
              returnKeyType="send"
              style={{
                flex: 1,
                color: '#fff',
                backgroundColor: 'rgba(255,255,255,0.14)',
                borderRadius: radius.pill,
                paddingHorizontal: spacing(4),
                paddingVertical: spacing(2.5),
              }}
            />
            <Pressable onPress={() => react('👏')} onLongPress={() => react('🔥')} hitSlop={8}
              style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 20 }}>👏</Text>
            </Pressable>
          </View>

          <View style={{ flexDirection: 'row', gap: spacing(2), justifyContent: 'center' }}>
            {LIVE_REACTIONS.map((e) => (
              <Pressable key={e} onPress={() => react(e)} hitSlop={6}>
                <Text style={{ fontSize: 22 }}>{e}</Text>
              </Pressable>
            ))}
          </View>
        </LinearGradient>
      </KeyboardAvoidingView>
    </View>
  );
}
