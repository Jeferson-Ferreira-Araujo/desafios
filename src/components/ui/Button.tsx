import { ActivityIndicator, Pressable, View, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { radius, spacing } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';
import { Icon } from './Icon';
import { Text } from './Text';

type Variant = 'primary' | 'secondary' | 'ghost' | 'onGreen';
type Size = 'md' | 'lg';

interface Props {
  label: string;
  onPress: () => void;
  variant?: Variant;
  size?: Size;
  disabled?: boolean;
  loading?: boolean;
  icon?: string;
  uppercase?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'lg',
  disabled,
  loading,
  icon,
  uppercase = true,
  fullWidth = true,
  style,
}: Props) {
  const { colors, gradients } = useTheme();
  const pad = size === 'lg' ? spacing(4) : spacing(3);

  const inner = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing(2) }}>
      {loading ? (
        <ActivityIndicator color={variant === 'secondary' || variant === 'ghost' ? colors.text : colors.onPrimary} />
      ) : (
        <>
          {icon ? (
            <Icon
              name={icon}
              size={18}
              tone={variant === 'secondary' || variant === 'ghost' ? 'default' : 'onPrimary'}
            />
          ) : null}
          <Text
            variant="heading"
            tone={variant === 'onGreen' ? 'primary' : variant === 'secondary' || variant === 'ghost' ? 'default' : 'onPrimary'}
            style={{ letterSpacing: uppercase ? 0.6 : 0 }}
          >
            {uppercase ? label.toUpperCase() : label}
          </Text>
        </>
      )}
    </View>
  );

  const shape: ViewStyle = {
    borderRadius: radius.pill,
    paddingVertical: pad,
    paddingHorizontal: spacing(5),
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: fullWidth ? 'stretch' : 'flex-start',
    opacity: disabled ? 0.5 : 1,
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [{ opacity: pressed ? 0.92 : 1 }, fullWidth ? { alignSelf: 'stretch' } : null, style]}
    >
      {variant === 'primary' ? (
        <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={shape}>
          {inner}
        </LinearGradient>
      ) : (
        <View
          style={[
            shape,
            {
              backgroundColor:
                variant === 'onGreen' ? colors.surface : variant === 'secondary' ? colors.surfaceAlt : 'transparent',
              borderWidth: variant === 'ghost' ? 1 : 0,
              borderColor: colors.border,
            },
          ]}
        >
          {inner}
        </View>
      )}
    </Pressable>
  );
}
