import { Redirect } from 'expo-router';
import { useAuth } from '../src/store/auth';

export default function Index() {
  const tokens = useAuth((s) => s.tokens);
  return <Redirect href={tokens ? '/(student)/home' : '/onboarding/role'} />;
}
