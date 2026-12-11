/**
 * Весь звук игры генерируется кодом: Web Audio API, синусы, треугольники и шум.
 * Никаких аудиофайлов и внешних SDK — офлайн и без авторских прав.
 */

type Ctx = AudioContext & { _noise?: AudioBuffer };

class SoundEngine {
  private ctx: Ctx | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicTok = 0;
  private drone: { osc: OscillatorNode; gain: GainNode }[] = [];
  soundOn = true;
  musicOn = true;
  volume = 0.6;

  private ensure(): Ctx | null {
    if (this.ctx) return this.ctx;
    try {
      const W = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
      const Ctor = W.AudioContext ?? W.webkitAudioContext;
      if (!Ctor) return null;
      const ctx = new Ctor() as Ctx;
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = 0.7;
      this.master.connect(ctx.destination);
      this.musicGain = ctx.createGain();
      this.musicGain.gain.value = this.musicOn ? 0.16 : 0;
      this.musicGain.connect(this.master);
      this.sfxGain = ctx.createGain();
      this.sfxGain.gain.value = 0.9;
      this.sfxGain.connect(this.master);
      return ctx;
    } catch {
      return null;
    }
  }

  /** Разбудить контекст после первого касания (требование мобильных браузеров). */
  async unlock() {
    const ctx = this.ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        /* пользователь ещё не коснулся экрана */
      }
    }
  }

  setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  setSound(on: boolean) {
    this.soundOn = on;
  }

  setMusic(on: boolean) {
    this.musicOn = on;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(on ? 0.16 : 0, this.ctx.currentTime, 0.2);
    }
    if (on) this.startMusic();
    else this.stopMusic();
  }

  private noiseBuffer(ctx: Ctx): AudioBuffer {
    if (ctx._noise) return ctx._noise;
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    ctx._noise = buf;
    return buf;
  }

  /** Тон с мягкой атакой — базовый кирпич всех звуков. */
  private tone(freq: number, dur: number, type: OscillatorType, gain: number, when = 0, glideTo?: number) {
    const ctx = this.ensure();
    if (!ctx || !this.sfxGain || !this.soundOn) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, glideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  /** Шумовой всплеск: ветер, огонь, удар. */
  private hiss(dur: number, gain: number, freq: number, when = 0, q = 0.8) {
    const ctx = this.ensure();
    if (!ctx || !this.sfxGain || !this.soundOn) return;
    const t = ctx.currentTime + when;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(ctx);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(g).connect(this.sfxGain);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  tap() {
    this.tone(440, 0.06, 'triangle', 0.16);
    this.tone(660, 0.05, 'sine', 0.08, 0.02);
  }

  softTap() {
    this.tone(320, 0.045, 'sine', 0.09);
  }

  choice() {
    this.tone(392, 0.12, 'triangle', 0.14);
    this.tone(523.25, 0.16, 'sine', 0.1, 0.05);
  }

  bad() {
    this.tone(180, 0.35, 'sawtooth', 0.09, 0, 110);
    this.hiss(0.3, 0.05, 220);
  }

  good() {
    this.tone(523.25, 0.18, 'triangle', 0.11);
    this.tone(659.25, 0.22, 'triangle', 0.09, 0.06);
    this.tone(783.99, 0.3, 'sine', 0.08, 0.12);
  }

  page() {
    this.hiss(0.16, 0.09, 2600, 0, 1.4);
  }

  stat() {
    this.tone(880, 0.09, 'sine', 0.07);
  }

  /** Дальний удар колокола — для переходов актов. */
  bell() {
    this.tone(110, 1.6, 'sine', 0.18);
    this.tone(165, 1.4, 'sine', 0.1, 0.02);
    this.tone(220, 1.1, 'sine', 0.06, 0.04);
    this.hiss(1.2, 0.04, 300);
  }

  /** Гул зимы: две низкие ноты, слегка расстроенные. */
  startMusic() {
    const ctx = this.ensure();
    if (!ctx || !this.musicGain || !this.musicOn) return;
    if (this.musicTimer !== null) return;
    const build = () => {
      const c = this.ensure();
      if (!c || !this.musicGain) return;
      const base = [55, 82.41]; // A1 и E2 — квинта без терции: ни мажор, ни минор
      this.drone = base.map((f, i) => {
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = i === 0 ? 'sine' : 'triangle';
        osc.frequency.value = f;
        gain.gain.value = i === 0 ? 0.22 : 0.09;
        const lfo = c.createOscillator();
        const lfoGain = c.createGain();
        lfo.frequency.value = 0.07 + i * 0.03;
        lfoGain.gain.value = 0.05;
        lfo.connect(lfoGain).connect(gain.gain);
        lfo.start();
        osc.connect(gain).connect(this.musicGain!);
        osc.start();
        return { osc, gain };
      });
    };
    build();
    // Редкие ноты-капли поверх гула: соль, зима, одиночество
    const notes = [329.63, 392, 440, 494, 329.63, 293.66];
    let idx = 0;
    this.musicTimer = window.setInterval(() => {
      if (!this.musicOn || !this.ctx || !this.musicGain) return;
      const c = this.ctx;
      const f = notes[idx % notes.length];
      idx++;
      const t = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.05, t + 0.9);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 4.5);
      osc.connect(g).connect(this.musicGain);
      osc.start(t);
      osc.stop(t + 4.6);
    }, 7000);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.drone.forEach(({ osc }) => {
      try {
        osc.stop();
      } catch {
        /* уже остановлен */
      }
    });
    this.drone = [];
  }

  /** Уважаем беззвучный режим: если звук не включён явно, стартуем тихо. */
  pauseAll() {
    this.stopMusic();
  }

  resumeMusic() {
    if (this.musicOn) this.startMusic();
  }

  bump() {
    this.musicTok++;
  }
}

export const sound = new SoundEngine();
