import { useEffect, useRef, useState } from 'react';
import { Pause, Music2, RotateCcw, X } from 'lucide-react';
import type { CardData } from '../types';
import { getHolidayInfo } from '../lib/holiday';
import { getRecipient } from '../data/recipients';
import { music } from '../lib/music/engine';
import { useMusic } from '../lib/music/useMusic';
import { SONGS } from '../lib/music/songs';
import { launchFireworks } from '../lib/fireworks';
import PostCard from '../components/PostCard';
import Garland from '../components/Garland';
import Snowfall from '../components/Snowfall';
import { cn } from '../utils/cn';

interface Props {
  data: CardData;
  onCreateOwn?: () => void;
  onClose?: () => void;
  preview?: boolean;
}

type Stage = 'closed' | 'opening' | 'open';

function Envelope({ opened, onOpen, toLine }: { opened: boolean; onOpen: () => void; toLine: string }) {
  return (
    <button type="button" onClick={onOpen} aria-label="Открыть конверт" className={cn('envelope', opened && 'is-open')}>
      <span className="env-back" />
      <span className="env-letter">
        <span className="font-display text-2xl text-red-700 sm:text-3xl">С Новым годом!</span>
        <span className="mt-1 text-2xl">🎄✨🎁</span>
      </span>
      <span className="env-front" />
      <span className="env-flap" />
      <span className="env-seal">🎄</span>
      <span className="env-to font-hand">{toLine}</span>
    </button>
  );
}

const pill =
  'glass inline-flex items-center gap-2 rounded-full px-5 py-2.5 font-extrabold transition hover:scale-[1.03] hover:bg-white/15';

export default function CardPage({ data, onCreateOwn, onClose, preview = false }: Props) {
  const [info] = useState(() => getHolidayInfo());
  const [stage, setStage] = useState<Stage>('closed');
  const m = useMusic();
  const recipient = getRecipient(data.recipient);
  const timers = useRef<number[]>([]);

  const you = recipient.formal ? 'вас' : 'тебя';
  const You = recipient.formal ? 'Вам' : 'Тебе';
  const toLine = data.to ? `Для ${you}, ${data.to}!` : `Для ${you}!`;

  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
    },
    [],
  );

  // Preview modal: lock page scroll + Esc to close
  useEffect(() => {
    if (!preview) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [preview, onClose]);

  // Personal tab title for the recipient
  useEffect(() => {
    if (preview) return;
    const prevTitle = document.title;
    document.title = data.to ? `🎁 ${data.to}, для ${you} новогоднее послание!` : '🎁 Новогоднее послание';
    return () => {
      document.title = prevTitle;
    };
  }, [preview, data.to, you]);

  const open = () => {
    if (stage !== 'closed') return;
    setStage('opening');
    if (data.song >= 0 && data.song < SONGS.length) void music.play(data.song);
    timers.current.push(
      window.setTimeout(() => {
        setStage('open');
        launchFireworks(8);
      }, 1700),
    );
  };

  const replay = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setStage('closed');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const content = (
    <div className="relative z-10 mx-auto flex min-h-[100svh] w-full max-w-2xl flex-col items-center justify-center px-4 pb-32 pt-20">
      {stage !== 'open' ? (
        <div className="flex flex-col items-center text-center">
          <div className={cn('transition-opacity duration-500', stage === 'opening' && 'opacity-0')}>
            <div className="pop-in mb-2 text-xs font-black uppercase tracking-[0.3em] text-amber-200/90">
              ✨ Новогодняя почта ✨
            </div>
            <h1 className="pop-in title-glow font-display text-[40px] leading-tight sm:text-5xl">
              <span className="text-gold inline-block">{You} пришло послание!</span>
            </h1>
            <p className="mb-12 mt-3 text-sky-100/75">Нажмите на конверт, чтобы открыть</p>
          </div>
          <Envelope opened={stage === 'opening'} onOpen={open} toLine={toLine} />
          <div
            className={cn('flex flex-col items-center transition-opacity duration-500', stage === 'opening' && 'opacity-0')}
          >
            <button
              onClick={open}
              disabled={stage !== 'closed'}
              className="btn-gold mt-14 inline-flex items-center gap-2 rounded-full px-8 py-4 text-lg font-black transition hover:scale-105"
            >
              💌 Открыть послание
            </button>
            {data.song >= 0 && <p className="mt-4 text-xs text-white/50">🔊 Включите звук — внутри новогодняя музыка</p>}
          </div>
        </div>
      ) : (
        <div className="pop-in w-full">
          <PostCard data={data} info={info} reveal />
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button onClick={() => launchFireworks(7)} className={pill}>
              🎆 Ещё салют!
            </button>
            <button onClick={() => music.toggle()} className={pill}>
              {m.playing ? <Pause className="size-4" fill="currentColor" /> : <Music2 className="size-4" />}
              {m.playing ? 'Пауза' : 'Музыка'}
            </button>
            <button onClick={replay} className={pill}>
              <RotateCcw className="size-4" /> Открыть заново
            </button>
          </div>

          {!preview && onCreateOwn && (
            <div className="glass mt-10 rounded-3xl p-6 text-center sm:p-8">
              <p className="font-display text-3xl">
                <span className="text-gold">Хотите поздравить кого-то?</span>
              </p>
              <p className="mt-2 text-sky-100/75">Создайте свою открытку с музыкой за минуту — это бесплатно и без регистрации</p>
              <button
                onClick={onCreateOwn}
                className="btn-gold mt-5 inline-flex items-center gap-2 rounded-full px-7 py-3.5 font-black transition hover:scale-105"
              >
                ✨ Создать своё поздравление
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );

  if (preview) {
    return (
      <div
        className="fixed inset-0 z-[60] overflow-y-auto"
        style={{ background: 'radial-gradient(120% 70% at 50% -10%, #1d3a7a 0%, #0c1d48 38%, #06102a 70%, #040a1c 100%)' }}
        role="dialog"
        aria-modal="true"
        aria-label="Предпросмотр открытки"
      >
        <Snowfall className="z-0" />
        <div className="sticky top-0 z-20 flex items-center justify-between gap-3 p-3 sm:p-4">
          <span className="glass-strong rounded-full px-4 py-2 text-sm font-extrabold">👀 Так открытку увидит получатель</span>
          <button
            onClick={onClose}
            className="glass-strong grid size-11 shrink-0 place-items-center rounded-full transition hover:bg-white/15"
            aria-label="Закрыть предпросмотр"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="-mt-[68px]">{content}</div>
      </div>
    );
  }

  return (
    <div className="relative">
      <Garland />
      {content}
    </div>
  );
}
