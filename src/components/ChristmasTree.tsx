import { useMemo } from 'react';

type Pt = [number, number];

const LIGHT_COLORS = ['#ff5252', '#ffd740', '#69f0ae', '#40c4ff', '#ff80ab', '#ffab40'];

const ORN: Record<string, [string, string, string]> = {
  red: ['#ffd6d6', '#e11d48', '#5f0a1c'],
  gold: ['#fff7cc', '#f59e0b', '#7a4300'],
  blue: ['#dbeafe', '#2563eb', '#0b1f5c'],
  pink: ['#ffe4f1', '#ec4899', '#6b0f3c'],
  silver: ['#ffffff', '#a8b5c7', '#475569'],
};

const TIERS = [
  {
    path: 'M160 150 Q205 245 275 320 Q252 332 229 320 Q206 332 183 320 Q160 332 137 320 Q114 332 91 320 Q68 332 45 320 Q115 245 160 150 Z',
    snow: 'M275 320 Q252 332 229 320 Q206 332 183 320 Q160 332 137 320 Q114 332 91 320 Q68 332 45 320',
  },
  {
    path: 'M160 95 Q192 170 250 235 Q232 246 214 235 Q196 246 178 235 Q160 246 142 235 Q124 246 106 235 Q88 246 70 235 Q128 170 160 95 Z',
    snow: 'M250 235 Q232 246 214 235 Q196 246 178 235 Q160 246 142 235 Q124 246 106 235 Q88 246 70 235',
  },
  {
    path: 'M160 45 Q183 100 222 150 Q206.5 160 191 150 Q175.5 160 160 150 Q144.5 160 129 150 Q113.5 160 98 150 Q137 100 160 45 Z',
    snow: 'M222 150 Q206.5 160 191 150 Q175.5 160 160 150 Q144.5 160 129 150 Q113.5 160 98 150',
  },
];

const GARLANDS: [Pt, Pt, Pt][] = [
  [
    [128, 118],
    [160, 138],
    [198, 110],
  ],
  [
    [104, 192],
    [160, 222],
    [224, 180],
  ],
  [
    [80, 282],
    [160, 314],
    [246, 268],
  ],
];

const ORNAMENTS: { x: number; y: number; r: number; c: keyof typeof ORN }[] = [
  { x: 150, y: 98, r: 7, c: 'red' },
  { x: 180, y: 130, r: 7.5, c: 'gold' },
  { x: 132, y: 141, r: 7, c: 'blue' },
  { x: 122, y: 178, r: 8, c: 'gold' },
  { x: 170, y: 196, r: 8.5, c: 'red' },
  { x: 206, y: 210, r: 8, c: 'blue' },
  { x: 140, y: 224, r: 7.5, c: 'pink' },
  { x: 96, y: 226, r: 7, c: 'silver' },
  { x: 230, y: 230, r: 7, c: 'red' },
  { x: 112, y: 258, r: 9, c: 'red' },
  { x: 164, y: 268, r: 9, c: 'gold' },
  { x: 214, y: 256, r: 8.5, c: 'pink' },
  { x: 86, y: 302, r: 8, c: 'blue' },
  { x: 136, y: 304, r: 8.5, c: 'silver' },
  { x: 190, y: 300, r: 9, c: 'blue' },
  { x: 240, y: 306, r: 8, c: 'gold' },
];

const STAR = Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5;
  const r = i % 2 === 0 ? 22 : 9;
  return `${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`;
}).join(' ');

function quad(p0: Pt, p1: Pt, p2: Pt, t: number): Pt {
  const u = 1 - t;
  return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]];
}

export default function ChristmasTree({ className }: { className?: string }) {
  const lights = useMemo(
    () =>
      GARLANDS.flatMap((g, gi) => {
        const n = 7 + gi * 2;
        return Array.from({ length: n }, (_, i) => {
          const [x, y] = quad(g[0], g[1], g[2], (i + 0.5) / n);
          return { x, y, c: LIGHT_COLORS[(i + gi) % LIGHT_COLORS.length], d: ((i * 0.37 + gi * 0.21) % 1.6).toFixed(2) };
        });
      }),
    [],
  );

  return (
    <svg viewBox="0 0 320 385" className={className} role="img" aria-label="Нарядная новогодняя ёлка">
      <defs>
        <linearGradient id="tree-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#34c46c" />
          <stop offset="1" stopColor="#0f5132" />
        </linearGradient>
        <linearGradient id="tree-shade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity=".14" />
          <stop offset=".5" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity=".28" />
        </linearGradient>
        {Object.entries(ORN).map(([k, [a, b, c]]) => (
          <radialGradient key={k} id={`orn-${k}`} cx="35%" cy="30%" r="75%">
            <stop offset="0" stopColor={a} />
            <stop offset=".45" stopColor={b} />
            <stop offset="1" stopColor={c} />
          </radialGradient>
        ))}
        <radialGradient id="star-glow">
          <stop offset="0" stopColor="#fff7c2" stopOpacity=".95" />
          <stop offset="1" stopColor="#fde047" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="star-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff6b3" />
          <stop offset=".5" stopColor="#facc15" />
          <stop offset="1" stopColor="#d97706" />
        </linearGradient>
      </defs>

      {/* snow ground */}
      <ellipse cx="160" cy="370" rx="150" ry="14" fill="#dbeafe" opacity=".55" />
      <ellipse cx="160" cy="367" rx="118" ry="9" fill="#ffffff" opacity=".9" />

      {/* trunk */}
      <rect x="146" y="312" width="28" height="48" rx="4" fill="#6b3a1e" />
      <rect x="146" y="312" width="10" height="48" rx="3" fill="#8b4f2a" opacity=".7" />

      {/* tiers */}
      {TIERS.map((t, i) => (
        <g key={i}>
          <path d={t.path} fill="url(#tree-g)" />
          <path d={t.path} fill="url(#tree-shade)" />
          <path d={t.snow} fill="none" stroke="#f8fafc" strokeWidth="5" strokeLinecap="round" opacity=".92" />
        </g>
      ))}

      {/* bead garlands */}
      {GARLANDS.map((g, i) => (
        <path
          key={i}
          d={`M${g[0][0]} ${g[0][1]} Q${g[1][0]} ${g[1][1]} ${g[2][0]} ${g[2][1]}`}
          fill="none"
          stroke="#fcd34d"
          strokeWidth="2.4"
          strokeDasharray="0.1 6"
          strokeLinecap="round"
          opacity=".9"
        />
      ))}

      {/* ornaments */}
      {ORNAMENTS.map((o, i) => (
        <g key={i} className="ornament" style={{ animationDelay: `${(i % 5) * -0.8}s` }}>
          <line x1={o.x} y1={o.y - o.r - 4} x2={o.x} y2={o.y - o.r} stroke="#fde68a" strokeWidth="1" />
          <circle cx={o.x} cy={o.y} r={o.r} fill={`url(#orn-${o.c})`} />
          <circle cx={o.x - o.r * 0.35} cy={o.y - o.r * 0.35} r={o.r * 0.26} fill="#ffffff" opacity=".75" />
        </g>
      ))}

      {/* lights */}
      {lights.map((l, i) => (
        <circle
          key={i}
          cx={l.x}
          cy={l.y}
          r="3.4"
          fill={l.c}
          className="tree-light"
          style={{ animationDelay: `${l.d}s`, color: l.c }}
        />
      ))}

      {/* star */}
      <g transform="translate(160 40)">
        <circle r="36" fill="url(#star-glow)" className="star-halo" />
        <polygon points={STAR} fill="url(#star-fill)" stroke="#fff8" strokeWidth="1" className="tree-star" />
      </g>

      {/* gifts */}
      <g>
        <rect x="68" y="328" width="58" height="40" rx="4" fill="#dc2626" />
        <rect x="66" y="326" width="62" height="11" rx="3" fill="#ef4444" />
        <rect x="93" y="326" width="8" height="42" fill="#fcd34d" />
        <path
          d="M97 326 C86 311 75 318 89 326 M97 326 C108 311 119 318 105 326"
          stroke="#fcd34d"
          strokeWidth="3.5"
          fill="none"
          strokeLinecap="round"
        />
      </g>
      <g>
        <rect x="196" y="336" width="52" height="32" rx="4" fill="#2563eb" />
        <rect x="194" y="334" width="56" height="10" rx="3" fill="#3b82f6" />
        <rect x="218" y="334" width="8" height="34" fill="#e2e8f0" />
        <path
          d="M222 334 C212 322 202 327 214 334 M222 334 C232 322 242 327 230 334"
          stroke="#e2e8f0"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
      </g>
      <g>
        <rect x="130" y="344" width="36" height="24" rx="3" fill="#16a34a" />
        <rect x="145" y="344" width="6" height="24" fill="#f43f5e" />
        <rect x="130" y="352" width="36" height="6" fill="#f43f5e" />
      </g>
    </svg>
  );
}
