import type { CSSProperties } from 'react';

export default function Snowflake({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg
      viewBox="-50 -50 100 100"
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth={4}
      strokeLinecap="round"
      aria-hidden
    >
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <path key={a} transform={`rotate(${a})`} d="M0 0V-44M0 -16L-10 -26M0 -16L10 -26M0 -30L-7 -37M0 -30L7 -37" />
      ))}
      <circle r={6} fill="currentColor" stroke="none" />
    </svg>
  );
}
