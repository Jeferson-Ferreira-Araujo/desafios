# Crescimento e Roadmap

## 37. Loop viral

```
alguém cria "Plantar 1.000 árvores"
  → compartilha o link (WhatsApp/Instagram)
  → amigos abrem → veem a barra em 68% e 243 pessoas → entram (2 toques)
  → cada um registra → a barra sobe → notificação de marco para todos
  → marco vira card compartilhável ("chegamos a 750! 🌳")
  → mais gente entra → meta batida → todos recebem conquista
  → conquista compartilhada → novos usuários → criam os próprios desafios
```

O coletivo é o motor viral (meta compartilhada dá motivo real para convidar);
o pessoal compartilhado é o motor de **retenção**.

## 38. Mecanismos de convite

- **MVP:** botão "Compartilhar desafio" → `Share` nativo com deep link
  `desafios://challenge/<id>` (e URL web de fallback na V1.1).
- **V1.1:** tela de convite pós-criação ("chame 3 pessoas para começar"),
  atribuição de convite (quem trouxe quem) para o feed ("@você e @maria entraram").
- **V1.5:** contribuição em nome de um marco ("dedique suas 5 árvores a alguém").

## 39. Retenção

| Alavanca | Implementação |
|---|---|
| Streak | `participation.streak`, visível na Home; notificação em 6 dias ("não quebre agora") |
| Lembrete diário | `expo-notifications` local por horário do desafio (V1.1) |
| Marco coletivo | push para todos os participantes quando cruza um milestone |
| Prova social no feed | 👏 e comentário no seu progresso geram notificação |
| Conclusão → recompra | tela de conquista sempre termina com "entrar/criar outro desafio" |
| Ressurreição | após 3 dias inativo: "o desafio X avançou 12% sem você" |

Meta de retenção do MVP: **D7 ≥ 25%**, **≥ 3 registros/semana** por usuário ativo.

## 40. Gamificação

Leve e a serviço do hábito: streaks, conquistas (`ACHIEVEMENTS`), contadores de
totais no perfil, marcadores de marco na barra. **Sem** pontos/moedas/ranking
competitivo no MVP — comparação é "veja que é possível", não "vença os outros".

## 41. Desafios coletivos

O ativo mais diferenciado. Prioridades de produto:

- Barra sempre visível e ao vivo (Realtime na V1.5).
- Marcos com celebração (`milestones[]`, evento de feed + notificação + badge).
- "Quase concluídos" como categoria de descoberta (urgência: "faltam 100").
- Anti-abuso desde a V1.5: teto por registro/dia, confirmação por foto opcional,
  peso por reputação, revisão dos coletivos em alta.

## 42. Compartilhamento externo

- Conquista e marco geram um **card de imagem** (gerado on-device na V1.1,
  `react-native-view-shot` num dev build) para stories/WhatsApp.
- Todo desafio tem página web pública (V1.5, Next.js lendo o mesmo Supabase) com
  botão "abrir no app" — SEO + link rico.

---

## Roadmap

### MVP (o que está neste repo)

Onboarding · Home · Descobrir/buscar · criar desafio (pessoal e coletivo) ·
entrar · registrar progresso (sheet 1-toque) · progresso pessoal + coletivo ·
feed de progresso · perfil · conquistas · notificações in-app · persistência
local · `repository` como seam de backend · analytics com sink de console.

**Sai:** auth, push, encontros/localização, chat, mídia, monetização, web.

### V1.1 — "de volta amanhã" (2–4 semanas)

- Auth (Supabase, email/OTP + Apple/Google) sem mudar o fluxo de onboarding.
- Dev build + `expo-notifications`: lembrete local por horário.
- Compartilhar desafio (deep link) + card de conquista como imagem.
- Editar/arquivar desafio. Sugestão de desafio existente ao digitar título.
- Comentários no feed.

### V1.5 — "a comunidade está viva" (1–2 meses)

- Backend real: `Repository` sobre Supabase; contadores e feed no servidor.
- Realtime na barra coletiva e no feed.
- Push remoto: marcos coletivos, reações, ressurreição.
- Anti-abuso de coletivos (tetos, confirmação por foto opcional, reputação).
- Descoberta melhor: "Para você", "Quase concluídos", "Novos".
- Páginas web públicas de desafio.

### V2 — "plataforma" (3–6 meses)

- Desafios privados e por convite; bloquear/denunciar/moderação.
- Organizações e desafios patrocinados/de marca.
- Recursos premium (histórico, estatísticas, temas, desafios ilimitados).
- Sincronização local-first completa (fila de mutações offline).
- iOS com paridade.
- **Só então** avaliar a camada de encontros presenciais — como módulo opcional,
  nunca no núcleo (o brief é enfático: a conexão é pelo desafio).

## Como saber se funcionou (antes de pensar em monetização)

1. As pessoas **criam** desafios? (≥ 15% dos ativos criam ≥ 1)
2. As pessoas **entram**? (≥ 2 desafios por usuário no 1º mês)
3. As pessoas **continuam**? (D30 ≥ 12%, ≥ 3 registros/semana)
4. A motivação social funciona? (usuários com ≥ 1 amigo no desafio retêm mais)
5. Os coletivos engajam? (≥ 1 meta coletiva concluída por semana)
6. As pessoas **concluem**? (≥ 30% de conclusão em desafios de 21–30 dias)
