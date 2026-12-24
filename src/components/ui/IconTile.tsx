import { View } from 'react-native';
import { radius, tint } from '@/theme';
import { Icon } from './Icon';

interface Props {
  icon: string;
  color: string;
  size?: number;
}

/** rounded, softly-tinted square holding a monochrome icon. */
export function IconTile({ icon, color, size = 44 }: Props) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius.md,
        backgroundColor: tint(color, 0.14),
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={icon} size={size * 0.5} color={color} />
    </View>
  );
}
