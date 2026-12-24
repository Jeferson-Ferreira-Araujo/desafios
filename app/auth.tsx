import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Screen, Text } from '@/components/ui';
import { SUPABASE_ENABLED } from '@/lib/supabase';
import { useSession } from '@/store/session';
import { radius, spacing } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

export default function Auth() {
  const router = useRouter();
  const { colors } = useTheme();
  const signIn = useSession((s) => s.signInWithPassword);
  const signUp = useSession((s) => s.signUpWithEmail);
  const busy = useSession((s) => s.authBusy);

  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const valid = /\S+@\S+\.\S+/.test(email) && password.length >= 6;

  async function submit() {
    setError(null);
    try {
      if (mode === 'in') {
        await signIn(email.trim(), password);
        router.replace('/(tabs)');
      } else {
        await signUp(email.trim(), password);
        router.replace('/onboarding');
      }
    } catch (e) {
      setError((e as Error).message ?? 'Não foi possível continuar.');
    }
  }

  return (
    <Screen contentStyle={{ gap: spacing(5) }} safeTop={false}>
      <View style={{ gap: spacing(2), marginTop: spacing(4) }}>
        <Text variant="display">{mode === 'in' ? 'Entrar' : 'Criar conta'}</Text>
        <Text variant="body" tone="muted">
          {mode === 'in'
            ? 'Acesse sua conta para sincronizar seus desafios entre dispositivos.'
            : 'Um e-mail e senha guardam seu progresso mesmo se você trocar de celular.'}
        </Text>
      </View>

      {!SUPABASE_ENABLED && (
        <Text variant="caption" tone="danger">
          Supabase não configurado neste build. Veja docs/BACKEND.md.
        </Text>
      )}

      <View style={{ gap: spacing(3) }}>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="E-mail"
          placeholderTextColor={colors.textFaint}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          style={inputStyle(colors)}
        />
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="Senha (mín. 6 caracteres)"
          placeholderTextColor={colors.textFaint}
          secureTextEntry
          style={inputStyle(colors)}
        />
      </View>

      {error ? (
        <Text variant="caption" tone="danger">
          {error}
        </Text>
      ) : null}

      <Button
        label={mode === 'in' ? 'Entrar' : 'Criar conta'}
        uppercase={false}
        loading={busy}
        disabled={!valid || !SUPABASE_ENABLED}
        onPress={submit}
      />

      <Pressable onPress={() => setMode(mode === 'in' ? 'up' : 'in')} style={{ alignSelf: 'center' }}>
        <Text variant="caption" tone="primary">
          {mode === 'in' ? 'Não tenho conta — criar uma' : 'Já tenho conta — entrar'}
        </Text>
      </Pressable>

      <Pressable onPress={() => router.back()} style={{ alignSelf: 'center' }}>
        <Text variant="caption" tone="muted">
          Voltar
        </Text>
      </Pressable>
    </Screen>
  );
}

function inputStyle(colors: { surface: string; border: string; text: string }) {
  return {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing(3.5),
    color: colors.text,
    fontSize: 16,
  };
}
