import { useState } from 'react';
import { Platform, Pressable, TextInput, View } from 'react-native';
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
  const authKind = useSession((s) => s.authKind);

  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const valid = /\S+@\S+\.\S+/.test(email) && password.length >= 6;

  async function submit() {
    if (!valid || busy) return;
    setError(null);
    setNotice(null);
    try {
      const address = email.trim().toLowerCase();
      if (mode === 'in') {
        await signIn(address, password);
      } else {
        const redirect = Platform.OS === 'web' ? window.location.origin + window.location.pathname.replace(/auth\/?$/, '') : undefined;
        if (await signUp(address, password, redirect) === 'confirm-email') {
          setMode('in');
          setPassword('');
          setNotice('Confira seu e-mail e confirme o cadastro. Depois, volte aqui para entrar.');
          return;
        }
      }
      router.replace(useSession.getState().onboardingComplete ? '/(tabs)' : '/onboarding');
    } catch (e) {
      const authError = e as { code?: string; message?: string };
      const errors: Record<string, string> = {
        invalid_credentials: 'E-mail ou senha incorretos.',
        email_not_confirmed: 'Confirme seu e-mail antes de entrar.',
        email_exists: 'Este e-mail já tem uma conta. Use a opção Entrar.',
        user_already_exists: 'Este e-mail já tem uma conta. Use a opção Entrar.',
        over_email_send_rate_limit: 'Aguarde alguns minutos antes de pedir outro e-mail.',
        email_address_not_authorized: 'O serviço de e-mail deste ambiente não pode enviar para esse endereço.',
        weak_password: 'Escolha uma senha mais forte e tente novamente.',
      };
      setError((authError.code && errors[authError.code]) ||
        (/fetch|network|load failed/i.test(authError.message ?? '')
          ? 'Não foi possível conectar ao Desafios. Confira a internet e tente novamente.'
          : 'Não foi possível concluir agora. Tente novamente.'));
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

      {notice && <View accessibilityLiveRegion="polite"><Text variant="caption" tone="primary">{notice}</Text></View>}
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

      <Pressable onPress={() => { setError(null); setNotice(null); setMode(mode === 'in' ? 'up' : 'in'); }} style={{ alignSelf: 'center' }}>
        <Text variant="caption" tone="primary">
          {mode === 'in' ? 'Não tenho conta — criar uma' : 'Já tenho conta — entrar'}
        </Text>
      </Pressable>

      {authKind !== 'none' && <Pressable onPress={() => router.back()} style={{ alignSelf: 'center' }}>
        <Text variant="caption" tone="muted">
          Voltar
        </Text>
      </Pressable>}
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
