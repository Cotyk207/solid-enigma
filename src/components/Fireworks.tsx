import { useEffect, useRef } from 'react';
import { FIREWORKS_EVENT } from '../lib/fireworks';

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hue: number;
  trail: [number, number][];
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hue: number;
  sat: number;
  light: number;
  life: number;
  max: number;
  size: number;
  drag: number;
  glitter: boolean;
}

interface Flash {
  x: number;
  y: number;
  r: number;
  life: number;
}

const G = 0.11;

export default function Fireworks() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let raf = 0;
    let running = false;
    let last = 0;
    const rockets: Rocket[] = [];
    let sparks: Spark[] = [];
    const flashes: Flash[] = [];
    let queue: number[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = 'round';
    };

    const spawn = () => {
      const x = w * (0.12 + Math.random() * 0.76);
      const targetY = h * (0.1 + Math.random() * 0.32);
      rockets.push({
        x,
        y: h + 5,
        vx: (Math.random() - 0.5) * 1.2,
        vy: -Math.sqrt(2 * G * (h - targetY)),
        hue: Math.floor(Math.random() * 360),
        trail: [],
      });
    };

    const explode = (r: Rocket) => {
      const ring = Math.random() < 0.3;
      const multi = Math.random() < 0.3;
      const gold = Math.random() < 0.18;
      const count = 80 + Math.floor(Math.random() * 50);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + Math.random() * 0.1;
        const sp = ring ? 4.2 + Math.random() * 0.4 : Math.pow(Math.random(), 0.45) * (3.4 + Math.random() * 2.6);
        sparks.push({
          x: r.x,
          y: r.y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          hue: gold ? 42 + Math.random() * 10 : multi ? Math.floor(Math.random() * 360) : r.hue + (Math.random() * 30 - 15),
          sat: gold ? 95 : 100,
          light: gold ? 62 : 60 + Math.random() * 15,
          life: 0,
          max: (gold ? 95 : 60) + Math.random() * 35,
          size: 1.4 + Math.random() * 1.4,
          drag: gold ? 0.962 : 0.974,
          glitter: gold || Math.random() < 0.25,
        });
      }
      flashes.push({ x: r.x, y: r.y, r: 70 + Math.random() * 40, life: 1 });
    };

    const frame = (now: number) => {
      const dt = last ? Math.min(2.5, (now - last) / 16.67) : 1;
      last = now;
      while (queue.length && queue[0] <= now) {
        queue.shift();
        spawn();
      }

      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';

      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        g.addColorStop(0, `rgba(255,240,220,${0.35 * f.life})`);
        g.addColorStop(1, 'rgba(255,240,220,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
        f.life -= 0.08 * dt;
        if (f.life <= 0) flashes.splice(i, 1);
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push([r.x, r.y]);
        if (r.trail.length > 10) r.trail.shift();
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.vy += G * dt;
        ctx.strokeStyle = `hsla(${r.hue},100%,75%,0.85)`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(r.trail[0][0], r.trail[0][1]);
        for (const [x, y] of r.trail) ctx.lineTo(x, y);
        ctx.lineTo(r.x, r.y);
        ctx.stroke();
        ctx.fillStyle = '#fff8e1';
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        if (r.vy >= -0.6) {
          explode(r);
          rockets.splice(i, 1);
        }
      }

      const alive: Spark[] = [];
      for (const s of sparks) {
        const drag = Math.pow(s.drag, dt);
        s.vx *= drag;
        s.vy = s.vy * drag + G * 0.45 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life += dt;
        const k = 1 - s.life / s.max;
        if (k <= 0) continue;
        let a = Math.min(1, k * 1.4);
        if (s.glitter && k < 0.6 && Math.random() < 0.5) a *= 0.2;
        ctx.strokeStyle = `hsla(${s.hue},${s.sat}%,${s.light}%,${a})`;
        ctx.lineWidth = s.size;
        ctx.beginPath();
        ctx.moveTo(s.x - s.vx * 2.2, s.y - s.vy * 2.2);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
        alive.push(s);
      }
      sparks = alive;
      ctx.globalCompositeOperation = 'source-over';

      if (rockets.length || sparks.length || queue.length || flashes.length) {
        raf = requestAnimationFrame(frame);
      } else {
        running = false;
        last = 0;
        ctx.clearRect(0, 0, w, h);
      }
    };

    const start = () => {
      if (running) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(frame);
    };

    const onLaunch = (e: Event) => {
      const detail = (e as CustomEvent<{ count?: number }>).detail;
      const count = Math.min(30, Math.max(1, detail?.count ?? 6));
      let t = performance.now();
      for (let i = 0; i < count; i++) {
        if (i > 0) t += 180 + Math.random() * 380;
        queue.push(t);
      }
      queue = queue.sort((a, b) => a - b);
      start();
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener(FIREWORKS_EVENT, onLaunch);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener(FIREWORKS_EVENT, onLaunch);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-40" />;
}
