# Produto

## 1. Definição

Uma rede social de **evolução coletiva**. As pessoas assumem desafios que outras
pessoas também estão fazendo, registram o próprio progresso e acompanham o dos
outros. A conexão acontece **através do desafio**, não do encontro presencial.

## 2. Problema

Mudar um hábito sozinho é frágil: sem accountability, sem prova social de que é
possível, sem senso de progresso, a pessoa desiste na primeira semana. Apps de
hábito (Habitica, Streaks) resolvem o tracking mas são solitários. Apps sociais
(Strava, Duolingo) têm comunidade mas presos a um vertical. Falta um lugar
genérico onde **qualquer objetivo vira um desafio compartilhável**.

## 3. Proposta de valor

> "Você não está fazendo isso sozinho."

- Prova social ("1.284 pessoas estão nessa, 823 fizeram hoje").
- Progresso visível e satisfatório (barra, streak, marcos).
- Nos coletivos: a sensação de contribuir para algo maior que você.

## 4. Público inicial

Pessoas de 18–40 já predispostas a autodesenvolvimento (leem sobre hábitos,
já tentaram apps de tracking, seguem criadores de "rotina/produtividade").
Beachhead: **leitura, finanças pessoais e exercício** — hábitos com meta numérica
óbvia e comunidade grande. Começar em português (Brasil).

## 5. Diferencial

1. **Dois modelos numa arquitetura só** — pessoal compartilhado *e* coletivo.
2. **Desafio como objeto social de primeira classe** — criado, descoberto,
   compartilhado; não é um "grupo" nem um "post".
3. **Vitória coletiva** — ninguém perde para ninguém; a comunidade ganha junta.
4. **Feed de progresso, não de conteúdo** — sem vaidade, sem pressão de produção.

## 6. Por que as pessoas usariam

- Já querem mudar algo e procuram estrutura + companhia.
- Entrar custa 2 toques; registrar, 1.
- Ver gente real no mesmo desafio reduz a sensação de "só eu que não consigo".

## 7. Por que voltariam

- **Streak** — custo psicológico de quebrar a sequência.
- **Notificação de marco coletivo** — "faltam 100 árvores" puxa de volta.
- **Feed** — curtidas/parabéns no seu progresso.
- **Loop de conclusão** — terminar um desafio gera vontade de entrar em outro.

## 8. Riscos

| Risco | Mitigação no MVP / depois |
|---|---|
| **Cidade fantasma** — sem massa crítica, a prova social não existe | seed de desafios "oficiais" com contadores reais; foco em 3 categorias; convites |
| **Desafios coletivos podem ser "gameados"** (registrar 1.000 árvores falsas) | MVP: honor system + limites por registro; V1.5: foto/confirmação, teto diário, peso por reputação |
| **Retenção de hábito é intrinsecamente difícil** | escopo pequeno de notificações bem-feitas; celebrar cedo (dia 1, dia 3) |
| **Desafios perigosos** ("jejum de 7 dias", "gastar R$0/mês") | categorias fechadas, denúncia, revisão de desafios em alta, blocklist de termos |
| **Virar rede social de conteúdo/vaidade** | feed é de eventos de progresso, não mídia; sem upload de vídeo no MVP |
| **Comparação vira desmotivação** ("todo mundo no dia 30, eu no 3") | destacar *sua* consistência, não ranking; ordenar por "ativos hoje" e não por "quem está na frente" |

## 9. Possíveis problemas

- Definir métrica na criação é o passo mais difícil do fluxo → usar presets e
  linguagem simples ("Como o progresso é contado?").
- Fuso horário / "o que é hoje" para o streak → usar data local do dispositivo no
  MVP; normalizar no servidor depois.
- Desafios duplicados ("Ler todo dia" x50) → V1.1: sugestão de desafios
  existentes ao digitar o título.

## 10. Oportunidades

- **Organizações** (escolas, empresas, ONGs) criando desafios coletivos de marca.
- **Criadores** trazendo audiência para um desafio ("desafio de leitura do canal").
- **Desafios patrocinados** com contrapartida real ("a cada 1.000 km, plantamos X").
- Export de conquistas para Instagram/WhatsApp = aquisição orgânica.

---

## MVP

### 11. Funcionalidades obrigatórias

Onboarding · perfil · categorias · descobrir/pesquisar desafios · ver desafio ·
criar desafio · entrar em desafio · registrar progresso · acompanhar progresso
(pessoal e coletivo) · feed de progresso · conquistas · central de notificações
in-app.

### 12. Secundárias (entram se sobrar tempo)

Comentários no feed · reações além de "parabéns" · editar desafio · lembrete
local por horário · compartilhar conquista como imagem.

### 13. Fora do MVP

Encontros presenciais / localização · chat/DM · desafios privados e por convite ·
push remoto · organizações · monetização · ranking competitivo · upload de mídia ·
web app · iOS polish.

### 14. Fluxo completo do usuário

```
abrir → onboarding (conceito → nome/avatar → interesses → 1º desafio sugerido)
  → Home (seus desafios + coletivos + em alta)
  → Descobrir → abrir desafio → Participar (1 toque)
  → fazer a atividade na vida real
  → Registrar progresso (abre sheet pré-preenchido → 1 toque)
  → ver barra subir / streak aumentar / marco coletivo
  → Feed: ver outras pessoas progredindo → dar "parabéns"
  → notificação puxa de volta no dia seguinte
  → concluir desafio → tela de conquista → entrar/criar outro
```

### 15. Estrutura dos desafios

Um `Challenge` combina três configs independentes (ver `src/data/types.ts`):

- **metric** — como uma ação é medida: `check | quantity | duration | distance |
  money | percent` + `unit` + `step`.
- **cadence** — com que frequência: `daily | weekly | specific_days | total` +
  `target`.
- **kind** — `personal` (cada um tem sua meta) ou `collective` (`collectiveGoal`
  com `target`, `unit`, `milestones[]`).

Isso cobre "10 páginas/dia por 30 dias", "3 treinos/semana", "30 dias sem
refrigerante" (check diário), "juntos ler 100.000 páginas" (coletivo total) sem
casos especiais no código.

### 16. Pessoal compartilhado × Coletivo

|  | Pessoal compartilhado | Coletivo |
|---|---|---|
| Meta | uma por participante | uma só, global |
| Registro | conta para o **seu** progresso/streak | soma ao **pool** da comunidade |
| Tela | seu dia X/Y + streak + "quem está nessa" | barra gigante + marcos + sua contribuição |
| Fim | você concluiu → conquista individual | pool atingiu a meta → **todos** recebem conquista |
| Papel do social | motivação, comparação saudável, pertencimento | co-autoria de uma conquista coletiva |
