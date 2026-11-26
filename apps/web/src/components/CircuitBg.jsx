// The hero's living background: a circuit board. Traces run across a grid and
// pulses of current travel along them. Drawn on a 2D canvas so it costs little.
import { useEffect, useRef } from 'react';

const GRID = 34;

function makeTraces(cols, rows, count) {
  const traces = [];
  for (let n = 0; n < count; n++) {
    let x = Math.floor(Math.random() * cols * 0.5), y = Math.floor(Math.random() * rows);
    const pts = [[x, y]];
    let horizontal = Math.random() < 0.7;
    const turns = 3 + Math.floor(Math.random() * 5);
    for (let k = 0; k < turns; k++) {
      const step = 2 + Math.floor(Math.random() * 7);
      if (horizontal) x += step; else y += (Math.random() < 0.5 ? -1 : 1) * Math.min(step, 4);
      y = Math.max(1, Math.min(rows - 1, y));
      pts.push([x, y]);
      horizontal = !horizontal;
    }
    let length = 0;
    for (let i = 1; i < pts.length; i++) length += Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]);
    traces.push({ pts, length, speed: 3 + Math.random() * 5, offset: Math.random() * 40, gold: Math.random() < 0.35 });
  }
  return traces;
}

// the point `d` grid units along a trace
function along(trace, d) {
  for (let i = 1; i < trace.pts.length; i++) {
    const [ax, ay] = trace.pts[i - 1], [bx, by] = trace.pts[i];
    const seg = Math.abs(bx - ax) + Math.abs(by - ay);
    if (d <= seg) return [ax + ((bx - ax) * d) / seg, ay + ((by - ay) * d) / seg];
    d -= seg;
  }
  return trace.pts[trace.pts.length - 1];
}

export default function CircuitBg() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current, c = canvas.getContext('2d');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let traces = [], w = 0, h = 0, raf, alive = true, visible = true;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      traces = makeTraces(Math.ceil(w / GRID), Math.ceil(h / GRID), Math.round((w * h) / 26000));
      draw(0);
    }
    function draw(t) {
      c.clearRect(0, 0, w, h);
      c.lineWidth = 1.2; c.lineJoin = 'round';
      for (const tr of traces) {
        c.strokeStyle = tr.gold ? 'rgba(240,178,58,0.16)' : 'rgba(88,214,245,0.13)';
        c.beginPath();
        tr.pts.forEach(([x, y], i) => (i ? c.lineTo(x * GRID, y * GRID) : c.moveTo(x * GRID, y * GRID)));
        c.stroke();
        const [ex, ey] = tr.pts[tr.pts.length - 1], [sx, sy] = tr.pts[0];
        c.fillStyle = tr.gold ? 'rgba(240,178,58,0.5)' : 'rgba(88,214,245,0.42)';
        c.beginPath(); c.arc(ex * GRID, ey * GRID, 3, 0, Math.PI * 2); c.fill();
        c.strokeStyle = c.fillStyle; c.strokeRect(sx * GRID - 3, sy * GRID - 3, 6, 6);
        if (calm) continue;
        // the pulse: a short bright streak with a soft glow at its head
        const d = ((t * tr.speed + tr.offset) % (tr.length + 14)) - 2;
        if (d < 0 || d > tr.length) continue;
        const [px, py] = along(tr, d), [qx, qy] = along(tr, Math.max(0, d - 1.6));
        const col = tr.gold ? '240,178,58' : '120,225,255';
        const g = c.createLinearGradient(qx * GRID, qy * GRID, px * GRID, py * GRID);
        g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},0.95)`);
        c.strokeStyle = g; c.lineWidth = 2.2;
        c.beginPath(); c.moveTo(qx * GRID, qy * GRID); c.lineTo(px * GRID, py * GRID); c.stroke();
        c.lineWidth = 1.2;
        const glow = c.createRadialGradient(px * GRID, py * GRID, 0, px * GRID, py * GRID, 9);
        glow.addColorStop(0, `rgba(${col},0.5)`); glow.addColorStop(1, `rgba(${col},0)`);
        c.fillStyle = glow; c.fillRect(px * GRID - 9, py * GRID - 9, 18, 18);
      }
    }
    function frame(now) {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      if (visible && !document.hidden) draw(now / 1000);
    }
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver((e) => { visible = e[0].isIntersecting; });
    io.observe(canvas);
    if (!calm) raf = requestAnimationFrame(frame);
    return () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, []);
  return <canvas className="circuit" ref={ref} aria-hidden="true" />;
}
