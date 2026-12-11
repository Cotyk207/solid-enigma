import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Effect, GameState, Line, Scene } from './types';
import { applyEffects, clearState, loadState, markEnding, saveState, saveToSlot } from './storage';
import { getScene } from './story/scenes';
import { resolveEnding } from './story/chapter4';

/**
 * Центральный хук партии. Хранит состояние в памяти и автосохраняет
 * на каждом переходе в localStorage — игра переживает убийство приложения.
 */

export type Screen = 'title' | 'game' | 'ending' | 'codex' | 'journal' | 'help';

export interface ToastItem {
  id: number;
  kind: 'stat' | 'secret' | 'note';
  text: string;
  /** Для kind === 'stat': какой показатель и насколько изменился. */
  stat?: 'influence' | 'honor' | 'fear' | 'salt';
  value?: number;
  /** Момент, после которого уведомление убирается. */
  expires: number;
}

export interface GameApi {
  state: GameState | null;
  scene: Scene | null;
  screen: Screen;
  toasts: ToastItem[];
  pendingEnding: string | null;
  start: (fresh: boolean) => void;
  resume: () => void;
  pick: (choiceId: string) => void;
  goTo: (nextId: string) => void;
  setFlag: (flag: string, value: boolean) => void;
  saveManual: (name: string) => void;
  advance: () => void;
  next: () => void;
  setScreen: (s: Screen) => void;
  restart: () => void;
  exitToTitle: () => void;
  dismissToast: (id: number) => void;
  loadFrom: (state: GameState) => void;
  deltas: Partial<Record<'influence' | 'honor' | 'fear' | 'salt', { value: number; seq: number }>>;
}

const MAX_TOASTS = 2;

export function useGame(): GameApi {
  const [state, setState] = useState<GameState | null>(null);
  const [screen, setScreen] = useState<Screen>('title');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [pendingEnding, setPendingEnding] = useState<string | null>(null);
  /** Последние изменения показателей — для всплывающих «+1» у шкал. */
  const [deltas, setDeltas] = useState<Partial<Record<'influence' | 'honor' | 'fear' | 'salt', { value: number; seq: number }>>>({});
  const toastId = useRef(1);
  const busy = useRef(false);

  const scene = useMemo(() => (state ? getScene(state.scene) ?? null : null), [state]);

  /** Показать всплывающие изменения. */
  const pushToasts = useCallback((items: Array<Omit<ToastItem, 'id' | 'expires'>>) => {
    if (!items.length) return;
    const expires = Date.now() + 3200;
    setToasts((prev) => {
      const withIds = items.map((t) => ({ ...t, id: toastId.current++, expires }));
      return [...prev, ...withIds].slice(-MAX_TOASTS);
    });
  }, []);

  // Единый таймер: убираем уведомления по истечении срока, без накопления таймеров.
  useEffect(() => {
    if (!toasts.length) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setToasts((prev) => (prev.some((t) => t.expires <= now) ? prev.filter((t) => t.expires > now) : prev));
    }, 250);
    return () => window.clearInterval(timer);
  }, [toasts.length]);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  /** Вход в сцену: применяем enter-эффекты один раз. */
  const enterScene = useCallback(
    (base: GameState, sceneId: string): GameState => {
      const next: GameState = JSON.parse(JSON.stringify(base));
      const target = getScene(sceneId);
      next.scene = sceneId;
      if (!target) return next;
      if (!next.visited.includes(sceneId)) {
        next.visited.push(sceneId);
        next.trail.push(target.title);
        if (next.trail.length > 40) next.trail.splice(0, next.trail.length - 40);
      }
      // Номер акта — для прогресса в шапке и подписи сохранений.
      next.flags.__act = target.act > 0;
      const actKey = `__act_${target.act}`;
      if (!next.flags[actKey]) next.flags[actKey] = true;
      const res = applyEffects(next, target.enter);
      const items: Array<Omit<ToastItem, 'id' | 'expires'>> = [];
      Object.entries(res.stats).forEach(([k, v]) => {
        if (!v) return;
        items.push({ kind: 'stat', stat: k as ToastItem['stat'], value: v, text: '' });
      });
      res.notes.forEach(() => items.push({ kind: 'secret', text: 'Новая запись в дневнике' }));
      pushToasts(items);
      setDeltas((prev) => {
        const nextD = { ...prev };
        items.forEach((it) => {
          if (it.kind === 'stat' && it.stat && it.value) {
            nextD[it.stat] = { value: it.value, seq: (prev[it.stat]?.seq ?? 0) + 1 };
          }
        });
        return nextD;
      });
      return next;
    },
    [pushToasts]
  );

  const commit = useCallback((next: GameState) => {
    setState(next);
    saveState(next);
  }, []);

  const start = useCallback(
    (fresh: boolean) => {
      if (!fresh) {
        const saved = loadState();
        if (saved) {
          setState(saved);
          setScreen(saved.finishedEnding ? 'ending' : 'game');
          return;
        }
      }
      const base = enterScene(
        {
          version: 3,
          scene: 'prologue',
          visited: [],
          stats: { influence: 2, honor: 4, fear: 1, salt: 4 },
          flags: {},
          secrets: [],
          codex: [],
          log: [],
          place: 'Заболоченный тракт',
          time: 'Осень, год 302 от Высадки',
          picked: [],
          trail: [],
          startedAt: Date.now(),
        },
        'prologue'
      );
      commit(base);
      setScreen('game');
    },
    [commit, enterScene]
  );

  const resume = useCallback(() => {
    const saved = loadState();
    if (saved) setState(saved);
    setScreen('title');
  }, []);

  const loadFrom = useCallback(
    (next: GameState) => {
      commit(next);
      setScreen('game');
    },
    [commit]
  );

  const goTo = useCallback(
    (nextId: string) => {
      if (!state) return;
      const target = getScene(nextId);
      if (!target) return;
      const next = enterScene(state, nextId);
      commit(next);
      if (target.id === 'ending') {
        // Концовка вычисляется по всему состоянию, а не по одному выбору.
        const endingId = resolveEnding(next);
        next.finishedEnding = endingId;
        setPendingEnding(endingId);
        markEnding(endingId);
        saveState(next);
        setScreen('ending');
      }
    },
    [commit, enterScene, state]
  );

  const pick = useCallback(
    (choiceId: string) => {
      if (!state || !scene || busy.current) return;
      const choices = typeof scene.choices === 'function' ? scene.choices(state) : scene.choices ?? [];
      const choice = choices.find((c) => c.id === choiceId);
      if (!choice) return;
      busy.current = true;
      const next: GameState = JSON.parse(JSON.stringify(state));
      next.picked.push(choice.id);
      const res = applyEffects(next, choice.effects);
      const items: Array<Omit<ToastItem, 'id' | 'expires'>> = [];
      Object.entries(res.stats).forEach(([k, v]) => {
        if (!v) return;
        items.push({ kind: 'stat', stat: k as ToastItem['stat'], value: v, text: '' });
      });
      res.notes.forEach(() => items.push({ kind: 'secret', text: 'Запись в дневник' }));
      pushToasts(items);
      setDeltas((prev) => {
        const nextD = { ...prev };
        items.forEach((it) => {
          if (it.kind === 'stat' && it.stat && it.value) {
            nextD[it.stat] = { value: it.value, seq: (prev[it.stat]?.seq ?? 0) + 1 };
          }
        });
        return nextD;
      });

      // Отметить, что Совет выигран (для условий и концовок)
      const target = choice.next ?? scene.next;
      const nextId = typeof target === 'function' ? target(state) : target;
      if (!nextId || nextId === 'ending') {
        if (nextId === 'ending') {
          const endingId = resolveEnding(next);
          next.finishedEnding = endingId;
          markEnding(endingId);
          setState(next);
          saveState(next);
          setPendingEnding(endingId);
          setScreen('ending');
        }
        busy.current = false;
        return;
      }
      const withEnter = enterScene(next, nextId);
      commit(withEnter);
      window.setTimeout(() => {
        busy.current = false;
      }, 260);
    },
    [commit, enterScene, pushToasts, scene, state]
  );

  /** Тап по экрану истории без вариантов — переход дальше. */
  const advance = useCallback(() => {
    if (!state || !scene) return;
    if (scene.choices && (typeof scene.choices === 'function' ? scene.choices(state).length : scene.choices.length)) return;
    const target = typeof scene.next === 'function' ? scene.next(state) : scene.next;
    if (!target) return;
    goTo(target);
  }, [goTo, scene, state]);

  const next = advance;

  const restart = useCallback(() => {
    clearState();
    setPendingEnding(null);
    start(true);
  }, [start]);

  const exitToTitle = useCallback(() => {
    setScreen('title');
  }, []);

  const setFlag = useCallback(
    (flag: string, value: boolean) => {
      setState((prev) => {
        if (!prev) return prev;
        const next: GameState = { ...prev, flags: { ...prev.flags } };
        if (value) next.flags[flag] = true;
        else delete next.flags[flag];
        saveState(next);
        return next;
      });
    },
    []
  );

  const saveManual = useCallback(
    (name: string) => {
      if (!state) return;
      saveToSlot(name, name, state, scene?.title ?? 'Сцена');
      pushToasts([{ kind: 'note', text: 'Сохранено' }]);
    },
    [pushToasts, scene?.title, state]
  );

  return {
    state,
    scene,
    screen,
    toasts,
    pendingEnding,
    start,
    resume,
    pick,
    goTo,
    setFlag,
    saveManual,
    advance,
    next,
    setScreen,
    restart,
    exitToTitle,
    dismissToast,
    loadFrom,
    deltas,
  };
}

export type { Effect, Line };
