# UX / UI

## 17. Mapa de telas

```
Onboarding (stack, fora das tabs)
└─ 4 passos num único scroll com barra de progresso

App (bottom tabs)
├─ Início        "o que a comunidade está fazendo e o que eu faço hoje?"
│   ├─ Seus desafios (progresso + botão Registrar inline)
│   ├─ Desafios coletivos (2 em destaque)
│   └─ Em alta (3)
├─ Descobrir     busca + filtros (ordenação, categoria) + lista
├─ Criar         formulário de 1 scroll com presets
├─ Feed          eventos de progresso da comunidade
└─ Perfil        evolução, desafios atuais, conquistas

Fora das tabs
├─ challenge/[id]   tela do desafio (participar / registrar / quem está nessa)
└─ notifications    central in-app (apresentada como modal)
```

## 18. Navegação

- **expo-router** (file-based). Bottom tabs para os 5 destinos permanentes.
- Tela de desafio é push na stack (volta com swipe/seta) — acessível de qualquer
  lugar via `router.push('/challenge/<id>')`.
- Registrar progresso é um **bottom sheet** (`Modal`), nunca uma tela nova —
  mantém o contexto e o custo em 1 toque.
- Criar é uma tab (não um "+" flutuante) porque criar desafio é um comportamento
  que queremos ativamente encorajar, não esconder.

## 19. Onboarding (`app/onboarding.tsx`)

1. **Conceito** — headline + exemplo concreto ("Ler 10 páginas por dia" com
   contadores e "Você: 12/30, João: 18/30"). Objetivo: entender em ~5 s que
   *outras pessoas fazem o mesmo desafio*.
2. **Você** — nome/apelido + avatar emoji (sem foto, sem e-mail no MVP).
3. **Interesses** — chips de categoria; alimenta as sugestões.
4. **Comece** — 3 desafios sugeridos (casados com os interesses); "Participar
   deste" já entra e vai pra Home. Ou "Explorar por conta própria".

Sem login/senha no MVP — identidade local. Auth entra na V1.1 sem quebrar o fluxo.

## 20. Home (`app/(tabs)/index.tsx`)

Saudação por horário + sino de notificações. Depois, em ordem de prioridade:

1. **Seus desafios** — cada card: título, streak 🔥, barra, "Dia X/Y · hoje
   n/meta" e botão **Registrar** / **Feito hoje ✓** inline. Zero navegação para a
   ação principal do dia.
2. **Desafios coletivos** — barra com marcadores de marco + "742 / 1.000".
3. **Em alta** — descoberta leve sem sair da Home.

Estado vazio (sem desafios): card único com CTA "Descobrir desafios".

## 21. Descoberta (`app/(tabs)/discover.tsx`)

- Busca por texto (título/descrição).
- Ordenação em chips: 🔥 Em alta · 👥 Mais gente · 🏁 Quase lá (só coletivos) ·
  🆕 Novos.
- Filtro por categoria em chips horizontais.
- Resultados = `ChallengeCard` (mesmo componente da Home).

## 22. Criação de desafio (`app/(tabs)/create.tsx`)

Um scroll, campos com defaults preenchidos:

`O que você quer fazer?` → `Ícone` → `Tipo` (pessoal / coletivo, com explicação) →
`Categoria` → `Como o progresso é contado?` (presets de métrica) → `Unidade` →
**se pessoal:** `Frequência` + `Meta por período` + `Duração` · **se coletivo:**
`Meta total` → `Descrição` (opcional) → card de **Resumo** ao vivo → **Criar**.

Ao criar: o autor já entra no desafio e é levado para `challenge/[id]`.

## 23. Tela do desafio (`app/challenge/[id].tsx`)

- Cabeçalho: emoji grande, título, resumo da cadência/meta, descrição.
- Dois contadores: 👥 participantes · 🔥 ativos hoje.
- **Pessoal (já participa):** card "Seu progresso" — Dia X/Y, streak, barra,
  status de hoje.
- **Coletivo:** card da comunidade — "742 / 1.000 árvore", barra com marcos,
  próximo marco e quanto falta; se concluído: "🎉 Conseguimos!".
- Botão primário grande: **Participar** (se fora) / **Registrar** (se dentro).
- "Quem está nessa" — lista de participantes com o dia/contribuição de cada um.

## 24. Registro de progresso (`src/features/progress/LogProgressSheet.tsx`)

Bottom sheet. Abre pré-preenchido com a meta do desafio:

- métrica `check` → texto de confirmação, botão "Registrar".
- demais → stepper grande `− [valor] +` (passo = `metric.step`) + anotação
  opcional + botão "Registrar 15 páginas".

Um toque resolve o caso comum. Sem formulário diário.

## 25. Feed (`app/(tabs)/feed.tsx`)

Lista de `FeedEvent`. Tipos: progresso registrado · marco de streak · entrou ·
marco coletivo · desafio concluído. Cada item: avatar, frase gerada, tempo
relativo, 👏 (parabéns) e 💬 contagem. Toque leva ao desafio. **Sem fotos/vídeos.**

## 26. Perfil (`app/(tabs)/profile.tsx`)

Avatar + nome. Três stats (dias ativos, concluídos, registros). "Sua evolução"
(totais por unidade: "420 página no total"). Desafios atuais com mini-barra.
Grade de conquistas (bloqueadas em opacidade baixa).

## 27. Conquistas

Definidas em `src/data/seed.ts` (`ACHIEVEMENTS`), desbloqueadas no
`participation` store: primeiro desafio, 7 e 30 dias de streak, 100 registros,
primeiro coletivo, ajudou uma meta coletiva, primeiro/5 concluídos. Cada
desbloqueio gera uma notificação in-app. Gamificação **leve** — reforça o
comportamento, não vira um jogo à parte.

## Princípios de UI

- **Dark-first**, identidade própria (verde de "progresso" + laranja de streak).
  Nada de clonar Instagram/TikTok.
- Progresso sempre visual: barra animada, streak, contadores, marcadores de marco.
- Celebração pequena e pontual (marco, conclusão), sem confete constante.
- Tudo em português, tom encorajador e direto.
