import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, Icon, Text } from '@/components/ui';
import { MOODS } from '@/features/challenges/metricConfig';
import { useAsync } from '@/hooks/useAsync';
import { repository } from '@/data/repository';
import type { Mood } from '@/data/types';
import { computePersonalProgress } from '@/lib/progress';
import { analytics } from '@/services/analytics';
import { useParticipation } from '@/store/participation';
import { radius, spacing, tint } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

export default function CheckIn() {
  const { challengeId } = useLocalSearchParams<{ challengeId: string }>();
  const router = useRouter();
  const { colors, gradients } = useTheme();
  const insets = useSafeAreaInsets();

  const { data: challenge } = useAsync(() => repository.getChallenge(challengeId), [challengeId]);
  const participations = useParticipation((s) => s.participations);
  const entries = useParticipation((s) => s.entries);
  const join = useParticipation((s) => s.join);
  const logProgress = useParticipation((s) => s.logProgress);

  const participation = participations.find((p) => p.challengeId === challengeId);
  const [mood, setMood] = useState<Mood | undefined>();
  const [note, setNote] = useState('');
  const [amount, setAmount] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const progress = useMemo(() => {
    if (!challenge || !participation) return null;
    return computePersonalProgress(
      challenge,
      participation,
      entries.filter((e) => e.challengeId === challengeId),
    );
  }, [challenge, participation, entries, challengeId]);

  if (!challenge) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }} />
    );
  }

  const isCheck = challenge.metric.kind === 'check';
  const total = challenge.durationDays ?? 30;
  const currentDay = progress?.currentDay ?? 1;
  const value = amount ?? (challenge.cadence.target || challenge.metric.step);

  async function submit(withReflection: boolean) {
    if (!challenge) return;
    setSaving(true);
    if (!participation) join(challenge);
    await logProgress({
      challenge,
      amount: isCheck ? 1 : value,
      mood: withReflection ? mood : undefined,
      note: withReflection ? note.trim() || undefined : undefined,
    });
    analytics.track({
      name: 'progress_logged',
      challengeId: challenge.id,
      amount: isCheck ? 1 : value,
      kind: challenge.kind,
    });
    setSaving(false);
    if (withReflection) {
      router.replace(`/compose?challengeId=${challenge.id}&day=${currentDay}`);
    } else {
      router.back();
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <LinearGradient
        colors={gradients.celebrate}
        style={{ paddingTop: insets.top + spacing(3), paddingBottom: spacing(8), alignItems: 'center', gap: spacing(3) }}
      >
        <Pressable onPress={() => router.back()} style={{ position: 'absolute', left: spacing(4), top: insets.top + spacing(2) }}>
          <Icon name="chevron-back" size={24} color="#fff" />
        </Pressable>
        <View
          style={{
            width: 84,
            height: 84,
            borderRadius: 42,
            backgroundColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="checkmark" size={44} color="#fff" />
        </View>
        <Text variant="title" tone="onPrimary">
          Dia registrado! 🎉
        </Text>
        <Text variant="caption" style={{ color: 'rgba(255,255,255,0.85)' }}>
          {challenge.title}
        </Text>
      </LinearGradient>

      <ScrollView
        style={{ flex: 1, marginTop: -spacing(5) }}
        contentContainerStyle={{ padding: spacing(4), paddingBottom: insets.bottom + spacing(8), gap: spacing(4) }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Card style={{ gap: spacing(3) }}>
          <Text variant="bodyStrong">Dia {currentDay} de {total}</Text>
          <Text variant="caption" tone="streak">
            Você está incrível! 🔥
          </Text>
          <View style={{ flexDirection: 'row', gap: spacing(2), flexWrap: 'wrap' }}>
            {Array.from({ length: total }).map((_, i) => {
              const doneDay = i < currentDay;
              return (
                <View
                  key={i}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: doneDay ? colors.primary : colors.surfaceAlt,
                  }}
                >
                  {doneDay ? (
                    <Icon name="checkmark" size={15} color="#fff" />
                  ) : (
                    <Text variant="caption" tone="faint" style={{ fontSize: 11 }}>
                      {i + 1}
                    </Text>
                  )}
                </View>
              );
            })}
          </View>
        </Card>

        {!isCheck && (
          <Card style={{ gap: spacing(3) }}>
            <Text variant="bodyStrong">Quanto você fez hoje?</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing(4) }}>
              <Stepper label="−" onPress={() => setAmount(Math.max(challenge.metric.step, value - challenge.metric.step))} />
              <View style={{ alignItems: 'center', minWidth: 90 }}>
                <Text variant="display">{value}</Text>
                <Text variant="caption" tone="muted">{challenge.metric.unit}</Text>
              </View>
              <Stepper label="+" onPress={() => setAmount(value + challenge.metric.step)} />
            </View>
          </Card>
        )}

        <View style={{ gap: spacing(3) }}>
          <Text variant="bodyStrong">Como foi para você hoje?</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {MOODS.map((m) => (
              <Pressable
                key={m.key}
                onPress={() => setMood(mood === m.key ? undefined : m.key)}
                style={{ alignItems: 'center', gap: 4, width: 60 }}
              >
                <View
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 23,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: mood === m.key ? tint(colors.primary, 0.16) : colors.surfaceAlt,
                    borderWidth: mood === m.key ? 2 : 0,
                    borderColor: colors.primary,
                  }}
                >
                  <Text style={{ fontSize: 22 }}>{m.emoji}</Text>
                </View>
                <Text variant="caption" tone="faint" style={{ fontSize: 10, textAlign: 'center' }}>
                  {m.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={{ gap: spacing(2) }}>
          <Text variant="bodyStrong">Conte como foi (opcional)</Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Compartilhe sua experiência…"
            placeholderTextColor={colors.textFaint}
            multiline
            style={{
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radius.md,
              padding: spacing(3.5),
              color: colors.text,
              minHeight: 88,
              textAlignVertical: 'top',
            }}
          />
        </View>

        <Button label="Concluir" loading={saving} onPress={() => submit(true)} />
        <Pressable onPress={() => submit(false)} disabled={saving} style={{ alignSelf: 'center' }}>
          <Text variant="caption" tone="primary">
            Pular por agora
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

function Stepper({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={{
        width: 52,
        height: 52,
        borderRadius: 26,
        backgroundColor: colors.surfaceAlt,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text variant="title">{label}</Text>
    </Pressable>
  );
}
