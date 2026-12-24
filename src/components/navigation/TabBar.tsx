import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Icon, Text } from '@/components/ui';
import { radius, shadow, spacing, tint } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

const ICONS: Record<string, { on: string; off: string; label: string }> = {
  index: { on: 'home', off: 'home-outline', label: 'Início' },
  explore: { on: 'compass', off: 'compass-outline', label: 'Explorar' },
  community: { on: 'people', off: 'people-outline', label: 'Comunidade' },
  profile: { on: 'person', off: 'person-outline', label: 'Perfil' },
};

export function TabBar({ state, navigation }: BottomTabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const routes = state.routes.filter((r) => ICONS[r.name]);
  const left = routes.slice(0, 2);
  const right = routes.slice(2);

  const renderTab = (route: (typeof routes)[number]) => {
    const active = state.routes[state.index].key === route.key;
    const cfg = ICONS[route.name];
    return (
      <Pressable
        key={route.key}
        onPress={() => navigation.navigate(route.name)}
        style={{ flex: 1, alignItems: 'center', gap: 3, paddingVertical: spacing(1.5) }}
      >
        <Icon name={active ? cfg.on : cfg.off} size={22} tone={active ? 'primary' : 'faint'} />
        <Text variant="caption" tone={active ? 'primary' : 'faint'} style={{ fontSize: 10 }}>
          {cfg.label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        paddingBottom: insets.bottom || spacing(2),
        paddingTop: spacing(1),
        paddingHorizontal: spacing(2),
      }}
    >
      {left.map(renderTab)}

      <View style={{ width: 64, alignItems: 'center' }}>
        <Pressable
          onPress={() => setMenuOpen(true)}
          style={[
            {
              width: 52,
              height: 52,
              borderRadius: 26,
              backgroundColor: colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
              marginTop: -18,
            },
            shadow.raised,
          ]}
        >
          <Icon name="add" size={28} color="#fff" />
        </Pressable>
      </View>

      {right.map(renderTab)}

      <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
        <Pressable
          style={{ flex: 1, backgroundColor: '#0006', justifyContent: 'flex-end' }}
          onPress={() => setMenuOpen(false)}
        >
          <View
            style={{
              backgroundColor: colors.surface,
              borderTopLeftRadius: radius.xxl,
              borderTopRightRadius: radius.xxl,
              padding: spacing(5),
              paddingBottom: insets.bottom + spacing(5),
              gap: spacing(3),
            }}
          >
            <Text variant="title">Criar</Text>
            <MenuRow
              icon="flag"
              color={colors.primary}
              title="Novo desafio"
              subtitle="Pessoal compartilhado ou coletivo"
              onPress={() => {
                setMenuOpen(false);
                router.push('/create');
              }}
            />
            <MenuRow
              icon="chatbubble-ellipses"
              color={colors.accentBlue}
              title="Nova publicação"
              subtitle="Conte para a comunidade como foi"
              onPress={() => {
                setMenuOpen(false);
                router.push('/compose');
              }}
            />
            <MenuRow
              icon="radio"
              color={colors.danger}
              title="Transmitir ao vivo"
              subtitle="Faça seu desafio com a comunidade assistindo"
              onPress={() => {
                setMenuOpen(false);
                router.push('/live/start');
              }}
            />
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

function MenuRow({
  icon,
  color,
  title,
  subtitle,
  onPress,
}: {
  icon: string;
  color: string;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing(3), paddingVertical: spacing(2) }}
    >
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: radius.md,
          backgroundColor: tint(color, 0.14),
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={icon} size={22} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong">{title}</Text>
        <Text variant="caption" tone="muted">
          {subtitle}
        </Text>
      </View>
      <Icon name="chevron-forward" size={18} tone="faint" />
    </Pressable>
  );
}
