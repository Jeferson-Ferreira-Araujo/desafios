import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Avatar, Icon, Text } from '@/components/ui';
import { liveClient } from './liveClient';
import type { LiveSession } from './types';
import { spacing } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

/** "Ao vivo agora" — horizontal strip. */
export function LiveRail({ hideWhenEmpty }: { hideWhenEmpty?: boolean }) {
  const router = useRouter();
  const { colors } = useTheme();
  const [lives, setLives] = useState<LiveSession[]>([]);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      liveClient.listLives().then((l) => alive && setLives(l));
      return () => {
        alive = false;
      };
    }, []),
  );

  if (hideWhenEmpty && lives.length === 0) return null;

  return (
    <View style={{ gap: spacing(2.5) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.danger }} />
        <Text variant="heading">Ao vivo agora</Text>
        {lives.length > 0 && (
          <Text variant="caption" tone="muted">· {lives.length}</Text>
        )}
        <View style={{ flex: 1 }} />
        {lives.length > 0 && (
          <Pressable onPress={() => router.push('/live')} hitSlop={6}>
            <Text variant="label" tone="primary">ver todos</Text>
          </Pressable>
        )}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', gap: spacing(3.5) }}>
          <Pressable onPress={() => router.push('/live/start')} style={{ alignItems: 'center', gap: 6, width: 68 }}>
            <View
              style={{
                width: 58,
                height: 58,
                borderRadius: 29,
                backgroundColor: colors.surfaceAlt,
                borderWidth: 2,
                borderColor: colors.border,
                borderStyle: 'dashed',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name="add" size={24} tone="primary" />
            </View>
            <Text variant="caption" tone="muted" style={{ fontSize: 11 }}>Você</Text>
          </Pressable>

          {lives.map((l) => (
            <Pressable
              key={l.id}
              onPress={() => router.push(`/live?start=${l.id}`)}
              style={{ alignItems: 'center', gap: 6, width: 68 }}
            >
              <View style={{ padding: 2, borderRadius: 32, borderWidth: 2, borderColor: colors.danger }}>
                <Avatar url={l.hostAvatarUrl} emoji={l.hostAvatarEmoji} name={l.hostName} size={52} />
              </View>
              <Text variant="caption" tone="muted" numberOfLines={1} style={{ fontSize: 11 }}>
                {l.hostName.split(' ')[0]}
              </Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
