# Desafios — pessoas melhorando juntas, cada uma no seu ritmo

App mobile (React Native + Expo SDK 54) onde uma pessoa cria um desafio, outras
entram, cada uma faz a sua parte, todo mundo acompanha o progresso e, quando a
meta é atingida, **todos vencem**.

Dois tipos de desafio, uma arquitetura só:

| Tipo | Meta | Vitória |
|---|---|---|
| **Pessoal compartilhado** | cada participante tem a sua (ex.: 10 páginas/dia por 30 dias) | individual, com a comunidade acompanhando |
| **Coletivo** | uma meta única somada (ex.: plantar 1.000 árvores) | coletiva — todos ganham juntos |

## Rodar no Expo Go

```bash
npm install
cp .env.example .env      # opcional — só se for ligar o Supabase
npx expo start
```

Abra o **Expo Go** (SDK 54) no Android e escaneie o QR code. Sem build nativo.

> **Modo local (padrão):** `EXPO_PUBLIC_USE_SUPABASE=false` → o app roda 100%
> offline com o seed de `src/data/seed.ts`; estado do usuário em AsyncStorage.
>
> **Modo Supabase:** com a flag em `true` (+ Anonymous Sign-ins habilitado no
> painel — ver [`docs/BACKEND.md`](docs/BACKEND.md)), o app usa auth de verdade,
> lê o catálogo do Postgres e sincroniza perfil/participações/progresso/posts/
> notificações. O schema já está aplicado.

## Qualidade

```bash
npm run check        # typecheck + lint + 87 testes + expo-doctor
npm run verify:bundle # bundle de produção (Hermes) — o passo do EAS
```

CI roda tudo isso em cada push/PR. Detalhes em [`docs/TESTING.md`](docs/TESTING.md).

## Documentação

- [`docs/PRODUTO.md`](docs/PRODUTO.md) — visão, problema, riscos, MVP
- [`docs/UX.md`](docs/UX.md) — mapa de telas, navegação, fluxos
- [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md) — estado, persistência, modelo de dados, backend futuro
- [`docs/CRESCIMENTO-E-ROADMAP.md`](docs/CRESCIMENTO-E-ROADMAP.md) — loop viral, retenção, MVP → V2
- [`docs/FRONTEND.md`](docs/FRONTEND.md) — telas do mock × arquivos, o que está ligado e o que é stub
- [`docs/BACKEND.md`](docs/BACKEND.md) — Supabase: schema, RLS, RPC, o que falta para o cutover
- [`docs/LIVE.md`](docs/LIVE.md) — feature de lives: o que roda em Expo Go e onde plugar o vídeo
- [`docs/DEV.md`](docs/DEV.md) — console admin escondido (`/dev`, PIN) para testar tudo sem build
- [`docs/OBSERVABILITY.md`](docs/OBSERVABILITY.md) — Sentry, PostHog e notificações: como ligar
- [`docs/TESTING.md`](docs/TESTING.md) — testes (101), CI, e garantia de build de produção

## Estrutura

```
app/                      rotas (expo-router, file-based)
  _layout.tsx             providers + stack raiz
  index.tsx               redirect onboarding | tabs
  onboarding.tsx          4 passos: conceito → você → interesses → 1º desafio
  auth.tsx                entrar / criar conta (e-mail + senha)
  dev.tsx                 console admin escondido (PIN — docs/DEV.md)
  (tabs)/                 Início · Explorar · [+] · Comunidade · Perfil
  challenge/[id].tsx      tela do desafio (pessoal / coletivo)
  live/                   index (For You) · start · broadcast
  check-in.tsx            registro do dia (day dots + humor + nota)
  compose.tsx             criar publicação na comunidade
  create.tsx              criar desafio
  notifications.tsx       central de notificações (in-app)
  settings.tsx            ajustes
src/
  data/        types.ts · seed.ts · repository.ts (catálogo) · backend.ts (dados do usuário)
  store/       zustand + persist (session/auth, participation, community, notifications)
  lib/         date.ts · progress.ts · gamification.ts (pontos/níveis) · id.ts
  features/    challenges/ · community/ · progress/  (componentes de domínio)
  components/  ui/ (Text, Screen, Card, Button, ProgressBar, Chip, Icon, Avatar, …)
               navigation/ (TabBar com FAB central)
  services/    analytics.ts (PostHog) · observability.ts (Sentry) · notifications.ts (expo-notifications)
  theme/       tokens + ThemeProvider (light-first, verde #2EA65A)
  data/        repository.ts (seletor local/supabase) · inMemoryRepository.ts
               supabaseRepository.ts · mappers.ts · database.types.ts
  lib/         supabase.ts (client)
supabase/
  migrations/  01_core_schema … 05_harden_function_grants  (schema versionado)
```

## Scripts

```bash
npm run typecheck   # tsc --noEmit
npm start           # expo start
```

## Prévia no App Studio

O Desafios usa o próprio projeto Supabase e os identificadores `com.jeferson.desafios` de Android e iOS. Para gerar a prévia a partir da raiz do projeto, configure a URL e a chave publicável de `.env.example` em `.env.local`, com `EXPO_PUBLIC_USE_SUPABASE=true` e `EXPO_PUBLIC_ENV=preview`.

```bash
npm ci
STUDIO_WEB_BASE=/studio/preview/desafios npm run web:studio
```

A pasta `dist-studio/` é lida pelo App Studio. O APK interno pode ser gerado com a configuração Android do Studio. Para distribuição assinada com credenciais próprias, o projeto continua oferecendo os perfis `preview` e `production` do EAS.

Com o Supabase habilitado, a entrada do app solicita e-mail e senha. Se o cadastro exigir confirmação, o app aguarda a validação antes de iniciar a configuração do perfil. No Supabase, configure a **Site URL** para a origem publicada do Desafios e inclua a URL exata da prévia até `/studio/preview/desafios/` em **Redirect URLs**. Para enviar e-mails de confirmação ao público, configure um provedor SMTP no projeto.
