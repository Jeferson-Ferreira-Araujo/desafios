import { useMemo } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Card, HeaderBar, IconButton, Screen, SectionHeader, Text } from '@/components/ui';
import { ChallengeRow } from '@/features/challenges/ChallengeRow';
import { FeaturedChallengeCard } from '@/features/challenges/FeaturedChallengeCard';
import { LiveRail } from '@/features/live/LiveRail';
import { useAsync } from '@/hooks/useAsync';
import { repository } from '@/data/repository';
import { computePersonalProgress } from '@/lib/progress';
import { useNotifications } from '@/store/notifications';
import { useParticipation } from '@/store/participation';
import { useSession } from '@/store/session';
import { spacing } from '@/theme';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

export default function Home() {
  const router = useRouter();
  const profile = useSession((s) => s.profile);
  const participations = useParticipation((s) => s.participations);
  const entries = useParticipation((s) => s.entries);
  const unread = useNotifications((s) => s.items.some((n) => !n.read));

  const active = participations.filter((p) => p.status === 'active');
  const joinedIds = active.map((p) => p.challengeId);

  const mine = useAsync(() => repository.getChallenges(joinedIds), [joinedIds.join(',')]);
  const forYou = useAsync(
    () => repository.listChallenges({ sort: 'participants', limit: 8 }),
    [profile?.interests.join(',')],
  );

  const featured = useMemo(() => {
    const challenge = (mine.data ?? []).find((c) => c.kind === 'personal');
    if (!challenge) return null;
    const participation = active.find((p) => p.challengeId === challenge.id)!;
    const progress = computePersonalProgress(
      challenge,
      participation,
      entries.filter((e) => e.challengeId === challenge.id),
    );
    return { challenge, participation, progress };
  }, [mine.data, active, entries]);

  const otherActive = (mine.data ?? []).filter((c) => c.id !== featured?.challenge.id);

  const recommendations = useMemo(() => {
    const list = forYou.data ?? [];
    const notJoined = list.filter((c) => !joinedIds.includes(c.id) && c.kind === 'personal');
    const byInterest = profile?.interests.length
      ? notJoined.filter((c) => profile.interests.includes(c.categoryId))
      : notJoined;
    return (byInterest.length ? byInterest : notJoined).slice(0, 3);
  }, [forYou.data, joinedIds, profile?.interests]);

  return (
    <Screen
      header={
        <HeaderBar
          left={<IconButton icon="menu" onPress={() => router.push('/settings')} />}
          right={<IconButton icon="notifications-outline" badge={unread} onPress={() => router.push('/notifications')} />}
        />
      }
      contentStyle={{ gap: spacing(6) }}
    >
      <View style={{ gap: 2 }}>
        <Text variant="display">Olá, {profile?.displayName?.split(' ')[0] ?? 'você'}! 👋</Text>
        <Text variant="body" tone="muted">
          {greeting()}. Que tal fazer algo incrível hoje?
        </Text>
      </View>

      <LiveRail hideWhenEmpty />

      <View>
        <SectionHeader
          title="Seus desafios"
          onAction={otherActive.length ? () => router.push('/profile') : undefined}
        />
        {featured ? (
          <View style={{ gap: spacing(3) }}>
            <FeaturedChallengeCard
              challenge={featured.challenge}
              participation={featured.participation}
              progress={featured.progress}
              onPrimary={() => router.push(`/check-in?challengeId=${featured.challenge.id}`)}
            />
            {otherActive.map((c) => (
              <ChallengeRow key={c.id} challenge={c} />
            ))}
          </View>
        ) : (
          <Card style={{ gap: spacing(3), alignItems: 'flex-start' }}>
            <Text variant="bodyStrong">Você ainda não está em nenhum desafio</Text>
            <Text variant="caption" tone="muted">
              Escolha um que outras pessoas já estão fazendo e comece hoje.
            </Text>
            <Button label="Explorar desafios" onPress={() => router.push('/explore')} uppercase={false} />
          </Card>
        )}
      </View>

      <View>
        <SectionHeader title="Desafios para você" onAction={() => router.push('/explore')} />
        <View style={{ gap: spacing(3) }}>
          {recommendations.map((c) => (
            <ChallengeRow key={c.id} challenge={c} />
          ))}
        </View>
      </View>
    </Screen>
  );
}
