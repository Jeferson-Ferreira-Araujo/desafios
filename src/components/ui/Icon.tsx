import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';

type IoniconName = keyof typeof Ionicons.glyphMap;

interface Props {
  name: IoniconName | string;
  size?: number;
  color?: string;
  tone?: 'default' | 'muted' | 'faint' | 'primary' | 'onPrimary' | 'streak' | 'danger';
}

export function Icon({ name, size = 20, color, tone = 'default' }: Props) {
  const { colors } = useTheme();
  const toneColor = {
    default: colors.text,
    muted: colors.textMuted,
    faint: colors.textFaint,
    primary: colors.primary,
    onPrimary: colors.onPrimary,
    streak: colors.streak,
    danger: colors.danger,
  }[tone];
  return <Ionicons name={name as IoniconName} size={size} color={color ?? toneColor} />;
}
