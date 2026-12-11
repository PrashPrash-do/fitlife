import React, { useEffect, useRef } from 'react';

// Launch animation (option E, "Particle gather"): lime sparks fly in from the edges and snap into the bolt,
// it flashes, then the name rises in. About 2 s. With reduced motion it shows the finished logo.
const SZ = 264;
const LETTERS: [string, boolean][] = [...'PRO'].map((c) => [c, false] as [string, boolean]).concat([...'FIT'].map((c) => [c, true] as [string, boolean]), [[' ', false], ['A', false], ['I', false]]);

export default function Splash() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return;
    const pts = [[57, 14], [27, 55], [46, 55], [40, 86], [73, 42], [54, 42]].map((p) => [p[0] * 2.64, p[1] * 2.64]);
    const path = new Path2D();
    pts.forEach((p, i) => (i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1])));
    path.closePath();
    const targets: number[][] = [];
    for (let y = 0; y < SZ; y += 8) for (let x = 0; x < SZ; x += 8) if (ctx.isPointInPath(path, x, y)) targets.push([x, y]);
    const final = (glow: number) => {
      ctx.clearRect(0, 0, SZ, SZ);
      ctx.save();
      ctx.shadowColor = `rgba(200,255,0,${0.9 * glow})`;
      ctx.shadowBlur = 36 * glow;
      ctx.fillStyle = '#c8ff00';
      ctx.fill(path);
      ctx.restore();
    };
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { final(0.4); return; }
    const ps = targets.map((t, i) => {
      const a = Math.random() * Math.PI * 2, r = 150 + Math.random() * 90;
      return { x0: SZ / 2 + Math.cos(a) * r, y0: SZ / 2 + Math.sin(a) * r, x1: t[0], y1: t[1], d: Math.random() * 0.35, c: i % 7 === 0 ? '#ff7a1a' : '#c8ff00' };
    });
    let raf = 0;
    const t0 = performance.now();
    const frame = (now: number) => {
      const t = (now - t0) / 1000;
      ctx.clearRect(0, 0, SZ, SZ);
      ps.forEach((p) => {
        const k = Math.max(0, Math.min(1, (t - p.d) / 0.7)), e = 1 - Math.pow(1 - k, 3);
        ctx.globalAlpha = Math.min(1, 0.25 + k);
        ctx.fillStyle = p.c;
        ctx.beginPath();
        ctx.arc(p.x0 + (p.x1 - p.x0) * e, p.y0 + (p.y1 - p.y0) * e, 3.2 - 1.2 * k, 0, 6.2832);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      if (t > 0.95) {
        const f = Math.min(1, (t - 0.95) / 0.3), glow = f < 1 ? f : Math.max(0.4, 1 - (t - 1.25) * 1.2);
        ctx.save();
        ctx.globalAlpha = f;
        ctx.shadowColor = `rgba(200,255,0,${0.9 * glow})`;
        ctx.shadowBlur = 36 * glow;
        ctx.fillStyle = '#c8ff00';
        ctx.fill(path);
        ctx.restore();
      }
      if (t < 1.8) raf = requestAnimationFrame(frame); else final(0.4);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="splash" role="status" aria-label="ProFit AI is loading">
      <canvas ref={ref} width={SZ} height={SZ} className="splash-canvas" aria-hidden="true" />
      <div className="splash-word" aria-hidden="true">
        {LETTERS.map(([c, f], i) => (
          <i key={i} className={f ? 'f' : ''} style={{ ['--i' as any]: i }}>{c}</i>
        ))}
      </div>
    </div>
  );
}
