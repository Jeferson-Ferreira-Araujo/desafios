import { Pressable, View } from 'react-native';
import { radius, spacing, tint } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

interface Props {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  /** static pill (benefits etc.) — accent-tinted, not pressable-styled. */
  tone?: 'default' | 'accent';
  color?: string;
}

export function Chip({ label, selected, onPress, tone = 'default', color }: Props) {
  const { colors } = useTheme();
  const accent = color ?? colors.primary;

  const bg = selected
    ? colors.primary
    : tone === 'accent'
      ? tint(accent, 0.12)
      : colors.surfaceAlt;
  const fg = selected ? 'onPrimary' : tone === 'accent' ? 'default' : 'muted';

  const body = (
    <View
      style={{
        paddingVertical: spacing(2),
        paddingHorizontal: spacing(3.5),
        borderRadius: radius.pill,
        backgroundColor: bg,
        borderWidth: selected ? 0 : 1,
        borderColor: colors.border,
      }}
    >
      <Text variant="label" tone={fg} style={tone === 'accent' && !selected ? { color: accent } : undefined}>
        {label}
      </Text>
    </View>
  );

  return onPress ? <Pressable onPress={onPress}>{body}</Pressable> : body;
}
