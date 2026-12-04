import { useEffect, useRef } from 'react';

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  phase: number;
  amp: number;
  freq: number;
  o: number;
}

export default function Snowfall({ className = 'z-[1]' }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let w = 0;
    let h = 0;
    let raf = 0;
    let last = performance.now();
    let flakes: Flake[] = [];

    const make = (initial: boolean): Flake => {
      const r = 0.6 + Math.pow(Math.random(), 2.2) * 3.2;
      return {
        x: Math.random() * w,
        y: initial ? Math.random() * h : -10 - Math.random() * 40,
        r,
        vy: 0.35 + r * 0.32 + Math.random() * 0.3,
        phase: Math.random() * Math.PI * 2,
        amp: 0.3 + Math.random() * 0.9,
        freq: 0.6 + Math.random() * 1.2,
        o: 0.35 + Math.random() * 0.55,
      };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.round(Math.min(230, (w * h) / 8000) * (reduce ? 0.3 : 1));
      if (flakes.length < target) flakes = flakes.concat(Array.from({ length: target - flakes.length }, () => make(true)));
      else flakes.length = target;
    };

    const frame = (now: number) => {
      const dt = Math.min(3, (now - last) / 16.67);
      last = now;
      const t = now / 1000;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      for (const f of flakes) {
        f.y += f.vy * dt;
        f.x += (Math.sin(t * f.freq + f.phase) * f.amp * 0.5 + 0.15) * dt;
        if (f.y > h + 8) Object.assign(f, make(false));
        if (f.x > w + 8) f.x = -8;
        else if (f.x < -8) f.x = w + 8;
        ctx.globalAlpha = f.o;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };

    resize();
    window.addEventListener('resize', resize);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className={`pointer-events-none fixed inset-0 ${className}`} />;
}
