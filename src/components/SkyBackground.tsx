import { useMemo } from 'react';

export default function SkyBackground() {
  const stars = useMemo(
    () =>
      Array.from({ length: 110 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
        s: Math.random() < 0.85 ? 1 + Math.random() * 1.2 : 2.2 + Math.random() * 1.3,
        d: Math.random() * 5,
        t: 2.5 + Math.random() * 4,
      })),
    [],
  );

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{
        background: 'radial-gradient(120% 70% at 50% -10%, #1d3a7a 0%, #0c1d48 38%, #06102a 70%, #040a1c 100%)',
      }}
    >
      <div className="aurora aurora-1" />
      <div className="aurora aurora-2" />
      <div className="aurora aurora-3" />
      {stars.map((st) => (
        <span
          key={st.id}
          className="star"
          style={{
            left: `${st.x}%`,
            top: `${st.y}%`,
            width: st.s,
            height: st.s,
            animationDelay: `${st.d}s`,
            animationDuration: `${st.t}s`,
          }}
        />
      ))}
    </div>
  );
}
