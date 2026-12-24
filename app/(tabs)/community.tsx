import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Card, Icon, Screen, Text } from '@/components/ui';
import { PostCard } from '@/features/community/PostCard';
import { LiveRail } from '@/features/live/LiveRail';
import { useAsync } from '@/hooks/useAsync';
import { repository, type FeedTab } from '@/data/repository';
import { PEOPLE } from '@/data/seed';
import { compact } from '@/lib/date';
import { useCommunity } from '@/store/community';
import { useParticipation } from '@/store/participation';
import { useSession } from '@/store/session';
import { radius, shadow, spacing, tint } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

const TABS: { key: FeedTab; label: string }[] = [
  { key: 'activity', label: 'Atividade' },
  { key: 'popular', label: 'Populares' },
  { key: 'friends', label: 'Amigos' },
];

const FRIEND_IDS = PEOPLE.map((p) => p.id);

export default function Community() {
  const router = useRouter();
  const { colors } = useTheme();
  const [tab, setTab] = useState<FeedTab>('activity');

  const profile = useSession((s) => s.profile);
  const myPosts = useCommunity((s) => s.myPosts);
  const participations = useParticipation((s) => s.participations);
  const entries = useParticipation((s) => s.entries);

  const feed = useAsync(() => repository.getFeed(tab, FRIEND_IDS), [tab]);

  // merge server feed with the user's own posts, apply the active tab's rule
  const items = useMemo(() => {
    const mine = tab === 'friends' ? [] : myPosts;
    let merged = [...mine, ...(feed.data ?? [])];
    if (tab === 'popular') merged = [...merged].sort((a, b) => b.reactions - a.reactions);
    else merged = [...merged].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
    return merged;
  }, [feed.data, myPosts, tab]);

  const challengeIds = useMemo(
    () => [...new Set(items.map((e) => e.challengeId).filter(Boolean) as string[])],
    [items],
  );
  const challenges = useAsync(() => repository.getChallenges(challengeIds), [challengeIds.join(',')]);
  const byId = useMemo(() => new Map((challenges.data ?? []).map((c) => [c.id, c])), [challenges.data]);
  const peopleById = useMemo(() => {
    const m = new Map(PEOPLE.map((p) => [p.id, p]));
    if (profile) m.set(profile.id, profile);
    return m;
  }, [profile]);

  // highlight: the challenge the user logged most recently
  const highlightId = entries.length
    ? [...entries].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))[0].challengeId
    : participations[0]?.challengeId;
  const highlight = useAsync(
    () => (highlightId ? repository.getChallenge(highlightId) : Promise.resolve(null)),
    [highlightId],
  );

  return (
    <Screen
      contentStyle={{ gap: spacing(4) }}
      floating={
        <Pressable
          onPress={() => router.push('/compose')}
          style={[
            {
              width: 52,
              height: 52,
              borderRadius: 26,
              backgroundColor: colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
            },
            shadow.raised,
          ]}
        >
          <Icon name="create-outline" size={22} color="#fff" />
        </Pressable>
      }
      header={
        <View style={{ marginTop: spacing(1) }}>
          <Text variant="display" style={{ marginBottom: spacing(3) }}>
            Comunidade
          </Text>
          <View style={{ flexDirection: 'row', gap: spacing(5), borderBottomWidth: 1, borderBottomColor: colors.border }}>
            {TABS.map((t) => (
              <Pressable key={t.key} onPress={() => setTab(t.key)} style={{ paddingBottom: spacing(2.5) }}>
                <Text variant="label" tone={tab === t.key ? 'primary' : 'muted'}>
                  {t.label}
                </Text>
                {tab === t.key ? (
                  <View
                    style={{
                      height: 2,
                      backgroundColor: colors.primary,
                      borderRadius: 2,
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      bottom: -1,
                    }}
                  />
                ) : null}
              </Pressable>
            ))}
          </View>
        </View>
      }
    >
      <LiveRail />

      {highlight.data ? (
        <Pressable onPress={() => router.push(`/challenge/${highlight.data!.id}`)}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing(3),
              backgroundColor: tint(colors.primary, 0.1),
              borderRadius: radius.md,
              padding: spacing(3.5),
            }}
          >
            <Icon name={highlight.data.icon} size={20} tone="primary" />
            <View style={{ flex: 1 }}>
              <Text variant="label" tone="primary">
                Desafio: {highlight.data.title}
              </Text>
              <Text variant="caption" tone="muted">
                {compact(highlight.data.stats.activeToday)} pessoas fizeram hoje
              </Text>
            </View>
          </View>
        </Pressable>
      ) : null}

      {tab === 'friends' && items.length === 0 ? (
        <Card style={{ gap: spacing(2), alignItems: 'flex-start' }}>
          <Text variant="bodyStrong">Nada de amigos por aqui ainda</Text>
          <Text variant="caption" tone="muted">
            Quando você seguir outras pessoas, as publicações delas aparecem nesta aba.
          </Text>
        </Card>
      ) : (
        items.map((event) => (
          <PostCard
            key={event.id}
            event={event}
            actor={peopleById.get(event.actorId)}
            challenge={event.challengeId ? byId.get(event.challengeId) : undefined}
          />
        ))
      )}
    </Screen>
  );
}
