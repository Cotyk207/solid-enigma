import type { CardData, RecipientId, ThemeId } from '../types';

/**
 * Compact encoding of a greeting card into a URL-safe string.
 * Cyrillic letters are packed into a single byte (instead of 2 bytes in UTF-8),
 * which makes links almost twice shorter. Everything else is escaped as UTF-8.
 */

const EXTRA = ['—', '«', '»', '…', '–', '“', '”', '„', '’', '№', '\u00A0', '‘'];
const ESC = 255;

function toBytes(str: string): Uint8Array {
  const out: number[] = [];
  const enc = new TextEncoder();
  for (const ch of str) {
    const cp = ch.codePointAt(0) ?? 63;
    if (cp < 128) out.push(cp);
    else if (cp >= 0x410 && cp <= 0x44f) out.push(128 + cp - 0x410);
    else if (cp === 0x401) out.push(192);
    else if (cp === 0x451) out.push(193);
    else {
      const idx = EXTRA.indexOf(ch);
      if (idx >= 0) out.push(194 + idx);
      else {
        const b = enc.encode(ch);
        out.push(ESC, b.length, ...b);
      }
    }
  }
  return Uint8Array.from(out);
}

function fromBytes(bytes: Uint8Array): string {
  const dec = new TextDecoder();
  let s = '';
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (b < 128) s += String.fromCharCode(b);
    else if (b < 192) s += String.fromCharCode(0x410 + b - 128);
    else if (b === 192) s += 'Ё';
    else if (b === 193) s += 'ё';
    else if (b === ESC) {
      const n = bytes[i + 1] ?? 0;
      s += dec.decode(bytes.slice(i + 2, i + 2 + n));
      i += 1 + n;
    } else if (b - 194 < EXTRA.length) s += EXTRA[b - 194];
  }
  return s;
}

function b64urlEncode(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecode(s: string): Uint8Array {
  let b = s.replace(/-/g, '+').replace(/_/g, '/');
  while (b.length % 4) b += '=';
  const bin = atob(b);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const THEME_IDS: ThemeId[] = ['night', 'classic', 'forest', 'frost'];
const RECIPIENT_IDS: RecipientId[] = [
  'mom',
  'dad',
  'girlfriend',
  'beloved_f',
  'beloved_m',
  'friend',
  'grandma',
  'grandpa',
  'sister',
  'brother',
  'colleagues',
  'other',
];

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');

export function encodeCard(c: CardData): string {
  const arr = [1, c.to, c.from, c.message, c.theme, c.sticker, c.song, c.recipient];
  return b64urlEncode(toBytes(JSON.stringify(arr)));
}

export function decodeCard(raw: string): CardData | null {
  try {
    const clean = decodeURIComponent(raw).replace(/[^A-Za-z0-9\-_]/g, '');
    if (!clean) return null;
    const arr: unknown = JSON.parse(fromBytes(b64urlDecode(clean)));
    if (!Array.isArray(arr) || arr[0] !== 1) return null;
    const [, to, from, message, theme, sticker, song, recipient] = arr as unknown[];
    const msg = str(message, 3000);
    if (!msg.trim()) return null;
    return {
      to: str(to, 80),
      from: str(from, 80),
      message: msg,
      theme: THEME_IDS.includes(theme as ThemeId) ? (theme as ThemeId) : 'night',
      sticker: typeof sticker === 'string' && sticker.length > 0 && sticker.length <= 16 ? sticker : '🎄',
      song: typeof song === 'number' && Number.isInteger(song) && song >= -1 && song < 20 ? song : 0,
      recipient: RECIPIENT_IDS.includes(recipient as RecipientId) ? (recipient as RecipientId) : 'other',
    };
  } catch {
    return null;
  }
}
