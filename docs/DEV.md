# Console admin / QA

Ferramenta escondida para testar o app **sem gerar build** (roda no Expo Go).
Sem entrada visível na navegação; protegida por PIN.

## Como abrir

1. **Ajustes** (engrenagem no Perfil) → toque **7 vezes** no rodapé
   "Desafios v0.1.0" (rápido, < 1,5s entre toques).
2. Ou deep link: `desafios://dev`.
3. Digite o **PIN** (`ADMIN_PIN` em `src/dev/config.ts`, padrão `4021` — **troque**).
   Fica desbloqueado até você tocar em **Bloquear** dentro do console.

Alternativa sem PIN: preencha `ADMIN_EMAILS` em `src/dev/config.ts` com o seu
e-mail; ao entrar por e-mail (modo Supabase) o console abre direto.

Para um build de loja: `DEV_TOOLS_ENABLED = false` em `src/dev/config.ts` remove a
rota e o gesto.

## O que dá para testar

| Seção | Ações |
|---|---|
| **Ambiente** | backend em uso, flags de env, versão do Expo/SDK, plataforma; "Testar conexão Supabase" (latência + contagem) |
| **Sessão & Auth** | entrar anônimo · entrar/criar por e-mail · linkar e-mail · sair · recarregar sessão; mostra `userId`, e-mail, `is_anonymous`, expiração do JWT |
| **Dados (stores)** | contagens de participações/registros/conquistas/posts/notificações/streak; "Hidratar do backend" |
| **Simulação** | entrar em 3 desafios · registrar progresso de hoje · **backfill de 7 dias → streak** · concluir 1º ativo · +5 num coletivo · publicação/notificação de teste · desbloquear conquistas |
| **Tempo** | −1/+1 dia / Hoje — desloca a data "de hoje" (`todayISO`, streak, check-in, "dia X de Y"). Volta ao normal ao reiniciar o app |
| **Realtime** | abre um canal Supabase e mostra o status (`SUBSCRIBED` = ok) |
| **Log** | histórico das ações com duração; "Compartilhar diagnóstico" (env + estado + log via Share nativo) |
| **Reset** | limpar cada store · reset total + volta ao onboarding |

## O que **não** dá para testar sem dev build

- Vídeo ao vivo para o espectador (precisa de provedor nativo — `docs/LIVE.md`).
- Push remoto / lembretes locais agendados (`expo-notifications`).
- Seleção real de foto (`expo-image-picker`).

Tudo o mais — navegação, telas, stores, persistência, **Supabase** (auth, leituras,
escritas, RLS, RPCs, Realtime de chat/reações/presença) e a **prévia da câmera do
host** — roda no Expo Go e está coberto pelo console.

## Arquivos

```
src/dev/config.ts        PIN, allowlist de e-mail, flag on/off
src/dev/access.ts        gate (PIN persistido | e-mail allowlist)
src/dev/runtimeFlags.ts  offset de dia (efêmero) — lido por src/lib/date.ts
app/dev.tsx              o console
```

O offset de tempo é aplicado em `todayISO()` (sem argumento) e no cursor de
`globalStreak` / `recomputeStreak` via `simulatedNow()`.
