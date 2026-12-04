import type { CSSProperties } from 'react';
import { cn } from '../utils/cn';

const COLORS = ['#ff4d4d', '#ffd23f', '#3ddc84', '#4dabff', '#ff6ec7', '#ff9f1c'];

export default function Garland({ count = 44, className }: { count?: number; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn('pointer-events-none absolute inset-x-0 top-0 z-20 flex h-12 justify-center overflow-hidden', className)}
    >
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="relative h-12 w-16 shrink-0">
          <svg className="absolute left-0 top-0" width="64" height="26" viewBox="0 0 64 26" fill="none">
            <path d="M0 3 Q32 24 64 3" stroke="#0b1226" strokeWidth="2.4" />
            <path d="M0 3 Q32 24 64 3" stroke="#3b4a66" strokeWidth="1" />
          </svg>
          <span
            className="bulb"
            style={
              {
                '--c': COLORS[i % COLORS.length],
                left: 26.5,
                top: 17,
                animationDelay: `${(i % 6) * 0.28}s`,
              } as CSSProperties
            }
          />
        </div>
      ))}
    </div>
  );
}
