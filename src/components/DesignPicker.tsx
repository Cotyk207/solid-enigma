import type { ThemeId } from '../types';
import { BASE_STICKERS, THEMES } from '../data/themes';
import { SONGS } from '../lib/music/songs';
import { music } from '../lib/music/engine';
import Snowflake from './Snowflake';
import { cn } from '../utils/cn';

interface Props {
  theme: ThemeId;
  onTheme: (t: ThemeId) => void;
  sticker: string;
  onSticker: (s: string) => void;
  song: number;
  onSong: (i: number) => void;
  zodiacEmoji: string;
}

export default function DesignPicker({ theme, onTheme, sticker, onSticker, song, onSong, zodiacEmoji }: Props) {
  const stickers = BASE_STICKERS.includes(zodiacEmoji) ? BASE_STICKERS : [...BASE_STICKERS, zodiacEmoji];

  return (
    <div className="glass space-y-7 rounded-3xl p-5 sm:p-7">
      <div>
        <div className="mb-3 font-extrabold">🎨 Оформление открытки</div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {THEMES.map((t) => {
            const active = t.id === theme;
            return (
              <button
                key={t.id}
                onClick={() => onTheme(t.id)}
                aria-pressed={active}
                className={cn(
                  'rounded-2xl p-2 text-left transition',
                  active ? 'bg-white/10 ring-2 ring-amber-300' : 'ring-1 ring-white/10 hover:bg-white/5',
                )}
              >
                <span
                  className="relative flex h-16 items-center justify-center overflow-hidden rounded-xl font-display text-xl"
                  style={{ background: t.bg, color: t.text }}
                >
                  <Snowflake className="absolute -right-2 -top-2 size-10 opacity-30" style={{ color: t.deco }} />
                  <span className={t.titleClass}>Аа</span>
                </span>
                <span className="mt-1.5 block truncate px-0.5 text-[13px] font-bold">{t.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="mb-3 font-extrabold">🧸 Символ на открытке</div>
        <div className="flex flex-wrap gap-2">
          {stickers.map((s) => (
            <button
              key={s}
              onClick={() => onSticker(s)}
              aria-pressed={s === sticker}
              className={cn(
                'grid size-12 place-items-center rounded-xl text-2xl transition hover:scale-110',
                s === sticker ? 'bg-amber-300/20 ring-2 ring-amber-300' : 'bg-white/5 ring-1 ring-white/10 hover:bg-white/10',
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-1 font-extrabold">🎵 Мелодия для получателя</div>
        <p className="mb-3 text-sm text-sky-100/60">Заиграет, когда откроют открытку. Нажмите, чтобы послушать.</p>
        <div className="flex flex-wrap gap-2">
          {SONGS.map((s, i) => (
            <button
              key={s.id}
              onClick={() => {
                onSong(i);
                music.select(i);
              }}
              aria-pressed={song === i}
              className={cn(
                'inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition',
                song === i ? 'bg-amber-300 text-slate-900' : 'bg-white/8 ring-1 ring-white/10 hover:bg-white/15',
              )}
            >
              <span>{s.emoji}</span>
              {s.title}
            </button>
          ))}
          <button
            onClick={() => onSong(-1)}
            aria-pressed={song === -1}
            className={cn(
              'inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition',
              song === -1 ? 'bg-amber-300 text-slate-900' : 'bg-white/8 ring-1 ring-white/10 hover:bg-white/15',
            )}
          >
            🔇 Без музыки
          </button>
        </div>
      </div>
    </div>
  );
}
