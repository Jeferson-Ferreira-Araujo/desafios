import { Pressable, View } from 'react-native';
import type { Category } from '@/data/types';
import { Icon, Text } from '@/components/ui';
import { radius, spacing, tint } from '@/theme';

interface Props {
  categories: Category[];
  selectedId?: string;
  onSelect: (id: string | undefined) => void;
}

export function CategoryGrid({ categories, selectedId, onSelect }: Props) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing(3) }}>
      {categories.map((c) => {
        const selected = selectedId === c.id;
        return (
          <Pressable
            key={c.id}
            onPress={() => onSelect(selected ? undefined : c.id)}
            style={{ width: '22%', alignItems: 'center', gap: spacing(1.5) }}
          >
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: radius.lg,
                backgroundColor: selected ? c.color : tint(c.color, 0.14),
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name={c.icon} size={24} color={selected ? '#fff' : c.color} />
            </View>
            <Text
              variant="caption"
              tone={selected ? 'default' : 'muted'}
              numberOfLines={1}
              style={{ fontSize: 11 }}
            >
              {c.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
