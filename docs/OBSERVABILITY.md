# Observabilidade — Sentry · PostHog · Push

Três integrações, todas **desligadas por padrão** e ativadas por variável de
ambiente. Nada quebra no Expo Go com as chaves vazias — o comportamento é
idêntico ao anterior (analytics no console, sem crash reporting, sem push).

| Camada | Pacote | Liga com | Funciona no Expo Go? |
|---|---|---|---|
| Crash / erro | `@sentry/react-native` | `EXPO_PUBLIC_SENTRY_DSN` | JS sim; crash nativo só em build |
| Analytics de produto | `posthog-react-native` | `EXPO_PUBLIC_POSTHOG_KEY` | sim |
| Notificações | `expo-notifications` | permissão do usuário | lembrete local sim; push remoto só em build |

Facades: `src/services/observability.ts`, `src/services/analytics.ts`,
`src/services/notifications.ts`. Os call sites nunca importam os SDKs direto.
Inicialização única em `app/_layout.tsx` (`initObservability`, `initAnalytics`,
`pushService.configure`). O `_layout` também chama `identifyUser` /
`analytics.identify` quando o `userId` muda e `analytics.reset()` no logout.

## Variáveis de ambiente

```bash
EXPO_PUBLIC_ENV=development          # development | preview | production — tag dos eventos
EXPO_PUBLIC_SENTRY_DSN=              # vazio = crash reporting off
EXPO_PUBLIC_POSTHOG_KEY=            # vazio = analytics só no console
EXPO_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
```

`preview` / `production` já setam `EXPO_PUBLIC_ENV` e o host do PostHog em
`eas.json`. **DSN e chave do PostHog devem ser EAS secrets**, não commitados:

```bash
eas secret:create --name EXPO_PUBLIC_SENTRY_DSN  --value "https://...@o0.ingest.sentry.io/0"
eas secret:create --name EXPO_PUBLIC_POSTHOG_KEY --value "phc_..."
```

## 1. Sentry (crash & erro)

**Hoje (Expo Go):** com um DSN, erros de JS já são capturados. Crash nativo,
ANR e source maps automáticos precisam de um dev/production build.

**Para o build:** adicione o config plugin (native + upload de source map no EAS):

```jsonc
// app.json → expo.plugins
["@sentry/react-native/expo", {
  "organization": "SUA_ORG",
  "project": "desafios"
}]
```

e crie o secret `SENTRY_AUTH_TOKEN` no EAS (upload de source maps no build).
Sem o plugin o app funciona — só perde o de-minify automático das stack traces.

Uso no código:

```ts
import { captureException, addBreadcrumb } from '@/services/observability';
try { ... } catch (e) { captureException(e, { challengeId }); }
```

Candidatos a instrumentar a seguir: os `catch(warn)` fire-and-forget dos stores
(`session`, `participation`, `community`, `notifications`) e o `liveClient`.

## 2. PostHog (analytics de produto)

Funciona no Expo Go. Sink resolvido em `analytics.init()`: com a chave → PostHog,
senão → console. A taxonomia de eventos (`AnalyticsEvent`, ação-primeiro, brief
§37) não mudou. `register()` anexa `app_env` e `app_release` a todo evento.

- Funil da ativação: `onboarding_completed` → `challenge_joined` → `progress_logged`
- Retenção: `progress_logged` como evento de retorno
- Lives: `live_started` / `live_viewed` / `live_ended`

Screen tracking: `analytics.screen(name)` está pronto; ligar no listener do
`expo-router` é o próximo passo.

## 3. Notificações (expo-notifications)

`pushService`:

| Método | O que faz | Expo Go |
|---|---|---|
| `configure()` | handler de foreground (uma vez, no `_layout`) | ✓ |
| `requestPermissions()` | pede/checa permissão do SO | ✓ |
| `scheduleDailyReminder({ challengeId, title, body, hour })` | lembrete diário local, 1 por desafio (mapa em AsyncStorage) | ✓ |
| `cancelReminders(challengeId)` | cancela o lembrete do desafio | ✓ |
| `registerForPush()` | token Expo Push → `backend.savePushToken` | ✗ (precisa build + `projectId`) |

Tela: **Ajustes → Notificações → "Ativar lembretes diários"** agenda um lembrete
às 20h. O console admin (`/dev` → Observabilidade) tem botões para testar
permissão, agendar lembrete e registrar o token.

**Servidor:** a tabela `push_tokens` (migration `07`, RLS por dono) guarda um
token por device. `supabase/functions/notify/index.ts` é o **esqueleto** da Edge
Function que lê a tabela e dispara via Expo Push API — falta deployar
(`supabase functions deploy notify`) e agendar os gatilhos com `pg_cron`/`pg_net`
(streak em risco, marco coletivo, digest semanal). É o passo "1 semana"; o
cliente já registra o token e está pronto para receber.

## Verificação

- `npm run check` — typecheck + lint + 101 testes (inclui
  `src/services/__tests__/*`) + doctor 18/18
- `npm run verify:bundle` — bundle Hermes de produção com os 3 SDKs (~6 MB)
- Testes cobrem: sink switching e delegação do analytics; no-op do Sentry sem
  DSN; agendar/cancelar/substituir lembrete, `registerForPush` nulo sem build
