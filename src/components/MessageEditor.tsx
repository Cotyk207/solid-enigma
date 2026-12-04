import type { RefObject } from 'react';
import { ChevronLeft, ChevronRight, PenLine, Shuffle } from 'lucide-react';
import type { Recipient } from '../data/recipients';
import { EMOJI_INSERTS } from '../data/themes';
import { fillYear } from '../lib/holiday';
import { cn } from '../utils/cn';

export const MAX_LEN = 1200;

interface Props {
  recipient: Recipient;
  year: number;
  toName: string;
  onToName: (v: string) => void;
  fromName: string;
  onFromName: (v: string) => void;
  message: string;
  onMessage: (v: string) => void;
  tplIndex: number;
  onTemplate: (i: number) => void;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
}

const inputCls =
  'w-full rounded-xl bg-slate-950/40 px-4 py-3 text-[16px] font-semibold text-white placeholder:text-white/35 outline-none ring-1 ring-white/15 transition focus:ring-2 focus:ring-amber-300';

export default function MessageEditor(p: Props) {
  const n = p.recipient.templates.length;
  const isTemplate = p.message === fillYear(p.recipient.templates[p.tplIndex] ?? '', p.year);

  const insert = (emoji: string) => {
    const ta = p.textareaRef.current;
    const start = ta?.selectionStart ?? p.message.length;
    const end = ta?.selectionEnd ?? p.message.length;
    const next = (p.message.slice(0, start) + emoji + p.message.slice(end)).slice(0, MAX_LEN);
    p.onMessage(next);
    requestAnimationFrame(() => {
      if (!ta) return;
      ta.focus();
      const pos = start + emoji.length;
      ta.setSelectionRange(pos, pos);
    });
  };

  const random = () => {
    if (n < 2) return;
    let i = p.tplIndex;
    while (i === p.tplIndex) i = Math.floor(Math.random() * n);
    p.onTemplate(i);
  };

  const own = () => {
    p.onMessage('');
    requestAnimationFrame(() => p.textareaRef.current?.focus());
  };

  const toolBtn =
    'inline-flex items-center gap-1.5 rounded-full bg-white/8 px-3 py-1.5 text-[13px] font-bold ring-1 ring-white/10 transition hover:bg-white/15';

  return (
    <div className="glass rounded-3xl p-5 sm:p-7">
      <div className="mb-5 flex items-center gap-3">
        <span
          className="grid size-12 shrink-0 place-items-center rounded-full text-2xl shadow-lg"
          style={{ background: p.recipient.gradient }}
        >
          {p.recipient.emoji}
        </span>
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.2em] text-sky-200/70">Поздравление</div>
          <div className="font-display text-2xl leading-tight">
            {p.recipient.id === 'other' ? 'Для особенного человека' : p.recipient.label}
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-bold text-sky-100/85">Обращение</span>
          <input
            className={inputCls}
            value={p.toName}
            maxLength={60}
            onChange={(e) => p.onToName(e.target.value)}
            placeholder={p.recipient.defaultName || 'Например: Дорогая Анна'}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-bold text-sky-100/85">Подпись (от кого)</span>
          <input
            className={inputCls}
            value={p.fromName}
            maxLength={60}
            onChange={(e) => p.onFromName(e.target.value)}
            placeholder="Например: Твоя дочка Маша"
          />
        </label>
      </div>

      <div className="mt-6">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-2 font-extrabold">
            Текст поздравления
            {!isTemplate && p.message.trim() && (
              <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[11px] font-extrabold text-emerald-300">
                ✏️ ваш текст
              </span>
            )}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex items-center rounded-full bg-white/8 ring-1 ring-white/10">
              <button
                onClick={() => p.onTemplate(p.tplIndex - 1)}
                className="grid size-8 place-items-center rounded-full hover:bg-white/15"
                aria-label="Предыдущий вариант"
              >
                <ChevronLeft className="size-4" />
              </button>
              <span className="px-1 text-[13px] font-bold tabular-nums">
                Вариант {p.tplIndex + 1}/{n}
              </span>
              <button
                onClick={() => p.onTemplate(p.tplIndex + 1)}
                className="grid size-8 place-items-center rounded-full hover:bg-white/15"
                aria-label="Следующий вариант"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
            <button onClick={random} className={toolBtn}>
              <Shuffle className="size-3.5" /> Случайный
            </button>
            <button onClick={own} className={cn(toolBtn, 'text-amber-200')}>
              <PenLine className="size-3.5" /> Свой текст
            </button>
          </div>
        </div>

        <textarea
          ref={p.textareaRef}
          value={p.message}
          maxLength={MAX_LEN}
          onChange={(e) => p.onMessage(e.target.value)}
          rows={10}
          placeholder="Напишите здесь своё поздравление от всего сердца… ✨"
          className="w-full resize-y rounded-2xl bg-slate-950/40 p-4 text-[16px] leading-relaxed text-white placeholder:text-white/35 outline-none ring-1 ring-white/15 transition focus:ring-2 focus:ring-amber-300 sm:text-[17px]"
        />

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-0.5">
            {EMOJI_INSERTS.map((e) => (
              <button
                key={e}
                onClick={() => insert(e)}
                className="grid size-9 place-items-center rounded-lg text-xl transition hover:scale-110 hover:bg-white/10"
                aria-label={`Вставить ${e}`}
              >
                {e}
              </button>
            ))}
          </div>
          <span className={cn('text-xs font-bold', p.message.length > MAX_LEN * 0.9 ? 'text-amber-300' : 'text-white/45')}>
            {p.message.length}/{MAX_LEN}
          </span>
        </div>
      </div>
    </div>
  );
}
