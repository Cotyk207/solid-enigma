import { SONGS, type NoteEvent, type Song } from './songs';

export interface MusicState {
  playing: boolean;
  songIndex: number;
  volume: number;
  everPlayed: boolean;
  supported: boolean;
}

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

type AudioWindow = { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
const audioWindow = () => window as unknown as AudioWindow;

/**
 * Tiny synthesizer + lookahead scheduler.
 * Bells, bass, plucked chords and sleigh bells are generated in real time with Web Audio API —
 * no audio files needed.
 */
class MusicEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private reverbIn: GainNode | null = null;
  private wet: GainNode | null = null;
  private dry: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private timer: number | null = null;
  private songStart = 0;
  private eventIdx = 0;
  private pass = 0;
  private token = 0;
  private state: MusicState;
  private listeners = new Set<() => void>();

  constructor() {
    const w = audioWindow();
    const supported = !!(w.AudioContext || w.webkitAudioContext);
    let volume = 0.7;
    try {
      const v = parseFloat(localStorage.getItem('ny-volume') ?? '');
      if (!Number.isNaN(v)) volume = Math.min(1, Math.max(0, v));
    } catch {
      /* ignore */
    }
    this.state = { playing: false, songIndex: 0, volume, everPlayed: false, supported };
    const stopOnLeave = () => {
      if (!this.state.playing && this.ctx?.state !== 'running') return;
      this.token++;
      this.stopVoices(true);
      if (this.state.playing) this.update({ playing: false });
      if (this.ctx && this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopOnLeave();
    });
    window.addEventListener('pagehide', stopOnLeave);
    window.addEventListener('beforeunload', stopOnLeave);
    document.addEventListener('freeze', stopOnLeave);
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };

  getSnapshot = () => this.state;

  private update(patch: Partial<MusicState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((l) => l());
  }

  private init(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const w = audioWindow();
    const AC = w.AudioContext || w.webkitAudioContext;
    if (!AC) return null;
    try {
      // iOS: play even when the silent switch is on
      const nav = navigator as Navigator & { audioSession?: { type: string } };
      if (nav.audioSession) nav.audioSession.type = 'playback';
    } catch {
      /* ignore */
    }
    const ctx = new AC();

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 20;
    comp.ratio.value = 3.5;
    comp.attack.value = 0.004;
    comp.release.value = 0.25;
    comp.connect(ctx.destination);

    const master = ctx.createGain();
    master.gain.value = this.state.volume;
    master.connect(comp);

    const conv = ctx.createConvolver();
    conv.buffer = this.impulse(ctx, 2.8, 2.6);
    const revOut = ctx.createGain();
    revOut.gain.value = 0.34;
    conv.connect(revOut);
    revOut.connect(master);
    const reverbIn = ctx.createGain();
    reverbIn.connect(conv);

    const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    this.ctx = ctx;
    this.master = master;
    this.reverbIn = reverbIn;
    this.noise = nb;
    return ctx;
  }

  private impulse(ctx: AudioContext, seconds: number, decay: number) {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  /* ---------------- public API ---------------- */

  async play(index?: number) {
    const ctx = this.init();
    if (!ctx) return;
    const token = ++this.token;
    if (ctx.state !== 'running') {
      try {
        await ctx.resume();
      } catch {
        /* ignore */
      }
    }
    if (token !== this.token || document.hidden) return;
    this.stopVoices();
    if (typeof index === 'number' && index >= 0 && index < SONGS.length) this.update({ songIndex: index });

    const wet = ctx.createGain();
    const dry = ctx.createGain();
    wet.connect(this.master!);
    wet.connect(this.reverbIn!);
    dry.connect(this.master!);
    this.wet = wet;
    this.dry = dry;

    this.songStart = ctx.currentTime + 0.08;
    this.eventIdx = 0;
    this.pass = 0;
    this.update({ playing: true, everPlayed: true });
    this.tick();
    this.timer = window.setInterval(this.tick, 50);
  }

  pause() {
    this.token++;
    this.stopVoices();
    this.update({ playing: false });
  }

  toggle() {
    if (this.state.playing) this.pause();
    else void this.play();
  }

  next() {
    const i = (this.state.songIndex + 1) % SONGS.length;
    if (this.state.playing) void this.play(i);
    else this.update({ songIndex: i });
  }

  select(i: number) {
    if (this.state.playing && i === this.state.songIndex) return;
    void this.play(i);
  }

  setVolume(v: number) {
    const vol = Math.min(1, Math.max(0, v));
    this.update({ volume: vol });
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.05);
    try {
      localStorage.setItem('ny-volume', String(vol));
    } catch {
      /* ignore */
    }
  }

  /* ---------------- scheduler ---------------- */

  private stopVoices(immediate = false) {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const bus of [this.wet, this.dry]) {
      if (!bus) continue;
      bus.gain.cancelScheduledValues(now);
      if (immediate) {
        bus.gain.setValueAtTime(0, now);
        try {
          bus.disconnect();
        } catch {
          /* ignore */
        }
      } else {
        bus.gain.setValueAtTime(bus.gain.value, now);
        bus.gain.linearRampToValueAtTime(0, now + 0.2);
        window.setTimeout(() => {
          try {
            bus.disconnect();
          } catch {
            /* ignore */
          }
        }, 600);
      }
    }
    this.wet = null;
    this.dry = null;
  }

  private tick = () => {
    const ctx = this.ctx;
    if (!ctx || !this.state.playing || !this.wet || document.hidden) return;
    const horizon = ctx.currentTime + 0.3;
    for (let guard = 0; guard < 500; guard++) {
      const song = SONGS[this.state.songIndex];
      const spb = 60 / song.bpm;
      if (this.eventIdx >= song.events.length) {
        const end = this.songStart + song.length * spb;
        if (end > horizon) return;
        if (this.pass + 1 < song.repeat) {
          this.pass++;
          this.songStart = end;
        } else {
          this.pass = 0;
          this.songStart = end + 1.1;
          this.update({ songIndex: (this.state.songIndex + 1) % SONGS.length });
        }
        this.eventIdx = 0;
        continue;
      }
      const ev = song.events[this.eventIdx];
      const t = this.songStart + ev.time * spb;
      if (t > horizon) return;
      if (t > ctx.currentTime - 0.05) this.voice(ev, Math.max(t, ctx.currentTime + 0.005), spb, song);
      this.eventIdx++;
    }
  };

  /* ---------------- instruments ---------------- */

  private voice(ev: NoteEvent, t: number, spb: number, song: Song) {
    switch (ev.inst) {
      case 'lead':
        this.bell(t, mtof(ev.midi), ev.dur * spb, ev.vel, !!song.soft);
        break;
      case 'bass':
        this.bass(t, mtof(ev.midi), ev.dur * spb, ev.vel);
        break;
      case 'pluck':
        this.pluck(t, mtof(ev.midi), ev.dur * spb, ev.vel);
        break;
      case 'jingle':
        this.jingle(t, ev.vel);
        break;
    }
  }

  private env(g: GainNode, t: number, peak: number, attack: number, end: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
  }

  private bell(t: number, f: number, dur: number, vel: number, soft: boolean) {
    const ctx = this.ctx!;
    const out = ctx.createGain();
    out.gain.value = (soft ? 0.19 : 0.15) * vel;
    out.connect(this.wet!);
    const len = Math.min(2.6, Math.max(0.8, dur * 2.4));
    const partials: [number, number, number][] = soft
      ? [
          [1, 1, 1],
          [2, 0.22, 0.55],
          [3, 0.05, 0.3],
        ]
      : [
          [1, 1, 1],
          [2, 0.45, 0.6],
          [3, 0.16, 0.35],
          [4.2, 0.07, 0.22],
          [5.4, 0.04, 0.14],
        ];
    let longest: OscillatorNode | null = null;
    let longestEnd = 0;
    for (const [ratio, amp, dec] of partials) {
      const freq = f * ratio;
      if (freq > 15000) continue;
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = freq;
      const g = ctx.createGain();
      const end = t + len * dec;
      this.env(g, t, amp, 0.005, end);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(end + 0.05);
      if (end > longestEnd) {
        longestEnd = end;
        longest = o;
      }
    }
    if (longest) longest.onended = () => out.disconnect();
  }

  private bass(t: number, f: number, dur: number, vel: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = f;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    const g = ctx.createGain();
    const end = t + Math.max(0.2, dur * 0.95);
    this.env(g, t, 0.34 * vel, 0.012, end);
    o.connect(lp);
    lp.connect(g);
    g.connect(this.dry!);
    o.start(t);
    o.stop(end + 0.05);
    o.onended = () => g.disconnect();
  }

  private pluck(t: number, f: number, dur: number, vel: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = f;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2600;
    const g = ctx.createGain();
    const end = t + Math.min(1.4, Math.max(0.16, dur * 0.9));
    this.env(g, t, 0.06 * vel, 0.006, end);
    o.connect(lp);
    lp.connect(g);
    g.connect(this.wet!);
    o.start(t);
    o.stop(end + 0.05);
    o.onended = () => g.disconnect();
  }

  private jingle(t: number, vel: number) {
    const ctx = this.ctx!;
    if (!this.noise) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7000;
    const pk = ctx.createBiquadFilter();
    pk.type = 'peaking';
    pk.frequency.value = 9500;
    pk.gain.value = 6;
    const g = ctx.createGain();
    const peak = 0.075 * vel;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.003);
    g.gain.exponentialRampToValueAtTime(peak * 0.25, t + 0.02);
    g.gain.exponentialRampToValueAtTime(peak * 0.7, t + 0.028);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    src.connect(hp);
    hp.connect(pk);
    pk.connect(g);
    g.connect(this.wet!);
    src.start(t, Math.random() * 0.5, 0.15);
    src.onended = () => g.disconnect();
  }
}

export const music = new MusicEngine();
