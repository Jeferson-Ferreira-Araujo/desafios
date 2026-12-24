# Arquitetura técnica

## 28. React Native + Expo SDK 54

- **Expo Go primeiro.** Todo o MVP roda sem build nativo — só bibliotecas
  suportadas pelo Expo Go SDK 54 (`expo-router`, `safe-area-context`, `screens`,
  `async-storage`, `zustand`). Push remoto e `expo-notifications` ficam para um
  dev build (V1.1).
- **Android primeiro**, mas nada de código específico de plataforma. iOS deve
  subir só habilitando o target.
- New Architecture ligada (default no SDK 54).

## 29. Estrutura de pastas

Ver README. Regras:

- `app/` só tem rotas e composição de tela. Lógica mora em `src/`.
- `src/features/<domínio>/` agrupa componentes+hooks de um domínio (challenges,
  progress, feed). Cresce por domínio, não por tipo de arquivo.
- `src/components/ui/` é o design system — burro, sem regra de negócio.
- **Nenhuma tela importa `seed.ts` diretamente** — sempre via `repository`.

## 30. Gerenciamento de estado

| Tipo de estado | Ferramenta | Onde |
|---|---|---|
| Estado do usuário (perfil, participações, progresso, conquistas, notificações) | **Zustand + `persist`** | `src/store/` |
| Dados "de servidor" (catálogo de desafios, feed) | `repository` + `useAsync` | `src/data/`, `src/hooks/useAsync.ts` |
| Estado de tela (form, sheet aberto) | `useState` local | na tela |
| Tema | Context | `src/theme/ThemeProvider.tsx` |

Por que Zustand e não Redux: stores pequenos, sem boilerplate, `persist` embutido,
seletores simples. Por que `useAsync` e não React Query agora: o "backend" é
síncrono/mock; quando existir API real, troca-se `useAsync` por `@tanstack/react-query`
sem tocar nas telas (mesma assinatura `{ data, loading, error, refetch }`).

Três stores, deliberadamente separados por ciclo de vida:

- `session` — identidade e onboarding.
- `participation` — o coração: `join`, `logProgress`, streak, conquistas.
  `logProgress` é a única função que escreve progresso e orquestra efeitos
  (streak → conquista → totais no perfil → contribuição coletiva → notificação).
- `notifications` — central in-app; ponto de assinatura para o transporte de push
  no futuro.

## 31. Persistência

- `@react-native-async-storage/async-storage` via `createJSONStorage`
  (`src/store/persist.ts`), uma chave versionada por store
  (`desafios/participation/v1`).
- `partialize` grava só o necessário; `onRehydrateStorage` marca `hydrated` para
  o root layout segurar a UI até os dados voltarem.
- **Migração:** ao mudar o shape, subir a versão da chave e adicionar `migrate`
  no `persist`. O `_v1` no nome já prepara isso.
- Progresso é **append-only** (`ProgressEntry[]`) — nunca sobrescrevemos um
  agregado; derivamos tudo (`src/lib/progress.ts`). Isso torna sync e auditoria
  triviais depois.

## 32. Notificações

- **MVP:** central in-app (`notifications` store). Todo evento relevante
  (entrou, streak 7/30, marco coletivo, conquista) faz `push({title, body, route})`.
- **Feito:** `expo-notifications` ligado em `src/services/notifications.ts`.
  Lembrete **local** diário por horário (`pushService.scheduleDailyReminder`,
  1 por desafio) funciona no Expo Go — Ajustes → Notificações. Ver `docs/OBSERVABILITY.md`.
- **V1.5 (build):** push **remoto** (Expo Push) — `pushService.registerForPush()`
  já grava o token em `push_tokens` (migration 07); falta a Edge Function +
  `pg_cron` que lê a tabela e dispara.
- Regra de produto: no máximo ~1 notificação/dia por desafio; agrupar; nunca
  notificar quem já registrou hoje.

## 33. Analytics

- Fachada `src/services/analytics.ts`, taxonomia **orientada a ação** (§37 do
  brief): `progress_logged`, `challenge_joined`, `challenge_created`,
  `challenge_completed`, `collective_milestone`, `onboarding_completed`…
- **Feito:** sink do **PostHog** (`posthog-react-native`) resolvido em
  `analytics.init()` quando `EXPO_PUBLIC_POSTHOG_KEY` está setado; senão `console`.
  Funciona no Expo Go. `identify`/`reset` seguem a sessão. Ver `docs/OBSERVABILITY.md`.
- **Crash reporting:** `src/services/observability.ts` (Sentry) — liga com
  `EXPO_PUBLIC_SENTRY_DSN`. JS no Expo Go; crash nativo + source maps num build.
- Métrica-norte: **registros de progresso por usuário ativo por semana**.
  Secundárias: D1/D7/D30, desafios concluídos, metas coletivas concluídas,
  % de quem cria depois de entrar.

## 34. Backend futuro

Recomendação: **Supabase**.

- Postgres (o modelo abaixo mapeia direto), Auth (email/OTP, Apple, Google),
  Row Level Security, Realtime (para a barra coletiva e o feed ao vivo),
  Edge Functions (agregações de marco, geração de eventos de feed, push),
  Storage (imagem de desafio / conquista compartilhável).
- Migração sem reescrita: implementar `Repository` (`src/data/repository.ts`)
  com o client Supabase; trocar o `export`. As telas não mudam.
- Contadores denormalizados (`challenge.stats`) mantidos por trigger/Edge Function;
  progresso coletivo somado no banco, não no cliente.

## 35. Modelo de dados

```
User 1───1 Profile
Profile *───* Category            (interesses)

Challenge *───1 Category
Challenge 1───* Participation *───1 Profile     (quem entrou)
Challenge 1───1 CollectiveGoal?                 (só kind='collective')
Participation 1───* ProgressEntry               (append-only)
Challenge 1───* ProgressEntry                   (denormalizado p/ soma coletiva)

Achievement 1───* UserAchievement *───1 Profile

FeedEvent *───1 Challenge, *───1 Profile(actor)
FeedEvent 1───* Comment, 1───* Reaction
Notification *───1 Profile
```

Decisões:

- **`Challenge` unificado** com `metric` + `cadence` + `kind` em vez de subtipos.
  Evita `PersonalChallenge`/`CollectiveChallenge` divergindo. O único `if` de
  arquitetura é `kind`.
- **`ChallengeGoal` do brief virou dois campos:** `cadence` (meta por período,
  todo desafio tem) e `collectiveGoal` (opcional). Não vale uma entidade própria.
- **`ProgressEntry` append-only** é a fonte da verdade. `Participation.streak` e
  `challenge.stats.collectiveProgress` são caches deriváveis — reconstruíveis a
  partir das entries.
- **`ChallengeParticipant` = `Participation`** com snapshot da cadência no
  `joinedAt` (`personalCadence`), para o desafio poder mudar sem quebrar quem já
  entrou.
- `ActivityFeed` = `FeedEvent` com `data` polimórfico por `kind` — no Postgres,
  `jsonb`. Gerado por Edge Function a partir dos eventos de domínio, não escrito
  pelo cliente.
- `Reaction` no MVP é só um contador em `FeedEvent` (`reactions`, `reactedByMe`);
  vira tabela quando precisarmos de "quem reagiu".

## 36. Sincronização futura

- Progresso append-only + `id` gerado no cliente (`makeId`) + `createdAt` →
  merge sem conflito (union de entries por `id`).
- Estratégia: **local-first**. Escreve no store, enfileira mutação, `repository`
  faz flush quando online. `updated_at` + last-write-wins para perfil/participação
  (campos escalares, baixa contenção).
- Agregados coletivos **nunca** são somados no cliente para o servidor — o cliente
  manda o delta (`addCollectiveContribution(challengeId, amount)`), o servidor
  soma com atomicidade e devolve o total + evento de marco.
- Realtime só para o que precisa parecer vivo: barra do coletivo aberto e feed.
