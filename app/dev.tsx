import { useCallback, useEffect, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Share, TextInput, View } from 'react-native';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { Button, Card, Icon, Screen, Text } from '@/components/ui';
import { DEV_TOOLS_ENABLED } from '@/dev/config';
import { useDevAccess } from '@/dev/access';
import { getDayOffset, setDayOffset } from '@/dev/runtimeFlags';
import { repository, REPOSITORY_BACKEND } from '@/data/repository';
import { backend, BACKEND_ENABLED } from '@/data/backend';
import { SUPABASE_ENABLED, supabase } from '@/lib/supabase';
import { appEnv, isExpoGo } from '@/lib/appEnv';
import { ANALYTICS_ENABLED, analytics } from '@/services/analytics';
import { OBSERVABILITY_ENABLED, captureMessage } from '@/services/observability';
import { pushService } from '@/services/notifications';
import { LIVE_VIDEO_ENABLED } from '@/features/live/liveClient';
import { ACHIEVEMENTS } from '@/data/seed';
import { addDays, todayISO } from '@/lib/date';
import { globalStreak } from '@/lib/progress';
import { useCommunity } from '@/store/community';
import { useNotifications } from '@/store/notifications';
import { useParticipation } from '@/store/participation';
import { useSession } from '@/store/session';
import { radius, spacing } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

export default function DevConsole() {
  const router = useRouter();
  const access = useDevAccess();

  if (!DEV_TOOLS_ENABLED) {
    return (
      <Screen safeTop={false}>
        <Text tone="muted">Console desativado neste build.</Text>
      </Screen>
    );
  }
  if (!access.ready) return <Screen safeTop={false}><Text tone="muted">…</Text></Screen>;
  if (!access.unlocked) return <PinGate onOk={access.tryPin} onCancel={() => router.back()} />;

  return <Console access={access} />;
}

/* ------------------------------------------------------------------ PIN gate */

function PinGate({
  onOk,
  onCancel,
}: {
  onOk: (pin: string) => Promise<boolean>;
  onCancel: () => void;
}) {
  const { colors } = useTheme();
  const [pin, setPin] = useState('');
  const [err, setErr] = useState(false);

  async function submit() {
    const ok = await onOk(pin);
    if (!ok) {
      setErr(true);
      setPin('');
    }
  }

  return (
    <Screen safeTop={false} contentStyle={{ gap: spacing(4), justifyContent: 'center', flexGrow: 1 }}>
      <View style={{ alignItems: 'center', gap: spacing(2) }}>
        <Icon name="lock-closed" size={30} tone="muted" />
        <Text variant="title">Console admin</Text>
        <Text variant="caption" tone="muted">Digite o PIN.</Text>
      </View>
      <TextInput
        value={pin}
        onChangeText={(t) => {
          setPin(t.replace(/[^0-9]/g, '').slice(0, 8));
          setErr(false);
        }}
        keyboardType="number-pad"
        secureTextEntry
        placeholder="••••"
        placeholderTextColor={colors.textFaint}
        onSubmitEditing={submit}
        style={{
          alignSelf: 'center',
          minWidth: 160,
          textAlign: 'center',
          fontSize: 24,
          letterSpacing: 8,
          color: colors.text,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: err ? colors.danger : colors.border,
          borderRadius: radius.md,
          paddingVertical: spacing(3),
        }}
      />
      {err ? <Text variant="caption" tone="danger" style={{ textAlign: 'center' }}>PIN incorreto</Text> : null}
      <Button label="Entrar" uppercase={false} onPress={submit} disabled={pin.length < 4} />
      <Pressable onPress={onCancel} style={{ alignSelf: 'center' }}>
        <Text variant="caption" tone="muted">Voltar</Text>
      </Pressable>
    </Screen>
  );
}

/* ------------------------------------------------------------------- console */

function Console({ access }: { access: ReturnType<typeof useDevAccess> }) {
  const router = useRouter();
  const { colors } = useTheme();

  const session = useSession();
  const participation = useParticipation();
  const community = useCommunity();
  const notifications = useNotifications();

  const [authInfo, setAuthInfo] = useState<Record<string, unknown>>({});
  const [log, setLog] = useState<string[]>([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rt, setRt] = useState<string>('—');
  const [, force] = useState(0);
  const bump = useCallback(() => force((n) => n + 1), []);

  const say = useCallback((m: string) => setLog((l) => [`${new Date().toLocaleTimeString()}  ${m}`, ...l].slice(0, 40)), []);
  const run = useCallback(
    async (label: string, fn: () => Promise<unknown> | unknown) => {
      const t = Date.now();
      try {
        const r = await fn();
        say(`✓ ${label} (${Date.now() - t}ms)${r != null ? ` → ${String(r).slice(0, 80)}` : ''}`);
      } catch (e) {
        say(`✗ ${label}: ${(e as Error).message}`);
      }
      bump();
    },
    [say, bump],
  );

  const refreshAuth = useCallback(async () => {
    if (!SUPABASE_ENABLED) {
      setAuthInfo({ backend: 'local' });
      return;
    }
    const { data } = await supabase.auth.getSession();
    const u = data.session?.user;
    setAuthInfo({
      userId: u?.id,
      email: u?.email ?? '(anônimo)',
      is_anonymous: u?.is_anonymous ?? false,
      expires_at: data.session ? new Date(data.session.expires_at! * 1000).toLocaleString() : null,
      unlockVia: access.viaEmail ? 'email allowlist' : 'PIN',
    });
  }, [access.viaEmail]);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth, session.userId]);

  const streak = globalStreak(participation.entries.map((e) => e.date));
  const activeParts = participation.participations.filter((p) => p.status === 'active');

  /* ---- simulation helpers ---- */

  async function joinRandom() {
    const list = await repository.listChallenges({ sort: 'participants' });
    const pick = list.filter((c) => !participation.isJoined(c.id)).slice(0, 3);
    for (const c of pick) participation.join(c);
    say(`entrou em ${pick.length} desafios`);
    bump();
  }

  async function logAllToday() {
    let n = 0;
    for (const p of activeParts) {
      const c = await repository.getChallenge(p.challengeId);
      if (!c) continue;
      await participation.logProgress({
        challenge: c,
        amount: c.metric.kind === 'check' ? 1 : c.cadence.target || c.metric.step,
      });
      n++;
    }
    say(`registrou progresso em ${n} desafios`);
    bump();
  }

  async function backfillStreak() {
    const p = activeParts[0];
    if (!p) return say('nenhum desafio ativo — entre em um primeiro');
    const c = await repository.getChallenge(p.challengeId);
    if (!c || c.kind !== 'personal') return say('1º ativo não é pessoal');
    for (let d = 6; d >= 0; d--) {
      await participation.logProgress({
        challenge: c,
        amount: c.metric.kind === 'check' ? 1 : c.cadence.target || c.metric.step,
        date: addDays(todayISO(), -d),
      });
    }
    say(`backfill de 7 dias em "${c.title}"`);
    bump();
  }

  async function contributeCollective() {
    const list = await repository.listChallenges({});
    const c = list.find((x) => x.kind === 'collective');
    if (!c) return say('nenhum coletivo encontrado');
    if (!participation.isJoined(c.id)) participation.join(c);
    await participation.logProgress({ challenge: c, amount: 5 });
    say(`+5 em "${c.title}"`);
    bump();
  }

  function unlockAllAchievements() {
    useParticipation.setState({
      achievements: ACHIEVEMENTS.map((a) => ({ achievementId: a.id, unlockedAt: new Date().toISOString() })),
    });
    say('todas as conquistas desbloqueadas (local)');
    bump();
  }

  function pingRealtime() {
    if (!SUPABASE_ENABLED) return say('Supabase desligado');
    const ch = supabase.channel(`dev-ping-${Date.now()}`);
    setRt('conectando…');
    ch.subscribe((status) => {
      setRt(status);
      if (status === 'SUBSCRIBED') setTimeout(() => supabase.removeChannel(ch), 1500);
    });
  }

  function shareDiagnostics() {
    const blob = [
      '# Desafios — diagnóstico',
      `data: ${new Date().toISOString()}  (simulada: ${todayISO()}, offset ${getDayOffset()}d)`,
      `plataforma: ${Platform.OS} ${Platform.Version}`,
      `expo: ${Constants.expoConfig?.sdkVersion ?? '?'} · runtime: ${Constants.executionEnvironment}`,
      `backend: ${REPOSITORY_BACKEND} · supabaseEnabled: ${SUPABASE_ENABLED} · liveVideo: ${LIVE_VIDEO_ENABLED}`,
      `auth: ${JSON.stringify(authInfo)}`,
      `perfil: ${session.profile?.displayName} @${session.profile?.handle} · pontos ${session.profile?.points}`,
      `stores: participações ${participation.participations.length} · registros ${participation.entries.length} · conquistas ${participation.achievements.length} · streak ${streak}`,
      `comunidade: posts ${community.myPosts.length} · likes ${community.likedIds.length} · saves ${community.savedIds.length}`,
      `notificações: ${notifications.items.length} (${notifications.items.filter((n) => !n.read).length} não lidas)`,
      '',
      '## log',
      ...log,
    ].join('\n');
    void Share.share({ message: blob });
  }

  function resetAll() {
    Alert.alert('Reset total', 'Apaga perfil, progresso, comunidade e notificações locais.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Reset',
        style: 'destructive',
        onPress: async () => {
          participation.reset();
          community.reset();
          notifications.clear();
          await session.signOut();
          session.reset();
          setDayOffset(0);
          router.replace('/onboarding');
        },
      },
    ]);
  }

  return (
    <Screen safeTop={false} contentStyle={{ gap: spacing(4) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing(2) }}>
        <Icon name="construct" size={20} tone="primary" />
        <Text variant="title" style={{ flex: 1 }}>Console admin</Text>
        <Pressable
          onPress={async () => {
            await access.lock();
            router.back();
          }}
        >
          <Text variant="caption" tone="danger">Bloquear</Text>
        </Pressable>
      </View>

      {/* ENV */}
      <Section title="Ambiente">
        <KV k="backend" v={REPOSITORY_BACKEND} />
        <KV k="supabase" v={String(SUPABASE_ENABLED)} />
        <KV k="EXPO_PUBLIC_USE_SUPABASE" v={process.env.EXPO_PUBLIC_USE_SUPABASE ?? '(unset)'} />
        <KV k="live video" v={String(LIVE_VIDEO_ENABLED)} />
        <KV k="plataforma" v={`${Platform.OS} ${Platform.Version}`} />
        <KV k="expo SDK" v={Constants.expoConfig?.sdkVersion ?? '?'} />
        <KV k="runtime" v={String(Constants.executionEnvironment)} />
        <Button label="Testar conexão Supabase" variant="secondary" uppercase={false}
          onPress={() => run('getCategories', async () => `${(await repository.getCategories()).length} categorias`)} />
      </Section>

      {/* AUTH */}
      <Section title="Sessão & Auth">
        {Object.entries(authInfo).map(([k, v]) => <KV key={k} k={k} v={String(v)} />)}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2), marginTop: spacing(2) }}>
          {SUPABASE_ENABLED && (
            <Mini label="Entrar anônimo" onPress={() => run('signInAnonymously', async () => {
              const { error } = await supabase.auth.signInAnonymously();
              if (error) throw error;
              await session.bootstrap();
              return 'ok';
            })} />
          )}
          <Mini label="Recarregar sessão" onPress={() => run('bootstrap', () => session.bootstrap())} />
          {session.userId && <Mini label="Sair" onPress={() => run('signOut', () => session.signOut())} />}
        </View>
        <TextInput value={email} onChangeText={setEmail} placeholder="email" autoCapitalize="none"
          keyboardType="email-address" style={miniInput(colors)} placeholderTextColor={colors.textFaint} />
        <TextInput value={password} onChangeText={setPassword} placeholder="senha" secureTextEntry
          style={miniInput(colors)} placeholderTextColor={colors.textFaint} />
        <View style={{ flexDirection: 'row', gap: spacing(2) }}>
          <Mini label="Entrar (email)" onPress={() => run('signInWithPassword', () => session.signInWithPassword(email.trim(), password))} />
          <Mini label="Criar/linkar" onPress={() => run('signUpWithEmail', () => session.signUpWithEmail(email.trim(), password))} />
        </View>
      </Section>

      {/* STORES */}
      <Section title="Dados (stores)">
        <KV k="perfil" v={`${session.profile?.displayName ?? '—'}  ·  ${session.profile?.points ?? 0} pts`} />
        <KV k="participações" v={`${participation.participations.length}  (${activeParts.length} ativas)`} />
        <KV k="registros" v={String(participation.entries.length)} />
        <KV k="conquistas" v={String(participation.achievements.length)} />
        <KV k="streak global" v={String(streak)} />
        <KV k="posts / likes / saves" v={`${community.myPosts.length} / ${community.likedIds.length} / ${community.savedIds.length}`} />
        <KV k="notificações" v={`${notifications.items.length} (${notifications.items.filter((n) => !n.read).length} novas)`} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2), marginTop: spacing(2) }}>
          <Mini label="Hidratar do backend" onPress={() => run('hydrate', async () => {
            await Promise.all([participation.hydrate(), community.hydrate(), notifications.hydrate()]);
            return 'ok';
          })} />
        </View>
      </Section>

      {/* SIMULATION */}
      <Section title="Simulação">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2) }}>
          <Mini label="Entrar em 3 desafios" onPress={() => run('joinRandom', joinRandom)} />
          <Mini label="Registrar hoje (ativos)" onPress={() => run('logAllToday', logAllToday)} />
          <Mini label="Backfill 7 dias → streak" onPress={() => run('backfillStreak', backfillStreak)} />
          <Mini label="Concluir 1º ativo" onPress={() => {
            const p = activeParts[0];
            if (p) { participation.completeChallenge(p.challengeId); say('concluído'); bump(); } else say('nenhum ativo');
          }} />
          <Mini label="+5 num coletivo" onPress={() => run('contribute', contributeCollective)} />
          <Mini label="Publicação de teste" onPress={() => {
            community.addPost({ text: `Teste ${new Date().toLocaleTimeString()}`, media: 'text', friendsOnly: false });
            say('post criado'); bump();
          }} />
          <Mini label="Notificação de teste" onPress={() => {
            notifications.push({ title: '🔔 Teste', body: 'Notificação de teste do console.', route: '/dev' });
            say('notificação'); bump();
          }} />
          <Mini label="Desbloquear conquistas" onPress={unlockAllAchievements} />
        </View>
      </Section>

      {/* TIME */}
      <Section title="Tempo (para testar streak)">
        <KV k="data simulada" v={`${todayISO()}  (offset ${getDayOffset()}d)`} />
        <Text variant="caption" tone="faint">
          Afeta streak, check-in e o dia atual do desafio. Volta ao normal ao reiniciar o app.
        </Text>
        <View style={{ flexDirection: 'row', gap: spacing(2), marginTop: spacing(2) }}>
          <Mini label="−1 dia" onPress={() => { setDayOffset(getDayOffset() - 1); bump(); }} />
          <Mini label="+1 dia" onPress={() => { setDayOffset(getDayOffset() + 1); bump(); }} />
          <Mini label="Hoje" onPress={() => { setDayOffset(0); bump(); }} />
        </View>
      </Section>

      {/* REALTIME */}
      {SUPABASE_ENABLED && (
        <Section title="Realtime">
          <KV k="status" v={rt} />
          <Mini label="Testar canal Realtime" onPress={pingRealtime} />
        </Section>
      )}

      {/* OBSERVABILITY */}
      <Section title="Observabilidade">
        <KV k="ambiente" v={appEnv} />
        <KV k="Sentry" v={OBSERVABILITY_ENABLED ? 'ligado' : 'sem DSN'} />
        <KV k="PostHog" v={ANALYTICS_ENABLED ? 'ligado' : 'console'} />
        <KV k="push remoto" v={isExpoGo ? 'precisa de build' : 'disponível'} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2), marginTop: spacing(2) }}>
          <Mini label="Evento de teste (analytics)" onPress={() => {
            analytics.track({ name: 'share_opened', context: 'dev-console' });
            say('analytics: share_opened enviado');
          }} />
          <Mini label="Mensagem de teste (Sentry)" onPress={() => {
            captureMessage('Teste do console admin', 'info');
            say(OBSERVABILITY_ENABLED ? 'Sentry: mensagem enviada' : 'Sentry desligado (log local)');
          }} />
          <Mini label="Lançar erro de teste" onPress={() => {
            throw new Error('Erro de teste do console admin — esperado');
          }} />
          <Mini label="Permissão de notificações" onPress={() => run('requestPermissions', async () =>
            (await pushService.requestPermissions()) ? 'concedida' : 'negada')} />
          <Mini label="Lembrete diário (20h)" onPress={() => run('scheduleDailyReminder', async () => {
            const id = await pushService.scheduleDailyReminder({
              challengeId: 'dev-test', title: 'Lembrete de teste', body: 'Do console admin.', hour: 20,
            });
            return id ? `agendado (${id.slice(0, 8)}…)` : 'falhou (permissão?)';
          })} />
          <Mini label="Registrar push token" onPress={() => run('registerForPush', async () => {
            const token = await pushService.registerForPush();
            if (!token) return isExpoGo ? 'indisponível no Expo Go' : 'sem token (projectId?)';
            if (BACKEND_ENABLED) await backend.savePushToken(token, Platform.OS);
            return `${token.slice(0, 24)}…`;
          })} />
        </View>
      </Section>

      {/* LOG */}
      <Section title="Log">
        <ScrollView style={{ maxHeight: 220 }} nestedScrollEnabled>
          {log.length === 0 ? <Text variant="caption" tone="faint">—</Text> : null}
          {log.map((l, i) => (
            <Text key={i} variant="caption" tone="muted" style={{ fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' }}>
              {l}
            </Text>
          ))}
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: spacing(2), marginTop: spacing(2) }}>
          <Mini label="Compartilhar diagnóstico" onPress={shareDiagnostics} />
          <Mini label="Limpar log" onPress={() => setLog([])} />
        </View>
      </Section>

      {/* RESET */}
      <Section title="Reset">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2) }}>
          <Mini label="Limpar notificações" onPress={() => { notifications.clear(); bump(); }} />
          <Mini label="Limpar comunidade" onPress={() => { community.reset(); bump(); }} />
          <Mini label="Limpar participações" onPress={() => { participation.reset(); bump(); }} />
        </View>
        <Button label="Reset total + onboarding" variant="ghost" uppercase={false} onPress={resetAll} />
      </Section>
    </Screen>
  );
}

/* ------------------------------------------------------------------ atoms */

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card style={{ gap: spacing(2) }}>
      <Text variant="label" tone="muted">{title.toUpperCase()}</Text>
      {children}
    </Card>
  );
}

function KV({ k, v }: { k: string; v: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing(3) }}>
      <Text variant="caption" tone="muted">{k}</Text>
      <Text variant="caption" style={{ flex: 1, textAlign: 'right' }} numberOfLines={1}>{v}</Text>
    </View>
  );
}

function Mini({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingVertical: spacing(2),
        paddingHorizontal: spacing(3),
        borderRadius: radius.pill,
        backgroundColor: colors.surfaceAlt,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <Text variant="caption" tone="default">{label}</Text>
    </Pressable>
  );
}

function miniInput(colors: { border: string; text: string; surface: string }) {
  return {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 6,
    color: colors.text,
    backgroundColor: colors.surface,
  };
}
