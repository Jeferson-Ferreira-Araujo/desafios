import { Redirect, Tabs } from 'expo-router';
import { BACKEND_ENABLED } from '@/data/backend';
import { useSession } from '@/store/session';
import { TabBar } from '@/components/navigation/TabBar';

export default function TabsLayout() {
  const userId = useSession((s) => s.userId);
  if (BACKEND_ENABLED && !userId) return <Redirect href="/auth" />;
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: 'Início' }} />
      <Tabs.Screen name="explore" options={{ title: 'Explorar' }} />
      <Tabs.Screen name="community" options={{ title: 'Comunidade' }} />
      <Tabs.Screen name="profile" options={{ title: 'Perfil' }} />
    </Tabs>
  );
}
