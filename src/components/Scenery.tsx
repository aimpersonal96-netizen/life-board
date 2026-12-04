import { useMemo } from 'react';
import { useApp } from '../state/store';

const W = 1600;
const H = 900;

/** สันเขาแบบสุ่มคงที่ (ผลลัพธ์เหมือนเดิมทุกครั้ง) */
function ridge(base: number, amp: number, f1: number, p1: number, f2: number, p2: number) {
  let d = `M0 ${H}`;
  for (let x = 0; x <= W; x += 10) {
    const y = base - amp * (0.68 * Math.abs(Math.sin(x * f1 + p1)) + 0.32 * Math.abs(Math.sin(x * f2 + p2)));
    d += ` L${x} ${y.toFixed(1)}`;
  }
  return d + ` L${W} ${H} Z`;
}

export function Scenery() {
  const { bgMode, bgPhoto } = useApp();
  const layers = useMemo(
    () => [
      { d: ridge(560, 150, 0.0042, 0.4, 0.011, 1.2), fill: 'var(--m1)', o: 0.9 },
      { d: ridge(640, 170, 0.0055, 2.1, 0.013, 0.3), fill: 'var(--m2)', o: 0.92 },
      { d: ridge(730, 190, 0.0036, 4.0, 0.009, 2.6), fill: 'var(--m3)', o: 0.95 },
      { d: ridge(820, 150, 0.0048, 1.0, 0.012, 5.0), fill: 'var(--m4)', o: 1 },
      { d: ridge(900, 90, 0.006, 3.3, 0.015, 0.9), fill: 'var(--m5)', o: 1 },
    ],
    [],
  );

  const stars = useMemo(
    () =>
      Array.from({ length: 90 }, (_, i) => {
        const r1 = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
        const r2 = Math.abs(Math.sin(i * 78.233) * 12345.6789) % 1;
        const r3 = Math.abs(Math.sin(i * 37.719) * 9876.5432) % 1;
        return { x: r1 * W, y: r2 * 470, r: 0.6 + r3 * 1.4, o: 0.35 + r3 * 0.6, warm: i % 9 === 0 };
      }),
    [],
  );

  const photo = bgMode === 'photo' && bgPhoto;

  return (
    <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
      {bgMode === 'none' && (
        <>
          <div className="absolute -top-32 -left-24 size-[520px] rounded-full glow-3 blur-[110px]" />
          <div className="absolute -bottom-40 -right-20 size-[560px] rounded-full glow-1 blur-[120px]" />
          <div className="absolute top-1/3 left-1/2 size-[380px] rounded-full glow-2 blur-[110px]" />
        </>
      )}

      {photo && (
        <>
          <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${bgPhoto}")` }} />
          <div className="absolute inset-0" style={{ background: 'var(--scrim)' }} />
        </>
      )}

      {bgMode !== 'none' && !photo && (
        <svg className="absolute inset-0 size-full" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice">
          <defs>
            <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" style={{ stopColor: 'var(--sky-a)' }} />
              <stop offset="0.5" style={{ stopColor: 'var(--sky-b)' }} />
              <stop offset="0.78" style={{ stopColor: 'var(--sky-c)' }} />
              <stop offset="1" style={{ stopColor: 'var(--sky-d)' }} />
            </linearGradient>
            <radialGradient id="sun" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" style={{ stopColor: 'var(--sun-core)', stopOpacity: 'var(--sun-op)' }} />
              <stop offset="0.35" style={{ stopColor: 'var(--sun-core)', stopOpacity: 0.35 }} />
              <stop offset="1" style={{ stopColor: 'var(--sun-core)', stopOpacity: 0 }} />
            </radialGradient>
            <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" style={{ stopColor: 'var(--mist)', stopOpacity: 0 }} />
              <stop offset="0.5" style={{ stopColor: 'var(--mist)', stopOpacity: 0.5 }} />
              <stop offset="1" style={{ stopColor: 'var(--mist)', stopOpacity: 0 }} />
            </linearGradient>
          </defs>
          <rect width={W} height={H} fill="url(#sky)" />
          {/* ฉากกลางคืน: ดาว + แสงส้มที่ขอบฟ้า (แสดงเฉพาะโหมดมืด) */}
          <g style={{ opacity: 'var(--night)' }}>
            {stars.map((st, i) => (
              <circle key={i} cx={st.x} cy={st.y} r={st.r} fill={st.warm ? '#ffb86b' : '#dbe6ff'} opacity={st.o} />
            ))}
            <ellipse cx="930" cy="760" rx="760" ry="150" fill="url(#sun)" opacity="0.75" />
          </g>
          {/* ดวงอาทิตย์ */}
          <circle cx="930" cy="470" r="420" fill="url(#sun)" />
          <circle cx="930" cy="470" r="44" style={{ fill: 'var(--sun-core)', opacity: 'var(--sun-op)' }} />
          {layers.map((l, i) => (
            <g key={i}>
              <path d={l.d} style={{ fill: l.fill }} opacity={l.o} />
              {i < 4 && <rect x="0" y={470 + i * 95} width={W} height="150" fill="url(#mist)" opacity={0.55 - i * 0.08} />}
            </g>
          ))}
          {/* ทะเลสาบ + เงาสะท้อนพระจันทร์ (เฉพาะโหมดมืด) */}
          <g style={{ opacity: 'var(--night)' }}>
            <rect x="0" y="842" width={W} height="60" fill="#000a1c" />
            <rect x="880" y="846" width="100" height="54" fill="url(#sun)" opacity="0.9" />
            {[852, 862, 872, 884].map((y, i) => (
              <rect key={y} x={915 - i * 4} y={y} width={30 + i * 8} height="2" rx="1" fill="#ffb347" opacity={0.5 - i * 0.08} />
            ))}
          </g>
        </svg>
      )}
    </div>
  );
}
