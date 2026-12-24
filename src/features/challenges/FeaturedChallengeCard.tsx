import { Pressable, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import type { Challenge, Participation } from '@/data/types';
import { Avatar, Icon, ProgressBar, Text } from '@/components/ui';
import { compact } from '@/lib/date';
import { type PersonalProgress } from '@/lib/progress';
import { PEOPLE } from '@/data/seed';
import { radius, shadow, spacing } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

interface Props {
  challenge: Challenge;
  participation: Participation;
  progress: PersonalProgress;
  onPrimary: () => void;
}

export function FeaturedChallengeCard({ challenge, progress, onPrimary }: Props) {
  const router = useRouter();
  const { gradients } = useTheme();
  const pct = Math.round(progress.ratio * 100);
  const done = challenge.cadence.kind === 'total';

  return (
    <LinearGradient
      colors={gradients.primary}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[{ borderRadius: radius.xl, padding: spacing(5), gap: spacing(4) }, shadow.card]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing(3) }}>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: radius.md,
            backgroundColor: 'rgba(255,255,255,0.2)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name={challenge.icon} size={22} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="heading" tone="onPrimary" style={{ letterSpacing: 0.4 }} numberOfLines={1}>
            {challenge.title.toUpperCase()}
          </Text>
          <Text variant="caption" style={{ color: 'rgba(255,255,255,0.85)' }}>
            {done
              ? `${Math.round(progress.lifetimeAmount)} / ${progress.periodTarget} ${challenge.metric.unit}`
              : `Dia ${progress.currentDay} de ${progress.totalDays}`}
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing(3) }}>
        <View style={{ flex: 1 }}>
          <ProgressBar ratio={progress.ratio} tone="onGreen" height={8} />
        </View>
        <Text variant="label" tone="onPrimary">
          {pct}%
        </Text>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing(2) }}>
        <View style={{ flexDirection: 'row' }}>
          {PEOPLE.slice(0, 3).map((p, i) => (
            <View key={p.id} style={{ marginLeft: i === 0 ? 0 : -10 }}>
              <Avatar url={p.avatarUrl} emoji={p.avatarEmoji} name={p.displayName} size={24} ring />
            </View>
          ))}
        </View>
        <Text variant="caption" style={{ color: 'rgba(255,255,255,0.9)', flex: 1 }}>
          {compact(challenge.stats.participants)} pessoas também estão fazendo
        </Text>
      </View>

      <Pressable
        onPress={onPrimary}
        style={{
          backgroundColor: 'rgba(255,255,255,0.16)',
          borderRadius: radius.pill,
          paddingVertical: spacing(3),
          alignItems: 'center',
        }}
      >
        <Text variant="heading" tone="onPrimary" style={{ letterSpacing: 0.6 }}>
          {progress.metThisPeriod ? 'JÁ FEITO HOJE ✓' : 'CONCLUIR DESAFIO'}
        </Text>
      </Pressable>

      <Pressable onPress={() => router.push(`/challenge/${challenge.id}`)}>
        <Text variant="caption" style={{ color: 'rgba(255,255,255,0.7)', textAlign: 'center' }}>
          ver detalhes
        </Text>
      </Pressable>
    </LinearGradient>
  );
}
