# Backend — Supabase

Projeto criado e provisionado: **`desafios`** (`geqlacmgogdptuctjimu`), região
**sa-east-1** (São Paulo), org *JA Developer*, Postgres 17. Custo: **US$ 0/mês**.

- URL: `https://geqlacmgogdptuctjimu.supabase.co`
- Chave pública (anon / publishable): já em `.env` / `.env.example` — pode ir para o
  bundle, **toda tabela tem RLS**.
- Painel: <https://supabase.com/dashboard/project/geqlacmgogdptuctjimu>

## O que já está no banco

Migrations aplicadas (`supabase/migrations/*` reproduzem o mesmo):

| # | Migration | Conteúdo |
|---|---|---|
| 01 | `01_core_schema` | 8 enums + 13 tabelas |
| 02 | `02_functions_triggers` | `handle_new_user`, contadores denormalizados, RPC `contribute_to_collective` |
| 03 | `03_row_level_security` | RLS habilitado + políticas em todas as tabelas |
| 04 | `04_seed_config_and_challenges` | 8 categorias, 10 conquistas, 10 desafios oficiais |
| 05 | `05_harden_function_grants` | revoga `execute` das funções-gatilho |
| 06 | `06_live_sessions` | `live_sessions` / `live_viewers` / `live_messages` + RLS + RPCs `live_heartbeat` / `end_live` + Realtime (ver `docs/LIVE.md`) |

### Tabelas

`categories` · `achievements` · `profiles` · `challenges` · `participations` ·
`progress_entries` · `user_achievements` · `follows` · `feed_events` · `reactions`
· `bookmarks` · `comments` · `notifications`

- **`profiles.id` = `auth.users.id`**. Um trigger (`on_auth_user_created`) cria o
  profile automaticamente no signup, com `handle` derivado do e-mail.
- **`challenges`** carrega `metric_*`, `cadence_*` e os campos `collective_*` na
  própria linha — sem tabela de "goal" separada. `collective_progress` é o pool
  somado. `created_by` nulo = desafio oficial.
- **`progress_entries`** é append-only. `streak` / `points` continuam derivados no
  cliente por enquanto (ver "Pendente").
- **`feed_events.data`** é `jsonb` polimórfico por `kind` (mesmas chaves camelCase
  que o app já usa: `collectiveProgress`, `text`, `mood`…).

### RLS (resumo)

| Tabela | SELECT | INSERT/UPDATE/DELETE |
|---|---|---|
| categories, achievements | todos | ninguém |
| profiles | todos | só o próprio (`id = auth.uid()`) |
| challenges | públicos + os seus | cria/edita/apaga só os seus (`created_by`) |
| participations, progress_entries | todos | só as suas (`user_id`) |
| feed_events | públicos; `friends_only` só p/ quem segue o autor | posta/apaga só as suas |
| reactions, comments, follows | todos | só as suas |
| bookmarks, notifications | **só as suas** | só as suas |

### RPC

`contribute_to_collective(p_challenge_id uuid, p_amount numeric) → jsonb`
— garante participação, grava o `progress_entry`, soma no pool atomicamente,
cria o `feed_event` de marco se cruzou um milestone, retorna
`{ progress, milestone }`. Só `authenticated`.

## Como o app usa (já wired)

- `src/lib/supabase.ts` — client (`@supabase/supabase-js` + AsyncStorage +
  `react-native-url-polyfill`).
- `src/data/database.types.ts` — tipos gerados do schema.
- `src/data/mappers.ts` — linha snake_case → objeto de domínio camelCase.
- `src/data/repository.ts` — catálogo (leituras). Escolhe `supabaseRepository` ou
  `inMemoryRepository` por `EXPO_PUBLIC_USE_SUPABASE`.
- `src/data/backend.ts` — **dados do usuário logado** (perfil, participações,
  progresso, posts, reações, bookmarks, notificações). `localBackend` (no-op) ou
  `supabaseBackend`, mesmo switch.
- **Auth** em `src/store/session.ts`: `bootstrap()` (recupera sessão + perfil),
  `completeOnboarding` (→ `signInAnonymously` + `initProfile`),
  `signInWithPassword`, `signUpWithEmail` (para anônimo = linka e-mail), `signOut`.
- **Stores** (`participation`, `community`, `notifications`) ganharam `hydrate()`
  (carrega do backend no login) + write-through em cada mutação. `src/store/hydrate.ts`
  orquestra, chamado pelo `app/_layout.tsx` quando o `userId` muda.
- Tela `app/auth.tsx` (e-mail + senha). Onboarding tem "Já tenho conta".
  `app/settings.tsx` mostra o tipo de conta, "Salvar minha conta" (linka e-mail a
  um usuário anônimo) e "Sair".
- **Migração de dados locais:** no 1º login, se houver progresso local e o
  servidor estiver vazio, `hydrate()` faz um push único (`pushInitialState`).

### Verificado end-to-end (via REST, com JWT real)

`signInWithPassword` · PATCH `profiles` (RLS `id = auth.uid()`) · insert
`participations` + `progress_entries` · trigger `participants_count` (+1/−1 no
cascade) · upsert `user_achievements` · insert `notifications` · RPC
`contribute_to_collective` · **RLS negativa**: escrever dado de outro usuário →
403. `handle_new_user` cria o profile no signup.

## Ativar o backend no app

1. No painel → **Authentication → Sign In / Providers**:
   - **Anonymous Sign-ins → Enable** (o onboarding usa isso para "entrar sem e-mail").
   - _(opcional p/ MVP)_ Email → desmarcar **Confirm email** para signup de e-mail
     ser instantâneo.
   <https://supabase.com/dashboard/project/geqlacmgogdptuctjimu/auth/providers>
2. `.env`: `EXPO_PUBLIC_USE_SUPABASE=true`
3. `npx expo start -c` (limpa cache do Metro para reler o `.env`)

Com a flag em `false` (padrão) nada disso é tocado — o app roda offline com o seed.

## Pendente (próximas etapas)

1. **Pontos / streak no servidor** — hoje ainda calculados no cliente e só
   persistidos. Mover `recomputeStreak` + `POINTS` para triggers em
   `progress_entries`.
2. **`active_today_count`** — estático (seed). Job agendado (pg_cron / Edge
   Function) contando `progress_entries` do dia por desafio.
3. **`feed_events` automáticos** (entrou / streak / concluiu) — trigger em
   `participations` / `progress_entries`.
4. **Realtime** no app — assinar `challenges` (barra coletiva) e `feed_events`.
5. **Outbox offline** — hoje as escritas são fire-and-forget com `catch(warn)`;
   uma fila persistente evitaria perda quando online-mas-com-erro.
6. **OAuth** (Apple / Google) — só habilitar no painel + `signInWithIdToken`.
7. **`expo-notifications`** num dev build para push remoto.

## Regenerar tipos após mudar o schema

```
# via MCP: generate_typescript_types  → cola em src/data/database.types.ts
# ou com a CLI:
npx supabase gen types typescript --project-id geqlacmgogdptuctjimu > src/data/database.types.ts
```
