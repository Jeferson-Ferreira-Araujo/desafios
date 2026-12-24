import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, Chip, Icon, Text } from '@/components/ui';
import { CADENCE_OPTIONS, METRIC_OPTIONS, cadenceSummary } from '@/features/challenges/metricConfig';
import { CategoryGrid } from '@/features/challenges/CategoryGrid';
import { repository } from '@/data/repository';
import { CATEGORIES } from '@/data/seed';
import type { CadenceKind, ChallengeKind, MetricKind } from '@/data/types';
import { analytics } from '@/services/analytics';
import { useParticipation } from '@/store/participation';
import { useSession } from '@/store/session';
import { radius, spacing } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

const EMOJIS = ['📚', '💰', '🚶', '🏋️', '🧘', '💧', '🎸', '🎨', '🌳', '♻️', '🧹', '📵', '⏰', '✨'];
const ICON_FOR: Record<string, string> = {
  '📚': 'book', '💰': 'wallet', '🚶': 'walk', '🏋️': 'barbell', '🧘': 'flower', '💧': 'water',
  '🎸': 'musical-notes', '🎨': 'color-palette', '🌳': 'leaf', '♻️': 'refresh', '🧹': 'sparkles',
  '📵': 'phone-portrait', '⏰': 'alarm', '✨': 'sparkles',
};

function milestonesFor(target: number): number[] {
  return [0.1, 0.25, 0.5, 0.75, 1].map((f) => Math.max(1, Math.round(target * f)));
}

export default function Create() {
  const router = useRouter();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const profile = useSession((s) => s.profile);
  const join = useParticipation((s) => s.join);

  const [title, setTitle] = useState('');
  const [emoji, setEmoji] = useState('📚');
  const [kind, setKind] = useState<ChallengeKind>('personal');
  const [categoryId, setCategoryId] = useState<string>('aprendizado');
  const [metricKind, setMetricKind] = useState<MetricKind>('quantity');
  const [unit, setUnit] = useState('página');
  const [cadenceKind, setCadenceKind] = useState<CadenceKind>('daily');
  const [target, setTarget] = useState('10');
  const [durationDays, setDurationDays] = useState('7');
  const [collectiveTarget, setCollectiveTarget] = useState('1000');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const metric = METRIC_OPTIONS.find((m) => m.kind === metricKind)!;
  const canSubmit = title.trim().length >= 3 && Number(kind === 'collective' ? collectiveTarget : target) > 0;

  const summary = useMemo(
    () =>
      kind === 'collective'
        ? `Meta coletiva: ${collectiveTarget} ${unit}`
        : cadenceSummary(cadenceKind, Number(target) || 0, unit),
    [kind, cadenceKind, target, unit, collectiveTarget],
  );

  async function submit() {
    if (!canSubmit) return;
    setSaving(true);
    const created = await repository.createChallenge({
      kind,
      title: title.trim(),
      description: description.trim() || undefined,
      emoji,
      icon: ICON_FOR[emoji] ?? 'flag',
      categoryId,
      visibility: 'public',
      metric: { kind: metricKind, unit, step: metric.step },
      cadence: {
        kind: kind === 'collective' ? 'total' : cadenceKind,
        target: kind === 'collective' ? Number(collectiveTarget) : Number(target),
      },
      durationDays: kind === 'collective' ? undefined : Number(durationDays) || 30,
      timing: 'Qualquer hora',
      benefits: [],
      collectiveGoal:
        kind === 'collective'
          ? { target: Number(collectiveTarget), unit, milestones: milestonesFor(Number(collectiveTarget)) }
          : undefined,
      createdBy: profile?.id ?? 'me',
    });
    join(created);
    analytics.track({ name: 'challenge_created', kind, metric: metricKind, cadence: cadenceKind });
    setSaving(false);
    router.replace(`/challenge/${created.id}`);
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing(3), padding: spacing(4) }}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Icon name="close" size={24} />
        </Pressable>
        <Text variant="heading">Criar desafio</Text>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: spacing(4), paddingTop: 0, paddingBottom: insets.bottom + spacing(10), gap: spacing(5) }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Field label="O que você quer fazer?">
          <Input value={title} onChangeText={setTitle} placeholder="Ex.: Ler 10 páginas" />
        </Field>

        <Field label="Ícone">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2) }}>
            {EMOJIS.map((e) => (
              <Chip key={e} label={e} selected={emoji === e} onPress={() => setEmoji(e)} />
            ))}
          </View>
        </Field>

        <Field label="Tipo de desafio">
          <View style={{ gap: spacing(2) }}>
            <SelectRow
              title="👤 Pessoal compartilhado"
              hint="Cada participante cumpre a própria meta."
              selected={kind === 'personal'}
              onPress={() => setKind('personal')}
            />
            <SelectRow
              title="🌎 Coletivo"
              hint="Uma meta única. Cada ação soma. Todos vencem juntos."
              selected={kind === 'collective'}
              onPress={() => setKind('collective')}
            />
          </View>
        </Field>

        <Field label="Categoria">
          <CategoryGrid categories={CATEGORIES} selectedId={categoryId} onSelect={(v) => setCategoryId(v ?? 'aprendizado')} />
        </Field>

        <Field label="Como o progresso é contado?">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2) }}>
            {METRIC_OPTIONS.map((m) => (
              <Chip
                key={m.kind}
                label={m.label}
                selected={metricKind === m.kind}
                onPress={() => {
                  setMetricKind(m.kind);
                  setUnit(m.unit);
                }}
              />
            ))}
          </View>
        </Field>

        {metricKind !== 'check' && (
          <Field label="Unidade">
            <Input value={unit} onChangeText={setUnit} placeholder="página, min, km, R$…" />
          </Field>
        )}

        {kind === 'personal' ? (
          <>
            <Field label="Com que frequência?">
              <View style={{ gap: spacing(2) }}>
                {CADENCE_OPTIONS.map((c) => (
                  <SelectRow
                    key={c.kind}
                    title={c.label}
                    hint={c.hint}
                    selected={cadenceKind === c.kind}
                    onPress={() => setCadenceKind(c.kind)}
                  />
                ))}
              </View>
            </Field>
            <Field label={cadenceKind === 'weekly' ? 'Quantas vezes por semana?' : `Meta por período (${unit})`}>
              <Input value={target} onChangeText={setTarget} keyboardType="numeric" />
            </Field>
            <Field label="Durante quantos dias?">
              <Input value={durationDays} onChangeText={setDurationDays} keyboardType="numeric" />
            </Field>
          </>
        ) : (
          <Field label={`Meta coletiva total (${unit})`}>
            <Input value={collectiveTarget} onChangeText={setCollectiveTarget} keyboardType="numeric" />
          </Field>
        )}

        <Field label="Descrição (opcional)">
          <Input value={description} onChangeText={setDescription} placeholder="Regras, dicas, motivação…" multiline />
        </Field>

        <Card style={{ gap: spacing(1) }}>
          <Text variant="label" tone="muted">RESUMO</Text>
          <Text variant="heading">{emoji} {title || 'Seu desafio'}</Text>
          <Text variant="caption" tone="muted">{summary}</Text>
        </Card>

        <Button label="Criar desafio" onPress={submit} loading={saving} disabled={!canSubmit} />
      </ScrollView>
    </View>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: spacing(2) }}>
      <Text variant="label" tone="muted">{label}</Text>
      {children}
    </View>
  );
}

function Input({ multiline, ...props }: React.ComponentProps<typeof TextInput> & { multiline?: boolean }) {
  const { colors } = useTheme();
  return (
    <TextInput
      {...props}
      multiline={multiline}
      placeholderTextColor={colors.textFaint}
      style={{
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: radius.md,
        padding: spacing(3.5),
        color: colors.text,
        fontSize: 15,
        minHeight: multiline ? 88 : undefined,
        textAlignVertical: multiline ? 'top' : 'center',
      }}
    />
  );
}

function SelectRow({
  title,
  hint,
  selected,
  onPress,
}: {
  title: string;
  hint: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Card
      onPress={onPress}
      style={{ borderColor: selected ? colors.primary : colors.border, borderWidth: selected ? 2 : 1, gap: 3 }}
    >
      <Text variant="bodyStrong">{title}</Text>
      <Text variant="caption" tone="muted">{hint}</Text>
    </Card>
  );
}
