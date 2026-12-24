import { useEffect } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Card, Screen, Text } from '@/components/ui';
import { relativeTime } from '@/lib/date';
import { useNotifications } from '@/store/notifications';
import { spacing } from '@/theme';

export default function NotificationsScreen() {
  const router = useRouter();
  const items = useNotifications((s) => s.items);
  const markAllRead = useNotifications((s) => s.markAllRead);
  const clear = useNotifications((s) => s.clear);

  useEffect(() => {
    const t = setTimeout(markAllRead, 400);
    return () => clearTimeout(t);
  }, [markAllRead]);

  return (
    <Screen contentStyle={{ gap: spacing(3) }} safeTop={false}>
      {items.length === 0 ? (
        <Card>
          <Text tone="muted">Nada por aqui ainda. Registre um progresso 😉</Text>
        </Card>
      ) : (
        <>
          {items.map((n) => (
            <Card
              key={n.id}
              onPress={n.route ? () => router.push(n.route as never) : undefined}
              style={{ gap: 4, opacity: n.read ? 0.6 : 1 }}
            >
              <Text variant="bodyStrong">{n.title}</Text>
              <Text variant="caption" tone="muted">{n.body}</Text>
              <Text variant="caption" tone="faint">Há {relativeTime(n.createdAt)}</Text>
            </Card>
          ))}
          <View style={{ marginTop: spacing(2) }}>
            <Button label="Limpar tudo" variant="ghost" uppercase={false} onPress={clear} />
          </View>
        </>
      )}
    </Screen>
  );
}
