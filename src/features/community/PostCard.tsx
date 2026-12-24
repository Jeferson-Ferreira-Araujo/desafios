import { Image, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { Challenge, FeedEvent, Profile } from '@/data/types';
import { Avatar, Card, Icon, Text } from '@/components/ui';
import { grouped, relativeTime } from '@/lib/date';
import { MOODS } from '@/features/challenges/metricConfig';
import { useCommunity } from '@/store/community';
import { radius, spacing } from '@/theme';

function eventText(event: FeedEvent, actor: string, challenge?: Challenge): string {
  const title = challenge?.title ?? 'um desafio';
  switch (event.kind) {
    case 'community_post':
      return event.data.text ?? '';
    case 'progress_logged':
      return `${actor} registrou ${event.data.amount} ${event.data.unit ?? ''} em "${title}".`;
    case 'streak_milestone':
      return `${actor} completou o dia ${event.data.day} de "${title}". ${event.data.streak} dias seguidos! 🔥`;
    case 'joined':
      return `${actor} entrou no desafio "${title}".`;
    case 'collective_milestone':
      return `"${title}" chegou a ${grouped(event.data.milestone ?? 0)}! ${grouped(
        event.data.collectiveProgress ?? 0,
      )} / ${grouped(event.data.collectiveTarget ?? 0)} 🌳`;
    case 'challenge_completed':
      return `${actor} concluiu "${title}"! 🏆`;
  }
}

export function PostCard({
  event,
  actor,
  challenge,
}: {
  event: FeedEvent;
  actor?: Profile;
  challenge?: Challenge;
}) {
  const router = useRouter();
  const { isLiked, isSaved, toggleLike, toggleSave } = useCommunity();
  const liked = isLiked(event.id);
  const saved = isSaved(event.id);
  const name = actor?.displayName ?? 'Alguém';
  const mood = MOODS.find((m) => m.key === event.data.mood);

  const likeCount = event.reactions + (liked ? 1 : 0);

  return (
    <Card style={{ gap: spacing(3) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing(3) }}>
        <Avatar url={actor?.avatarUrl} emoji={actor?.avatarEmoji} name={name} size={40} />
        <View style={{ flex: 1 }}>
          <Text variant="bodyStrong">{name}</Text>
          <Text variant="caption" tone="faint">
            Há {relativeTime(event.createdAt)}
            {challenge ? ` · ${challenge.title}` : ''}
          </Text>
        </View>
        {mood ? <Text style={{ fontSize: 18 }}>{mood.emoji}</Text> : null}
      </View>

      <Pressable onPress={() => challenge && router.push(`/challenge/${challenge.id}`)}>
        <Text variant="body" style={{ lineHeight: 20 }}>
          {eventText(event, name, challenge)}
        </Text>
      </Pressable>

      {event.data.photoUrl ? (
        <Image
          source={{ uri: event.data.photoUrl }}
          style={{ width: '100%', aspectRatio: 16 / 10, borderRadius: radius.md, backgroundColor: '#0001' }}
        />
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing(5) }}>
        <Pressable
          onPress={() => toggleLike(event.id)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
          hitSlop={8}
        >
          <Icon name={liked ? 'heart' : 'heart-outline'} size={18} tone={liked ? 'danger' : 'muted'} />
          <Text variant="caption" tone="muted">
            {likeCount}
          </Text>
        </Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon name="chatbubble-outline" size={16} tone="muted" />
          <Text variant="caption" tone="muted">
            {event.commentCount}
          </Text>
        </View>
        <View style={{ flex: 1 }} />
        <Pressable onPress={() => toggleSave(event.id)} hitSlop={8}>
          <Icon name={saved ? 'bookmark' : 'bookmark-outline'} size={17} tone={saved ? 'primary' : 'muted'} />
        </Pressable>
      </View>
    </Card>
  );
}
