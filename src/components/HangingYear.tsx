import { cn } from '../utils/cn';

const BALLS = [
  'radial-gradient(circle at 32% 28%, #fff1f1 0%, #ff6b6b 18%, #d62828 55%, #6a0d0d 100%)',
  'radial-gradient(circle at 32% 28%, #fffbe6 0%, #ffd166 20%, #e09f00 55%, #7a4a00 100%)',
  'radial-gradient(circle at 32% 28%, #effff4 0%, #6ee7a0 20%, #15a34a 55%, #0b3d1f 100%)',
  'radial-gradient(circle at 32% 28%, #eef6ff 0%, #74b3ff 20%, #2563eb 55%, #10275e 100%)',
];
const LENGTHS = [34, 58, 22, 46];

export default function HangingYear({ year, className }: { year: number; className?: string }) {
  const digits = String(year).split('');
  return (
    <div className={cn('flex items-start justify-center gap-2.5 sm:gap-4', className)} aria-label={`${year} год`} role="img">
      {digits.map((d, i) => (
        <div
          key={i}
          className="swing flex flex-col items-center"
          style={{ animationDelay: `${-i * 0.7}s`, animationDuration: `${3 + (i % 2) * 0.6}s` }}
        >
          <div className="w-px bg-linear-to-b from-amber-100/0 via-amber-100/60 to-amber-200" style={{ height: LENGTHS[i % 4] }} />
          <div className="h-2.5 w-4 rounded-t-sm bg-linear-to-b from-amber-100 to-amber-600 shadow" />
          <div
            className="relative grid size-16 place-items-center rounded-full shadow-[0_14px_30px_-8px_rgba(0,0,0,.65)] sm:size-20 lg:size-[92px]"
            style={{ background: BALLS[i % 4] }}
          >
            <span className="absolute left-[18%] top-[13%] h-[22%] w-[30%] -rotate-[30deg] rounded-full bg-white/50 blur-[2px]" />
            <span className="absolute inset-x-0 top-1/2 h-[14%] -translate-y-1/2 bg-white/10" />
            <span className="relative font-display text-4xl text-white drop-shadow-[0_2px_4px_rgba(0,0,0,.55)] sm:text-5xl lg:text-[56px]">
              {d}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
