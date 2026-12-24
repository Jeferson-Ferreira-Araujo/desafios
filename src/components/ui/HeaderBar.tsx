import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { spacing } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';
import { Icon } from './Icon';
import { Text } from './Text';

export function HeaderBar({
  title,
  subtitle,
  left,
  right,
}: {
  title?: string;
  subtitle?: string;
  left?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 44,
        gap: spacing(2),
        marginBottom: spacing(2),
      }}
    >
      {left}
      <View style={{ flex: 1 }}>
        {title ? <Text variant="display">{title}</Text> : null}
        {subtitle ? (
          <Text variant="body" tone="muted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? <View style={{ flexDirection: 'row', gap: spacing(2) }}>{right}</View> : null}
    </View>
  );
}

export function IconButton({
  icon,
  onPress,
  badge,
}: {
  icon: string;
  onPress: () => void;
  badge?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      style={{
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={icon} size={20} tone="default" />
      {badge ? (
        <View
          style={{
            position: 'absolute',
            top: 8,
            right: 9,
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: colors.danger,
          }}
        />
      ) : null}
    </Pressable>
  );
}
