import { useRef } from 'react';
import { Alert, Pressable, View } from 'react-native';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { Button, Card, Screen, Text } from '@/components/ui';
import { SUPABASE_ENABLED } from '@/lib/supabase';
import { DEV_TOOLS_ENABLED, UNLOCK_TAPS } from '@/dev/config';
import { pushService } from '@/services/notifications';
import { useCommunity } from '@/store/community';
import { useNotifications } from '@/store/notifications';
import { useParticipation } from '@/store/participation';
import { useSession } from '@/store/session';
import { spacing } from '@/theme';

export default function Settings() {
  const router = useRouter();
  const profile = useSession((s) => s.profile);
  const authKind = useSession((s) => s.authKind);
  const signOut = useSession((s) => s.signOut);
  const resetSession = useSession((s) => s.reset);
  const resetParticipation = useParticipation((s) => s.reset);
  const resetCommunity = useCommunity((s) => s.reset);
  const clearNotifications = useNotifications((s) => s.clear);

  const taps = useRef(0);
  const tapAt = useRef(0);
  function secretTap() {
    const now = Date.now();
    taps.current = now - tapAt.current < 1500 ? taps.current + 1 : 1;
    tapAt.current = now;
    if (taps.current >= UNLOCK_TAPS) {
      taps.current = 0;
      router.push('/dev');
    }
  }

  return (
    <Screen contentStyle={{ gap: spacing(4) }} safeTop={false}>
      <Card style={{ gap: spacing(2) }}>
        <Text variant="label" tone="muted">CONTA</Text>
        <Text variant="body">{profile?.displayName}</Text>
        <Text variant="caption" tone="muted">@{profile?.handle}</Text>
        {!SUPABASE_ENABLED ? (
          <Text variant="caption" tone="faint">
            Identidade local neste build. Configure o Supabase para sincronizar (docs/BACKEND.md).
          </Text>
        ) : authKind === 'anonymous' ? (
          <>
            <Text variant="caption" tone="faint">
              Conta temporária — seus dados somem se você reinstalar. Salve com um e-mail.
            </Text>
            <Button label="Salvar minha conta" variant="secondary" uppercase={false} onPress={() => router.push('/auth')} />
          </>
        ) : (
          <Text variant="caption" tone="faint">Conta salva por e-mail. Sincroniza entre dispositivos.</Text>
        )}
        {SUPABASE_ENABLED && authKind !== 'none' && (
          <Button
            label="Sair"
            variant="ghost"
            uppercase={false}
            onPress={() =>
              Alert.alert('Sair da conta?', authKind === 'anonymous' ? 'Sua conta é temporária — você perderá o progresso.' : 'Você pode entrar de novo depois.', [
                { text: 'Cancelar', style: 'cancel' },
                {
                  text: 'Sair',
                  style: 'destructive',
                  onPress: async () => {
                    await signOut();
                    router.replace('/onboarding');
                  },
                },
              ])
            }
          />
        )}
      </Card>

      <Card style={{ gap: spacing(2) }}>
        <Text variant="label" tone="muted">NOTIFICAÇÕES</Text>
        <Text variant="caption" tone="muted">
          Lembretes diários por horário funcionam aqui e num build de desenvolvimento.
          Avisos de streak e marco coletivo por push chegam só num build (Expo Go não
          recebe push remoto).
        </Text>
        <Button
          label="Ativar lembretes diários"
          variant="secondary"
          uppercase={false}
          onPress={async () => {
            const ok = await pushService.requestPermissions();
            if (!ok) {
              Alert.alert('Notificações', 'Permissão negada. Ative nas configurações do sistema.');
              return;
            }
            await pushService.scheduleDailyReminder({
              challengeId: 'daily-nudge',
              title: 'Hora do seu desafio 🌱',
              body: 'Registre seu progresso de hoje antes de dormir.',
              hour: 20,
            });
            Alert.alert('Pronto', 'Você receberá um lembrete todo dia às 20h.');
          }}
        />
      </Card>

      <Card style={{ gap: spacing(2) }}>
        <Text variant="label" tone="muted">PRIVACIDADE</Text>
        <Text variant="caption" tone="muted">
          Desafios privados, bloquear e denunciar usuários entram na V2. Sua localização exata
          nunca é usada.
        </Text>
      </Card>

      <View style={{ gap: spacing(2), marginTop: spacing(4) }}>
        <Button
          label="Reiniciar app (dev)"
          variant="ghost"
          uppercase={false}
          onPress={() =>
            Alert.alert('Reiniciar', 'Apaga perfil, desafios e progresso locais.', [
              { text: 'Cancelar', style: 'cancel' },
              {
                text: 'Reiniciar',
                style: 'destructive',
                onPress: () => {
                  resetParticipation();
                  resetCommunity();
                  clearNotifications();
                  resetSession();
                  router.replace('/onboarding');
                },
              },
            ])
          }
        />
      </View>

      {DEV_TOOLS_ENABLED && (
        <Pressable onPress={secretTap} style={{ alignItems: 'center', paddingVertical: spacing(4) }}>
          <Text variant="caption" tone="faint">
            Desafios v{Constants.expoConfig?.version ?? '0.1.0'}
          </Text>
        </Pressable>
      )}
    </Screen>
  );
}
