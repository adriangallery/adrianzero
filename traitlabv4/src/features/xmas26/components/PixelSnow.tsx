/**
 * Pixel snow that piles up at the bottom of the screen.
 *
 * Cheap on purpose: a low-res canvas (1 snow pixel = 4 CSS px) scaled up with
 * `image-rendering: pixelated`, ~30 fps, paused while the tab is hidden, and a
 * static pile (no falling flakes) with prefers-reduced-motion. Each column keeps
 * its own snow height; flakes land on it, slide off steep edges and, when the
 * pile is full, it slowly melts so it never covers the page.
 */

import { useEffect, useRef } from 'react';

const PX = 4;
const MAX_PILE = 9; // in snow pixels (= 36 CSS px)
const FRAME_MS = 33;

interface Flake {
  x: number;
  y: number;
  vy: number;
  phase: number;
  big: boolean;
}

export function PixelSnow() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    let w = 0;
    let h = 0;
    let pile = new Float32Array(0);
    let flakes: Flake[] = [];
    let raf = 0;
    let last = 0;
    let t = 0;

    const spawn = (anywhere: boolean): Flake => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -2,
      vy: 0.25 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      big: Math.random() < 0.12,
    });

    const resize = () => {
      const nw = Math.ceil(window.innerWidth / PX);
      const nh = Math.ceil(window.innerHeight / PX);
      if (nw === w) {
        // mobile address bar showing/hiding: only the height changes, keep the flakes
        h = nh;
        canvas.height = h;
        draw();
        return;
      }
      const old = pile;
      pile = new Float32Array(nw);
      for (let i = 0; i < nw; i++) pile[i] = old.length ? old[Math.floor((i / nw) * old.length)] : 0;
      if (reduced) for (let i = 0; i < nw; i++) pile[i] = 3 + Math.round(2 * Math.sin(i / 7) + Math.sin(i / 3));
      w = nw;
      h = nh;
      canvas.width = w;
      canvas.height = h;
      const n = reduced ? 0 : Math.min(160, Math.round(w * 0.55));
      flakes = Array.from({ length: n }, () => spawn(true));
      draw();
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#f0f4ff';
      for (const f of flakes) {
        const s = f.big ? 2 : 1;
        ctx.fillRect(Math.round(f.x), Math.round(f.y), s, s);
      }
      // the pile: body + a blue-ish shade on its top edge
      for (let x = 0; x < w; x++) {
        const ph = Math.floor(pile[x]);
        if (ph <= 0) continue;
        ctx.fillStyle = '#f0f4ff';
        ctx.fillRect(x, h - ph, 1, ph);
        ctx.fillStyle = '#b2c0de';
        ctx.fillRect(x, h - ph + 1, 1, 1);
      }
    };

    const step = () => {
      t += 1;
      let full = 0;
      for (const f of flakes) {
        f.y += f.vy;
        f.x += Math.sin(t / 30 + f.phase) * 0.18;
        if (f.x < 0) f.x += w;
        if (f.x >= w) f.x -= w;
        const col = Math.min(w - 1, Math.max(0, Math.round(f.x)));
        if (f.y >= h - Math.floor(pile[col]) - 1) {
          if (pile[col] < MAX_PILE) pile[col] += f.big ? 0.5 : 0.25;
          Object.assign(f, spawn(false));
        }
      }
      // avalanche: snow slides off columns 2+ pixels higher than a neighbour
      for (let x = 0; x < w; x++) {
        const l = x > 0 ? pile[x - 1] : pile[x];
        const r = x < w - 1 ? pile[x + 1] : pile[x];
        if (pile[x] - l >= 2) { pile[x] -= 0.5; pile[x - 1] += 0.5; }
        else if (pile[x] - r >= 2) { pile[x] -= 0.5; pile[x + 1] += 0.5; }
        if (pile[x] >= MAX_PILE - 0.5) full++;
      }
      // once most of the floor is full, melt a little so it keeps moving
      if (full > w * 0.6) for (let x = 0; x < w; x++) pile[x] = Math.max(0, pile[x] - 0.02 - Math.random() * 0.03);
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < FRAME_MS) return;
      last = now;
      step();
      draw();
    };

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !reduced) raf = requestAnimationFrame(loop);
    };

    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    if (!reduced) raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return <canvas ref={ref} className="x26-snow" aria-hidden="true" />;
}
