import { useMemo, useState } from 'react';
import { Alert, Pressable, TextInput, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { Button, Card, Chip, Screen, Text } from '@/components/ui';
import { ChallengeRow } from '@/features/challenges/ChallengeRow';
import { useAsync } from '@/hooks/useAsync';
import { BACKEND_ENABLED } from '@/data/backend';
import { repository } from '@/data/repository';
import { CATEGORIES } from '@/data/seed';
import { analytics } from '@/services/analytics';
import { useParticipation } from '@/store/participation';
import { useSession } from '@/store/session';
import { radius, spacing } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

const AVATARS = ['🧑', '👩', '🧔', '👩‍🦰', '🧑‍🦱', '👨‍🦳', '🦊', '🐨', '🐸', '🦉'];
const STEPS = 4;

export default function Onboarding() {
  const router = useRouter();
  const { colors } = useTheme();
  const userId = useSession((s) => s.userId);
  const completeOnboarding = useSession((s) => s.completeOnboarding);
  const join = useParticipation((s) => s.join);

  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [interests, setInterests] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const suggestions = useAsync(() => repository.listChallenges({ sort: 'participants' }), []);
  const suggested = useMemo(() => {
    const list = (suggestions.data ?? []).filter((c) => c.kind === 'personal');
    if (!interests.length) return list.slice(0, 3);
    const matched = list.filter((c) => interests.includes(c.categoryId));
    return (matched.length ? matched : list).slice(0, 3);
  }, [suggestions.data, interests]);

  async function finish(joinChallengeId?: string) {
    if (busy) return;
    setBusy(true);
    try {
      await completeOnboarding({ displayName: name, interests, avatarEmoji: avatar });
      analytics.track({ name: 'onboarding_completed', interests: interests.length });
      if (joinChallengeId) {
        const c = (suggestions.data ?? []).find((x) => x.id === joinChallengeId);
        if (c) {
          join(c);
          analytics.track({ name: 'challenge_joined', challengeId: c.id, kind: c.kind });
        }
      }
      router.replace('/(tabs)');
    } catch (e) {
      setBusy(false);
      Alert.alert('Ops', (e as Error).message ?? 'Não foi possível continuar.');
    }
  }

  if (BACKEND_ENABLED && !userId) return <Redirect href="/auth" />;

  return (
    <Screen contentStyle={{ gap: spacing(5) }}>
      <View style={{ flexDirection: 'row', gap: spacing(1.5), marginTop: spacing(2) }}>
        {Array.from({ length: STEPS }).map((_, i) => (
          <View
            key={i}
            style={{
              flex: 1,
              height: 4,
              borderRadius: radius.pill,
              backgroundColor: i <= step ? colors.primary : colors.trackBg,
            }}
          />
        ))}
      </View>

      {step === 0 && (
        <View style={{ gap: spacing(4) }}>
          <Text variant="display">Pessoas melhorando juntas — cada uma no seu ritmo.</Text>
          <Text variant="body" tone="muted">
            Você entra em desafios que outras pessoas também estão fazendo. Faz a sua parte, no seu
            lugar, na sua hora. Todo mundo acompanha o progresso e se motiva.
          </Text>
          <Card style={{ gap: spacing(2) }}>
            <Text variant="label" tone="muted">EXEMPLO</Text>
            <Text variant="heading">📚 Ler 10 páginas por dia</Text>
            <Text variant="caption" tone="muted">1.284 participantes · 🔥 823 ativos hoje</Text>
            <Text variant="caption" tone="primary">Você: dia 12/30 · João: 18/30 · Maria: 7/30</Text>
          </Card>
          <Button label="Faz sentido, continuar" uppercase={false} onPress={() => setStep(1)} />
          <Pressable onPress={() => router.push('/auth')} style={{ alignSelf: 'center' }}>
            <Text variant="caption" tone="primary">Já tenho conta</Text>
          </Pressable>
        </View>
      )}

      {step === 1 && (
        <View style={{ gap: spacing(4) }}>
          <Text variant="title">Como você quer aparecer?</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Seu nome ou apelido"
            placeholderTextColor={colors.textFaint}
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderWidth: 1,
              borderRadius: radius.md,
              padding: spacing(3.5),
              color: colors.text,
              fontSize: 16,
            }}
          />
          <Text variant="label" tone="muted">Escolha um avatar</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2) }}>
            {AVATARS.map((a) => (
              <Pressable
                key={a}
                onPress={() => setAvatar(a)}
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: radius.md,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: a === avatar ? colors.primary : colors.surfaceAlt,
                  borderWidth: 1,
                  borderColor: a === avatar ? colors.primary : colors.border,
                }}
              >
                <Text style={{ fontSize: 24 }}>{a}</Text>
              </Pressable>
            ))}
          </View>
          <Button label="Continuar" uppercase={false} onPress={() => setStep(2)} disabled={!name.trim()} />
        </View>
      )}

      {step === 2 && (
        <View style={{ gap: spacing(4) }}>
          <Text variant="title">O que você quer melhorar?</Text>
          <Text variant="body" tone="muted">Usamos para sugerir desafios. Dá para mudar depois.</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2) }}>
            {CATEGORIES.map((c) => (
              <Chip
                key={c.id}
                label={c.label}
                selected={interests.includes(c.id)}
                onPress={() =>
                  setInterests((prev) =>
                    prev.includes(c.id) ? prev.filter((i) => i !== c.id) : [...prev, c.id],
                  )
                }
              />
            ))}
          </View>
          <Button
            label="Ver desafios sugeridos"
            uppercase={false}
            onPress={() => setStep(3)}
            disabled={interests.length === 0}
          />
        </View>
      )}

      {step === 3 && (
        <View style={{ gap: spacing(4) }}>
          <Text variant="title">Entre no seu primeiro desafio</Text>
          <Text variant="body" tone="muted">
            Você não está sozinho nisso. Escolha um para começar hoje.
          </Text>
          <View style={{ gap: spacing(3) }}>
            {suggested.map((c) => (
              <View key={c.id} style={{ gap: spacing(2) }}>
                <ChallengeRow challenge={c} onPress={() => {}} />
                <Button
                  label="Participar deste"
                  variant="secondary"
                  uppercase={false}
                  loading={busy}
                  onPress={() => finish(c.id)}
                />
              </View>
            ))}
          </View>
          <Button label="Explorar por conta própria" variant="ghost" uppercase={false} loading={busy} onPress={() => finish()} />
        </View>
      )}
    </Screen>
  );
}
