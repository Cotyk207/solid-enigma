import type { GameState, Line, Scene } from '../types';

/**
 * ФИНАЛ. Печать, Совет, и распределение концовок по накопленным решениям.
 * Ни одна концовка не определяется одним финальным вопросом.
 */

const has = (s: GameState, f: string) => !!s.flags[f];

/**
 * Выбор концовки по сумме решений.
 * Порядок важен: первое совпадение побеждает, поэтому самые «узкие» финалы
 * (измена, огонь, чужое имя) стоят выше «широких» (трон, правда).
 */
export function resolveEnding(s: GameState): string {
  const { honor, fear, influence, salt } = s.stats;
  const has_ = (f: string) => !!s.flags[f];

  // 1. Волк у плотины: чужие люди вошли в долину и остались. Это сильнее любого обряда.
  if (has_('boughtVail') && honor <= 6 && !has_('namedTruth')) return 'wolf_takes_all';
  if (has_('resistedVail') && honor <= 4 && influence <= 6) return 'wolf_takes_all';

  // 2. Камень у ворот: обряд исполнен до конца.
  if (has_('namedOther')) return 'sacrificial_stone';

  // 3. Соляной трон по собственной воле: печать взята, влияние есть — архив не решает.
  if (has_('finalTake') && influence >= 8) return 'salt_throne';

  // 4. Красный рассвет: долину отдали огню вместо того, чтобы собрать её.
  if ((has_('orynBurned') || has_('consideredRitual')) && influence < 7) return 'red_dawn';
  if (has_('fireOnLeash') && fear >= 9 && influence < 8) return 'red_dawn';

  // 5. Пустые ворота: стена выстояла, город — нет.
  if (salt <= 1) return 'empty_gate';
  if (has_('seizedStores') && fear >= 8 && honor <= 5) return 'empty_gate';

  // 6. Чужими руками: всё вышло «правильно», но рукой водил архив.
  if (has_('orynKept') && has_('keptForgery') && !has_('finalTake')) return 'puppets_winter';
  if (has_('keptForgery') && influence >= 9 && honor <= 5) return 'puppets_winter';
  if (has_('finalHale') && has_('orynKept') && influence < 9) return 'puppets_winter';

  // 7. Непереписанная книга: правда вслух — и долина, которая её услышала.
  if (has_('namedTruth') && (honor >= 5 || influence >= 7)) return 'unbroken';
  if (has_('namedDorn') && honor >= 6) return 'unbroken';
  if (has_('finalPeople') && honor >= 6) return 'unbroken';

  // 8. Соляной трон: вы взяли долину и удержали её.
  if (has_('finalTake') && influence >= 4 && salt >= 1) return 'salt_throne';
  if (has_('councilWon') && influence >= 5 && honor >= 4) return 'salt_throne';
  if (influence >= 8 && salt >= 2) return 'salt_throne';

  // 9. Фолбэки: без «правильного» финального слова долина выбирает по тому, кем вы были.
  if (honor >= 9 && fear <= 5) return 'unbroken';
  if (influence >= 7 && salt >= 3 && honor >= 4) return 'salt_throne';
  if (salt <= 3) return 'empty_gate';
  if (fear >= 8) return 'sacrificial_stone';
  if (honor <= 3) return 'wolf_takes_all';
  return 'puppets_winter';
}

function closingLines(s: GameState): Line[] {
  const lines: Line[] = [];
  if (has(s, 'kidsInHouse')) {
    lines.push({ t: 'p', text: 'Тесс и Илл стоят в дверях зала. Илл держит кусок воска с оттиском, Тесс — ничего. У неё есть только имя.' });
  } else if (has(s, 'kidsGone')) {
    lines.push({ t: 'p', text: 'У стены на площади стоит девочка, которая когда-то приходила к вам ночью. Она смотрит на вас и не отводит глаз. Ей больше нечего терять.' });
  }
  if (has(s, 'killedCassian')) {
    lines.push({ t: 'p', text: 'Ключника Фелла больше нет, и склады стоят без замков. Иногда это лучше, чем с замками.' });
  } else if (has(s, 'cassianExposed')) {
    lines.push({ t: 'p', text: 'Кассиан Фелл стоит у стены, и в его новых сапогах снега по колено. Он больше не ключник. Он просто человек, которому нечем платить.' });
  }
  if (has(s, 'orynExecuted')) {
    lines.push({ t: 'p', text: 'Книга Долины лежит в архиве, раскрытая на середине. Никто не решается переписать последнюю страницу — и никто не решается оставить как есть.' });
  } else if (has(s, 'orynExiled')) {
    lines.push({ t: 'p', text: 'Где-то на южном тракте идёт старик с одной книгой. Он никуда не спешит: у него теперь нет дат.' });
  }
  if (has(s, 'maeraAllied') || has(s, 'fireOnLeash')) {
    lines.push({ t: 'p', text: 'Красная жрица разожгла костёр у стены и села рядом. Огонь маленький. Этой зимой он согревает только её.' });
  }
  return lines;
}

export const SCENES: Scene[] = [
  {
    id: 'finale',
    act: 4,
    title: 'Печать',
    place: 'Зал Совета, утро',
    time: 'Зима, первый день после',
    art: 'hall',
    enter: [
      { flag: '__act', place: 'Зал Совета', time: 'Зима, первый день после' },
      { note: 'Финал: Совет решает, чья печать.' },
    ],
    lines: (s): Line[] => {
      const lines: Line[] = [
        { t: 'p', text: 'Утром снег кончился. В долине говорят: «снег кончается, когда кто-то наконец сказал правду». Говорят так все, даже те, кто не верит.' },
        { t: 'p', text: 'На столе Совета лежит печать — воск, оттиск, аккуратность. Её держали в архиве с осени, завёрнутой в тряпку, и теперь её выложили на середину стола.' },
        { t: 'say', who: 'hale', text: 'Совет Пяти. Третье заседание. Печать Долины без хозяина. Кто возьмёт — тот и будет отвечать весной.' },
        { t: 'p', text: 'Рандал сидит очень прямо. Он не улыбается. Он смотрит на воск, как смотрят на дверь, за которой шум.' },
        { t: 'say', who: 'randal', text: 'Я скажу первым, чтобы никто не сказал за меня. Я не справлюсь. Я знал это с самого начала и надеялся, что не придётся признавать.' },
        { t: 'p', text: 'Он разжимает левую руку. Впервые за всё время. На ладони — след от печати: он держал её слишком долго и слишком крепко.' },
        { t: 'say', who: 'randal', text: 'Возьми, Ивет. Ты единственная, кто считала не свою выгоду, а меру.' },
      ];
      lines.push(...closingLines(s));
      lines.push({ t: 'say', who: 'hale', text: 'Решайте, госпожа. Совет ждёт.' });
      return lines;
    },
    choices: [
      {
        id: 'f_take',
        text: 'Взять печать. Соляной трон.',
        sub: 'Долина под вашей рукой. Отвечать — вам.',
        tone: 'cold',
        effects: [{ flag: 'finalTake', note: 'Вы взяли печать Долины.' }, { add: { influence: 1 } }],
        next: 'ending',
      },
      {
        id: 'f_give_hale',
        text: 'Отдать печать Сигрид Хольт',
        sub: 'Страж, которая служила долине, а не лордам. Логично.',
        tone: 'wise',
        effects: [{ flag: 'finalHale', note: 'Печать у Сигрид Хольт.' }, { add: { honor: 2 } }],
        next: 'ending',
      },
      {
        id: 'f_give_people',
        text: 'Отдать печать площади — пусть Совет выбирает каждый год',
        sub: 'Печати нет. Есть люди, которые её ставят.',
        tone: 'warm',
        requires: { any: [{ flag: 'councilPeople' }, { flag: 'namedTruth' }, { stat: 'honor', gte: 9 }] },
        lockedHint: 'Площадь должна была уже стоять в этом зале — или услышать правду.',
        effects: [{ flag: 'finalPeople', note: 'Печать отдана площади.' }, { add: { influence: 1, honor: 1 } }],
        next: 'ending',
      },
      {
        id: 'f_burn',
        text: 'Сжечь печать. Долине не нужен воск.',
        sub: 'Радикально. И, возможно, единственно честно.',
        tone: 'cruel',
        effects: [{ flag: 'finalBurn', note: 'Печать Долины сожжена.' }, { add: { fear: 2, honor: -1 } }],
        next: 'ending',
      },
    ],
  },
  {
    id: 'ending',
    act: 4,
    title: 'Развязка',
    place: 'Долина Гальт',
    time: 'Весна',
    art: 'dawn',
    lines: [
      { t: 'p', text: 'Весна пришла поздно, но пришла — с водой, с рыбой, с людьми, которые вернулись не все.' },
      { t: 'p', text: 'В долине Гальт больше не говорят «долг». Говорят «мера». Это не то же самое слово, и старики объясняют разницу каждому, кто спросит.' },
    ],
    ending: 'auto',
  },
];
