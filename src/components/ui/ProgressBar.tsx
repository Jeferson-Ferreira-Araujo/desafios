import { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { radius } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

interface Props {
  /** 0..1 */
  ratio: number;
  height?: number;
  tone?: 'primary' | 'streak' | 'collective' | 'onGreen';
  markers?: number[];
  trackColor?: string;
}

export function ProgressBar({ ratio, height = 10, tone = 'primary', markers = [], trackColor }: Props) {
  const { colors } = useTheme();
  const anim = useRef(new Animated.Value(0)).current;
  const clamped = Math.max(0, Math.min(1, ratio));

  useEffect(() => {
    Animated.timing(anim, { toValue: clamped, duration: 600, useNativeDriver: false }).start();
  }, [clamped, anim]);

  const fill =
    tone === 'onGreen'
      ? '#FFFFFF'
      : { primary: colors.primary, streak: colors.streak, collective: colors.collective }[tone];
  const track = trackColor ?? (tone === 'onGreen' ? colors.onGreenTrack : colors.trackBg);

  return (
    <View style={{ height, borderRadius: radius.pill, backgroundColor: track, overflow: 'hidden', justifyContent: 'center' }}>
      <Animated.View
        style={{
          height,
          borderRadius: radius.pill,
          backgroundColor: fill,
          width: anim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
        }}
      />
      {markers.map((m) => (
        <View
          key={m}
          style={{
            position: 'absolute',
            left: `${Math.min(99, m * 100)}%`,
            width: 2,
            top: 2,
            bottom: 2,
            backgroundColor: tone === 'onGreen' ? 'rgba(255,255,255,0.5)' : colors.surface,
          }}
        />
      ))}
    </View>
  );
}
