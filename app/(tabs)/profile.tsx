import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Avatar, Card, HeaderBar, IconButton, ProgressBar, Screen, SectionHeader, Text } from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { repository } from '@/data/repository';
import { ACHIEVEMENTS, CATEGORIES } from '@/data/seed';
import { computeCollectiveProgress, computePersonalProgress, globalStreak } from '@/lib/progress';
import { compactPoints, levelFor } from '@/lib/gamification';
import { useNotifications } from '@/store/notifications';
import { useParticipation } from '@/store/participation';
import { useSession } from '@/store/session';
import { radius, spacing, tint } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

export default function ProfileScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const profile = useSession((s) => s.profile);
  const participations = useParticipation((s) => s.participations);
  const entries = useParticipation((s) => s.entries);
  const unlocked = useParticipation((s) => s.achievements);
  const unread = useNotifications((s) => s.items.some((n) => !n.read));

  const joinedIds = participations.map((p) => p.challengeId);
  const { data: challenges } = useAsync(() => repository.getChallenges(joinedIds), [joinedIds.join(',')]);

  const level = levelFor(profile?.points ?? 0);
  const completed = participations.filter((p) => p.status === 'completed').length;
  const streak = globalStreak(entries.map((e) => e.date));

  const topCategories = useMemo(() => {
    const counts = profile?.categoryCounts ?? {};
    const max = Math.max(1, ...Object.values(counts));
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id, n]) => ({ category: CATEGORIES.find((c) => c.id === id), n, ratio: n / max }))
      .filter((x) => x.category);
  }, [profile?.categoryCounts]);

  const memberSince = profile?.memberSince
    ? new Date(`${profile.memberSince}T00:00:00`).toLocaleDateString('pt-BR')
    : '—';

  const unlockedSorted = [...ACHIEVEMENTS].sort((a, b) => {
    const ua = unlocked.some((u) => u.achievementId === a.id) ? 0 : 1;
    const ub = unlocked.some((u) => u.achievementId === b.id) ? 0 : 1;
    return ua - ub;
  });

  return (
    <Screen
      contentStyle={{ gap: spacing(6) }}
      header={
        <HeaderBar
          title="Perfil"
          right={
            <>
              <IconButton icon="settings-outline" onPress={() => router.push('/settings')} />
              <IconButton icon="notifications-outline" badge={unread} onPress={() => router.push('/notifications')} />
            </>
          }
        />
      }
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing(4) }}>
        <Avatar url={profile?.avatarUrl} emoji={profile?.avatarEmoji} name={profile?.displayName} size={72} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="title">{profile?.displayName ?? 'Você'}</Text>
          <Text variant="caption" tone="muted">
            Participando desde {memberSince}
          </Text>
          <View
            style={{
              alignSelf: 'flex-start',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              marginTop: 2,
              backgroundColor: tint(colors.primary, 0.12),
              borderRadius: radius.pill,
              paddingVertical: 3,
              paddingHorizontal: spacing(2.5),
            }}
          >
            <Text variant="caption" tone="primary">
              🌱 Nível {level.level} · {level.name}
            </Text>
          </View>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: spacing(2) }}>
        <Stat value={`${completed}`} label={'Desafios\nconcluídos'} />
        <Stat value={`${streak}`} label={'Dias\nseguidos'} />
        <Stat value={`${unlocked.length}`} label="Conquistas" />
        <Stat value={compactPoints(profile?.points ?? 0)} label="Pontos" />
      </View>

      {level.span !== Infinity && (
        <View style={{ gap: spacing(1.5) }}>
          <ProgressBar ratio={level.ratio} height={6} />
          <Text variant="caption" tone="faint">
            {level.pointsToNext} pontos para o próximo nível
          </Text>
        </View>
      )}

      {topCategories.length > 0 && (
        <View>
          <SectionHeader title="Categorias que você mais participa" actionLabel="Ver todas" onAction={() => router.push('/explore')} />
          <Card style={{ gap: spacing(3) }}>
            {topCategories.map(({ category, n, ratio }) => (
              <View key={category!.id} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing(3) }}>
                <Text variant="caption" style={{ width: 84 }} numberOfLines={1}>
                  {category!.label}
                </Text>
                <View style={{ flex: 1 }}>
                  <ProgressBar ratio={ratio} height={8} trackColor={colors.surfaceAlt} />
                </View>
                <Text variant="caption" tone="muted" style={{ width: 22, textAlign: 'right' }}>
                  {n}
                </Text>
              </View>
            ))}
          </Card>
        </View>
      )}

      {(challenges ?? []).filter((c) => participations.find((p) => p.challengeId === c.id)?.status === 'active').length > 0 && (
        <View>
          <SectionHeader title="Desafios atuais" onAction={() => router.push('/explore')} />
          <View style={{ gap: spacing(3) }}>
            {(challenges ?? []).map((c) => {
              const participation = participations.find((p) => p.challengeId === c.id)!;
              if (participation.status !== 'active') return null;
              const ratio =
                c.kind === 'collective'
                  ? computeCollectiveProgress(c).ratio
                  : computePersonalProgress(c, participation, entries.filter((e) => e.challengeId === c.id)).ratio;
              return (
                <Card key={c.id} onPress={() => router.push(`/challenge/${c.id}`)} style={{ gap: spacing(2) }}>
                  <Text variant="bodyStrong">{c.emoji} {c.title}</Text>
                  <ProgressBar ratio={ratio} tone={c.kind === 'collective' ? 'collective' : 'primary'} />
                </Card>
              );
            })}
          </View>
        </View>
      )}

      <View>
        <SectionHeader title="Conquistas" actionLabel="Ver todas" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', gap: spacing(4), paddingRight: spacing(4) }}>
            {unlockedSorted.map((a) => {
              const has = unlocked.some((u) => u.achievementId === a.id);
              return (
                <View key={a.id} style={{ width: 72, alignItems: 'center', gap: spacing(1.5), opacity: has ? 1 : 0.32 }}>
                  <View
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: 28,
                      backgroundColor: tint(a.color, 0.16),
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 24 }}>{a.emoji}</Text>
                  </View>
                  <Text variant="caption" tone="muted" style={{ textAlign: 'center', fontSize: 10 }} numberOfLines={2}>
                    {a.label}
                  </Text>
                </View>
              );
            })}
          </View>
        </ScrollView>
      </View>
    </Screen>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <Card style={{ flex: 1, alignItems: 'center', gap: 3, paddingVertical: spacing(3), paddingHorizontal: spacing(1) }}>
      <Text variant="title">{value}</Text>
      <Text variant="caption" tone="muted" style={{ textAlign: 'center', fontSize: 10 }}>
        {label}
      </Text>
    </Card>
  );
}
