import type { CardData, SendMode } from '../types';
import type { Recipient } from '../data/recipients';
import { encodeCard } from './cardCodec';

export function buildCardUrl(card: CardData): string {
  const base = window.location.href.split('#')[0];
  return `${base}#c=${encodeCard(card)}`;
}

export function composeFull(card: CardData, recipient: Recipient): string {
  const sig = card.from ? `${recipient.sign}\n${card.from}` : '';
  return sig ? `${card.message}\n\n${sig}` : card.message;
}

export function composeTeaser(card: CardData, recipient: Recipient): string {
  const you = recipient.formal ? 'вас' : 'тебя';
  const open = recipient.formal ? 'Откройте' : 'Открой';
  const hello = card.to
    ? `${card.to}, у меня для ${you} новогодний сюрприз!`
    : `У меня для ${you} новогодний сюрприз!`;
  return `🎄 ${hello} ✨\n${open} открытку — там музыка, снег и поздравление 👇`;
}

export interface SharePayload {
  title: string;
  /** Text without the link */
  text: string;
  /** Link to the animated card (absent in «text only» mode) */
  url?: string;
  /** Final message: text + link */
  combined: string;
}

export function composeShare(card: CardData, recipient: Recipient, mode: SendMode, title: string): SharePayload {
  if (mode === 'text') {
    const full = composeFull(card, recipient);
    return { title, text: full, combined: full };
  }
  const url = buildCardUrl(card);
  if (mode === 'card') {
    const teaser = composeTeaser(card, recipient);
    return { title, text: teaser, url, combined: `${teaser}\n${url}` };
  }
  const text = `${composeFull(card, recipient)}\n\n🎁 А ещё — открытка с музыкой и салютом:`;
  return { title, text, url, combined: `${text}\n${url}` };
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '0';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}
