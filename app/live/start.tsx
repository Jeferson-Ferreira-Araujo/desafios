import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Button, Icon, Text } from '@/components/ui';
import { LiveVideoSurface } from '@/features/live/LiveVideoSurface';
import { liveClient } from '@/features/live/liveClient';
import { useAsync } from '@/hooks/useAsync';
import { repository } from '@/data/repository';
import { analytics } from '@/services/analytics';
import { useLive } from '@/store/live';
import { useParticipation } from '@/store/participation';
import { useSession } from '@/store/session';
import { radius, spacing } from '@/theme';

export default function StartLive() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const profile = useSession((s) => s.profile);
  const setBroadcasting = useLive((s) => s.setBroadcasting);

  const participations = useParticipation((s) => s.participations);
  const activeIds = participations.filter((p) => p.status === 'active').map((p) => p.challengeId);
  const { data: myChallenges } = useAsync(() => repository.getChallenges(activeIds), [activeIds.join(',')]);

  const [challengeId, setChallengeId] = useState<string | undefined>();
  const [title, setTitle] = useState('');
  const [starting, setStarting] = useState(false);

  const options = useMemo(() => (myChallenges ?? []).filter((c) => c.kind === 'personal'), [myChallenges]);

  async function go() {
    setStarting(true);
    try {
      const session = await liveClient.startLive({ challengeId, title });
      setBroadcasting(session.id);
      analytics.track({ name: 'live_started', sessionId: session.id, challengeId });
      router.replace(`/live/broadcast?id=${session.id}`);
    } catch (e) {
      setStarting(false);
      Alert.alert('Não foi possível iniciar', (e as Error).message);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <StatusBar style="light" />
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
        <LiveVideoSurface
          role="host"
          active
          hostName={profile?.displayName ?? 'Você'}
          hostAvatarEmoji={profile?.avatarEmoji}
          hostAvatarUrl={profile?.avatarUrl}
        />
      </View>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.35)' }} />

      <Pressable
        onPress={() => router.back()}
        style={{ position: 'absolute', top: insets.top + spacing(2), left: spacing(4), zIndex: 5 }}
        hitSlop={10}
      >
        <Icon name="close" size={26} color="#fff" />
      </Pressable>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', padding: spacing(4), paddingBottom: insets.bottom + spacing(4), gap: spacing(4) }}
        keyboardShouldPersistTaps="handled"
      >
        <Text variant="title" tone="onPrimary">Transmitir ao vivo</Text>

        <View style={{ gap: spacing(2) }}>
          <Text variant="label" style={{ color: 'rgba(255,255,255,0.7)' }}>QUAL DESAFIO?</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', gap: spacing(2) }}>
              <Chip label="Sem desafio" active={!challengeId} onPress={() => setChallengeId(undefined)} />
              {options.map((c) => (
                <Chip key={c.id} label={`${c.emoji} ${c.title}`} active={challengeId === c.id} onPress={() => setChallengeId(c.id)} />
              ))}
              {options.length === 0 && (
                <Text variant="caption" style={{ color: 'rgba(255,255,255,0.5)' }}>
                  Entre em um desafio para vincular.
                </Text>
              )}
            </View>
          </ScrollView>
        </View>

        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Dê um título à sua live (opcional)"
          placeholderTextColor="rgba(255,255,255,0.55)"
          style={{
            color: '#fff',
            backgroundColor: 'rgba(255,255,255,0.14)',
            borderRadius: radius.md,
            paddingHorizontal: spacing(4),
            paddingVertical: spacing(3.5),
          }}
        />

        <Button label="Iniciar transmissão" icon="radio" loading={starting} onPress={go} />
        <Text variant="caption" style={{ color: 'rgba(255,255,255,0.5)', textAlign: 'center' }}>
          Chat, reações e contagem de espectadores em tempo real.
        </Text>
      </ScrollView>
    </View>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingVertical: spacing(2),
        paddingHorizontal: spacing(3.5),
        borderRadius: radius.pill,
        backgroundColor: active ? '#2EA65A' : 'rgba(255,255,255,0.14)',
      }}
    >
      <Text variant="label" tone="onPrimary">{label}</Text>
    </Pressable>
  );
}
