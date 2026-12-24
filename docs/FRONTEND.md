# Frontend do MVP — o que está ligado e o que ficou pronto para implementar

Tema **light-first** (verde `#2EA65A`), tab bar custom com FAB central,
`@expo/vector-icons` (Ionicons) + `expo-linear-gradient`. Todas as telas do mock
foram construídas.

## Telas × arquivos

| Tela do mock | Arquivo | Estado |
|---|---|---|
| Início | `app/(tabs)/index.tsx` | ✅ ligado |
| Explorar desafios | `app/(tabs)/explore.tsx` | ✅ ligado |
| Tela do desafio (pessoal) | `app/challenge/[id].tsx` → `PersonalDetail` | ✅ ligado |
| Desafio coletivo | `app/challenge/[id].tsx` → `CollectiveDetail` | ✅ ligado |
| Comunidade | `app/(tabs)/community.tsx` | ✅ ligado (parcial) |
| Desafio concluído / check-in | `app/check-in.tsx` | ✅ ligado |
| Criar publicação | `app/compose.tsx` | ✅ ligado (parcial) |
| Perfil | `app/(tabs)/profile.tsx` | ✅ ligado |
| Criar desafio (fluxo do +) | `app/create.tsx` | ✅ ligado |
| Notificações | `app/notifications.tsx` | ✅ ligado (in-app) |
| Ajustes (ícone engrenagem) | `app/settings.tsx` | ✅ ligado |

## Funções integradas (identificadas no mock)

- **Tab bar + FAB central** (`src/components/navigation/TabBar.tsx`) — o `+` abre um
  menu: "Novo desafio" → `/create`, "Nova publicação" → `/compose`. Comunidade tem
  também um FAB de compor.
- **Início**
  - saudação por horário, primeiro nome do perfil;
  - card verde em destaque = 1º desafio pessoal ativo, com `Dia X de Y`, `%`,
    avatares, "N pessoas também estão fazendo", botão **CONCLUIR DESAFIO** →
    `/check-in`;
  - "Desafios para você" = recomendações por interesse (`repository.listChallenges`);
  - sino com badge de não lidas → `/notifications`.
- **Explorar** — busca com filtro (ordenação: em alta / mais gente / quase lá /
  novos), **grid de 8 categorias coloridas** (`CategoryGrid`), lista "Em alta".
- **Tela do desafio (pessoal)** — hero com gradiente + ícone, avatares +
  `12.482 participantes`, 3 stats (Duração / Por dia / Quando quiser via
  `challengeStats()`), **pills de Benefícios**, card "Seu progresso" (streak, barra),
  CTA **Participar** / **Registrar hoje** / **Concluído ✓**. Botão compartilhar usa
  `Share` nativo.
- **Desafio coletivo** — barra com marcadores de marco, `7.832 / 10.000`,
  **Atividade recente** (mistura `repository.getCollectiveActivity` + seus registros),
  **PLANTAR UMA ÁRVORE** = `logProgress(+step)` e soma no pool
  (`repository.addCollectiveContribution`), "Saiba mais sobre o projeto" (Alert).
- **Comunidade** — abas **Atividade / Populares / Amigos** (`repository.getFeed(tab)`),
  banner do desafio em que você mais registrou ("N pessoas fizeram hoje"),
  **curtir / comentar / salvar** por post (`src/store/community.ts`), publicações do
  usuário aparecem no topo.
- **Check-in** (`/check-in?challengeId=`) — day dots (feitos vs restantes),
  **avaliação de humor** (5 emojis, `Mood`), nota opcional, stepper de quantidade
  para métricas numéricas. **CONCLUIR** grava progresso + humor e leva ao
  **compose** já vinculado ao desafio; **Pular por agora** grava sem reflexão e volta.
- **Criar publicação** (`/compose`) — seletor de mídia (Texto / Foto / Sentimento /
  Áudio), contador `x/300`, **"Adicionar ao desafio"** (chip pré-preenchido vindo do
  check-in ou seletor dos seus desafios), toggles **"No feed do desafio"** e
  **"Apenas amigos"**. Publica em `src/store/community.ts` e volta para a Comunidade.
- **Perfil** — avatar + "Participando desde", **badge de nível** (`🌱 Nível 4 ·
  Persistente`, de `src/lib/gamification.ts`), 4 stats (concluídos / dias seguidos /
  conquistas / **pontos**), barra de progresso do nível, **"Categorias que você mais
  participa"** com barras (`profile.categoryCounts`), **grade de Conquistas**
  (desbloqueadas em destaque, bloqueadas esmaecidas).
- **Gamificação real** — `POINTS` por ação (registrar, bater meta do dia, streak 7/30,
  concluir, contribuir em coletivo, 1ª publicação); níveis derivados; conquistas
  desbloqueadas no `participation` store, cada uma gera notificação in-app.
- **Streak global** ("Dias seguidos") — `globalStreak()` sobre as datas de todos os
  registros.

## Deixado como stub / pronto para implementar

| Item | Onde | O que falta |
|---|---|---|
| **Autenticação** | identidade local em `src/store/session.ts` | Supabase Auth (email/OTP, Apple, Google) — não muda o onboarding |
| **Push / lembretes** | `src/services/notifications.ts` (fachada completa) | `expo-notifications` num dev build: `scheduleLocalReminder`, `registerForPush` |
| **Seleção real de foto** | `app/compose.tsx` (`media === 'photo'`) | `expo-image-picker` (dev build); hoje anexa uma imagem `picsum` de exemplo |
| **Áudio na publicação** | `app/compose.tsx` (`MEDIA` → `audio.enabled = false`) | gravação + `expo-av` |
| **Aba "Amigos" / seguir pessoas** | `app/(tabs)/community.tsx` (`FRIEND_IDS` = todos os PEOPLE) | modelo de follow + tela de perfil de outros usuários |
| **Comentários** | `PostCard` mostra só a contagem | tela de thread + store de comentários (tipo `Comment` já existe) |
| **Reações do feed persistidas no servidor** | `useCommunity` guarda local | endpoint de reação; hoje o contador é otimista |
| **Feed de eventos automáticos** (entrou / streak / marco) | `src/data/seed.ts` (`FEED`) + `repository.getFeed` | gerar `FeedEvent` no backend a partir dos eventos de domínio |
| **Editar / arquivar desafio** | — | tela + `repository.updateChallenge` |
| **Desafios privados, bloquear, denunciar, moderação** | `app/settings.tsx` menciona | V2 |
| **"Ver todas" (categorias / conquistas / desafios)** | links levam a `/explore` ou não fazem nada | telas dedicadas de listagem |
| **Menu lateral (ícone ☰ na Home)** | abre `/settings` hoje | drawer real, se desejado |

## Modelo de dados — o que mudou nesta rodada

`src/data/types.ts`:
- `Category` ganhou `icon` (Ionicons) e `color`.
- `Challenge` ganhou `icon`, `timing`, `benefits[]`; `CollectiveGoal.about`.
- `ProgressEntry` ganhou `mood`.
- `Profile` ganhou `points`, `memberSince`, `categoryCounts`, `avatarUrl?`.
- `FeedEvent` ganhou o tipo `community_post` e o payload `text/media/photoUrl/mood/friendsOnly`.
- Novos: `CollectiveActivity`, `Mood`, `PostMedia`.

Nada disso quebra a arquitetura descrita em `ARQUITETURA.md` — o único `if` de
tipo de desafio continua sendo `Challenge.kind`.
