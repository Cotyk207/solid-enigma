import { Check } from 'lucide-react';
import type { RecipientId } from '../types';
import { RECIPIENTS } from '../data/recipients';
import { cn } from '../utils/cn';

export default function RecipientGrid({
  selected,
  onSelect,
}: {
  selected: RecipientId;
  onSelect: (id: RecipientId) => void;
}) {
  return (
    <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
      {RECIPIENTS.map((r) => {
        const active = r.id === selected;
        return (
          <button
            key={r.id}
            onClick={() => onSelect(r.id)}
            aria-pressed={active}
            className={cn(
              'group relative flex flex-col items-center gap-2 rounded-2xl px-2 py-4 transition duration-300 hover:-translate-y-1',
              active
                ? 'bg-white/15 shadow-[0_0_35px_-6px_rgba(252,211,77,.55)] ring-2 ring-amber-300'
                : 'glass hover:bg-white/12',
            )}
          >
            <span
              className="grid size-14 place-items-center rounded-full text-3xl shadow-lg transition duration-300 group-hover:scale-110 sm:size-16"
              style={{ background: r.gradient }}
            >
              {r.emoji}
            </span>
            <span className="text-center text-[14px] font-extrabold leading-tight sm:text-[15px]">{r.label}</span>
            {active && (
              <span className="absolute right-2 top-2 grid size-5 place-items-center rounded-full bg-amber-300 text-slate-900">
                <Check className="size-3.5" strokeWidth={3} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
