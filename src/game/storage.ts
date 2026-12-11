import type { Effect, GameState, Stats } from './types';
import { clampStat, cloneStats } from './format';
import { getScene } from './story/scenes';

export const SAVE_VERSION = 3;
const KEY_STATE = 'ln.state.v3';
const KEY_SLOTS = 'ln.slots.v3';
const KEY_SETTINGS = 'ln.settings.v1';
const KEY_ENDINGS = 'ln.endings.v1';

export interface Settings {
  sound: boolean;
  music: boolean;
  reducedMotion: boolean;
  textSpeed: 'normal' | 'fast' | 'instant';
  lastVolume: number;
}

export const DEFAULT_SETTINGS: Settings = {
  sound: true,
  music: true,
  reducedMotion: false,
  textSpeed: 'normal',
  lastVolume: 0.6,
};

export interface SaveSlotMeta {
  id: string;
  name: string;
  savedAt: number;
  sceneId: string;
  sceneTitle: string;
  act: number;
  stats: Stats;
  state: GameState;
}

export interface SlotInfo {
  id: string;
  name: string;
  savedAt: number;
  sceneTitle: string;
  act: number;
  stats: Stats;
}

function ls(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    // Проверка доступности (приватный режим и т.п.)
    const probe = '__ln_probe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    return null;
  }
}

const memory = new Map<string, string>();

function read(key: string): string | null {
  const store = ls();
  if (store) {
    try {
      return store.getItem(key);
    } catch {
      /* падаем в память */
    }
  }
  return memory.get(key) ?? null;
}

function write(key: string, value: string) {
  const store = ls();
  if (store) {
    try {
      store.setItem(key, value);
      return;
    } catch {
      /* падаем в память */
    }
  }
  memory.set(key, value);
}

function remove(key: string) {
  const store = ls();
  if (store) {
    try {
      store.removeItem(key);
    } catch {
      /* ignore */
    }
  }
  memory.delete(key);
}

export function newState(scene = 'prologue', place = 'Заболоченный тракт', time = 'Осень, год 302 от Высадки'): GameState {
  return {
    version: SAVE_VERSION,
    scene,
    visited: [],
    stats: { influence: 2, honor: 4, fear: 1, salt: 4 },
    flags: {},
    secrets: [],
    codex: [],
    log: [],
    place,
    time,
    picked: [],
    trail: [],
    startedAt: Date.now(),
  };
}

export function loadState(): GameState | null {
  const raw = read(KEY_STATE);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || parsed.version !== SAVE_VERSION) return null;
    // Защита от повреждённого сохранения
    if (typeof parsed.scene !== 'string' || !parsed.stats) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveState(state: GameState) {
  write(KEY_STATE, JSON.stringify(state));
}

export function clearState() {
  remove(KEY_STATE);
}

/** Применить эффекты к состоянию. Возвращает список изменений для тоста. */
export function applyEffects(state: GameState, effects?: Effect | Effect[]): { stats: Partial<Stats>; flags: string[]; notes: string[] } {
  const list = !effects ? [] : Array.isArray(effects) ? effects : [effects];
  const changed: Partial<Stats> = {};
  const flags: string[] = [];
  const notes: string[] = [];
  const next = cloneStats(state.stats);

  for (const e of list) {
    if (e.flag) {
      const arr = Array.isArray(e.flag) ? e.flag : [e.flag];
      arr.forEach((f) => {
        if (!state.flags[f]) {
          state.flags[f] = true;
          flags.push(f);
        }
      });
    }
    if (e.unflag) {
      const arr = Array.isArray(e.unflag) ? e.unflag : [e.unflag];
      arr.forEach((f) => {
        delete state.flags[f];
      });
    }
    if (e.add) {
      (Object.keys(e.add) as (keyof Stats)[]).forEach((k) => {
        const raw = e.add?.[k] ?? 0;
        const before = next[k];
        // Убывающая отдача: власть, страх и честь не копятся бесконечно.
        // Чем выше значение, тем меньше даёт каждый следующий поступок того же рода.
        const delta = raw > 0 ? Math.round((raw * (16 - before)) / 16) : raw;
        next[k] = clampStat(k, next[k] + delta);
        const applied = next[k] - before;
        if (applied !== 0) changed[k] = (changed[k] ?? 0) + applied;
      });
    }
    if (e.codex) {
      const arr = Array.isArray(e.codex) ? e.codex : [e.codex];
      arr.forEach((id) => {
        if (!state.codex.includes(id)) state.codex.push(id);
      });
    }
    if (e.secret) {
      const arr = Array.isArray(e.secret) ? e.secret : [e.secret];
      arr.forEach((id) => {
        if (!state.secrets.includes(id)) {
          state.secrets.push(id);
          notes.push(id);
        }
      });
    }
    if (e.note) {
      state.log.push({ at: Date.now(), text: e.note });
      if (state.log.length > 60) state.log.splice(0, state.log.length - 60);
    }
    if (e.place) state.place = e.place;
    if (e.time) state.time = e.time;
  }

  state.stats = next;
  return { stats: changed, flags, notes };
}

/* ---------- Слоты сохранений ---------- */

function readSlots(): Record<string, SaveSlotMeta> {
  const raw = read(KEY_SLOTS);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, SaveSlotMeta>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function listSlots(): SlotInfo[] {
  const slots = readSlots();
  return Object.values(slots)
    .map((s) => ({
      id: s.id,
      name: s.name,
      savedAt: s.savedAt,
      sceneTitle: s.sceneTitle,
      act: s.act,
      stats: s.stats,
    }))
    .sort((a, b) => b.savedAt - a.savedAt);
}

export function saveToSlot(id: string, name: string, state: GameState, sceneTitle: string) {
  const slots = readSlots();
  slots[id] = {
    id,
    name,
    savedAt: Date.now(),
    sceneId: state.scene,
    sceneTitle,
    act: currentAct(state),
    stats: cloneStats(state.stats),
    state,
  };
  write(KEY_SLOTS, JSON.stringify(slots));
}

export function loadSlot(id: string): GameState | null {
  const slots = readSlots();
  const slot = slots[id];
  if (!slot || !slot.state) return null;
  return slot.state;
}

export function deleteSlot(id: string) {
  const slots = readSlots();
  delete slots[id];
  write(KEY_SLOTS, JSON.stringify(slots));
}

/** Точный акт берём из самой сцены — подпись слота не должна врать. */
function currentAct(state: GameState): number {
  const scene = getScene(state.scene);
  return scene?.act ?? 0;
}

/* ---------- Настройки ---------- */

export function loadSettings(): Settings {
  const raw = read(KEY_SETTINGS);
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: Settings) {
  write(KEY_SETTINGS, JSON.stringify(settings));
}

/* ---------- Открытые концовки (для списка развилок) ---------- */

export function listEndings(): string[] {
  const raw = read(KEY_ENDINGS);
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw) as string[];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function markEnding(id: string) {
  const all = listEndings();
  if (!all.includes(id)) {
    all.push(id);
    write(KEY_ENDINGS, JSON.stringify(all));
  }
}
