import { useState } from 'react';
import { Image, View } from 'react-native';
import { tint } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

interface Props {
  emoji?: string;
  url?: string;
  name?: string;
  size?: number;
  ring?: boolean;
}

/** Shows a remote photo when available, falling back to an emoji-in-circle. */
export function Avatar({ emoji, url, name, size = 40, ring }: Props) {
  const { colors } = useTheme();
  const [failed, setFailed] = useState(false);
  const initial = (name ?? '').trim().charAt(0).toUpperCase();

  const border = ring ? { borderWidth: 2, borderColor: colors.surface } : null;

  if (url && !failed) {
    return (
      <Image
        source={{ uri: url }}
        onError={() => setFailed(true)}
        style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.surfaceAlt }, border]}
      />
    );
  }

  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: tint(colors.primary, 0.16),
          alignItems: 'center',
          justifyContent: 'center',
        },
        border,
      ]}
    >
      <Text style={{ fontSize: size * 0.5 }}>{emoji || initial || '🙂'}</Text>
    </View>
  );
}
