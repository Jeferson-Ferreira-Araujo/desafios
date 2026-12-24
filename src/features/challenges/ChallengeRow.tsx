import { View } from 'react-native';
import { useRouter } from 'expo-router';
import type { Challenge } from '@/data/types';
import { Card, Icon, IconTile, Text } from '@/components/ui';
import { compact } from '@/lib/date';
import { CATEGORY_COLORS, spacing } from '@/theme';
import { challengeRowSummary } from './metricConfig';

export function ChallengeRow({ challenge, onPress }: { challenge: Challenge; onPress?: () => void }) {
  const router = useRouter();
  const color = CATEGORY_COLORS[challenge.categoryId] ?? '#2EA65A';

  return (
    <Card
      onPress={onPress ?? (() => router.push(`/challenge/${challenge.id}`))}
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing(3) }}
    >
      <IconTile icon={challenge.icon} color={color} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {challenge.title}
        </Text>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {challengeRowSummary(challenge)}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Text variant="caption" tone="muted">
          {compact(challenge.stats.participants)}
        </Text>
        <Icon name="people" size={13} tone="faint" />
      </View>
    </Card>
  );
}
