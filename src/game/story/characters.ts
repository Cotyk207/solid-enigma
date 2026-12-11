import type { CharId, HouseId } from '../types';

export interface Character {
  id: CharId;
  name: string;
  title: string;
  epithet?: string;
  house: HouseId;
  /** Краткая роль в истории — для кодекса. */
  role: string;
}

/** Дома Долины Гальта. Цвета берутся из tokens, гербы рисуются процедурно. */
export const HOUSES: Record<
  HouseId,
  { name: string; motto: string; colors: [string, string]; sigil: 'marsh' | 'owl' | 'wave' | 'hammer' | 'sparrow' | 'none' }
> = {
  venn: { name: 'Венн', motto: 'Соль, а не кровь', colors: ['#2b4a42', '#c9cfa3'], sigil: 'marsh' },
  holt: { name: 'Хольт', motto: 'Мы держим корень', colors: ['#3a2b2b', '#b9a37a'], sigil: 'owl' },
  mor: { name: 'Мор', motto: 'Ниже воды не рождаются', colors: ['#1f2d3d', '#8fb9c9'], sigil: 'wave' },
  asker: { name: 'Аскер', motto: 'Куем тишину', colors: ['#3b3129', '#d08a4a'], sigil: 'hammer' },
  fell: { name: 'Фелл', motto: 'У дороги есть хозяин', colors: ['#2f2620', '#a34b4b'], sigil: 'sparrow' },
  none: { name: 'Без дома', motto: '', colors: ['#22201e', '#8b8578'], sigil: 'none' },
};

export const CHARACTERS: Record<CharId, Character> = {
  yvet: {
    id: 'yvet',
    name: 'Ивет Венн',
    title: 'Соляная вдова',
    epithet: 'та, что считает',
    house: 'venn',
    role: 'Героиня. Считает меры, слова и долги. Её муж сгорел в соляной яме — и она знает, что это было не несчастье.',
  },
  tess: {
    id: 'tess',
    name: 'Тесс',
    title: 'Дочь мёртвого',
    epithet: 'двенадцать лет',
    house: 'none',
    role: 'Девочка без дома, умеющая пролезать везде. Её отца казнили на площади — и она видела лицо палача.',
  },
  cassian: {
    id: 'cassian',
    name: 'Кассиан Фелл',
    title: 'Дорожный господин',
    epithet: 'человек с ключами',
    house: 'fell',
    role: 'Хранитель складов и пропускных печатей. Недавно купил очень хорошие сапоги.',
  },
  oryn: {
    id: 'oryn',
    name: 'Мейстер Орин',
    title: 'Старый архив',
    epithet: 'тот, кто переписывает',
    house: 'none',
    role: 'Хранитель книги Долины. Знает, что Долгая ночь уже случалась — и что она не была первой.',
  },
  hale: {
    id: 'hale',
    name: 'Сигрид Хольт',
    title: 'Серый Страж',
    epithet: 'с орлиным пером',
    house: 'holt',
    role: 'Начальница стражи, служившая трём лордам. Не верит ни в богов, ни в клятвы — только в долг.',
  },
  maera: {
    id: 'maera',
    name: 'Мэйра',
    title: 'Красная жрица',
    epithet: 'та, что видит в огне',
    house: 'none',
    role: 'Пришла из-за моря с двумя ученицами и одной правдой. Её бог молчит, когда она лжёт.',
  },
  randal: {
    id: 'randal',
    name: 'Рандал Венн',
    title: 'Лорд Соляного Плетня',
    epithet: 'свежий лорд',
    house: 'venn',
    role: 'Ваш деверь. Три месяца назад получил титул из столицы вместо печати Долины. Говорит мягко и всегда сжимает левую руку в кулак.',
  },
  pell: {
    id: 'pell',
    name: 'Пелл',
    title: 'Голос площади',
    epithet: 'торговец репой',
    house: 'none',
    role: 'Рыночный старейшина. Его слушают, потому что он никогда не врёт в мелочах.',
  },
  ill: {
    id: 'ill',
    name: 'Илл',
    title: 'Мальчик-перевёртыш',
    epithet: 'птаха',
    house: 'none',
    role: 'Сирота, которая знает все щели башни Хольтов. Иногда говорит чужим голосом.',
  },
  garth: {
    id: 'garth',
    name: 'Гарт Мор',
    title: 'Рыбак',
    epithet: 'Красная Тонна',
    house: 'mor',
    role: 'Сосед, с которым вы поровну делили лодку и обиды. Один из немногих, кто не боится зимы — он её уже видел.',
  },
  vail: {
    id: 'vail',
    name: 'Вейл',
    title: 'Рыцарь-железо',
    epithet: 'молчаливый',
    house: 'asker',
    role: 'Наёмный клинок, присланный столицей «охранять печати». Вслух считает только деньги.',
  },
  kayl: {
    id: 'kayl',
    name: 'Кейл Аскер',
    title: 'Кузнец',
    epithet: 'гвозди и клятвы',
    house: 'asker',
    role: 'Куёт всё, что просят, и часть того, что запрещено. Его младший сын ушёл за Стену.',
  },
  brice: {
    id: 'brice',
    name: 'Мейстер Брайс',
    title: 'Печать Долины',
    epithet: 'аккуратный',
    house: 'none',
    role: 'Человек, чья печать превращает слова в законы. Очень аккуратен с датами.',
  },
  jeyne: {
    id: 'jeyne',
    name: 'Джейн Венн',
    title: 'Племянница',
    epithet: 'шестнадцать лет',
    house: 'venn',
    role: 'Дочь вашего мужа от первого брака. Умна, зла и права чаще, чем хотелось бы.',
  },
  voice: {
    id: 'voice',
    name: 'Голос',
    title: 'Без имени',
    epithet: 'где-то рядом',
    house: 'none',
    role: 'Тот, кто помнит ваш голос с детства. Появляется, когда вы засыпаете стоя.',
  },
};

export function charName(id: CharId | string): string {
  const c = CHARACTERS[id as CharId];
  return c ? c.name : String(id);
}
