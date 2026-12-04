import { useMemo, useState, type MouseEvent, type ReactNode } from 'react';
import { Check, Copy, ExternalLink, Mail, MessageSquareText, PhoneCall, Share2 } from 'lucide-react';
import type { CardData, RecipientId, SendMode } from '../types';
import { RECIPIENTS, type Recipient } from '../data/recipients';
import { composeShare, copyText } from '../lib/share';
import { toast } from '../lib/toast';
import { launchFireworks } from '../lib/fireworks';
import { OkIcon, TelegramIcon, VkIcon, WhatsAppIcon } from './icons';
import { cn } from '../utils/cn';

interface Props {
  card: CardData;
  recipient: Recipient;
  title: string;
  mode: SendMode;
  onMode: (m: SendMode) => void;
  onEmpty: () => void;
  onSwitchRecipient: (id: RecipientId) => void;
}

const MODES: { id: SendMode; label: string; hint: string }[] = [
  { id: 'card', label: '🎁 Открытка-сюрприз', hint: 'Короткое сообщение и ссылка на открытку с музыкой и салютом' },
  { id: 'both', label: '🎁 + 📝 Всё вместе', hint: 'Полный текст поздравления и ссылка на открытку' },
  { id: 'text', label: '📝 Только текст', hint: 'Просто текст поздравления, без ссылки' },
];

const enc = encodeURIComponent;

type Platform = 'android' | 'ios' | 'desktop';

function getPlatform(): Platform {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  return 'desktop';
}

function toAndroidIntent(appUrl: string, fallbackUrl: string, pkg?: string): string {
  const idx = appUrl.indexOf('://');
  const scheme = appUrl.slice(0, idx);
  const rest = appUrl.slice(idx + 3);
  const parts = [`scheme=${scheme}`, 'action=android.intent.action.VIEW'];
  if (pkg) parts.push(`package=${pkg}`);
  parts.push(`S.browser_fallback_url=${enc(fallbackUrl)}`);
  return `intent://${rest}#Intent;${parts.join(';')};end`;
}

interface Target {
  id: string;
  name: string;
  color: string;
  icon: ReactNode;
  href: string;
  fallbackHref?: string;
  useNativeShareOnMobile?: boolean;
  newTab: boolean;
  copyFirst?: boolean;
  msg: string;
}

export default function SendPanel({ card, recipient, title, mode, onMode, onEmpty, onSwitchRecipient }: Props) {
  const payload = useMemo(() => composeShare(card, recipient, mode, title), [card, recipient, mode, title]);
  const [copied, setCopied] = useState<'text' | 'link' | null>(null);
  const platform = useMemo(getPlatform, []);
  const empty = !card.message.trim();
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const whom = recipient.id === 'other' ? 'получателю' : recipient.label.toLowerCase();

  const guard = (e?: MouseEvent) => {
    if (!empty) return true;
    e?.preventDefault();
    onEmpty();
    return false;
  };

  const celebrate = (msg: string) => {
    toast(msg);
    launchFireworks(3);
  };

  const makeLink = (webUrl: string, appUrl: string, androidPkg?: string) => {
    if (platform === 'android') {
      return { href: toAndroidIntent(appUrl, webUrl, androidPkg), newTab: false };
    }
    if (platform === 'ios') {
      return { href: appUrl, fallbackHref: webUrl, newTab: false };
    }
    return { href: webUrl, newTab: true };
  };

  const tgWeb = `https://t.me/share/url?url=${enc(payload.combined)}`;
  const tgApp = payload.url
    ? `tg://msg_url?url=${enc(payload.url)}&text=${enc(payload.text)}`
    : `tg://msg?text=${enc(payload.combined)}`;

  const waWeb = `https://wa.me/?text=${enc(payload.combined)}`;
  const waApp = `whatsapp://send?text=${enc(payload.combined)}`;

  const vkWeb = 'https://vk.com/im';
  const vkApp = platform === 'android' ? 'https://vk.com/im' : 'vk://vk.com/im';

  const okWeb = 'https://ok.ru/messages';
  const okApp = platform === 'android' ? 'https://ok.ru/messages' : 'odnoklassniki://ok.ru/messages';

  const targets: Target[] = [
    {
      id: 'tg',
      name: 'Telegram',
      color: '#229ED9',
      icon: <TelegramIcon className="size-6" />,
      ...makeLink(tgWeb, tgApp),
      msg: '🚀 Открываем Telegram — выберите, кому отправить',
    },
    {
      id: 'wa',
      name: 'WhatsApp',
      color: '#25D366',
      icon: <WhatsAppIcon className="size-6" />,
      ...makeLink(waWeb, waApp),
      msg: '🚀 Открываем WhatsApp — выберите чат',
    },
    {
      id: 'vk',
      name: 'ВКонтакте',
      color: '#0077FF',
      icon: <VkIcon className="size-6" />,
      ...makeLink(vkWeb, vkApp, 'com.vkontakte.android'),
      useNativeShareOnMobile: true,
      copyFirst: true,
      msg: payload.url
        ? '📋 Текст и ссылка скопированы — вставьте в сообщение ВКонтакте'
        : '📋 Текст скопирован — вставьте его в сообщение ВКонтакте',
    },
    {
      id: 'viber',
      name: 'Viber',
      color: '#7360F2',
      icon: <PhoneCall className="size-5" />,
      href: `viber://forward?text=${enc(payload.combined)}`,
      newTab: false,
      msg: '🚀 Открываем Viber…',
    },
    {
      id: 'ok',
      name: 'Одноклассники',
      color: '#EE8208',
      icon: <OkIcon className="size-6" />,
      ...makeLink(okWeb, okApp, 'ru.ok.android'),
      useNativeShareOnMobile: true,
      copyFirst: true,
      msg: payload.url
        ? '📋 Текст и ссылка скопированы — вставьте в сообщение в ОК'
        : '📋 Текст скопирован — вставьте его в сообщение в ОК',
    },
    {
      id: 'mail',
      name: 'Почта',
      color: '#475569',
      icon: <Mail className="size-5" />,
      href: `mailto:?subject=${enc(title)}&body=${enc(payload.combined)}`,
      newTab: false,
      msg: '✉️ Открываем почту…',
    },
    {
      id: 'sms',
      name: 'SMS',
      color: '#059669',
      icon: <MessageSquareText className="size-5" />,
      href: `sms:?&body=${enc(payload.combined)}`,
      newTab: false,
      msg: '💬 Открываем сообщения…',
    },
  ];

  const copyAll = async () => {
    if (!guard()) return;
    const ok = await copyText(payload.combined);
    if (ok) {
      setCopied('text');
      window.setTimeout(() => setCopied(null), 2000);
      celebrate('📋 Скопировано! Вставьте в любой мессенджер');
    } else toast('Не удалось скопировать — выделите текст вручную');
  };

  const copyLink = async () => {
    if (!guard() || !payload.url) return;
    const ok = await copyText(payload.url);
    if (ok) {
      setCopied('link');
      window.setTimeout(() => setCopied(null), 2000);
      toast('🔗 Ссылка на открытку скопирована');
    }
  };

  const nativeShare = async () => {
    if (!guard()) return;
    try {
      await navigator.share(
        payload.url ? { title, text: payload.text, url: payload.url } : { title, text: payload.text },
      );
      celebrate('🎉 Поздравление отправлено!');
    } catch {
      /* cancelled */
    }
  };

  const tile =
    'group flex items-center gap-3 rounded-2xl bg-white/[0.06] px-3.5 py-3 text-left font-extrabold ring-1 ring-white/10 transition hover:-translate-y-0.5 hover:bg-white/[0.12]';

  return (
    <div className="glass rounded-3xl p-5 sm:p-8">
      <div className="mb-3 font-extrabold">1. Что отправить?</div>
      <div className="grid gap-2.5 sm:grid-cols-3">
        {MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => onMode(m.id)}
            aria-pressed={mode === m.id}
            className={cn(
              'rounded-2xl px-4 py-3 text-left transition',
              mode === m.id ? 'bg-amber-300/15 ring-2 ring-amber-300' : 'ring-1 ring-white/10 hover:bg-white/5',
            )}
          >
            <div className="font-extrabold">{m.label}</div>
            <div className="mt-0.5 text-xs leading-snug text-sky-100/65">{m.hint}</div>
          </button>
        ))}
      </div>

      <div className="mb-3 mt-7 font-extrabold">2. Куда отправить {whom}?</div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {targets.map((t) => (
          <a
            key={t.id}
            href={t.href}
            target={t.newTab ? '_blank' : undefined}
            rel="noopener noreferrer"
            onClick={(e) => {
              if (!guard(e)) return;
              if (t.copyFirst) void copyText(payload.combined);
              if (t.useNativeShareOnMobile && platform !== 'desktop' && canShare) {
                e.preventDefault();
                void navigator
                  .share(
                    payload.url ? { title, text: payload.text, url: payload.url } : { title, text: payload.text },
                  )
                  .then(() => celebrate('🎉 Поздравление отправлено!'))
                  .catch((err: unknown) => {
                    if (err instanceof Error && err.name === 'AbortError') return;
                    celebrate(t.msg);
                    window.location.href = t.href;
                  });
                return;
              }
              if (t.fallbackHref) {
                const fb = t.fallbackHref;
                const timer = window.setTimeout(() => {
                  if (!document.hidden) window.location.href = fb;
                }, 1200);
                window.addEventListener('pagehide', () => window.clearTimeout(timer), { once: true });
                document.addEventListener(
                  'visibilitychange',
                  () => {
                    if (document.hidden) window.clearTimeout(timer);
                  },
                  { once: true },
                );
              }
              celebrate(t.msg);
            }}
            className={tile}
          >
            <span
              className="grid size-10 shrink-0 place-items-center rounded-xl text-white shadow-lg transition group-hover:scale-110"
              style={{ background: t.color }}
            >
              {t.icon}
            </span>
            <span className="truncate">{t.name}</span>
          </a>
        ))}
        <button onClick={copyAll} className={tile}>
          <span className="btn-gold grid size-10 shrink-0 place-items-center rounded-xl shadow-lg transition group-hover:scale-110">
            {copied === 'text' ? <Check className="size-5" /> : <Copy className="size-5" />}
          </span>
          <span className="truncate">{copied === 'text' ? 'Готово!' : 'Скопировать'}</span>
        </button>
        {canShare && (
          <button onClick={nativeShare} className={tile}>
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-linear-to-br from-pink-500 to-rose-600 text-white shadow-lg transition group-hover:scale-110">
              <Share2 className="size-5" />
            </span>
            <span className="truncate">Ещё…</span>
          </button>
        )}
      </div>

      {payload.url && (
        <div className="mt-7">
          <div className="mb-2 text-sm font-extrabold text-sky-100/85">🔗 Ссылка на открытку</div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              readOnly
              value={payload.url}
              onFocus={(e) => e.currentTarget.select()}
              className="min-w-0 flex-1 rounded-xl bg-slate-950/40 px-3 py-2.5 text-sm text-sky-100/80 outline-none ring-1 ring-white/10"
              aria-label="Ссылка на открытку"
            />
            <div className="flex gap-2">
              <button
                onClick={copyLink}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-extrabold ring-1 ring-white/10 hover:bg-white/15"
              >
                {copied === 'link' ? <Check className="size-4" /> : <Copy className="size-4" />}
                Копировать
              </button>
              <a
                href={payload.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => guard(e)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-extrabold ring-1 ring-white/10 hover:bg-white/15"
              >
                <ExternalLink className="size-4" /> Открыть
              </a>
            </div>
          </div>
        </div>
      )}

      <details className="mt-6">
        <summary className="cursor-pointer select-none text-sm font-extrabold text-sky-100/80 hover:text-white">
          👁 Посмотреть текст сообщения ▾
        </summary>
        <pre className="mt-3 max-h-60 overflow-auto whitespace-pre-wrap rounded-2xl bg-slate-950/40 p-4 font-sans text-sm leading-relaxed text-sky-50/90 ring-1 ring-white/10 [overflow-wrap:anywhere]">
          {payload.combined}
        </pre>
      </details>

      <div className="mt-7 border-t border-white/10 pt-5">
        <div className="mb-3 text-sm font-extrabold text-sky-100/80">💌 Поздравить ещё кого-нибудь:</div>
        <div className="flex flex-wrap gap-2">
          {RECIPIENTS.filter((r) => r.id !== recipient.id && r.id !== 'other').map((r) => (
            <button
              key={r.id}
              onClick={() => onSwitchRecipient(r.id)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/8 py-1 pl-1 pr-3 text-sm font-bold ring-1 ring-white/10 transition hover:bg-white/15"
            >
              <span className="grid size-7 place-items-center rounded-full text-sm" style={{ background: r.gradient }}>
                {r.emoji}
              </span>
              {r.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
