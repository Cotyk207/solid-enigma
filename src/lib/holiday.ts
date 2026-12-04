export interface Zodiac {
  emoji: string;
  /** Genitive form, e.g. «Красной Огненной Лошади» */
  text: string;
}

export interface HolidayInfo {
  /** The year we are greeting (upcoming or just started) */
  greetingYear: number;
  /** 1–14 January: the New Year has already come */
  isNewYearPeriod: boolean;
  /** Next midnight of 1 January */
  target: Date;
  zodiac: Zodiac;
}

const COLORS = [
  ['Зелёного', 'Зелёной'],
  ['Красного', 'Красной'],
  ['Жёлтого', 'Жёлтой'],
  ['Белого', 'Белой'],
  ['Чёрного', 'Чёрной'],
] as const;

const ELEMENTS = [
  ['Деревянного', 'Деревянной'],
  ['Огненного', 'Огненной'],
  ['Земляного', 'Земляной'],
  ['Металлического', 'Металлической'],
  ['Водяного', 'Водяной'],
] as const;

// [genitive name, 0 = masculine / 1 = feminine, emoji]
const ANIMALS: [string, 0 | 1, string][] = [
  ['Крысы', 1, '🐀'],
  ['Быка', 0, '🐂'],
  ['Тигра', 0, '🐅'],
  ['Кролика', 0, '🐇'],
  ['Дракона', 0, '🐉'],
  ['Змеи', 1, '🐍'],
  ['Лошади', 1, '🐎'],
  ['Козы', 1, '🐐'],
  ['Обезьяны', 1, '🐒'],
  ['Петуха', 0, '🐓'],
  ['Собаки', 1, '🐕'],
  ['Свиньи', 1, '🐖'],
];

const mod = (a: number, n: number) => ((a % n) + n) % n;

export function getZodiac(year: number): Zodiac {
  const [name, gender, emoji] = ANIMALS[mod(year - 4, 12)];
  const el = Math.floor(mod(year - 4, 10) / 2);
  return { emoji, text: `${COLORS[el][gender]} ${ELEMENTS[el][gender]} ${name}` };
}

export function getHolidayInfo(now: Date = new Date()): HolidayInfo {
  const y = now.getFullYear();
  const isNewYearPeriod = now.getMonth() === 0 && now.getDate() <= 14;
  const greetingYear = isNewYearPeriod ? y : y + 1;
  return {
    greetingYear,
    isNewYearPeriod,
    target: new Date(y + 1, 0, 1, 0, 0, 0, 0),
    zodiac: getZodiac(greetingYear),
  };
}

export function getRemaining(target: Date, now: number = Date.now()) {
  const total = Math.max(0, target.getTime() - now);
  const s = Math.floor(total / 1000);
  return {
    total,
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  };
}

export function plural(n: number, forms: [string, string, string]): string {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return forms[2];
  if (b > 1 && b < 5) return forms[1];
  if (b === 1) return forms[0];
  return forms[2];
}

export const fillYear = (s: string, year: number) => s.replace(/\{year\}/g, String(year));
