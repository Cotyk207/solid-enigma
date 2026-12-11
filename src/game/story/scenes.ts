import type { Scene } from '../types';
import { SCENES as PROLOGUE } from './chapter0';
import { SCENES as ACT1 } from './chapter1';
import { SCENES as ACT2 } from './chapter2';
import { SCENES as ACT3 } from './chapter3';
import { SCENES as FINALE } from './chapter4';

/** Все сцены игры в порядке прохождения. Порядок ключей — порядок глав в летописи. */
export const SCENE_LIST: Scene[] = [...PROLOGUE, ...ACT1, ...ACT2, ...ACT3, ...FINALE];

export const SCENES: Record<string, Scene> = Object.fromEntries(SCENE_LIST.map((s) => [s.id, s]));

export function getScene(id: string): Scene | undefined {
  return SCENES[id];
}

/** Сцены, которые считаются «развилками» для финальной статистики. */
export const BRANCH_SCENES: { id: string; hint: string }[] = [
  { id: 'p_prologue', hint: 'Самое первое слово, которое вы скажете мёртвому.' },
  { id: 'a1_court', hint: 'Что вы сделали с человеком, который пришёл за вашим именем.' },
  { id: 'a1_tess', hint: 'Кого вы взяли под крышу в первую зиму.' },
  { id: 'a1_feast', hint: 'С кем вы ели за одним столом.' },
  { id: 'a1_duel', hint: 'Кто держал сталь, когда её попросили.' },
  { id: 'a2_archive', hint: 'Кому вы поверили в архиве.' },
  { id: 'a2_gate', hint: 'Что вы ответили у Мёртвых ворот.' },
  { id: 'a2_maera', hint: 'Как вы обошлись с огнём.' },
  { id: 'a2_council', hint: 'Из чего вы сложили три голоса.' },
  { id: 'a3_trial', hint: 'Чем закончился суд над мейстером.' },
  { id: 'a3_choice', hint: 'Что вы отдали ночи.' },
  { id: 'finale', hint: 'Кому досталась печать.' },
];
