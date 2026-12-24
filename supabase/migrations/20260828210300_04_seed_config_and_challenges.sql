-- ============================================================
-- Seed: categories, achievements, official challenges
-- ============================================================

insert into categories (id, label, icon, color, sort_order) values
  ('saude',        'Saúde',        'heart',         '#2EA65A', 0),
  ('aprendizado',  'Aprendizado',  'book',          '#3B82F6', 1),
  ('familia',      'Família',      'people',        '#B052D6', 2),
  ('financas',     'Finanças',     'cash',          '#12B5A5', 3),
  ('criatividade', 'Criatividade', 'color-palette', '#7C5CFC', 4),
  ('experiencias', 'Experiências', 'compass',       '#2AA7E0', 5),
  ('casa',         'Casa',         'home',          '#F5893B', 6),
  ('social',       'Social',       'chatbubbles',   '#F0524B', 7)
on conflict (id) do nothing;

insert into achievements (id, label, emoji, icon, color, description) values
  ('streak_7',          '7 dias seguidos',    '🔥', 'flame',          '#F5893B', 'Sequência de 7 dias.'),
  ('first_challenge',   'Primeiro desafio',   '🌱', 'leaf',           '#2EA65A', 'Você entrou no seu primeiro desafio.'),
  ('social_10',         '10 desafios sociais','👥', 'people',         '#3B82F6', 'Participou de 10 desafios com a comunidade.'),
  ('explorer_novice',   'Explorador Novato',  '🧭', 'compass',        '#2AA7E0', 'Explorou desafios de 3 categorias.'),
  ('streak_30',         '30 dias seguidos',   '🔥', 'flame',          '#F0524B', 'Sequência de 30 dias.'),
  ('logs_100',          '100 registros',      '💯', 'checkmark-done', '#2EA65A', 'Você registrou progresso 100 vezes.'),
  ('first_collective',  'Primeiro coletivo',  '🌍', 'earth',          '#12B5A5', 'Entrou em um desafio coletivo.'),
  ('helped_collective', 'Ajudou uma meta',    '🤝', 'hand-left',      '#7C5CFC', 'Contribuiu para uma meta coletiva.'),
  ('completed_first',   'Primeiro concluído', '🏅', 'trophy',         '#F5893B', 'Concluiu seu primeiro desafio.'),
  ('completed_5',       '5 concluídos',       '🏆', 'trophy',         '#F5B942', 'Concluiu 5 desafios.')
on conflict (id) do nothing;

insert into challenges
  (kind, title, description, emoji, icon, category_id, metric_kind, metric_unit, metric_step,
   cadence_kind, cadence_target, duration_days, timing, benefits,
   collective_target, collective_unit, collective_milestones, collective_about, collective_progress,
   participants_count, active_today_count)
values
  ('personal', 'Caminhar 20 minutos',
   'Que tal reservar 20 minutos do seu dia para caminhar e cuidar da sua saúde? Pode ser no parque, na rua ou onde você preferir.',
   '🚶', 'walk', 'saude', 'duration', 'min', 20,
   'daily', 20, 7, 'Qualquer hora', array['Mais disposição','Melhora do humor','Saúde física'],
   null, null, null, null, 0, 12482, 2843),

  ('personal', 'Ler 10 páginas', 'Um pouco de leitura todo dia. Escolha um livro e mantenha o ritmo.',
   '📚', 'book', 'aprendizado', 'quantity', 'página', 10,
   'daily', 10, 7, 'De manhã ou à noite', array['Foco','Vocabulário','Menos tela'],
   null, null, null, null, 0, 1834, 640),

  ('personal', '1h sem redes sociais', 'Uma hora do dia longe do feed. Use o tempo para o que importa.',
   '📵', 'phone-portrait', 'casa', 'check', 'vez', 1,
   'daily', 1, 3, 'Qualquer hora', array['Mais foco','Menos ansiedade'],
   null, null, null, null, 0, 2148, 512),

  ('personal', 'Fazer algo novo', 'Todo dia, uma pequena novidade: um caminho diferente, uma receita, uma música.',
   '✨', 'sparkles', 'experiencias', 'check', 'vez', 1,
   'daily', 1, 5, 'Qualquer hora', array['Criatividade','Sai da rotina'],
   null, null, null, null, 0, 945, 210),

  ('personal', 'Beber 2L de água por dia', null, '💧', 'water', 'saude', 'quantity', 'L', 1,
   'daily', 2, 7, 'Ao longo do dia', array['Hidratação','Mais energia'],
   null, null, null, null, 0, 3421, 1290),

  ('personal', 'Levantar 30 min mais cedo', null, '⏰', 'alarm', 'saude', 'check', 'vez', 1,
   'daily', 1, 5, 'De manhã', array['Manhãs calmas','Mais produtividade'],
   null, null, null, null, 0, 2712, 803),

  ('personal', 'Meditar por 5 minutos', null, '🧘', 'flower', 'saude', 'duration', 'min', 5,
   'daily', 5, 7, 'Qualquer hora', array['Calma','Clareza'],
   null, null, null, null, 0, 1904, 588),

  ('personal', 'Guardar R$10 por dia', null, '💰', 'wallet', 'financas', 'money', 'R$', 10,
   'daily', 10, 30, 'Qualquer hora', array['Reserva','Disciplina financeira'],
   null, null, null, null, 0, 4118, 1520),

  ('collective', '10.000 árvores', 'Vamos plantar 10.000 árvores juntos! Cada muda conta.',
   '🌳', 'leaf', 'experiencias', 'quantity', 'árvore', 1,
   'total', 10000, null, 'Qualquer hora', '{}',
   10000, 'árvore', array[1000,2500,5000,7500,10000],
   'Uma iniciativa da comunidade em parceria com projetos de reflorestamento. Cada árvore registrada é uma muda plantada de verdade.',
   7832, 3120, 410),

  ('collective', 'Juntos, ler 100.000 páginas', null, '📖', 'library', 'aprendizado', 'quantity', 'página', 10,
   'total', 100000, null, 'Qualquer hora', '{}',
   100000, 'página', array[10000,25000,50000,75000,100000], null,
   63400, 1203, 402);
