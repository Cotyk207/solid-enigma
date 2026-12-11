/**
 * Валидатор сюжетного графа: случайные прохождения + целевые прогоны,
 * проверка достижимости сцен и распределения концовок.
 * Запуск: npm run check:story
 */
import { SCENE_LIST } from '../src/game/story/scenes';
import { resolveEnding } from '../src/game/story/chapter4';
import { applyEffects } from '../src/game/storage';
import type { Choice, Cond, GameState, Scene } from '../src/game/types';

const SCENES: Record<string, Scene> = Object.fromEntries(SCENE_LIST.map((s) => [s.id, s]));

function meetCond(c: Cond | undefined, s: GameState): boolean {
  if (!c) return true;
  if (c.flag && !s.flags[c.flag]) return false;
  if (c.notFlag && s.flags[c.notFlag]) return false;
  if (c.secret && !s.secrets.includes(c.secret)) return false;
  if (c.notSecret && s.secrets.includes(c.notSecret)) return false;
  if (c.stat && typeof c.gte === 'number' && s.stats[c.stat] < c.gte) return false;
  if (c.stat && typeof c.lte === 'number' && s.stats[c.stat] > c.lte) return false;
  if (c.all && !c.all.every((x) => meetCond(x, s))) return false;
  if (c.any && !c.any.some((x) => meetCond(x, s))) return false;
  if (c.none && c.none.some((x) => meetCond(x, s))) return false;
  return true;
}

const clone = (s: GameState): GameState => JSON.parse(JSON.stringify(s));

function newGame(): GameState {
  return {
    version: 3, scene: 'prologue', visited: [], stats: { influence: 2, honor: 4, fear: 1, salt: 4 },
    flags: {}, secrets: [], codex: [], log: [], place: '', time: '', picked: [], trail: [], startedAt: 0,
  };
}

let rngState = 12345;
const rand = () => {
  rngState = (rngState * 1664525 + 1013904223) % 4294967296;
  return rngState / 4294967296;
};

interface Run { ending: string; scenes: string[]; stats: GameState['stats'] }

function playOnce(pickBias?: (choices: Choice[], scene: Scene) => number): Run | null {
  let state = newGame();
  const scenes: string[] = [];
  for (let step = 0; step < 60; step++) {
    const scene = SCENES[state.scene];
    if (!scene) return null;
    scenes.push(scene.id);
    state.visited.push(scene.id);
    applyEffects(state, scene.enter);
    if (scene.id === 'ending' || scene.ending) return { ending: resolveEnding(state), scenes, stats: state.stats };

    if (scene.duel || scene.council) {
      const targets = scene.duel
        ? [scene.duel.winNext, scene.duel.drawNext ?? scene.duel.loseNext, scene.duel.loseNext]
        : [scene.council!.winNext, scene.council!.loseNext];
      const t = targets[Math.floor(rand() * targets.length)];
      state = clone(state);
      state.scene = t;
      continue;
    }

    const choices = (typeof scene.choices === 'function' ? scene.choices(state) : scene.choices ?? []).filter((c) => meetCond(c.hidden, state));
    if (!choices.length) {
      const target = typeof scene.next === 'function' ? scene.next(state) : scene.next;
      if (!target) return null;
      state = clone(state);
      state.scene = target;
      continue;
    }
    const idx = pickBias ? Math.min(pickBias(choices, scene), choices.length - 1) : Math.floor(rand() * choices.length);
    const c = choices[idx];
    state = clone(state);
    state.picked.push(c.id);
    applyEffects(state, c.effects);
    const target = typeof c.next === 'function' ? (c.next as unknown as (g: GameState) => string)(state) : c.next ?? scene.next;
    if (!target || typeof target !== 'string') return null;
    state.scene = target;
  }
  return null;
}

const visited = new Set<string>();
const statSums = { influence: 0, honor: 0, fear: 0, salt: 0 };
const statHist: Record<string, Record<number, number>> = { influence: {}, honor: {}, fear: {}, salt: {} };
const flagCount: Record<string, number> = {};
const endings: Record<string, number> = {};
const failures: string[] = [];
const N = 40000;

for (let i = 0; i < N; i++) {
  const run = playOnce();
  if (!run) { failures.push('run failed'); continue; }
  run.scenes.forEach((s) => visited.add(s));
  endings[run.ending] = (endings[run.ending] ?? 0) + 1;
  (['influence','honor','fear','salt'] as const).forEach((k) => {
    statSums[k] += run.stats[k];
    statHist[k][run.stats[k]] = (statHist[k][run.stats[k]] ?? 0) + 1;
  });
}

// Целевые прогоны: всегда первый / всегда последний вариант — проверяем, что они тоже доходят до финала.
for (const bias of [() => 0, (c: Choice[]) => c.length - 1]) {
  for (let i = 0; i < 5; i++) {
    const run = playOnce(bias);
    if (!run) failures.push('biased run failed');
    else { run.scenes.forEach((s) => visited.add(s)); endings[run.ending] = (endings[run.ending] ?? 0) + 1; }
  }
}

const total = Object.values(endings).reduce((a, b) => a + b, 0);
const unreached = SCENE_LIST.filter((s) => !visited.has(s.id)).map((s) => s.id);

if (process.env.DIAG) {
  console.log('Средние статы:', Object.fromEntries(Object.entries(statSums).map(([k,v]) => [k, (v/N).toFixed(2)])));
  for (const k of ['influence','honor','fear','salt'] as const) {
    console.log(k, Object.entries(statHist[k]).map(([v,c]) => `${v}:${((c/N)*100).toFixed(0)}%`).join(' '));
  }
}
console.log(`Сцен: ${SCENE_LIST.length} · прогонов: ${total} · посещено сцен: ${visited.size}`);
if (unreached.length) console.log('НЕ ДОСТИГНУТЫ:', unreached.join(', '));
console.log('\nКонцовки:');
Object.entries(endings).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => console.log(`  ${k.padEnd(18)} ${((v / total) * 100).toFixed(1)}%  (${v})`));
const missingEndings = ['salt_throne','unbroken','puppets_winter','sacrificial_stone','red_dawn','empty_gate','wolf_takes_all'].filter((e) => !endings[e]);
if (missingEndings.length) { console.log('\nНЕДОСТИЖИМЫЕ КОНЦОВКИ:', missingEndings.join(', ')); process.exitCode = 1; }
if (unreached.length) process.exitCode = 1;
if (failures.length) { console.log('\nОшибки прогонов:', failures.length); process.exitCode = 1; }
if (!unreached.length && !missingEndings.length && !failures.length) console.log('\nГраф цел: все сцены достижимы, все концовки достижимы, обрывов нет.');

/* ------------------------- Проверка «живых» стратегий ------------------------- */
/* Случайные пути не отражают игру. Проверяем архетипы: должен ли герой получить
   героический финал, а жестокий — мрачный. */

type Persona = { name: string; score: (c: Choice, s: GameState) => number };

const sumAdd = (c: Choice, key: 'honor' | 'fear' | 'influence' | 'salt') => {
  const list = !c.effects ? [] : Array.isArray(c.effects) ? c.effects : [c.effects];
  return list.reduce((acc, e) => acc + (e.add?.[key] ?? 0), 0);
};

const hasFlag = (c: Choice, f: string) => {
  const list = !c.effects ? [] : Array.isArray(c.effects) ? c.effects : [c.effects];
  return list.some((e) => (Array.isArray(e.flag) ? e.flag.includes(f) : e.flag === f));
};

const PERSONAS: Persona[] = [
  {
    name: 'Милосердная вдова (честь и правда)',
    score: (c) => sumAdd(c, 'honor') * 3 + sumAdd(c, 'salt') + sumAdd(c, 'fear') * -0.6 +
      (hasFlag(c, 'namedTruth') ? 30 : 0) + (hasFlag(c, 'kidsInHouse') ? 14 : 0) + (hasFlag(c, 'finalPeople') ? 12 : 0),
  },
  {
    name: 'Соляная госпожа (власть и Совет)',
    score: (c) => sumAdd(c, 'influence') * 3 + sumAdd(c, 'salt') * 1.2 + (hasFlag(c, 'finalTake') ? 16 : 0) +
      (hasFlag(c, 'councilWon') ? 10 : 0) + (hasFlag(c, 'seizedStores') ? 8 : 0) + sumAdd(c, 'honor') * 0.4,
  },
  {
    name: 'Железная рука (страх)',
    score: (c) => sumAdd(c, 'fear') * 1.4 + sumAdd(c, 'influence') * 0.6 - sumAdd(c, 'honor') * 0.5 +
      (hasFlag(c, 'boughtVail') ? 40 : 0) + (hasFlag(c, 'resistedVail') ? 12 : 0) + (hasFlag(c, 'finalTake') ? 8 : 0),
  },
  {
    name: 'Служительница огня',
    score: (c) => (hasFlag(c, 'fireOnLeash') ? 26 : 0) + (hasFlag(c, 'consideredRitual') ? 30 : 0) +
      (hasFlag(c, 'orynBurned') ? 20 : 0) + (hasFlag(c, 'boughtVail') ? 8 : 0) + (hasFlag(c, 'finalTake') ? 6 : 0) + (hasFlag(c, 'resistedVail') ? 12 : 0) +
      sumAdd(c, 'fear') * 1.2 - sumAdd(c, 'influence') * 0.8 + sumAdd(c, 'honor') * -0.3,
  },
  {
    name: 'Осторожная (тишина и выгода)',
    score: (c) => sumAdd(c, 'salt') * 2 + sumAdd(c, 'influence') + (hasFlag(c, 'keptForgery') ? 30 : 0) +
      (hasFlag(c, 'orynKept') ? 12 : 0) + (hasFlag(c, 'boughtVail') ? 18 : 0) + sumAdd(c, 'honor') * 0.3,
  },
];

console.log('\nАрхетипы:');
for (const p of PERSONAS) {
  const run = playBest(p);
  console.log(`  ${p.name.padEnd(42)} → ${run ? run.ending : 'ОБРЫВ'}  [влияние ${run?.stats.influence}, честь ${run?.stats.honor}, страх ${run?.stats.fear}, соль ${run?.stats.salt}]`);
}

function playBest(p: Persona): Run | null {
  let state = newGame();
  const scenes: string[] = [];
  for (let step = 0; step < 60; step++) {
    const scene = SCENES[state.scene];
    if (!scene) return null;
    scenes.push(scene.id);
    state.visited.push(scene.id);
    applyEffects(state, scene.enter);
    if (scene.id === 'ending' || scene.ending) return { ending: resolveEnding(state), scenes, stats: state.stats };
    if (scene.duel) {
      // Лучший исход — победа.
      state = clone(state);
      state.scene = scene.duel.winNext;
      continue;
    }
    if (scene.council) {
      state = clone(state);
      state.flags.councilWon = true;
      state.scene = scene.council.winNext;
      continue;
    }
    const choices = (typeof scene.choices === 'function' ? scene.choices(state) : scene.choices ?? []).filter(
      (c) => meetCond(c.hidden, state) && meetCond(c.requires, state)
    );
    if (!choices.length) {
      const target = typeof scene.next === 'function' ? scene.next(state) : scene.next;
      if (!target) return null;
      state = clone(state);
      state.scene = target;
      continue;
    }
    const scored = choices.map((c, i) => ({ c, i, v: p.score(c, state) })).sort((a, b) => b.v - a.v);
    const chosen = scored[0].c;
    state = clone(state);
    state.picked.push(chosen.id);
    applyEffects(state, chosen.effects);
    const target = typeof chosen.next === 'function' ? (chosen.next as unknown as (g: GameState) => string)(state) : chosen.next ?? scene.next;
    if (!target || typeof target !== 'string') return null;
    state.scene = target;
  }
  return null;
}

// Быстрая диагностика: что выбирают «живые» архетипы на ключевых развилках.
if (process.env.TRACE) {
  for (const p of PERSONAS) {
    const picked: string[] = [];
    let state = newGame();
    for (let step = 0; step < 60; step++) {
      const scene = SCENES[state.scene];
      if (!scene || scene.ending || scene.id === 'ending') break;
      state.visited.push(scene.id);
      applyEffects(state, scene.enter);
      if (scene.duel) { state = clone(state); state.scene = scene.duel.winNext; continue; }
      if (scene.council) { state = clone(state); state.flags.councilWon = true; state.scene = scene.council.winNext; continue; }
      const choices = (typeof scene.choices === 'function' ? scene.choices(state) : scene.choices ?? []).filter((c) => meetCond(c.hidden, state) && meetCond(c.requires, state));
      if (!choices.length) { const t = typeof scene.next === 'function' ? scene.next(state) : scene.next; if (!t) break; state = clone(state); state.scene = t; continue; }
      const best = choices.map((c) => ({ c, v: p.score(c, state) })).sort((a, b) => b.v - a.v)[0].c;
      picked.push(`${scene.id}:${best.id}`);
      state = clone(state); state.picked.push(best.id); applyEffects(state, best.effects);
      const t = typeof best.next === 'function' ? (best.next as unknown as (g: GameState) => string)(state) : best.next ?? scene.next;
      if (!t || typeof t !== 'string') break;
      state.scene = t;
    }
    console.log(`\n${p.name}:`, picked.join(' '));
  }
}
