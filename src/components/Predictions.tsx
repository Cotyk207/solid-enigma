import { useEffect, useRef, useState } from 'react';
import { PREDICTIONS } from '../data/predictions';
import { cn } from '../utils/cn';

export default function Predictions({ year, onAdd }: { year: number; onAdd: (text: string) => void }) {
  const [text, setText] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  const reveal = () => {
    if (shaking) return;
    setShaking(true);
    timer.current = window.setTimeout(() => {
      setText((prev) => {
        let next = prev;
        while (next === prev) next = PREDICTIONS[Math.floor(Math.random() * PREDICTIONS.length)];
        return next;
      });
      setShaking(false);
    }, 900);
  };

  return (
    <div className="glass relative overflow-hidden rounded-3xl px-5 py-10 text-center sm:px-10">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-10 size-72 -translate-x-1/2 rounded-full bg-violet-500/20 blur-3xl"
      />
      <div className="relative mx-auto flex w-fit flex-col items-center">
        <button
          onClick={reveal}
          className={cn(
            'crystal relative grid size-44 place-items-center overflow-hidden rounded-full transition hover:scale-[1.03] sm:size-52',
            shaking && 'shake',
          )}
          aria-label="Получить новогоднее предсказание"
        >
          <span className="relative font-display text-5xl text-white/90 drop-shadow-[0_0_14px_rgba(255,255,255,.7)]">
            {shaking ? '✨' : text ? '🔮' : '?'}
          </span>
          <span className="absolute left-[22%] top-[14%] h-[18%] w-[26%] -rotate-[25deg] rounded-full bg-white/60 blur-[3px]" />
        </button>
        <div className="-mt-3 h-6 w-32 rounded-[50%] bg-linear-to-b from-amber-300 to-amber-700 shadow-lg sm:w-36" />
        <div className="h-4 w-40 rounded-b-xl bg-linear-to-b from-amber-700 to-amber-900 sm:w-44" />
      </div>

      <div className="relative mx-auto mt-7 flex min-h-[90px] max-w-xl items-center justify-center">
        {text ? (
          <p key={text} className="pop-in font-hand text-[28px] font-bold leading-tight text-amber-100 sm:text-[32px]">
            {text}
          </p>
        ) : (
          <p className="text-sky-100/75">
            Нажмите на волшебный шар — и узнайте, что ждёт вас в {year} году. А понравившееся предсказание можно добавить в
            открытку!
          </p>
        )}
      </div>

      <div className="relative mt-5 flex flex-wrap justify-center gap-3">
        <button
          onClick={reveal}
          className="glass inline-flex items-center gap-2 rounded-full px-5 py-2.5 font-extrabold transition hover:bg-white/15"
        >
          🔮 {text ? 'Ещё предсказание' : 'Узнать будущее'}
        </button>
        {text && (
          <button
            onClick={() => onAdd(text)}
            className="btn-gold inline-flex items-center gap-2 rounded-full px-5 py-2.5 font-extrabold"
          >
            ➕ Добавить в поздравление
          </button>
        )}
      </div>
    </div>
  );
}
