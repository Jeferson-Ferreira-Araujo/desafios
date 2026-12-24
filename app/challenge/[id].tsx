import { useMemo, useState } from 'react';
import { Alert, Pressable, Share, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, Button, Card, Chip, Icon, ProgressBar, Screen, Text } from '@/components/ui';
import { challengeStats } from '@/features/challenges/metricConfig';
import { useAsync } from '@/hooks/useAsync';
import { repository } from '@/data/repository';
import { PEOPLE } from '@/data/seed';
import type { Challenge } from '@/data/types';
import { compact, grouped, relativeTime } from '@/lib/date';
import { computeCollectiveProgress, computePersonalProgress } from '@/lib/progress';
import { analytics } from '@/services/analytics';
import { useParticipation } from '@/store/participation';
import { CATEGORY_COLORS, radius, shadow, spacing } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

export default function ChallengeDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: challenge, loading } = useAsync(() => repository.getChallenge(id), [id]);

  if (loading || !challenge) {
    return (
      <Screen>
        <Text tone="muted">Carregando…</Text>
      </Screen>
    );
  }

  return challenge.kind === 'collective' ? (
    <CollectiveDetail challenge={challenge} />
  ) : (
    <PersonalDetail challenge={challenge} />
  );
}

function TopActions({ onShare }: { onShare: () => void }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        position: 'absolute',
        top: insets.top + spacing(1),
        left: spacing(4),
        right: spacing(4),
        flexDirection: 'row',
        justifyContent: 'space-between',
        zIndex: 10,
      }}
    >
      <Round icon="chevron-back" onPress={() => router.back()} />
      <Round icon="share-outline" onPress={onShare} />
    </View>
  );
}

function Round({ icon, onPress }: { icon: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.9)',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={icon} size={20} tone="default" />
    </Pressable>
  );
}

/* ---------------------------------------------------------------- personal */

function PersonalDetail({ challenge }: { challenge: Challenge }) {
  const router = useRouter();
  const { colors, gradients } = useTheme();
  const insets = useSafeAreaInsets();
  const color = CATEGORY_COLORS[challenge.categoryId] ?? colors.primary;

  const participations = useParticipation((s) => s.participations);
  const entries = useParticipation((s) => s.entries);
  const join = useParticipation((s) => s.join);
  const participation = participations.find((p) => p.challengeId === challenge.id);

  const stats = challengeStats(challenge);
  const progress = participation
    ? computePersonalProgress(challenge, participation, entries.filter((e) => e.challengeId === challenge.id))
    : null;

  const share = () =>
    Share.share({ message: `Entra nesse desafio comigo: ${challenge.title} 💪 (app Desafios)` });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TopActions onShare={share} />
      <Screen safeTop={false} contentStyle={{ gap: spacing(5), paddingTop: 0 }}>
        <View style={{ marginHorizontal: -spacing(4) }}>
          <LinearGradient
            colors={gradients.collective}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ height: 220 + insets.top, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 44 }}
          >
            <Icon name={challenge.icon} size={120} color="rgba(255,255,255,0.22)" />
          </LinearGradient>
          <View
            style={[
              {
                position: 'absolute',
                bottom: -0,
                alignSelf: 'center',
                width: 72,
                height: 72,
                borderRadius: radius.lg,
                backgroundColor: colors.surface,
                alignItems: 'center',
                justifyContent: 'center',
              },
              shadow.card,
            ]}
          >
            <Icon name={challenge.icon} size={34} color={color} />
          </View>
        </View>

        <View style={{ alignItems: 'center', gap: spacing(2), marginTop: spacing(3) }}>
          <Text variant="display" style={{ textAlign: 'center' }}>
            {challenge.title}
          </Text>
          <Text variant="body" tone="muted">
            Desafio de {challenge.durationDays ?? 30} dias
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing(2) }}>
            <View style={{ flexDirection: 'row' }}>
              {PEOPLE.slice(0, 3).map((p, i) => (
                <View key={p.id} style={{ marginLeft: i === 0 ? 0 : -8 }}>
                  <Avatar url={p.avatarUrl} emoji={p.avatarEmoji} name={p.displayName} size={22} ring />
                </View>
              ))}
            </View>
            <Text variant="caption" tone="muted">
              {compact(challenge.stats.participants)} participantes
            </Text>
          </View>
        </View>

        {challenge.description ? (
          <Text variant="body" tone="muted" style={{ textAlign: 'center', lineHeight: 21 }}>
            {challenge.description}
          </Text>
        ) : null}

        <Card style={{ flexDirection: 'row' }}>
          {stats.map((s, i) => (
            <View
              key={s.label}
              style={{
                flex: 1,
                alignItems: 'center',
                gap: 4,
                borderLeftWidth: i === 0 ? 0 : 1,
                borderLeftColor: colors.border,
              }}
            >
              <Icon name={s.icon} size={18} tone="primary" />
              <Text variant="label">{s.value}</Text>
              <Text variant="caption" tone="faint" style={{ fontSize: 10, textAlign: 'center' }}>
                {s.label}
              </Text>
            </View>
          ))}
        </Card>

        {challenge.benefits?.length ? (
          <View style={{ gap: spacing(2) }}>
            <Text variant="heading">Benefícios</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2) }}>
              {challenge.benefits.map((b) => (
                <Chip key={b} label={b} tone="accent" color={colors.accentBlue} />
              ))}
            </View>
          </View>
        ) : null}

        {participation && progress ? (
          <Card style={{ gap: spacing(3) }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text variant="label" tone="muted">
                SEU PROGRESSO
              </Text>
              <Text variant="label" tone="streak">
                🔥 {progress.streak} dias
              </Text>
            </View>
            <Text variant="display">
              {progress.currentDay}
              <Text variant="body" tone="muted"> / {progress.totalDays} dias</Text>
            </Text>
            <ProgressBar ratio={progress.ratio} height={12} />
            <Text variant="caption" tone={progress.metThisPeriod ? 'primary' : 'muted'}>
              {progress.metThisPeriod
                ? '✓ meta de hoje concluída'
                : `hoje: ${progress.periodAmount}/${progress.periodTarget} ${challenge.metric.unit}`}
            </Text>
          </Card>
        ) : null}

        {!participation ? (
          <Button
            label="Participar do desafio"
            onPress={() => {
              join(challenge);
              analytics.track({ name: 'challenge_joined', challengeId: challenge.id, kind: challenge.kind });
            }}
          />
        ) : participation.status === 'completed' ? (
          <Button label="Desafio concluído ✓" variant="secondary" onPress={() => {}} />
        ) : (
          <Button
            label={progress?.metThisPeriod ? 'Já registrado hoje' : 'Registrar hoje'}
            onPress={() => router.push(`/check-in?challengeId=${challenge.id}`)}
          />
        )}
      </Screen>
    </View>
  );
}

/* -------------------------------------------------------------- collective */

function CollectiveDetail({ challenge }: { challenge: Challenge }) {
  const { colors, gradients } = useTheme();
  const [saving, setSaving] = useState(false);

  const participations = useParticipation((s) => s.participations);
  const entries = useParticipation((s) => s.entries);
  const join = useParticipation((s) => s.join);
  const logProgress = useParticipation((s) => s.logProgress);
  const participation = participations.find((p) => p.challengeId === challenge.id);

  const cp = computeCollectiveProgress(challenge);
  const goal = challenge.collectiveGoal!;

  const activity = useAsync(() => repository.getCollectiveActivity(challenge.id), [challenge.id]);
  const myEntries = entries
    .filter((e) => e.challengeId === challenge.id)
    .slice(-6)
    .reverse();

  const rows = useMemo(() => {
    const mine = myEntries.map((e) => ({
      id: e.id,
      name: 'Você',
      amount: e.amount,
      unit: challenge.metric.unit,
      createdAt: e.createdAt,
      isMe: true,
    }));
    const others = (activity.data ?? []).map((a) => ({
      id: a.id,
      name: a.actorName,
      amount: a.amount,
      unit: a.unit,
      createdAt: a.createdAt,
      isMe: false,
    }));
    return [...mine, ...others]
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
      .slice(0, 8);
  }, [myEntries, activity.data, challenge.metric.unit]);

  async function contribute() {
    if (!participation) join(challenge);
    setSaving(true);
    await logProgress({ challenge, amount: challenge.metric.step });
    analytics.track({ name: 'progress_logged', challengeId: challenge.id, amount: challenge.metric.step, kind: 'collective' });
    setSaving(false);
  }

  const share = () => Share.share({ message: `${challenge.title}: já somamos ${grouped(cp.current)} de ${grouped(cp.target)} ${goal.unit}. Bora junto? 🌳` });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TopActions onShare={share} />
      <Screen safeTop={false} contentStyle={{ gap: spacing(5) }}>
        <Text variant="label" tone="muted" style={{ textAlign: 'center', marginTop: spacing(2) }}>
          DESAFIO COLETIVO
        </Text>

        <View style={{ alignItems: 'center', gap: spacing(2) }}>
          <Text variant="display" style={{ fontSize: 30 }}>
            {grouped(goal.target)} {goal.unit}s
          </Text>
          <Text variant="body" tone="muted" style={{ textAlign: 'center' }}>
            {challenge.description ?? `Vamos juntos até ${grouped(goal.target)} ${goal.unit}!`}
          </Text>
        </View>

        <LinearGradient
          colors={gradients.collective}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ height: 150, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name={challenge.icon} size={72} color="rgba(255,255,255,0.9)" />
        </LinearGradient>

        <View style={{ gap: spacing(2) }}>
          <ProgressBar
            ratio={cp.ratio}
            height={14}
            tone="collective"
            markers={goal.milestones.map((m) => m / cp.target)}
          />
          <View style={{ alignItems: 'center' }}>
            <Text variant="title" tone="collective">
              {grouped(cp.current)} / {grouped(cp.target)}
            </Text>
            <Text variant="caption" tone="muted">
              {goal.unit}s plantadas
            </Text>
          </View>
          {cp.completed ? (
            <Text variant="heading" tone="collective" style={{ textAlign: 'center' }}>
              🎉 Conseguimos! Todos venceram.
            </Text>
          ) : (
            <Text variant="caption" tone="faint" style={{ textAlign: 'center' }}>
              Próximo marco: {grouped(cp.nextMilestone ?? cp.target)} · faltam{' '}
              {grouped((cp.nextMilestone ?? cp.target) - cp.current)}
            </Text>
          )}
        </View>

        <View style={{ gap: spacing(3) }}>
          <Text variant="heading">Atividade recente</Text>
          {rows.length === 0 ? (
            <Text variant="caption" tone="muted">
              Seja a primeira pessoa a contribuir.
            </Text>
          ) : (
            rows.map((r) => (
              <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing(3) }}>
                <Avatar
                  emoji={r.isMe ? '🙂' : '🌱'}
                  name={r.name}
                  size={32}
                  url={r.isMe ? undefined : PEOPLE.find((p) => p.displayName.startsWith(r.name))?.avatarUrl}
                />
                <View style={{ flex: 1 }}>
                  <Text variant="caption">
                    {r.isMe ? 'Você' : r.name} plantou {r.amount === 1 ? 'uma' : r.amount} {r.unit}
                    {r.amount === 1 ? '' : 's'} 🌱
                  </Text>
                  <Text variant="caption" tone="faint" style={{ fontSize: 11 }}>
                    Há {relativeTime(r.createdAt)}
                  </Text>
                </View>
                <Text variant="label" tone="primary">
                  +{r.amount}
                </Text>
              </View>
            ))
          )}
        </View>

        <View style={{ gap: spacing(2) }}>
          <Button
            label={`Plantar ${goal.unit}`}
            icon="add"
            loading={saving}
            onPress={contribute}
            disabled={cp.completed}
          />
          <Pressable
            onPress={() =>
              Alert.alert('Sobre o projeto', goal.about ?? 'Um desafio coletivo da comunidade.')
            }
            style={{ alignSelf: 'center' }}
          >
            <Text variant="caption" tone="primary">
              Saiba mais sobre o projeto
            </Text>
          </Pressable>
        </View>
      </Screen>
    </View>
  );
}
