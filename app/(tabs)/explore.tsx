import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Card, Icon, Screen, SectionHeader, Text } from '@/components/ui';
import { CategoryGrid } from '@/features/challenges/CategoryGrid';
import { ChallengeRow } from '@/features/challenges/ChallengeRow';
import { useAsync } from '@/hooks/useAsync';
import { repository, type ChallengeQuery } from '@/data/repository';
import { CATEGORIES } from '@/data/seed';
import { radius, spacing } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

const SORTS: { key: NonNullable<ChallengeQuery['sort']>; label: string }[] = [
  { key: 'trending', label: 'Em alta' },
  { key: 'participants', label: 'Mais gente' },
  { key: 'almost_done', label: 'Quase lá' },
  { key: 'new', label: 'Novos' },
];

export default function Explore() {
  const { colors } = useTheme();
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [sort, setSort] = useState<ChallengeQuery['sort']>('trending');
  const [showFilters, setShowFilters] = useState(false);

  const { data, loading } = useAsync(
    () => repository.listChallenges({ search, categoryId, sort }),
    [search, categoryId, sort],
  );

  const listTitle = categoryId
    ? CATEGORIES.find((c) => c.id === categoryId)?.label ?? 'Resultados'
    : search
      ? 'Resultados'
      : 'Em alta';

  return (
    <Screen contentStyle={{ gap: spacing(5) }}>
      <Text variant="display" style={{ marginTop: spacing(1) }}>
        Explorar desafios
      </Text>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing(2),
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: radius.md,
          paddingHorizontal: spacing(3.5),
        }}
      >
        <Icon name="search" size={18} tone="faint" />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Buscar desafios"
          placeholderTextColor={colors.textFaint}
          style={{ flex: 1, paddingVertical: spacing(3.5), color: colors.text, fontSize: 15 }}
        />
        <Pressable onPress={() => setShowFilters((v) => !v)} hitSlop={8}>
          <Icon name="options-outline" size={20} tone={showFilters ? 'primary' : 'muted'} />
        </Pressable>
      </View>

      {showFilters && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2) }}>
          {SORTS.map((s) => (
            <Pressable
              key={s.key}
              onPress={() => setSort(s.key)}
              style={{
                paddingVertical: spacing(2),
                paddingHorizontal: spacing(3.5),
                borderRadius: radius.pill,
                backgroundColor: sort === s.key ? colors.primary : colors.surfaceAlt,
                borderWidth: 1,
                borderColor: sort === s.key ? colors.primary : colors.border,
              }}
            >
              <Text variant="label" tone={sort === s.key ? 'onPrimary' : 'muted'}>
                {s.label}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      <CategoryGrid categories={CATEGORIES} selectedId={categoryId} onSelect={setCategoryId} />

      <View>
        <SectionHeader
          title={listTitle}
          actionLabel="Limpar"
          onAction={categoryId || search ? () => { setCategoryId(undefined); setSearch(''); } : undefined}
        />
        <View style={{ gap: spacing(3) }}>
          {loading && !data ? (
            <Text tone="muted">Carregando…</Text>
          ) : (data ?? []).length === 0 ? (
            <Card>
              <Text tone="muted">Nenhum desafio encontrado. Que tal criar um?</Text>
            </Card>
          ) : (
            (data ?? []).map((c) => <ChallengeRow key={c.id} challenge={c} />)
          )}
        </View>
      </View>
    </Screen>
  );
}
