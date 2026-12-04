import { Music2, Pause } from 'lucide-react';
import type { RecipientId } from '../types';
import type { HolidayInfo } from '../lib/holiday';
import { getRecipient } from '../data/recipients';
import { music } from '../lib/music/engine';
import { useMusic } from '../lib/music/useMusic';
import { launchFireworks } from '../lib/fireworks';
import Garland from './Garland';
import HangingYear from './HangingYear';
import Countdown from './Countdown';
import ChristmasTree from './ChristmasTree';

interface Props {
  info: HolidayInfo;
  onQuick: (id: RecipientId) => void;
  onAll: () => void;
  onNewYear: () => void;
}

const QUICK: RecipientId[] = ['mom', 'dad', 'girlfriend', 'beloved_f'];

export default function Hero({ info, onQuick, onAll, onNewYear }: Props) {
  const m = useMusic();

  return (
    <header className="relative overflow-hidden">
      <Garland />

      <div className="relative z-10 mx-auto grid min-h-[100svh] max-w-6xl items-center gap-10 px-4 pb-40 pt-20 sm:pt-24 lg:grid-cols-[1.12fr_.88fr] lg:gap-4">
        {/* Text column */}
        <div className="text-center lg:text-left">
          <HangingYear year={info.greetingYear} className="mb-7 lg:hidden" />

          <div className="pop-in inline-flex items-center gap-2 rounded-full border border-amber-200/25 bg-amber-200/10 px-4 py-1.5 text-sm font-bold text-amber-100">
            <span className="text-lg">{info.zodiac.emoji}</span>
            {info.greetingYear} — год {info.zodiac.text}
          </div>

          <h1 className="pop-in title-glow mt-5 font-display text-[46px] leading-[1.04] sm:text-7xl lg:text-[86px]">
            {info.isNewYearPeriod ? (
              <>
                <span className="text-gold inline-block">С Новым</span>
                <br />
                <span>{info.greetingYear} годом!</span>
              </>
            ) : (
              <>
                <span className="text-gold inline-block">С наступающим</span>
                <br />
                <span>Новым годом!</span>
              </>
            )}
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-sky-100/85 lg:mx-0">
            Напишите тёплое поздравление и отправьте его близким — с музыкой, снегопадом и праздничным салютом ✨
          </p>

          <div className="mx-auto mt-7 max-w-xl lg:mx-0">
            {info.isNewYearPeriod ? (
              <div className="glass rounded-2xl p-5 text-xl font-extrabold">
                🎉 Новый год наступил! Самое время поздравить близких
              </div>
            ) : (
              <>
                <div className="mb-3 text-xs font-extrabold uppercase tracking-[0.28em] text-sky-200/70">
                  До Нового года осталось
                </div>
                <Countdown target={info.target} onFinish={onNewYear} />
              </>
            )}
          </div>

          <div className="mt-8">
            <div className="mb-3 text-sm font-bold text-sky-100/70">💌 Отправить поздравление:</div>
            <div className="flex flex-wrap justify-center gap-2.5 lg:justify-start">
              {QUICK.map((id) => {
                const r = getRecipient(id);
                return (
                  <button
                    key={id}
                    onClick={() => onQuick(id)}
                    className="group flex items-center gap-2 rounded-full bg-white/10 py-1.5 pl-1.5 pr-4 font-extrabold ring-1 ring-white/15 transition hover:-translate-y-0.5 hover:bg-white/20"
                  >
                    <span
                      className="grid size-9 place-items-center rounded-full text-lg transition group-hover:scale-110"
                      style={{ background: r.gradient }}
                    >
                      {r.emoji}
                    </span>
                    {r.label}
                  </button>
                );
              })}
              <button
                onClick={onAll}
                className="rounded-full px-4 py-2 font-extrabold text-amber-200 ring-1 ring-amber-200/40 transition hover:bg-amber-200/10"
                aria-label="Все получатели"
              >
                Ещё ↓
              </button>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3 lg:justify-start">
            <button
              onClick={() => music.toggle()}
              className="btn-gold inline-flex items-center gap-2 rounded-full px-6 py-3 font-extrabold transition hover:scale-[1.03]"
            >
              {m.playing ? <Pause className="size-5" fill="currentColor" /> : <Music2 className="size-5" />}
              {m.playing ? 'Пауза' : 'Включить музыку'}
            </button>
            <button
              onClick={() => launchFireworks(9)}
              className="glass inline-flex items-center gap-2 rounded-full px-6 py-3 font-extrabold transition hover:scale-[1.03] hover:bg-white/15"
            >
              🎆 Запустить салют
            </button>
          </div>
        </div>

        {/* Visual column */}
        <div className="relative flex flex-col items-center">
          <div
            aria-hidden
            className="absolute left-1/2 top-[38%] size-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full sm:size-[380px]"
            style={{
              background: 'radial-gradient(circle, rgba(255,245,200,.22) 0%, rgba(147,197,253,.12) 40%, transparent 70%)',
            }}
          />
          <HangingYear year={info.greetingYear} className="mb-2 hidden lg:flex" />
          <ChristmasTree className="relative w-[270px] drop-shadow-[0_25px_45px_rgba(0,0,0,.5)] sm:w-[330px] lg:w-[390px]" />
        </div>
      </div>

      {/* snowdrifts */}
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 w-full sm:h-36"
        viewBox="0 0 1440 200"
        preserveAspectRatio="none"
      >
        <path
          d="M0 120 C160 70 300 140 470 105 C640 70 780 130 960 98 C1140 66 1290 120 1440 90 V200 H0Z"
          fill="rgba(219,234,254,.08)"
        />
        <path
          d="M0 150 C200 110 380 170 600 140 C820 110 1000 165 1200 138 C1320 122 1390 132 1440 128 V200 H0Z"
          fill="rgba(239,246,255,.12)"
        />
        <path d="M0 178 C240 160 480 190 720 175 C960 160 1200 188 1440 172 V200 H0Z" fill="rgba(255,255,255,.16)" />
      </svg>
    </header>
  );
}
