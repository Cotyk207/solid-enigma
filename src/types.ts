export type ThemeId = 'night' | 'classic' | 'forest' | 'frost';

export type RecipientId =
  | 'mom'
  | 'dad'
  | 'girlfriend'
  | 'beloved_f'
  | 'beloved_m'
  | 'friend'
  | 'grandma'
  | 'grandpa'
  | 'sister'
  | 'brother'
  | 'colleagues'
  | 'other';

export type SendMode = 'card' | 'both' | 'text';

export interface CardData {
  to: string;
  from: string;
  message: string;
  theme: ThemeId;
  sticker: string;
  /** index of the melody, -1 = without music */
  song: number;
  recipient: RecipientId;
}
