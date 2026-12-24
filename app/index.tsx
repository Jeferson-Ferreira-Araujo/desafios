import { Redirect } from 'expo-router';
import { useSession } from '@/store/session';

export default function Index() {
  const onboardingComplete = useSession((s) => s.onboardingComplete);
  return <Redirect href={onboardingComplete ? '/(tabs)' : '/onboarding'} />;
}
