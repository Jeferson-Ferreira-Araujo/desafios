# Testes & garantia de qualidade

Objetivo: **a lógica do produto não regride** e **a versão de produção não quebra**.

## Comandos

```bash
npm test            # jest (watch: npm run test:watch)
npm run test:ci     # jest --ci --coverage
npm run typecheck   # tsc --noEmit
npm run lint        # eslint (eslint-config-expo, flat config)
npm run doctor      # expo-doctor — 18 checks de dependências/config
npm run check       # typecheck + lint + test + doctor  ← rode antes de commitar
npm run verify:bundle   # expo export de produção (Hermes) — o mesmo passo do EAS
npm run check:full      # check + verify:bundle
```

CI (`.github/workflows/ci.yml`) roda `check` + `verify:bundle` em todo push/PR
no Ubuntu.

## Stack

- **jest-expo** (preset oficial p/ SDK 54) + **jest 29**
- **@testing-library/react-native** 13 (React 19)
- `TZ=UTC` fixado via `cross-env` → testes de data determinísticos
- Mocks em `jest/setup.ts`: AsyncStorage (mock oficial), `@/lib/supabase`
  (sem rede), `@expo/vector-icons`, `expo-linear-gradient`, `expo-camera`,
  `expo-router`.
- Fábricas de objetos de domínio em `src/test-utils/factories.ts`.

## Cobertura (101 testes)

| Área | Arquivo | O que garante |
|---|---|---|
| Datas | `src/lib/__tests__/date.test.ts` | `todayISO` (+offset dev), `daysBetween`, `weekKey`, `relativeTime`, `compact`/`grouped` |
| Progresso / streak | `src/lib/__tests__/progress.test.ts` | streak diário (consecutivo, gap, meta não batida, "hoje ainda não"), streak global, `computePersonalProgress` (dia atual, ratio, conclusão), cadência `total`, marcos coletivos |
| Gamificação | `src/lib/__tests__/gamification.test.ts` | níveis nos limites exatos, progresso no nível, teto, `compactPoints` |
| IDs | `src/lib/__tests__/id.test.ts` | shape RFC-4122 v4, unicidade |
| Formatação de desafio | `src/features/challenges/__tests__/metricConfig.test.ts` | `metricLabel`, `cadenceSummary`, `challengeRowSummary`, `challengeStats`, `MOODS` |
| Mappers Supabase | `src/data/__tests__/mappers.test.ts` | linha snake_case → domínio, `collectiveGoal` só p/ coletivo, coerção de numéricos do Postgres |
| Store: participação | `src/store/__tests__/participation.test.ts` | `join` (idempotente, conquistas, pontos, categoria, notificação), `logProgress` (entry, streak, bônus de meta, streak-7 → conquista+bônus+notificação, auto-conclusão), coletivo soma no pool, `completeChallenge`, `leave` |
| Store: comunidade | `src/store/__tests__/community.test.ts` | `addPost` (autor, uuid, pontos só no 1º), `toggleLike`/`toggleSave` independentes |
| Store: sessão | `src/store/__tests__/session.test.ts` | `completeOnboarding` local (handle/nome seguros), `awardPoints`/`addToTotals`/`incrementCategory`/`toggleInterest`, no-op sem perfil |
| Store: notificações | `src/store/__tests__/notifications.test.ts` | ordem, teto de 50, `unreadCount`/`markAllRead`/`clear` |
| Componentes UI | `src/components/ui/__tests__/components.test.tsx` | `Button` (label, uppercase, onPress, estado loading), `ProgressBar` (ratios de borda), `Text` |
| Analytics | `src/services/__tests__/analytics.test.ts` | sink switching, timestamp no evento, delegação de `identify`/`reset`/`screen`, no-op quando o sink omite os opcionais |
| Observabilidade | `src/services/__tests__/observability.test.ts` | Sentry não é tocado sem DSN; todos os entry points são no-op seguros |
| Notificações | `src/services/__tests__/notifications.test.ts` | permissão (concede/pede/nega), agendar/listar/cancelar/substituir lembrete diário, `registerForPush` nulo sem `projectId` |

`jest.config.js` tem `coverageThreshold` para `src/lib/` (80%) — o núcleo de
lógica pura. Suba conforme a cobertura cresce.

## Garantia de build de produção

`expo export` (sem `--dev`) compila o bundle para **bytecode Hermes** — o mesmo
que um build EAS de produção faz. O `hermesc` do Windows não entende campos
privados `#` de classe (usados pelo RN 0.81 em `DOMRectReadOnly`), então
`babel.config.js` inclui os plugins `@babel/plugin-transform-private-*` para
transpilá-los. Com isso `npm run verify:bundle` passa localmente **e** no CI.

## O que **não** é testado automaticamente

- Fluxo real contra o Supabase (auth/RLS/Realtime) — verificado manualmente via
  REST e testável pelo console admin (`docs/DEV.md`).
- Renderização das telas completas de `app/` (só componentes de UI isolados).
  Adicionar testes de tela com RNTL + mocks de rota é o próximo passo natural.
- Vídeo ao vivo, push remoto (token Expo), image picker (precisam de dev build).
- Envio real de eventos ao Sentry/PostHog (só a fachada é testada; os SDKs são
  mockados). Ver `docs/OBSERVABILITY.md`.
