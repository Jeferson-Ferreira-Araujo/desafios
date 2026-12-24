import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Avatar, Icon, Text } from '@/components/ui';
import { LiveVideoSurface } from '@/features/live/LiveVideoSurface';
import { FloatingReactions, type FloatingReactionsHandle } from '@/features/live/FloatingReactions';
import { liveClient } from '@/features/live/liveClient';
import type { LiveConnection, LiveMessage } from '@/features/live/types';
import { analytics } from '@/services/analytics';
import { useLive } from '@/store/live';
import { useSession } from '@/store/session';
import { radius, spacing } from '@/theme';

export default function Broadcast() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const profile = useSession((s) => s.profile);
  const setBroadcasting = useLive((s) => s.setBroadcasting);

  const [viewers, setViewers] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [messages, setMessages] = useState<LiveMessage[]>([]);
  const conn = useRef<LiveConnection | null>(null);
  const reactionsRef = useRef<FloatingReactionsHandle | null>(null);

  const finish = useCallback(async () => {
    if (id) {
      try {
        await liveClient.endLive(id);
      } catch {
        /* ignore */
      }
      analytics.track({ name: 'live_ended', sessionId: id });
    }
    setBroadcasting(null);
    router.replace('/(tabs)/community');
  }, [id, router, setBroadcasting]);

  useEffect(() => {
    if (!id) return;
    const c = liveClient.connect(id, 'host', {
      onViewerCount: setViewers,
      onMessage: (m) => setMessages((prev) => [...prev.slice(-30), m]),
      onReaction: (emoji) => reactionsRef.current?.push(emoji),
      onEnded: () => finish(),
    });
    conn.current = c;
    const timer = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => {
      c.leave();
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const mm = `${Math.floor(elapsed / 60)}`.padStart(2, '0');
  const ss = `${elapsed % 60}`.padStart(2, '0');
  const recent = messages.slice(-5);

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <StatusBar style="light" />
      <LiveVideoSurface
        role="host"
        active
        hostName={profile?.displayName ?? 'Você'}
        hostAvatarEmoji={profile?.avatarEmoji}
        hostAvatarUrl={profile?.avatarUrl}
      />

      <LinearGradient
        colors={['rgba(0,0,0,0.5)', 'transparent']}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, paddingTop: insets.top + spacing(2), paddingHorizontal: spacing(4), paddingBottom: spacing(6), flexDirection: 'row', alignItems: 'center', gap: spacing(2) }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#E5484D', paddingHorizontal: spacing(2), paddingVertical: 3, borderRadius: radius.sm }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#fff' }} />
          <Text variant="caption" tone="onPrimary" style={{ fontWeight: '700' }}>AO VIVO</Text>
        </View>
        <Text variant="caption" tone="onPrimary">{mm}:{ss}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
          <Icon name="eye" size={14} color="#fff" />
          <Text variant="caption" tone="onPrimary">{viewers}</Text>
        </View>
        <View style={{ flex: 1 }} />
        <Pressable
          onPress={() =>
            Alert.alert('Encerrar transmissão?', 'Os espectadores serão desconectados.', [
              { text: 'Continuar ao vivo', style: 'cancel' },
              { text: 'Encerrar', style: 'destructive', onPress: () => finish() },
            ])
          }
          style={{ backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: radius.pill, paddingVertical: spacing(1.5), paddingHorizontal: spacing(3) }}
        >
          <Text variant="label" tone="onPrimary">Encerrar</Text>
        </Pressable>
      </LinearGradient>

      <FloatingReactions innerRef={reactionsRef} />

      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.55)']}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: spacing(4), paddingTop: spacing(10), paddingBottom: insets.bottom + spacing(4), gap: spacing(2) }}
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
        {recent.length === 0 && (
          <Text variant="caption" style={{ color: 'rgba(255,255,255,0.5)', textAlign: 'center' }}>
            Aguardando espectadores… compartilhe que você está ao vivo!
          </Text>
        )}
      </LinearGradient>
    </View>
  );
}
