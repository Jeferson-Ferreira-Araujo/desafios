import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSession } from '@/store/session';
import { ADMIN_EMAILS, ADMIN_PIN } from './config';

const KEY = 'desafios/dev/unlocked/v1';

/**
 * Gate for the admin console. Unlocked by the PIN (persisted) or by signing in
 * with an allowlisted e-mail.
 */
export function useDevAccess() {
  const [pinUnlocked, setPinUnlocked] = useState<boolean | null>(null);
  const [authedEmail, setAuthedEmail] = useState<string | undefined>();
  const userId = useSession((s) => s.userId);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => setPinUnlocked(v === '1'));
  }, []);

  useEffect(() => {
    let alive = true;
    void import('@/lib/supabase').then(({ supabase, SUPABASE_ENABLED }) => {
      if (!SUPABASE_ENABLED) return;
      supabase.auth.getUser().then(({ data }) => {
        if (alive) setAuthedEmail(data.user?.email ?? undefined);
      });
    });
    return () => {
      alive = false;
    };
  }, [userId]);

  const emailAllowed =
    !!authedEmail && ADMIN_EMAILS.map((e) => e.toLowerCase()).includes(authedEmail.toLowerCase());

  const tryPin = useCallback(async (pin: string) => {
    const ok = pin === ADMIN_PIN;
    if (ok) {
      await AsyncStorage.setItem(KEY, '1');
      setPinUnlocked(true);
    }
    return ok;
  }, []);

  const lock = useCallback(async () => {
    await AsyncStorage.removeItem(KEY);
    setPinUnlocked(false);
  }, []);

  return {
    ready: pinUnlocked !== null,
    unlocked: pinUnlocked === true || emailAllowed,
    viaEmail: emailAllowed,
    tryPin,
    lock,
  };
}
