import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, IconTile, Text } from '@/components/ui';
import { MOODS } from '@/features/challenges/metricConfig';
import { useAsync } from '@/hooks/useAsync';
import { repository } from '@/data/repository';
import type { Mood, PostMedia } from '@/data/types';
import { analytics } from '@/services/analytics';
import { useCommunity } from '@/store/community';
import { useParticipation } from '@/store/participation';
import { CATEGORY_COLORS, radius, spacing, tint } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

const MEDIA: { key: PostMedia; label: string; icon: string; enabled: boolean }[] = [
  { key: 'text', label: 'Texto', icon: 'text', enabled: true },
  { key: 'photo', label: 'Foto', icon: 'image', enabled: true },
  { key: 'feeling', label: 'Sentimento', icon: 'happy', enabled: true },
  { key: 'audio', label: 'Áudio', icon: 'mic', enabled: false },
];

export default function Compose() {
  const params = useLocalSearchParams<{ challengeId?: string; day?: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const addPost = useCommunity((s) => s.addPost);
  const participations = useParticipation((s) => s.participations);
  const joinedIds = participations.map((p) => p.challengeId);
  const { data: joined } = useAsync(() => repository.getChallenges(joinedIds), [joinedIds.join(',')]);

  const [text, setText] = useState('');
  const [media, setMedia] = useState<PostMedia>('text');
  const [mood, setMood] = useState<Mood | undefined>();
  const [photoUrl, setPhotoUrl] = useState<string | undefined>();
  const [challengeId, setChallengeId] = useState<string | undefined>(params.challengeId);
  const [toFeed, setToFeed] = useState(true);
  const [friendsOnly, setFriendsOnly] = useState(false);

  const selectedChallenge = useMemo(
    () => (joined ?? []).find((c) => c.id === challengeId),
    [joined, challengeId],
  );

  const canPost = text.trim().length > 0 || media === 'photo' || media === 'feeling';

  function publish() {
    addPost({
      text: text.trim(),
      media,
      photoUrl: media === 'photo' ? photoUrl : undefined,
      mood: media === 'feeling' ? mood : undefined,
      challengeId: toFeed ? challengeId : undefined,
      friendsOnly,
    });
    analytics.track({ name: 'share_opened', context: 'compose' });
    router.replace('/community');
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: spacing(4),
          paddingVertical: spacing(3),
        }}
      >
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Icon name="close" size={24} tone="default" />
        </Pressable>
        <Text variant="heading">Criar publicação</Text>
        <Pressable onPress={publish} disabled={!canPost} hitSlop={8}>
          <Text variant="label" tone={canPost ? 'primary' : 'faint'}>
            Publicar
          </Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: spacing(4), paddingBottom: insets.bottom + spacing(10), gap: spacing(4) }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text variant="title">Conte para a comunidade como foi seu desafio!</Text>

        <View style={{ flexDirection: 'row', gap: spacing(3) }}>
          {MEDIA.map((m) => {
            const on = media === m.key;
            return (
              <Pressable
                key={m.key}
                disabled={!m.enabled}
                onPress={() => setMedia(m.key)}
                style={{ alignItems: 'center', gap: 6, opacity: m.enabled ? 1 : 0.35 }}
              >
                <View
                  style={{
                    width: 58,
                    height: 58,
                    borderRadius: radius.lg,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: on ? colors.primary : colors.surfaceAlt,
                    borderWidth: 1,
                    borderColor: on ? colors.primary : colors.border,
                  }}
                >
                  <Icon name={m.icon} size={22} color={on ? '#fff' : colors.textMuted} />
                </View>
                <Text variant="caption" tone={on ? 'primary' : 'muted'} style={{ fontSize: 11 }}>
                  {m.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {media === 'photo' && (
          <Pressable
            onPress={() => setPhotoUrl(`https://picsum.photos/seed/${Date.now()}/800/500`)}
            style={{
              height: 160,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: colors.border,
              borderStyle: 'dashed',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.surface,
              overflow: 'hidden',
            }}
          >
            {photoUrl ? (
              <Text variant="caption" tone="primary">
                Foto anexada · toque para trocar
              </Text>
            ) : (
              <View style={{ alignItems: 'center', gap: 6 }}>
                <Icon name="image-outline" size={26} tone="faint" />
                <Text variant="caption" tone="faint">
                  Adicionar foto (demo)
                </Text>
              </View>
            )}
          </Pressable>
        )}

        {media === 'feeling' && (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {MOODS.map((m) => (
              <Pressable
                key={m.key}
                onPress={() => setMood(m.key)}
                style={{
                  alignItems: 'center',
                  gap: 4,
                  width: 60,
                  opacity: !mood || mood === m.key ? 1 : 0.4,
                }}
              >
                <Text style={{ fontSize: 26 }}>{m.emoji}</Text>
                <Text variant="caption" tone="faint" style={{ fontSize: 10 }}>
                  {m.label}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        <View
          style={{
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.md,
            padding: spacing(3.5),
          }}
        >
          <TextInput
            value={text}
            onChangeText={(t) => t.length <= 300 && setText(t)}
            placeholder="Mais um dia concluído! Conte como foi…"
            placeholderTextColor={colors.textFaint}
            multiline
            style={{ color: colors.text, minHeight: 110, textAlignVertical: 'top', fontSize: 15 }}
          />
          <Text variant="caption" tone="faint" style={{ textAlign: 'right' }}>
            {text.length}/300
          </Text>
        </View>

        <View style={{ gap: spacing(2) }}>
          <Text variant="label" tone="muted">
            ADICIONAR AO DESAFIO
          </Text>
          {selectedChallenge ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing(3),
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: radius.md,
                padding: spacing(3),
              }}
            >
              <IconTile
                icon={selectedChallenge.icon}
                color={CATEGORY_COLORS[selectedChallenge.categoryId] ?? colors.primary}
                size={36}
              />
              <View style={{ flex: 1 }}>
                <Text variant="bodyStrong">{selectedChallenge.title}</Text>
                {params.day ? (
                  <Text variant="caption" tone="muted">
                    Dia {params.day} de {selectedChallenge.durationDays}
                  </Text>
                ) : null}
              </View>
              <Pressable onPress={() => setChallengeId(undefined)} hitSlop={8}>
                <Icon name="close" size={18} tone="muted" />
              </Pressable>
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', gap: spacing(2) }}>
                {(joined ?? []).length === 0 ? (
                  <Text variant="caption" tone="faint">
                    Entre em um desafio para vincular sua publicação.
                  </Text>
                ) : (
                  (joined ?? []).map((c) => (
                    <Pressable
                      key={c.id}
                      onPress={() => setChallengeId(c.id)}
                      style={{
                        paddingVertical: spacing(2),
                        paddingHorizontal: spacing(3),
                        borderRadius: radius.pill,
                        backgroundColor: tint(colors.primary, 0.1),
                      }}
                    >
                      <Text variant="caption" tone="primary">
                        {c.emoji} {c.title}
                      </Text>
                    </Pressable>
                  ))
                )}
              </View>
            </ScrollView>
          )}
        </View>

        <View style={{ gap: spacing(1) }}>
          <Text variant="label" tone="muted">
            COMPARTILHAR
          </Text>
          <ToggleRow label="No feed do desafio" value={toFeed} onValueChange={setToFeed} disabled={!challengeId} />
          <ToggleRow label="Apenas amigos" value={friendsOnly} onValueChange={setFriendsOnly} />
        </View>
      </ScrollView>
    </View>
  );
}

function ToggleRow({
  label,
  value,
  onValueChange,
  disabled,
}: {
  label: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: spacing(2.5),
        opacity: disabled ? 0.4 : 1,
      }}
    >
      <Text variant="body">{label}</Text>
      <Switch
        value={value && !disabled}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ true: colors.primary, false: colors.trackBg }}
        thumbColor="#fff"
      />
    </View>
  );
}
