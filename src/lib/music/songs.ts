/**
 * Melodies are written as "NOTE:beats" tokens (R = rest, "|" = bar line, ignored).
 * Chords are written as "CHORD:beats". Accompaniment is generated automatically.
 */

export type Inst = 'lead' | 'bass' | 'pluck' | 'jingle';

export interface NoteEvent {
  time: number; // in beats
  dur: number; // in beats
  midi: number;
  vel: number;
  inst: Inst;
}

type Style = 'march' | 'polka' | 'waltz' | 'arpeggio';

interface SongDef {
  id: string;
  title: string;
  subtitle: string;
  emoji: string;
  bpm: number;
  beatsPerBar: number;
  /** Length of the upbeat (anacrusis) in beats */
  pickup: number;
  style: Style;
  jingle: 'none' | 'eighths' | 'beats';
  soft?: boolean;
  transpose?: number;
  repeat: number;
  melody: string;
  chords: string;
}

export interface Song extends SongDef {
  events: NoteEvent[];
  length: number;
}

const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

function noteToMidi(name: string): number {
  const m = /^([A-G])([#b]?)(\d)$/.exec(name);
  if (!m) throw new Error(`Bad note: ${name}`);
  const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  return 12 * (Number(m[3]) + 1) + SEMI[m[1]] + acc;
}

interface Chord {
  root: number;
  ints: number[];
}

function parseChord(name: string): Chord {
  const m = /^([A-G])([#b]?)(maj7|m7|m|7)?$/.exec(name);
  if (!m) throw new Error(`Bad chord: ${name}`);
  const root = SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  const q = m[3] ?? '';
  const ints =
    q === 'm' ? [0, 3, 7] : q === '7' ? [0, 4, 7, 10] : q === 'm7' ? [0, 3, 7, 10] : q === 'maj7' ? [0, 4, 7, 11] : [0, 4, 7];
  return { root, ints };
}

const tokens = (src: string) => src.split(/\s+/).filter((t) => t && t !== '|');
const mod = (a: number, n: number) => ((a % n) + n) % n;
const place = (n: number, lo: number, hi: number) => {
  let v = n;
  while (v < lo) v += 12;
  while (v >= hi) v -= 12;
  return v;
};

function compile(def: SongDef): Song {
  const events: NoteEvent[] = [];

  // Melody
  let t = 0;
  for (const tok of tokens(def.melody)) {
    const [n, d] = tok.split(':');
    const dur = d ? Number(d) : 1;
    if (n !== 'R') events.push({ time: t, dur, midi: noteToMidi(n) + (def.transpose ?? 0), vel: 1, inst: 'lead' });
    t += dur;
  }
  const length = t;

  // Chord segments
  const segs: { start: number; end: number; chord: Chord }[] = [];
  let c = 0;
  for (const tok of tokens(def.chords)) {
    const [n, d] = tok.split(':');
    const dur = Number(d);
    segs.push({ start: c, end: c + dur, chord: parseChord(n) });
    c += dur;
  }
  const chordAt = (time: number) => segs.find((s) => time >= s.start - 1e-6 && time < s.end - 1e-6)?.chord;

  // Accompaniment
  const step = def.style === 'polka' || def.style === 'arpeggio' ? 0.5 : 1;
  for (let time = 0; time < length - 1e-6; time += step) {
    const ch = chordAt(time);
    if (!ch) continue;
    const pos = mod(time - def.pickup, def.beatsPerBar);
    const root = place(ch.root, 43, 55);
    const fifth = place(ch.root + 7, 43, 55);
    const tones = ch.ints.map((i) => place(ch.root + i, 55, 67));
    const bass = (midi: number, dur: number, vel = 1) => events.push({ time, dur, midi, vel, inst: 'bass' });
    const stab = (dur: number, vel = 1) => tones.forEach((midi) => events.push({ time, dur, midi, vel, inst: 'pluck' }));

    switch (def.style) {
      case 'march':
        if (pos === 0) bass(root, 1);
        else if (pos === 2) bass(fifth, 1, 0.85);
        else stab(0.5);
        break;
      case 'polka':
        if (pos === 0) bass(root, 0.5);
        else if (pos === 1) bass(fifth, 0.5, 0.85);
        else stab(0.4);
        break;
      case 'waltz':
        if (pos === 0) bass(root, 1);
        else stab(0.6, pos === 1 ? 1 : 0.8);
        break;
      case 'arpeggio': {
        const third = ch.ints[1];
        const top = ch.ints.length > 3 ? 12 + ch.ints[3] : 19;
        const pattern = [0, 7, 12, 12 + third, top, 12 + third];
        const idx = Math.round(pos * 2) % 6;
        if (idx === 0) bass(root, 3, 0.9);
        else events.push({ time, dur: 1.6, midi: root + pattern[idx], vel: 0.8, inst: 'pluck' });
        break;
      }
    }
  }

  // Sleigh bells
  if (def.jingle !== 'none') {
    const js = def.jingle === 'eighths' ? 0.5 : 1;
    for (let time = 0; time < length - 1e-6; time += js) {
      const pos = mod(time - def.pickup, def.beatsPerBar);
      const onBeat = Math.abs(pos - Math.round(pos)) < 1e-6;
      const vel =
        def.jingle === 'eighths'
          ? onBeat && Math.round(pos) % 2 === 1
            ? 1
            : onBeat
              ? 0.6
              : 0.38
          : pos === 0
            ? 0.75
            : 0.45;
      events.push({ time, dur: 0.25, midi: 0, vel, inst: 'jingle' });
    }
  }

  events.sort((a, b) => a.time - b.time);
  return { ...def, events, length };
}

/* ------------------------------------------------------------------ */

const JB_CHORUS =
  'E5:1 E5:1 E5:2 | E5:1 E5:1 E5:2 | E5:1 G5:1 C5:1.5 D5:0.5 | E5:4 | ' +
  'F5:1 F5:1 F5:1.5 F5:0.5 | F5:1 E5:1 E5:1 E5:0.5 E5:0.5 | E5:1 D5:1 D5:1 E5:1 | D5:2 G5:2 | ' +
  'E5:1 E5:1 E5:2 | E5:1 E5:1 E5:2 | E5:1 G5:1 C5:1.5 D5:0.5 | E5:4 | ' +
  'F5:1 F5:1 F5:1 F5:1 | F5:1 E5:1 E5:1 E5:0.5 E5:0.5 | G5:1 G5:1 F5:1 D5:1 | C5:4 | ';
const JB_VERSE =
  'G4:1 E5:1 D5:1 C5:1 | G4:3 G4:0.5 G4:0.5 | G4:1 E5:1 D5:1 C5:1 | A4:4 | ' +
  'A4:1 F5:1 E5:1 D5:1 | B4:4 | G5:1 G5:1 F5:1 D5:1 | E5:4 | ' +
  'G4:1 E5:1 D5:1 C5:1 | G4:4 | G4:1 E5:1 D5:1 C5:1 | A4:3 A4:1 | ' +
  'A4:1 F5:1 E5:1 D5:1 | G5:1 G5:1 G5:1 G5:1 | A5:1 G5:1 F5:1 D5:1 | C5:3 R:1 | ';
const JB_CHORUS_CHORDS = 'C:4 C:4 C:4 C:4 F:4 C:4 D7:4 G7:4 C:4 C:4 C:4 C:4 F:4 C:4 G7:4 C:4 ';
const JB_VERSE_CHORDS = 'C:4 C:4 C:4 F:4 Dm:4 G:4 G7:4 C:4 C:4 C:4 C:4 F:4 Dm:4 G:4 G7:4 C:4 ';

const DEFS: SongDef[] = [
  {
    id: 'jingle',
    title: 'Jingle Bells',
    subtitle: 'Бубенчики · традиционная',
    emoji: '🔔',
    bpm: 148,
    beatsPerBar: 4,
    pickup: 0,
    style: 'march',
    jingle: 'eighths',
    repeat: 1,
    melody: JB_CHORUS + JB_VERSE + JB_CHORUS,
    chords: JB_CHORUS_CHORDS + JB_VERSE_CHORDS + JB_CHORUS_CHORDS,
  },
  {
    id: 'elochka',
    title: 'В лесу родилась ёлочка',
    subtitle: 'Л. Бекман · народная любимица',
    emoji: '🎄',
    bpm: 112,
    beatsPerBar: 2,
    pickup: 1,
    style: 'polka',
    jingle: 'beats',
    repeat: 3,
    melody:
      'G4:0.5 E5:0.5 | E5:0.5 D5:0.5 E5:0.5 C5:0.5 | G4:0.5 G4:0.25 G4:0.25 G4:0.5 E5:0.5 | ' +
      'E5:0.5 F5:0.5 D5:0.5 G5:0.5 | G5:1.5 G5:0.5 | A4:0.5 A4:0.5 F5:0.5 F5:0.5 | ' +
      'E5:0.5 D5:0.5 C5:0.5 G4:0.5 | E5:0.5 E5:0.5 D5:0.5 E5:0.5 | C5:1.5 C5:0.5 | ' +
      'A4:0.5 A4:0.5 F5:0.5 F5:0.5 | E5:0.5 D5:0.5 C5:0.5 G4:0.5 | E5:0.5 E5:0.5 D5:0.5 E5:0.5 | C5:1',
    chords: 'C:1 | C:2 | C:2 | C:1 G7:1 | G:2 | F:2 | C:2 | C:1 G7:1 | C:2 | F:2 | C:2 | C:1 G7:1 | C:1',
  },
  {
    id: 'wewish',
    title: 'We Wish You a Merry Christmas',
    subtitle: 'Весёлого Рождества · английская',
    emoji: '🎅',
    bpm: 168,
    beatsPerBar: 3,
    pickup: 1,
    style: 'waltz',
    jingle: 'none',
    repeat: 3,
    melody:
      'G4:1 | C5:1 C5:0.5 D5:0.5 C5:0.5 B4:0.5 | A4:1 A4:1 A4:1 | D5:1 D5:0.5 E5:0.5 D5:0.5 C5:0.5 | ' +
      'B4:1 G4:1 G4:1 | E5:1 E5:0.5 F5:0.5 E5:0.5 D5:0.5 | C5:1 A4:1 G4:0.5 G4:0.5 | A4:1 D5:1 B4:1 | ' +
      'C5:2 G4:1 | C5:1 C5:1 C5:1 | B4:2 B4:1 | C5:1 B4:1 A4:1 | G4:2 D5:1 | E5:1 D5:1 C5:1 | ' +
      'G5:1 G4:1 G4:0.5 G4:0.5 | A4:1 D5:1 B4:1 | C5:2',
    chords:
      'C:1 | C:3 | F:3 | D7:3 | G:3 | E7:3 | Am:3 | F:1 G7:2 | C:3 | C:3 | G:3 | D7:3 | G:3 | C:3 | C:3 | F:1 G7:2 | C:2',
  },
  {
    id: 'silent',
    title: 'Тихая ночь',
    subtitle: 'Silent Night · Ф. Грубер',
    emoji: '✨',
    bpm: 88,
    beatsPerBar: 3,
    pickup: 0,
    style: 'arpeggio',
    jingle: 'none',
    soft: true,
    transpose: 12,
    repeat: 1,
    melody:
      'G4:1.5 A4:0.5 G4:1 | E4:3 | G4:1.5 A4:0.5 G4:1 | E4:3 | D5:2 D5:1 | B4:3 | C5:2 C5:1 | G4:3 | ' +
      'A4:2 A4:1 | C5:1.5 B4:0.5 A4:1 | G4:1.5 A4:0.5 G4:1 | E4:3 | A4:2 A4:1 | C5:1.5 B4:0.5 A4:1 | ' +
      'G4:1.5 A4:0.5 G4:1 | E4:3 | D5:2 D5:1 | F5:1.5 D5:0.5 B4:1 | C5:3 | E5:3 | ' +
      'C5:1.5 G4:0.5 E4:1 | G4:1.5 F4:0.5 D4:1 | C4:3 | R:3',
    chords:
      'C:3 C:3 C:3 C:3 G:3 G:3 C:3 C:3 F:3 F:3 C:3 C:3 F:3 F:3 C:3 C:3 G:3 G7:3 C:3 C:3 C:3 G7:3 C:3 C:3',
  },
];

export const SONGS: Song[] = DEFS.map(compile);
