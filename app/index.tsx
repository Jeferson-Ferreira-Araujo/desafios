import { Redirect } from 'expo-router';
import { BACKEND_ENABLED } from '@/data/backend';
import { useSession } from '@/store/session';

export default function Index() {
  const onboardingComplete = useSession((s) => s.onboardingComplete);
  const userId = useSession((s) => s.userId);
  if (BACKEND_ENABLED && !userId) return <Redirect href="/auth" />;
  return <Redirect href={onboardingComplete ? '/(tabs)' : '/onboarding'} />;
}
