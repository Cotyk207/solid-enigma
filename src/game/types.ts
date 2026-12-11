/**
 * Типы игрового движка: сцены, условия, эффекты, состояние.
 * Вся история описана данными — движок только исполняет её.
 */

export type StatKey = 'influence' | 'honor' | 'fear' | 'salt';

export type Stats = Record<StatKey, number>;

export type CharId =
  | 'yvet'
  | 'randal'
  | 'oryn'
  | 'maera'
  | 'tess'
  | 'cassian'
  | 'pell'
  | 'hale'
  | 'ill'
  | 'garth'
  | 'vail'
  | 'kayl'
  | 'brice'
  | 'jeyne'
  | 'voice';

export type HouseId = 'venn' | 'holt' | 'mor' | 'asker' | 'fell' | 'none';

/** Условие показа или доступности выбора. */
export interface Cond {
  flag?: string;
  notFlag?: string;
  stat?: StatKey;
  gte?: number;
  lte?: number;
  secret?: string;
  notSecret?: string;
  all?: Cond[];
  any?: Cond[];
  none?: Cond[];
}

/** Единица изменения мира. */
export interface Effect {
  /** Установить флаги (значение true). */
  flag?: string | string[];
  /** Снять флаги. */
  unflag?: string | string[];
  /** Прибавка/убавка характеристик. */
  add?: Partial<Stats>;
  /** Открыть статьи кодекса. */
  codex?: string | string[];
  /** Записать тайну в дневник (влияет на концовки и реплики). */
  secret?: string | string[];
  /** Строка в летопись решений. */
  note?: string;
  /** Смена текущей локации/времени в шапке сцены. */
  place?: string;
  time?: string;
}

export type ArtKey =
  | 'marsh'
  | 'weirwood'
  | 'hall'
  | 'works'
  | 'night'
  | 'sea'
  | 'road'
  | 'city'
  | 'throne'
  | 'quarter'
  | 'cell'
  | 'pyre'
  | 'dawn'
  | 'void';

export type Line =
  | { t: 'p'; text: string }
  | { t: 'say'; who: CharId; text: string; mood?: string }
  | { t: 'think'; text: string }
  | {
      t: 'letter';
      title: string;
      body: string[];
      sign?: string;
      seal?: HouseId;
    }
  | { t: 'card'; title: string; text?: string }
  | { t: 'beat'; text: string };

export interface Choice {
  id: string;
  text: string;
  sub?: string;
  /** Условие доступности. Если не выполнено — выбор показан закрытым (если задан lockedHint). */
  requires?: Cond;
  lockedHint?: string;
  /** Скрытый выбор: показывается только при выполнении conditions, без замка. */
  hidden?: Cond;
  effects?: Effect | Effect[];
  next?: string;
  /** Пропустить сцену и перейти к следующей (для сцен без choices). */
  tone?: 'warm' | 'cold' | 'cruel' | 'wise' | 'quiet';
}

export interface DuelRound {
  tell: string;
  /** Правильное действие против этой стойки. */
  answer: 'parry' | 'dodge' | 'strike' | 'yield';
  punish: string;
  reward: string;
}

export interface DuelSpec {
  opponent: CharId;
  opponentName: string;
  intro: string;
  rounds: DuelRound[];
  /** Сцена при победе (полное здоровье или ≥ половины). */
  winNext: string;
  /** Сцена при поражении. */
  loseNext: string;
  /** Сцена при «ничьей» (частичный успех). */
  drawNext?: string;
}

export interface CouncilSeat {
  id: string;
  name: string;
  house: HouseId;
  /** Что движет этим человеком — видно, если раскрыт секрет. */
  lever: 'gold' | 'faith' | 'fear';
  secret: string;
  lean: string;
  /** Уточнение, если тайна раскрыта. */
  secretText?: string;
}

export interface CouncilSpec {
  title: string;
  intro: string;
  seats: CouncilSeat[];
  /** Аргументы игрока. */
  arguments: {
    id: string;
    text: string;
    lever: 'gold' | 'faith' | 'fear';
    requires?: Cond;
  }[];
  winNext: string;
  loseNext: string;
}

export interface Scene {
  id: string;
  act: 0 | 1 | 2 | 3 | 4;
  title: string;
  place: string;
  time?: string;
  art: ArtKey;
  /** Эффекты, применяемые при первом входе в сцену. */
  enter?: Effect | Effect[];
  /** Текст сцены; функция — если реплики зависят от состояния. */
  lines: Line[] | ((s: GameState) => Line[]);
  choices?: Choice[] | ((s: GameState) => Choice[]);
  /** Автоматический переход (тап по экрану) при отсутствии choices. */
  next?: string | ((s: GameState) => string);
  duel?: DuelSpec;
  council?: CouncilSpec;
  /** Финальная сцена: определяет концовку. */
  ending?: string;
  /** Скрытая сцена (для статистики развилок). */
  branch?: string;
}

export interface Ending {
  id: string;
  title: string;
  subtitle: string;
  art: ArtKey;
  lines: Line[];
  /** Намёк для списка непройденных развилок. */
  hint: string;
  grim?: boolean;
}

export interface SaveSlot {
  id: string;
  name: string;
  savedAt: number;
  sceneId: string;
  sceneTitle: string;
  act: number;
  stats: Stats;
}

export interface GameState {
  version: number;
  scene: string;
  visited: string[];
  stats: Stats;
  flags: Record<string, boolean>;
  secrets: string[];
  codex: string[];
  log: { at: number; text: string }[];
  place: string;
  time: string;
  /** id выбранных выборов, чтобы не показывать повторно скрытые варианты. */
  picked: string[];
  /** Летопись текущей партии: заголовки пройденных сцен. */
  trail: string[];
  startedAt: number;
  finishedEnding?: string;
}
