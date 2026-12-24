import { useEffect } from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Text } from '@/components/ui';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { useSession } from '@/store/session';
import { hydrateUserData } from '@/store/hydrate';
import { initAnalytics, analytics } from '@/services/analytics';
import { initObservability, identifyUser } from '@/services/observability';
import { pushService } from '@/services/notifications';

function RootStack() {
  const { colors } = useTheme();
  const hydrated = useSession((s) => s.hydrated);

  if (!hydrated) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 34 }}>🌱</Text>
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="onboarding" options={{ headerShown: false }} />
      <Stack.Screen name="auth" options={{ headerShown: false, presentation: 'modal' }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="challenge/[id]" options={{ headerShown: false }} />
      <Stack.Screen name="create" options={{ headerShown: false, presentation: 'modal' }} />
      <Stack.Screen name="check-in" options={{ headerShown: false, presentation: 'modal' }} />
      <Stack.Screen name="compose" options={{ headerShown: false, presentation: 'modal' }} />
      <Stack.Screen name="live/index" options={{ headerShown: false, animation: 'fade' }} />
      <Stack.Screen name="live/start" options={{ headerShown: false, presentation: 'fullScreenModal' }} />
      <Stack.Screen name="live/broadcast" options={{ headerShown: false, gestureEnabled: false }} />
      <Stack.Screen name="notifications" options={{ title: 'Notificações', presentation: 'modal' }} />
      <Stack.Screen name="settings" options={{ title: 'Ajustes' }} />
      <Stack.Screen name="dev" options={{ title: 'Admin', presentation: 'modal' }} />
    </Stack>
  );
}

export default function RootLayout() {
  const userId = useSession((s) => s.userId);
  const hydrated = useSession((s) => s.hydrated);
  const authKind = useSession((s) => s.authKind);
  const handle = useSession((s) => s.profile?.handle);

  useEffect(() => {
    initObservability();
    initAnalytics();
    pushService.configure();
    void (async () => {
      await useSession.persist.rehydrate();
      await useSession.getState().bootstrap();
    })();
  }, []);

  useEffect(() => {
    if (hydrated) void hydrateUserData(userId);
  }, [userId, hydrated]);

  // Tie crash reports and analytics to the signed-in user (or clear on sign-out).
  useEffect(() => {
    if (!hydrated) return;
    if (userId) {
      identifyUser({ id: userId, handle, authKind });
      analytics.identify(userId, { auth_kind: authKind });
    } else {
      identifyUser(null);
      analytics.reset();
    }
  }, [hydrated, userId, authKind, handle]);

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <StatusBar style="dark" />
        <RootStack />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
