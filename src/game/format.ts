import type { Stats, StatKey } from './types';

export const STAT_LABELS: Record<StatKey, string> = {
  influence: 'Влияние',
  honor: 'Честь',
  fear: 'Страх',
  salt: 'Соль',
};

export const STAT_HINTS: Record<StatKey, string> = {
  influence: 'Сколько голосов вы можете собрать в Совете и на площади.',
  honor: 'Что о вас скажут те, кому вы не платили.',
  fear: 'Как быстро люди уступают вам дорогу. И как быстро берутся за нож.',
  salt: 'Меры соли в общинных складах. Соль — это еда, лекарство и деньги Севера.',
};

export const STAT_MAX: Record<StatKey, number> = {
  influence: 12,
  honor: 12,
  fear: 12,
  salt: 12,
};

export const ACT_NAMES: Record<number, string> = {
  0: 'Пролог',
  1: 'Акт I. Соль',
  2: 'Акт II. Пепел',
  3: 'Акт III. Долгая ночь',
  4: 'Финал',
};

export function clampStat(key: StatKey, value: number): number {
  return Math.max(0, Math.min(STAT_MAX[key], Math.round(value)));
}

export function cloneStats(s: Stats): Stats {
  return { influence: s.influence, honor: s.honor, fear: s.fear, salt: s.salt };
}

/** Аккуратное склонение: 3 меры, 1 мера, 5 мер. */
export function plural(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (last > 1 && last < 5) return few;
  if (last === 1) return one;
  return many;
}

export function formatDate(ts: number): string {
  const d = new Date(ts);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
