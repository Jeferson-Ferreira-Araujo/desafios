import { Text as RNText, type TextProps } from 'react-native';
import { typography } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

type Variant = keyof typeof typography;
type Tone =
  | 'default'
  | 'muted'
  | 'faint'
  | 'primary'
  | 'streak'
  | 'collective'
  | 'danger'
  | 'onPrimary'
  | 'accentBlue';

interface Props extends TextProps {
  variant?: Variant;
  tone?: Tone;
}

export function Text({ variant = 'body', tone = 'default', style, ...rest }: Props) {
  const { colors } = useTheme();
  const toneColor = {
    default: colors.text,
    muted: colors.textMuted,
    faint: colors.textFaint,
    primary: colors.primary,
    streak: colors.streak,
    collective: colors.collective,
    danger: colors.danger,
    onPrimary: colors.onPrimary,
    accentBlue: colors.accentBlue,
  }[tone];

  return <RNText {...rest} style={[typography[variant], { color: toneColor }, style]} />;
}
