import { useEffect, useState } from 'react';
import { Pause, Play, SkipForward, Volume2, VolumeX, X } from 'lucide-react';
import { music } from '../lib/music/engine';
import { useMusic } from '../lib/music/useMusic';
import { SONGS } from '../lib/music/songs';
import { cn } from '../utils/cn';

export function EqBars({ active, className }: { active: boolean; className?: string }) {
  return (
    <span className={cn('flex h-4 items-end gap-[3px]', className)} aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className={cn('eq-bar h-full w-[3px] rounded-full bg-amber-300', !active && 'paused')}
          style={{ animationDelay: `${i * 0.15}s` }}
        />
      ))}
    </span>
  );
}

export default function MusicPlayer({ showHint = true }: { showHint?: boolean }) {
  const s = useMusic();
  const song = SONGS[s.songIndex];
  const [open, setOpen] = useState(false);
  const [hint, setHint] = useState(false);

  useEffect(() => {
    if (!showHint) {
      setHint(false);
      return;
    }
    const show = window.setTimeout(() => setHint(true), 2500);
    const hide = window.setTimeout(() => setHint(false), 16000);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, [showHint]);

  useEffect(() => {
    if (s.everPlayed) setHint(false);
  }, [s.everPlayed]);

  if (!s.supported) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2 sm:bottom-6 sm:right-6">
      {open && (
        <div className="glass-strong pop-in w-[300px] max-w-[calc(100vw-2rem)] rounded-3xl p-4 shadow-2xl">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-extrabold text-amber-200">🎶 Новогодний плейлист</span>
            <button
              onClick={() => setOpen(false)}
              className="grid size-7 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
              aria-label="Закрыть плейлист"
            >
              <X className="size-4" />
            </button>
          </div>
          <ul className="space-y-1">
            {SONGS.map((x, i) => (
              <li key={x.id}>
                <button
                  onClick={() => music.select(i)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-white/10',
                    i === s.songIndex && 'bg-white/10',
                  )}
                >
                  <span className="text-xl">{x.emoji}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold">{x.title}</span>
                    <span className="block truncate text-xs text-white/55">{x.subtitle}</span>
                  </span>
                  {i === s.songIndex && s.playing && <EqBars active />}
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex items-center gap-3 border-t border-white/10 pt-3">
            <button
              onClick={() => music.setVolume(s.volume > 0 ? 0 : 0.7)}
              className="text-white/80 hover:text-white"
              aria-label={s.volume > 0 ? 'Выключить звук' : 'Включить звук'}
            >
              {s.volume > 0 ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={s.volume}
              onChange={(e) => music.setVolume(Number(e.target.value))}
              className="vol w-full"
              aria-label="Громкость"
            />
          </div>
          <p className="mt-3 text-[11px] leading-snug text-white/45">
            Мелодии исполняет встроенный синтезатор прямо в браузере 🎹
          </p>
        </div>
      )}

      {hint && !s.playing && !open && (
        <button
          onClick={() => {
            music.toggle();
            setHint(false);
          }}
          className="bubble pop-in mr-1 rounded-2xl bg-amber-300 px-4 py-2 text-sm font-extrabold text-slate-900 shadow-xl"
        >
          🎵 Включи новогоднюю музыку!
        </button>
      )}

      <div className="glass-strong flex items-center gap-1 rounded-full p-1.5 pr-2 shadow-2xl">
        <button
          onClick={() => music.toggle()}
          className={cn('btn-gold relative grid size-11 place-items-center rounded-full', !s.playing && 'pulse-ring')}
          aria-label={s.playing ? 'Поставить на паузу' : 'Включить музыку'}
        >
          {s.playing ? <Pause className="size-5" fill="currentColor" /> : <Play className="ml-0.5 size-5" fill="currentColor" />}
        </button>
        <button
          onClick={() => setOpen((o) => !o)}
          className="flex max-w-[150px] items-center gap-2 rounded-full px-2 py-1 text-left hover:bg-white/5 sm:max-w-[210px]"
          aria-label="Открыть плейлист"
        >
          <EqBars active={s.playing} />
          <span className="hidden min-w-0 sm:block">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-white/50">
              {s.playing ? 'Сейчас играет' : 'Музыка'}
            </span>
            <span className="block truncate text-[13px] font-bold">
              {song.emoji} {song.title}
            </span>
          </span>
        </button>
        <button
          onClick={() => music.next()}
          className="grid size-9 place-items-center rounded-full hover:bg-white/10"
          aria-label="Следующая мелодия"
        >
          <SkipForward className="size-4" />
        </button>
      </div>
    </div>
  );
}
