import { useEffect, useRef, useState } from 'react';
import { getRemaining, plural } from '../lib/holiday';

export default function Countdown({ target, onFinish }: { target: Date; onFinish?: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  const finishRef = useRef(onFinish);
  const done = useRef(false);
  finishRef.current = onFinish;

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const r = getRemaining(target, now);

  useEffect(() => {
    if (r.total <= 0 && !done.current) {
      done.current = true;
      finishRef.current?.();
    }
  }, [r.total]);

  const items = [
    { v: r.days, l: plural(r.days, ['день', 'дня', 'дней']) },
    { v: r.hours, l: plural(r.hours, ['час', 'часа', 'часов']) },
    { v: r.minutes, l: plural(r.minutes, ['минута', 'минуты', 'минут']) },
    { v: r.seconds, l: plural(r.seconds, ['секунда', 'секунды', 'секунд']) },
  ];

  return (
    <div className="grid grid-cols-4 gap-2 sm:gap-3">
      {items.map((it, i) => (
        <div key={i} className="glass overflow-hidden rounded-2xl px-1 py-3 text-center sm:px-3 sm:py-4">
          <div className="text-[28px] font-black leading-none tabular-nums sm:text-5xl">
            <span key={it.v} className="tick inline-block">
              {String(it.v).padStart(2, '0')}
            </span>
          </div>
          <div className="mt-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-200/80 sm:text-xs">{it.l}</div>
        </div>
      ))}
    </div>
  );
}
