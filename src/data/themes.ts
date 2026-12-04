import type { ThemeId } from '../types';

export interface CardTheme {
  id: ThemeId;
  name: string;
  bg: string;
  text: string;
  accent: string;
  deco: string;
  muted: string;
  titleClass: string;
}

export const THEMES: CardTheme[] = [
  {
    id: 'night',
    name: 'Зимняя ночь',
    bg: 'radial-gradient(130% 90% at 50% 0%, #2446a0 0%, #10235a 45%, #071331 100%)',
    text: '#eaf4ff',
    accent: '#fcd34d',
    deco: '#bfdbfe',
    muted: 'rgba(234,244,255,.75)',
    titleClass: 'text-gold',
  },
  {
    id: 'classic',
    name: 'Красная классика',
    bg: 'radial-gradient(130% 90% at 50% 0%, #e23b3b 0%, #a3161c 45%, #4a070b 100%)',
    text: '#fff7ed',
    accent: '#fde68a',
    deco: '#fecaca',
    muted: 'rgba(255,247,237,.78)',
    titleClass: 'text-gold',
  },
  {
    id: 'forest',
    name: 'Еловый лес',
    bg: 'radial-gradient(130% 90% at 50% 0%, #1f9d55 0%, #11633a 45%, #052e1a 100%)',
    text: '#f0fdf4',
    accent: '#fde68a',
    deco: '#bbf7d0',
    muted: 'rgba(240,253,244,.78)',
    titleClass: 'text-gold',
  },
  {
    id: 'frost',
    name: 'Морозное утро',
    bg: 'radial-gradient(130% 90% at 50% 0%, #ffffff 0%, #e6f4ff 45%, #b9e2fb 100%)',
    text: '#0b3a5c',
    accent: '#0369a1',
    deco: '#5fb3e8',
    muted: 'rgba(11,58,92,.72)',
    titleClass: 'text-ice',
  },
];

export const getTheme = (id: string) => THEMES.find((t) => t.id === id) ?? THEMES[0];

export const BASE_STICKERS = ['🎄', '🎅', '⛄', '🦌', '🎁', '🥂', '❄️', '🍊', '🔔', '🌟', '💖'];

export const EMOJI_INSERTS = ['🎄', '❄️', '⛄', '🎅', '🎁', '✨', '🥂', '🍊', '🎆', '❤️', '💫', '🔔', '🦌', '🌟'];
