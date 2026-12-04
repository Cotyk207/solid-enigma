import type { CardData } from '../types';
import type { HolidayInfo } from '../lib/holiday';
import { getTheme } from '../data/themes';
import { getRecipient } from '../data/recipients';
import Snowflake from './Snowflake';
import { cn } from '../utils/cn';

interface Props {
  data: CardData;
  info: HolidayInfo;
  reveal?: boolean;
  compact?: boolean;
}

function CardDecor({ deco, accent }: { deco: string; accent: string }) {
  const sparkles = [
    { l: '16%', t: '20%', d: '0s' },
    { l: '84%', t: '12%', d: '1.1s' },
    { l: '9%', t: '58%', d: '2s' },
    { l: '91%', t: '66%', d: '0.6s' },
    { l: '50%', t: '6%', d: '1.6s' },
  ];
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div
        className="absolute inset-0 opacity-[0.16]"
        style={{ backgroundImage: `radial-gradient(${deco} 1.2px, transparent 1.6px)`, backgroundSize: '24px 24px' }}
      />
      <div className="absolute inset-3 rounded-[22px] border" style={{ borderColor: accent, opacity: 0.35 }} />
      <Snowflake className="spin-slow absolute -left-7 -top-7 size-32 opacity-25" style={{ color: deco }} />
      <Snowflake className="spin-slow-rev absolute -right-6 top-16 size-20 opacity-20" style={{ color: deco }} />
      <Snowflake className="spin-slow absolute -bottom-10 left-10 size-28 opacity-15" style={{ color: deco }} />
      <Snowflake className="absolute -right-5 bottom-24 size-14 opacity-20" style={{ color: deco }} />
      {sparkles.map((s, i) => (
        <span
          key={i}
          className="twinkle absolute size-1.5 rounded-full"
          style={{ left: s.l, top: s.t, background: accent, boxShadow: `0 0 8px ${accent}`, animationDelay: s.d }}
        />
      ))}
    </div>
  );
}

export default function PostCard({ data, info, reveal = false, compact = false }: Props) {
  const theme = getTheme(data.theme);
  const recipient = getRecipient(data.recipient);
  const message = data.message.trim();
  const lines = message ? message.split('\n') : [];
  const nonEmpty = lines.filter((l) => l.trim());
  const isPoem = nonEmpty.length >= 4 && nonEmpty.every((l) => l.length <= 70);
  const len = message.length;

  const size = compact
    ? len > 600
      ? 'text-[18px]'
      : len > 350
        ? 'text-[20px]'
        : 'text-[22px]'
    : len > 700
      ? 'text-[21px] sm:text-[24px]'
      : len > 400
        ? 'text-[23px] sm:text-[27px]'
        : 'text-[25px] sm:text-[30px]';

  return (
    <div
      className="rounded-[30px] p-[3px] shadow-[0_30px_80px_-20px_rgba(0,0,0,.75)]"
      style={{ background: 'linear-gradient(135deg,#fde68a,#b45309 28%,#fff3c4 50%,#b45309 72%,#fde68a)' }}
    >
      <div className="relative overflow-hidden rounded-[27px]" style={{ background: theme.bg, color: theme.text }}>
        <CardDecor deco={theme.deco} accent={theme.accent} />
        <div className={cn('relative text-center', compact ? 'px-6 py-8 sm:px-8' : 'px-6 py-10 sm:px-12 sm:py-12')}>
          <div className={cn('float inline-block', compact ? 'text-5xl' : 'text-6xl sm:text-7xl')}>{data.sticker}</div>
          <h2
            className={cn(
              'font-display leading-[1.08]',
              theme.id !== 'frost' && 'title-glow',
              compact ? 'mt-2 text-[34px]' : 'mt-3 text-[40px] sm:text-[56px]',
            )}
          >
            <span className={cn('block', theme.titleClass)}>
              {info.isNewYearPeriod ? (
                <>
                  С Новым
                  <br />
                  {info.greetingYear} годом!
                </>
              ) : (
                <>
                  С наступающим
                  <br />
                  Новым годом!
                </>
              )}
            </span>
          </h2>
          {!info.isNewYearPeriod && (
            <div
              className={cn('font-display tracking-[0.3em]', compact ? 'mt-1 text-xl' : 'mt-2 text-2xl sm:text-3xl')}
              style={{ color: theme.accent }}
            >
              {info.greetingYear}
            </div>
          )}
          <div className="my-5 flex items-center justify-center gap-3" style={{ color: theme.accent }}>
            <span className="h-px w-12 bg-current opacity-50 sm:w-20" />
            <span className="text-lg">❄</span>
            <span className="h-px w-12 bg-current opacity-50 sm:w-20" />
          </div>

          {message ? (
            <div
              className={cn(
                'whitespace-pre-line break-words font-hand font-medium leading-[1.25]',
                size,
                isPoem ? 'text-center' : 'text-left',
              )}
            >
              {reveal
                ? lines.map((l, i) => (
                    <span key={i} className="reveal-line block" style={{ animationDelay: `${0.3 + i * 0.16}s` }}>
                      {l.trim() ? l : '\u00A0'}
                    </span>
                  ))
                : message}
            </div>
          ) : (
            <p className="font-hand text-2xl opacity-60">Здесь появится ваше поздравление ✍️</p>
          )}

          {data.from && (
            <div
              className={cn('mt-6 text-right font-hand', compact ? 'text-xl' : 'text-2xl sm:text-3xl', reveal && 'reveal-line')}
              style={{ color: theme.accent, animationDelay: reveal ? `${0.45 + lines.length * 0.16}s` : undefined }}
            >
              <div className="text-[0.75em]" style={{ color: theme.muted }}>
                {recipient.sign}
              </div>
              <div className="font-bold">{data.from}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
