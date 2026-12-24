import type { CadenceKind, Challenge, MetricKind, Mood } from '@/data/types';

export const METRIC_OPTIONS: {
  kind: MetricKind;
  label: string;
  unit: string;
  step: number;
  icon: string;
}[] = [
  { kind: 'check', label: 'Concluí a atividade', unit: 'vez', step: 1, icon: 'checkmark-circle' },
  { kind: 'quantity', label: 'Quantidade', unit: 'página', step: 10, icon: 'calculator' },
  { kind: 'duration', label: 'Tempo (minutos)', unit: 'min', step: 10, icon: 'time' },
  { kind: 'distance', label: 'Distância (km)', unit: 'km', step: 1, icon: 'navigate' },
  { kind: 'money', label: 'Dinheiro (R$)', unit: 'R$', step: 10, icon: 'wallet' },
  { kind: 'percent', label: 'Porcentagem', unit: '%', step: 5, icon: 'stats-chart' },
];

export const CADENCE_OPTIONS: { kind: CadenceKind; label: string; hint: string }[] = [
  { kind: 'daily', label: 'Todos os dias', hint: 'meta diária' },
  { kind: 'weekly', label: 'X vezes por semana', hint: 'meta semanal' },
  { kind: 'specific_days', label: 'Dias específicos', hint: 'dias fixos da semana' },
  { kind: 'total', label: 'Meta total', hint: 'acumular ao longo do desafio' },
];

export const MOODS: { key: Mood; label: string; emoji: string }[] = [
  { key: 'great', label: 'Ótimo', emoji: '😄' },
  { key: 'good', label: 'Bom', emoji: '🙂' },
  { key: 'ok', label: 'Normal', emoji: '😐' },
  { key: 'hard', label: 'Difícil', emoji: '😕' },
  { key: 'very_hard', label: 'Muito difícil', emoji: '😣' },
];

function pluralize(unit: string): string {
  if (unit.endsWith('s') || ['min', 'km', 'kg', 'R$', 'L', '%'].includes(unit)) return '';
  return 's';
}

export function metricLabel(kind: MetricKind, unit: string, amount: number): string {
  if (kind === 'check') return amount === 1 ? 'Concluído' : `${amount} vezes`;
  if (kind === 'money') return `R$ ${amount}`;
  if (kind === 'percent') return `${amount}%`;
  return `${amount} ${unit}${amount === 1 ? '' : pluralize(unit)}`;
}

export function cadenceSummary(kind: CadenceKind, target: number, unit: string): string {
  switch (kind) {
    case 'daily':
      return `${target} ${unit} por dia`;
    case 'weekly':
      return `${target}x por semana`;
    case 'specific_days':
      return `${target} ${unit} nos dias marcados`;
    case 'total':
      return `${target} ${unit} no total`;
  }
}

/** compact one-liner for list rows: "7 dias · 20 min/dia". */
export function challengeRowSummary(c: Challenge): string {
  if (c.kind === 'collective') {
    return `Coletivo · meta ${c.collectiveGoal!.target.toLocaleString('pt-BR')} ${c.collectiveGoal!.unit}`;
  }
  const per =
    c.cadence.kind === 'weekly'
      ? `${c.cadence.target}x/semana`
      : c.metric.kind === 'check'
        ? 'todo dia'
        : `${c.cadence.target} ${c.metric.unit}/dia`;
  return `${c.durationDays ?? 30} dias · ${per}`;
}

/** the three chips on the challenge screen. */
export function challengeStats(c: Challenge): { icon: string; value: string; label: string }[] {
  const per =
    c.metric.kind === 'check'
      ? '1x'
      : `${c.cadence.target} ${c.metric.unit}`;
  return [
    { icon: 'calendar-outline', value: `${c.durationDays ?? 30} dias`, label: 'Duração' },
    { icon: 'flag-outline', value: per, label: c.cadence.kind === 'weekly' ? 'Por semana' : 'Por dia' },
    { icon: 'time-outline', value: c.timing ?? 'Qualquer hora', label: 'Quando quiser' },
  ];
}
