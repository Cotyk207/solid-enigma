import { memo, type ReactElement } from 'react';
import type { ArtKey, HouseId } from '../types';

/**
 * Вся графика — процедурная: силуэты, туман, снег, огонь, гербы.
 * Ни одного растрового файла: SVG + CSS, дружелюбно к 60 fps.
 */

const Noises = ({ id }: { id: string }) => (
  <defs>
    <filter id={`grain-${id}`} x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="7" />
      <feColorMatrix type="saturate" values="0" />
      <feComponentTransfer>
        <feFuncA type="linear" slope="0.22" />
      </feComponentTransfer>
    </filter>
    <filter id={`soft-${id}`}>
      <feGaussianBlur stdDeviation="14" />
    </filter>
    <filter id={`soft2-${id}`}>
      <feGaussianBlur stdDeviation="40" />
    </filter>
  </defs>
);

const Grain = ({ id, opacity = 0.5 }: { id: string; opacity?: number }) => (
  <rect x="0" y="0" width="400" height="700" filter={`url(#grain-${id})`} opacity={opacity} style={{ mixBlendMode: 'overlay' }} />
);

/** Снег: детерминированные частицы (без Math.random в рендере — не мигает). */
function Snow({ seed = 1, count = 46, slow = false }: { seed?: number; count?: number; slow?: boolean }) {
  const flakes = Array.from({ length: count }, (_, i) => {
    const a = (i * 37 + seed * 13) % 97;
    const b = (i * 53 + seed * 29) % 89;
    const x = (a / 97) * 400;
    const r = 0.6 + (b / 89) * 1.7;
    const dur = (slow ? 14 : 7) + (b / 89) * 9;
    const delay = -((a / 97) * dur);
    return { x, r, dur, delay, drift: ((b / 89) - 0.5) * 22 };
  });
  return (
    <g opacity={0.55}>
      {flakes.map((f, i) => (
        <circle key={i} cx={f.x} cy={-10} r={f.r} fill="#e8e2d4" opacity={0.35 + (i % 5) * 0.12}>
          <animateTransform
            attributeName="transform"
            type="translate"
            values={`0 -10; ${f.drift} 720`}
            dur={`${f.dur}s`}
            begin={`${f.delay}s`}
            repeatCount="indefinite"
          />
        </circle>
      ))}
    </g>
  );
}

/** Пепел: медленные серые хлопья вверх и в стороны. */
function Ash({ seed = 3 }: { seed?: number }) {
  const items = Array.from({ length: 26 }, (_, i) => {
    const a = (i * 41 + seed * 17) % 101;
    const b = (i * 31 + seed * 7) % 83;
    return {
      x: (a / 101) * 400,
      y: 120 + (b / 83) * 480,
      r: 0.7 + (b / 83) * 1.3,
      dur: 9 + (a / 101) * 8,
      delay: -((b / 83) * 12),
      drift: 14 + (a / 101) * 26,
    };
  });
  return (
    <g opacity={0.4}>
      {items.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={p.r} fill="#8a8374">
          <animateTransform
            attributeName="transform"
            type="translate"
            values={`0 0; ${p.drift} -180`}
            dur={`${p.dur}s`}
            begin={`${p.delay}s`}
            repeatCount="indefinite"
          />
          <animate attributeName="opacity" values="0;0.8;0" dur={`${p.dur}s`} begin={`${p.delay}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </g>
  );
}

/** Огонь: три языка пламени, колышутся. */
function Flame({ x, y, s = 1, hue = 'ember' }: { x: number; y: number; s?: number; hue?: 'ember' | 'gold' | 'red' }) {
  const c1 = hue === 'gold' ? '#f2d38a' : hue === 'red' ? '#d4483c' : '#e8914a';
  const c2 = hue === 'gold' ? '#c9a961' : hue === 'red' ? '#8c2f2b' : '#c96b3a';
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0-38C9-24 15-14 15-4 15 8 8 16 0 16-8 16-15 8-15-4-15-13-9-22-4-30-2-34 0-36 0-38z" fill={c2} opacity="0.85">
        <animateTransform attributeName="transform" type="scale" values="1 1;0.9 1.08;1 0.96;1 1" dur="1.6s" repeatCount="indefinite" />
      </path>
      <path d="M0-22C6-13 9-8 9-2 9 5 5 10 0 10-5 10-9 5-9-2-9-8-4-16 0-22z" fill={c1} opacity="0.9">
        <animate attributeName="opacity" values="0.7;1;0.8;0.7" dur="1.1s" repeatCount="indefinite" />
      </path>
    </g>
  );
}

/* ============================ Пейзажи ============================ */

function Marsh({ id }: { id: string }) {
  return (
    <>
      <Noises id={id} />
      <defs>
        <linearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a3330" />
          <stop offset="0.45" stopColor="#3d4640" />
          <stop offset="1" stopColor="#6c7264" />
        </linearGradient>
        <linearGradient id={`pool-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8d9788" />
          <stop offset="1" stopColor="#2a312d" />
        </linearGradient>
      </defs>
      <rect width="400" height="700" fill={`url(#sky-${id})`} />
      <circle cx="290" cy="150" r="120" fill="#c9a961" opacity="0.13" filter={`url(#soft2-${id})`} />
      <circle cx="290" cy="150" r="34" fill="#e8e2d4" opacity="0.22" filter={`url(#soft-${id})`} />
      {/* дальние хребты */}
      <path d="M0 330 L70 250 L120 292 L180 214 L240 288 L300 236 L360 300 L400 262 L400 700 L0 700Z" fill="#232a26" opacity="0.9" />
      <path d="M0 390 L60 330 L130 388 L200 320 L280 396 L340 340 L400 392 L400 700 L0 700Z" fill="#1b201d" opacity="0.95" />
      {/* соляные ямы */}
      <path d="M0 470 C80 440 160 500 250 468 C320 444 370 470 400 456 L400 700 L0 700Z" fill="#0f1210" />
      <ellipse cx="140" cy="540" rx="120" ry="26" fill={`url(#pool-${id})`} opacity="0.55" />
      <ellipse cx="300" cy="600" rx="140" ry="30" fill={`url(#pool-${id})`} opacity="0.35" />
      <ellipse cx="200" cy="520" rx="60" ry="10" fill="#e8e2d4" opacity="0.1" />
      {/* жерди и вешала */}
      <g stroke="#0b0d0c" strokeWidth="2.4" opacity="0.9">
        <path d="M60 512 V420 M60 430 L90 452 M60 448 L34 466" />
        <path d="M330 520 V440 M330 452 L356 470" />
      </g>
      <Flame x={140} y={556} s={1.05} />
      <Flame x={300} y={614} s={0.7} hue="red" />
      <rect width="400" height="700" fill="#0b0f0d" opacity="0.18" />
      <Snow seed={2} count={34} />
      <Grain id={id} opacity={0.45} />
    </>
  );
}

function Weirwood({ id }: { id: string }) {
  return (
    <>
      <Noises id={id} />
      <defs>
        <linearGradient id={`wsky-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#151b1c" />
          <stop offset="0.6" stopColor="#2b3230" />
          <stop offset="1" stopColor="#4a4a40" />
        </linearGradient>
      </defs>
      <rect width="400" height="700" fill={`url(#wsky-${id})`} />
      <circle cx="200" cy="210" r="160" fill="#8fb9c9" opacity="0.06" filter={`url(#soft2-${id})`} />
      <g stroke="#0d1110" fill="none" strokeLinecap="round">
        <path d="M200 640 C190 520 214 470 196 380" strokeWidth="26" />
        <path d="M196 400 C150 360 120 330 96 272" strokeWidth="12" />
        <path d="M198 386 C240 348 282 330 316 268" strokeWidth="11" />
        <path d="M150 344 C126 300 108 286 78 258" strokeWidth="6" />
        <path d="M252 336 C286 306 306 290 344 268" strokeWidth="6" />
        <path d="M196 300 C186 250 190 214 176 168" strokeWidth="7" />
        <path d="M100 280 C90 246 96 224 78 196" strokeWidth="4" />
        <path d="M318 276 C330 240 322 218 340 190" strokeWidth="4" />
      </g>
      {/* лицо на коре */}
      <g fill="#0a0d0c">
        <ellipse cx="196" cy="470" rx="6" ry="9" />
        <ellipse cx="214" cy="470" rx="6" ry="9" />
        <path d="M198 505 C204 512 210 512 214 506" stroke="#0a0d0c" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
      {/* красная листва — редкая, как кровь */}
      <g fill="#7a2a26" opacity="0.85">
        <circle cx="96" cy="266" r="13" />
        <circle cx="120" cy="244" r="9" />
        <circle cx="316" cy="262" r="12" />
        <circle cx="292" cy="238" r="8" />
        <circle cx="176" cy="162" r="10" />
        <circle cx="78" cy="192" r="7" />
        <circle cx="342" cy="186" r="7" />
        <circle cx="206" cy="140" r="6" />
      </g>
      <path d="M0 660 C90 640 160 672 240 656 C320 640 360 662 400 650 L400 700 L0 700Z" fill="#0b0e0d" />
      <Snow seed={5} count={30} slow />
      <Grain id={id} opacity={0.4} />
    </>
  );
}

function Hall({ id }: { id: string }) {
  return (
    <>
      <Noises id={id} />
      <defs>
        <radialGradient id={`fire-${id}`} cx="0.5" cy="0.62" r="0.55">
          <stop offset="0" stopColor="#c9a961" stopOpacity="0.5" />
          <stop offset="0.5" stopColor="#8c5a2b" stopOpacity="0.14" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="700" fill="#0e0c0b" />
      {/* каменные стены */}
      <g stroke="#1b1816" strokeWidth="1">
        {Array.from({ length: 12 }, (_, r) => (
          <line key={r} x1="0" y1={80 + r * 46} x2="400" y2={80 + r * 46} />
        ))}
        {Array.from({ length: 9 }, (_, c) => (
          <line key={c} x1={c * 50 + (c % 2 ? 24 : 0)} y1="80" x2={c * 50 + (c % 2 ? 24 : 0)} y2="600" />
        ))}
      </g>
      {/* колонны */}
      <rect x="26" y="90" width="30" height="540" fill="#161312" />
      <rect x="344" y="90" width="30" height="540" fill="#161312" />
      <rect x="22" y="76" width="38" height="16" fill="#1d1917" />
      <rect x="340" y="76" width="38" height="16" fill="#1d1917" />
      {/* знамёна */}
      <g>
        <path d="M150 96 h40 v120 l-20 -16 -20 16z" fill="#2b4a42" opacity="0.65" />
        <path d="M214 96 h40 v130 l-20 -16 -20 16z" fill="#3a2b2b" opacity="0.6" />
      </g>
      <ellipse cx="200" cy="470" rx="300" ry="300" fill={`url(#fire-${id})`} />
      {/* очаг */}
      <path d="M0 640 L400 640 L400 700 L0 700Z" fill="#0a0908" />
      <rect x="150" y="600" width="100" height="14" fill="#1c1916" />
      <Flame x={200} y={612} s={1.5} hue="gold" />
      <Flame x={176} y={614} s={1} />
      <Flame x={226} y={614} s={0.9} hue="red" />
      <Ash seed={4} />
      <Grain id={id} opacity={0.42} />
    </>
  );
}

function Night({ id }: { id: string }) {
  return (
    <>
      <Noises id={id} />
      <defs>
        <linearGradient id={`nsky-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#070b10" />
          <stop offset="0.55" stopColor="#101a22" />
          <stop offset="1" stopColor="#1c2a2e" />
        </linearGradient>
      </defs>
      <rect width="400" height="700" fill={`url(#nsky-${id})`} />
      {/* луна сквозь облака */}
      <circle cx="300" cy="120" r="52" fill="#dfe6e2" opacity="0.14" filter={`url(#soft2-${id})`} />
      <circle cx="300" cy="120" r="22" fill="#e8e2d4" opacity="0.5" />
      <ellipse cx="250" cy="140" rx="120" ry="16" fill="#16212a" opacity="0.75" />
      <ellipse cx="330" cy="170" rx="90" ry="11" fill="#16212a" opacity="0.6" />
      {/* стена */}
      <path d="M0 430 L400 380 L400 700 L0 700Z" fill="#10161a" />
      <path d="M0 430 L400 380 L400 392 L0 442Z" fill="#2b3a3e" opacity="0.55" />
      {/* зубцы */}
      <g fill="#0c1114">
        {Array.from({ length: 14 }, (_, i) => (
          <rect key={i} x={i * 30} y={400 - i * 3.4} width="16" height="18" />
        ))}
      </g>
      {/* ворота */}
      <path d="M170 700 V560 a30 30 0 0 1 60 0 V700Z" fill="#05080a" />
      <g stroke="#3a4a4d" strokeWidth="1.6" opacity="0.8">
        <path d="M174 600 h52 M174 630 h52 M174 660 h52" />
      </g>
      {/* фигура у ворот */}
      <g fill="#05080a">
        <circle cx="200" cy="546" r="6" />
        <path d="M194 552 h12 l3 40 h-18z" />
      </g>
      <circle cx="200" cy="556" r="26" fill="#e8e2d4" opacity="0.07" filter={`url(#soft-${id})`} />
      <Snow seed={7} count={52} />
      <Grain id={id} opacity={0.4} />
    </>
  );
}

function Sea({ id }: { id: string }) {
  return (
    <>
      <Noises id={id} />
      <defs>
        <linearGradient id={`ssky-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c3844" />
          <stop offset="0.5" stopColor="#4f5e63" />
          <stop offset="1" stopColor="#79837d" />
        </linearGradient>
        <linearGradient id={`sea-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#54605e" />
          <stop offset="1" stopColor="#16201f" />
        </linearGradient>
      </defs>
      <rect width="400" height="700" fill={`url(#ssky-${id})`} />
      <path d="M0 380 C70 356 120 392 200 372 C280 352 340 386 400 366 L400 700 L0 700Z" fill={`url(#sea-${id})`} />
      <g stroke="#cfd6ce" strokeWidth="1.2" opacity="0.16">
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d={`M0 ${420 + i * 30} C80 ${410 + i * 30} 160 ${432 + i * 30} 240 ${420 + i * 30} C300 ${412 + i * 30} 350 ${430 + i * 30} 400 ${420 + i * 30}`} />
        ))}
      </g>
      {/* лодка */}
      <g fill="#0c1110">
        <path d="M150 500 C170 512 230 512 250 500 L240 516 C220 522 180 522 160 516Z" />
        <path d="M200 500 V440" stroke="#0c1110" strokeWidth="2.4" />
        <path d="M200 444 L232 496 L200 496Z" opacity="0.9" />
      </g>
      <Snow seed={11} count={26} slow />
      <Grain id={id} opacity={0.34} />
    </>
  );
}

function Road({ id }: { id: string }) {
  return (
    <>
      <Noises id={id} />
      <defs>
        <linearGradient id={`rsky-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a2224" />
          <stop offset="0.55" stopColor="#39433f" />
          <stop offset="1" stopColor="#7a7a6a" />
        </linearGradient>
      </defs>
      <rect width="400" height="700" fill={`url(#rsky-${id})`} />
      <circle cx="120" cy="300" r="80" fill="#c9a961" opacity="0.1" filter={`url(#soft2-${id})`} />
      <path d="M0 420 L80 350 L150 402 L230 320 L320 400 L400 356 L400 700 L0 700Z" fill="#1b211f" />
      {/* тракт */}
      <path d="M180 700 L196 470 L208 470 L250 700Z" fill="#2c2a24" opacity="0.75" />
      <path d="M0 470 C90 452 150 486 220 470 C300 452 360 480 400 468 L400 700 L0 700Z" fill="#121614" />
      {/* одинокие деревья */}
      <g stroke="#0a0d0c" strokeWidth="3" fill="none" strokeLinecap="round">
        <path d="M70 480 V410 M70 420 L54 400 M70 430 L88 406" />
        <path d="M340 492 V430 M340 442 L324 424 M340 450 L356 428" />
      </g>
      {/* повозка вдали */}
      <g fill="#080a09" opacity="0.9">
        <rect x="212" y="466" width="26" height="14" rx="2" />
        <circle cx="217" cy="482" r="4" />
        <circle cx="233" cy="482" r="4" />
      </g>
      <Snow seed={13} count={40} />
      <Grain id={id} opacity={0.38} />
    </>
  );
}

function City({ id }: { id: string }) {
  return (
    <>
      <Noises id={id} />
      <defs>
        <linearGradient id={`csky-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#12161a" />
          <stop offset="0.5" stopColor="#2c3338" />
          <stop offset="1" stopColor="#555d5b" />
        </linearGradient>
      </defs>
      <rect width="400" height="700" fill={`url(#csky-${id})`} />
      <circle cx="80" cy="140" r="60" fill="#e8e2d4" opacity="0.07" filter={`url(#soft2-${id})`} />
      {/* дома */}
      <g fill="#15181a">
        <path d="M0 470 h60 v-90 h40 v90 h30 v-130 h46 v130 h50 v-70 h44 v70 h40 v-110 h50 v110 h40 v230 H0Z" />
      </g>
      <g fill="#1d2124">
        <path d="M10 470 h44 v-70 h26 v70Z" />
        <path d="M200 470 h38 v-56 h24 v56Z" />
      </g>
      {/* свет в окнах */}
      <g fill="#c9a961" opacity="0.5">
        <rect x="24" y="416" width="7" height="10" />
        <rect x="42" y="440" width="7" height="10" />
        <rect x="140" y="380" width="7" height="10" />
        <rect x="158" y="404" width="7" height="10" opacity="0.35" />
        <rect x="290" y="390" width="7" height="10" />
        <rect x="330" y="420" width="7" height="10" opacity="0.3" />
      </g>
      {/* башня с орлом */}
      <g>
        <path d="M170 340 h50 v130 h-50Z" fill="#101315" />
        <path d="M162 340 L195 296 L228 340Z" fill="#191d1f" />
        <path d="M195 296 V266" stroke="#2b3335" strokeWidth="2" />
      </g>
      {/* площадь и толпа */}
      <path d="M0 560 L400 546 L400 700 L0 700Z" fill="#0b0d0e" />
      <g fill="#050707">
        {Array.from({ length: 16 }, (_, i) => (
          <ellipse key={i} cx={12 + i * 26} cy={600 + (i % 3) * 12} rx="7" ry="14" />
        ))}
      </g>
      <Snow seed={17} count={44} />
      <Grain id={id} opacity={0.45} />
    </>
  );
}

function Throne({ id }: { id: string }) {
  return (
    <>
      <Noises id={id} />
      <defs>
        <radialGradient id={`tg-${id}`} cx="0.5" cy="0.45" r="0.6">
          <stop offset="0" stopColor="#c9a961" stopOpacity="0.35" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="700" fill="#0a0908" />
      <ellipse cx="200" cy="380" rx="280" ry="280" fill={`url(#tg-${id})`} />
      {/* колонны тронного зала */}
      <g fill="#141110">
        <rect x="20" y="60" width="34" height="580" />
        <rect x="346" y="60" width="34" height="580" />
      </g>
      {/* трон: кованые мечи */}
      <g stroke="#3a332a" strokeWidth="5" fill="none" strokeLinecap="round">
        <path d="M200 250 V560 M160 250 V540 M240 250 V540 M130 300 V530 M270 300 V530" />
        <path d="M132 250 L268 250" strokeWidth="7" />
        <path d="M140 210 L260 210" strokeWidth="4" />
      </g>
      <g fill="#2a241c">
        {Array.from({ length: 9 }, (_, i) => (
          <circle key={i} cx={140 + i * 15} cy={210} r="3" />
        ))}
      </g>
      {/* соляная корона над троном */}
      <g fill="#c9a961" opacity="0.8">
        <path d="M170 150 h60 l-8 18 h-44Z" opacity="0.35" />
        <path d="M178 148 l10 -22 l12 22 l12 -22 l10 22Z" />
      </g>
      <Flame x={200} y={560} s={1.1} hue="gold" />
      <Flame x={152} y={566} s={0.8} />
      <Flame x={250} y={566} s={0.8} />
      <Ash seed={9} />
      <Grain id={id} opacity={0.45} />
    </>
  );
}

function Quarter({ id }: { id: string }) {
  return (
    <>
      <Noises id={id} />
      <rect width="400" height="700" fill="#0d0f0e" />
      <defs>
        <linearGradient id={`qg-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d0f0e" />
          <stop offset="1" stopColor="#232620" />
        </linearGradient>
      </defs>
      <rect width="400" height="700" fill={`url(#qg-${id})`} />
      {/* узкий переулок */}
      <path d="M0 700 L110 300 L150 300 L70 700Z" fill="#050605" />
      <path d="M400 700 L290 300 L250 300 L330 700Z" fill="#050605" />
      <g fill="#1a1c18">
        <rect x="0" y="250" width="110" height="450" />
        <rect x="290" y="250" width="110" height="450" />
      </g>
      {/* верёвки с бельём */}
      <g stroke="#3a3d34" strokeWidth="1.2">
        <path d="M110 330 L290 316" />
        <path d="M110 400 L290 390" />
      </g>
      <g fill="#2c2f28" opacity="0.9">
        <rect x="140" y="322" width="16" height="22" />
        <rect x="176" y="326" width="14" height="18" />
        <rect x="216" y="322" width="18" height="24" />
        <rect x="256" y="318" width="14" height="20" />
      </g>
      <Flame x={330} y={560} s={0.7} hue="gold" />
      <Ash seed={12} />
      <Grain id={id} opacity={0.5} />
    </>
  );
}

function Cell({ id }: { id: string }) {
  return (
    <>
      <Noises id={id} />
      <rect width="400" height="700" fill="#0c0b0a" />
      {/* решётка */}
      <g stroke="#242220" strokeWidth="7">
        {Array.from({ length: 7 }, (_, i) => (
          <line key={i} x1={34 + i * 56} y1="0" x2={34 + i * 56} y2="700" />
        ))}
        <line x1="0" y1="230" x2="400" y2="230" strokeWidth="4" />
        <line x1="0" y1="470" x2="400" y2="470" strokeWidth="4" />
      </g>
      <circle cx="200" cy="180" r="150" fill="#8fb9c9" opacity="0.05" filter={`url(#soft2-${id})`} />
      {/* свеча и стол в глубине */}
      <g>
        <rect x="150" y="520" width="110" height="10" fill="#1c1916" />
        <rect x="158" y="530" width="6" height="60" fill="#141210" />
        <rect x="246" y="530" width="6" height="60" fill="#141210" />
        <rect x="196" y="486" width="8" height="34" fill="#d8cdb2" opacity="0.8" />
        <Flame x={200} y={488} s={0.42} hue="gold" />
      </g>
      {/* свиток на столе */}
      <path d="M170 514 h64 v6 h-64Z" fill="#c3b696" opacity="0.8" />
      <Grain id={id} opacity={0.5} />
    </>
  );
}

function Pyre({ id }: { id: string }) {
  return (
    <>
      <Noises id={id} />
      <defs>
        <radialGradient id={`pg-${id}`} cx="0.5" cy="0.72" r="0.7">
          <stop offset="0" stopColor="#e8914a" stopOpacity="0.55" />
          <stop offset="0.45" stopColor="#8c2f2b" stopOpacity="0.22" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="700" fill="#0a0807" />
      <ellipse cx="200" cy="560" rx="340" ry="300" fill={`url(#pg-${id})`} />
      {/* штабель */}
      <g stroke="#1e1a16" strokeWidth="9" strokeLinecap="round">
        <path d="M120 640 L280 600 M110 610 L290 640 M130 580 L270 570" />
      </g>
      <Flame x={200} y={580} s={2.4} />
      <Flame x={160} y={596} s={1.6} hue="red" />
      <Flame x={244} y={590} s={1.8} hue="gold" />
      <Flame x={200} y={520} s={1.2} hue="gold" />
      <Ash seed={6} />
      <Grain id={id} opacity={0.5} />
    </>
  );
}

function Dawn({ id }: { id: string }) {
  return (
    <>
      <Noises id={id} />
      <defs>
        <linearGradient id={`dsky-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d2a33" />
          <stop offset="0.35" stopColor="#4a5158" />
          <stop offset="0.62" stopColor="#b08a63" />
          <stop offset="0.8" stopColor="#e0b98a" />
          <stop offset="1" stopColor="#8a7f6c" />
        </linearGradient>
      </defs>
      <rect width="400" height="700" fill={`url(#dsky-${id})`} />
      <circle cx="200" cy="420" r="70" fill="#f5d9a8" opacity="0.55" filter={`url(#soft2-${id})`} />
      <circle cx="200" cy="420" r="26" fill="#f7e6c4" opacity="0.9" />
      {/* горы в дымке */}
      <path d="M0 450 L70 386 L130 428 L200 360 L270 430 L340 380 L400 424 L400 700 L0 700Z" fill="#3a3a38" opacity="0.65" />
      <path d="M0 500 L80 450 L160 496 L240 444 L330 498 L400 462 L400 700 L0 700Z" fill="#232423" opacity="0.9" />
      {/* плотина вдалеке */}
      <g fill="#141514">
        <rect x="0" y="520" width="400" height="26" />
        <rect x="0" y="508" width="400" height="14" opacity="0.6" />
      </g>
      <path d="M0 560 C120 548 250 566 400 552 L400 700 L0 700Z" fill="#0e100f" />
      <Snow seed={21} count={20} slow />
      <Grain id={id} opacity={0.3} />
    </>
  );
}

function Void({ id }: { id: string }) {
  return (
    <>
      <Noises id={id} />
      <rect width="400" height="700" fill="#050606" />
      <defs>
        <radialGradient id={`vg-${id}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#1a2426" stopOpacity="0.9" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="200" cy="330" rx="260" ry="320" fill={`url(#vg-${id})`} />
      {/* соляные столбы-фигуры, почти неразличимые */}
      <g fill="#0a0d0e">
        {Array.from({ length: 13 }, (_, i) => {
          const x = 20 + i * 30;
          const h = 90 + ((i * 37) % 70);
          return <rect key={i} x={x} y={620 - h} width={12 + (i % 3) * 3} height={h} rx="5" opacity={0.55 + (i % 4) * 0.1} />;
        })}
      </g>
      <g fill="#e8e2d4" opacity="0.05">
        <ellipse cx="200" cy="620" rx="200" ry="30" />
      </g>
      <Snow seed={23} count={16} slow />
      <Grain id={id} opacity={0.55} />
    </>
  );
}

const PAINTERS: Record<ArtKey, (p: { id: string }) => ReactElement> = {
  marsh: Marsh,
  weirwood: Weirwood,
  hall: Hall,
  works: Hall,
  night: Night,
  sea: Sea,
  road: Road,
  city: City,
  throne: Throne,
  quarter: Quarter,
  cell: Cell,
  pyre: Pyre,
  dawn: Dawn,
  void: Void,
};

export const SceneArt = memo(function SceneArt({ art }: { art: ArtKey }) {
  const Painter = PAINTERS[art] ?? Marsh;
  return (
    <div className="art" aria-hidden="true">
      <svg viewBox="0 0 400 700" preserveAspectRatio="xMidYMid slice" role="presentation">
        <Painter id={art} />
      </svg>
    </div>
  );
});

/* ============================ Гербы ============================ */

const SIGILS: Record<string, ReactElement> = {
  marsh: (
    <g stroke="#c9cfa3" strokeWidth="2.2" fill="none" strokeLinecap="round">
      <path d="M12 26 Q20 18 28 26 M8 33 Q20 25 32 33" />
      <path d="M20 8 V20 M20 12 L14 16 M20 14 L26 18" strokeWidth="1.6" />
    </g>
  ),
  owl: (
    <g fill="#b9a37a">
      <path d="M20 8 L30 20 L20 34 L10 20Z" opacity="0.35" />
      <circle cx="16" cy="19" r="3.4" />
      <circle cx="24" cy="19" r="3.4" />
      <path d="M20 23 L23 27 H17Z" />
    </g>
  ),
  wave: (
    <g stroke="#8fb9c9" strokeWidth="2.2" fill="none" strokeLinecap="round">
      <path d="M8 22 Q14 15 20 22 T32 22" />
      <path d="M8 29 Q14 22 20 29 T32 29" opacity="0.6" />
    </g>
  ),
  hammer: (
    <g fill="#d08a4a">
      <rect x="11" y="10" width="18" height="7" rx="1.5" />
      <rect x="18" y="17" width="4" height="17" />
    </g>
  ),
  sparrow: (
    <g stroke="#a34b4b" strokeWidth="2" fill="none" strokeLinecap="round">
      <path d="M8 24 Q20 12 32 24" />
      <path d="M20 24 V14" />
      <path d="M20 20 L14 24 M20 20 L26 24" />
    </g>
  ),
  none: (
    <g stroke="#8b8578" strokeWidth="1.6" fill="none">
      <circle cx="20" cy="20" r="11" strokeDasharray="3 4" />
    </g>
  ),
};

const HOUSE_SIGIL: Record<HouseId, keyof typeof SIGILS> = {
  venn: 'marsh',
  holt: 'owl',
  mor: 'wave',
  asker: 'hammer',
  fell: 'sparrow',
  none: 'none',
};

export function Crest({ house, size = 40 }: { house: HouseId; size?: number }) {
  const colors: Record<HouseId, [string, string]> = {
    venn: ['#2b4a42', '#c9cfa3'],
    holt: ['#3a2b2b', '#b9a37a'],
    mor: ['#1f2d3d', '#8fb9c9'],
    asker: ['#3b3129', '#d08a4a'],
    fell: ['#2f2620', '#a34b4b'],
    none: ['#22201e', '#8b8578'],
  };
  const [bg, fg] = colors[house];
  return (
    <svg viewBox="0 0 40 46" width={size} height={(size / 40) * 46} aria-hidden="true">
      <path d="M20 2 L37 8 V24 C37 34 29 41 20 44 C11 41 3 34 3 24 V8Z" fill={bg} stroke={fg} strokeWidth="1.2" opacity="0.95" />
      <path d="M20 2 L37 8 V24 C37 34 29 41 20 44 C11 41 3 34 3 24 V8Z" fill="none" stroke="#0d0c0b" strokeWidth="0.8" opacity="0.6" />
      <g>{SIGILS[HOUSE_SIGIL[house]]}</g>
    </svg>
  );
}
