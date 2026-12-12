/**
 * Pixel snow that piles up at the bottom of the screen.
 *
 * Cheap on purpose: a low-res canvas (1 snow pixel = 4 CSS px) scaled up with
 * `image-rendering: pixelated`, ~30 fps, paused while the tab is hidden, and a
 * static pile (no falling flakes) with prefers-reduced-motion. Each column keeps
 * its own snow height; flakes land on it, slide off steep edges and, when the
 * pile is full, it slowly melts so it never covers the page.
 *
 * Elements marked `data-snow-ledge` (the title glyphs) also catch snow: a thin
 * pile sits on the top of each glyph and follows it when the page scrolls.
 * `data-snow-tilt="-4"` matches a parent rotated by -4deg.
 */

import { useEffect, useRef } from 'react';

const PX = 4;
const MAX_PILE = 9; // in snow pixels (= 36 CSS px)
const FRAME_MS = 33;
const LEDGE_MAX = 3; // snow on the letters, in snow pixels
const LEDGE_CATCH = 0.85; // share of flakes that stick when they hit a letter

interface Ledge {
  el: HTMLElement;
  pile: Float32Array;
  inset: number; // CSS px from the box top to the top of the glyph
  slope: number; // tan(tilt)
  x0: number;
  len: number;
  top: number; // snow px, at x0
}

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
    let ledges: Ledge[] = [];
    const measure = document.createElement('canvas').getContext('2d');

    // the glyph top inside its inline box (Press Start 2P leaves room above the caps)
    const glyphInset = (el: HTMLElement) => {
      if (!measure) return 0;
      const cs = getComputedStyle(el);
      measure.font = `${cs.fontSize} ${cs.fontFamily}`;
      const m = measure.measureText(el.textContent || 'X');
      const inset = (m.fontBoundingBoxAscent ?? 0) - (m.actualBoundingBoxAscent ?? 0);
      return Number.isFinite(inset) ? Math.max(0, inset) : 0;
    };

    const findLedges = () => {
      const old = new Map(ledges.map((l) => [l.el, l.pile]));
      ledges = Array.from(document.querySelectorAll<HTMLElement>('[data-snow-ledge]')).map((el) => ({
        el,
        pile: old.get(el) ?? new Float32Array(0),
        inset: glyphInset(el),
        slope: Math.tan((Number(el.dataset.snowTilt) || 0) * (Math.PI / 180)),
        x0: 0,
        len: 0,
        top: 0,
      }));
    };

    // where each letter is now (it moves with scroll); cheap: a handful of rects
    const placeLedges = () => {
      for (const l of ledges) {
        const r = l.el.getBoundingClientRect();
        const x0 = Math.round(r.left / PX);
        const len = Math.max(0, Math.round(r.right / PX) - x0);
        if (len !== l.pile.length) {
          const old = l.pile;
          l.pile = new Float32Array(len);
          for (let i = 0; i < len; i++) l.pile[i] = old.length ? old[Math.floor((i / len) * old.length)] : 0;
          if (reduced) l.pile.fill(2);
        }
        l.x0 = x0;
        l.len = len;
        // for a rotated glyph the box top is its highest corner (see ledgeTop)
        l.top = (r.top + l.inset) / PX - 1;
      }
    };
    const ledgeTop = (l: Ledge, i: number) =>
      Math.round(l.top + (l.slope < 0 ? (l.len - 1 - i) * -l.slope : i * l.slope));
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
      findLedges();
      placeLedges();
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
      for (const l of ledges) {
        for (let i = 0; i < l.len; i++) {
          const ph = Math.floor(l.pile[i]);
          if (ph <= 0) continue;
          const x = l.x0 + i;
          const y = ledgeTop(l, i);
          if (y < -LEDGE_MAX || y > h || x < 0 || x >= w) continue;
          ctx.fillStyle = '#f0f4ff';
          ctx.fillRect(x, y - ph + 1, 1, ph);
        }
      }
    };

    const step = () => {
      t += 1;
      let full = 0;
      placeLedges();
      for (const f of flakes) {
        const prevY = f.y;
        f.y += f.vy;
        f.x += Math.sin(t / 30 + f.phase) * 0.18;
        if (f.x < 0) f.x += w;
        if (f.x >= w) f.x -= w;
        const col = Math.min(w - 1, Math.max(0, Math.round(f.x)));
        let landed = false;
        for (const l of ledges) {
          const i = col - l.x0;
          if (i < 0 || i >= l.len) continue;
          const surface = ledgeTop(l, i) - Math.floor(l.pile[i]);
          if (prevY < surface && f.y >= surface && Math.random() < LEDGE_CATCH) {
            if (l.pile[i] < LEDGE_MAX) l.pile[i] += f.big ? 1.5 : 1; // fast: visible in ~1 min
            landed = true;
            break;
          }
        }
        if (landed) {
          Object.assign(f, spawn(false));
          continue;
        }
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
      for (const l of ledges) {
        const p = l.pile;
        for (let i = 0; i < l.len; i++) {
          if (i > 0 && p[i] - p[i - 1] >= 2) { p[i] -= 0.25; p[i - 1] += 0.25; }
          else if (i < l.len - 1 && p[i] - p[i + 1] >= 2) { p[i] -= 0.25; p[i + 1] += 0.25; }
        }
        // the outer columns shed a little: rounded snow caps, never a slab
        if (l.len > 0) { p[0] = Math.max(0, p[0] - 0.01); p[l.len - 1] = Math.max(0, p[l.len - 1] - 0.01); }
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

    findLedges();
    resize();
    placeLedges();
    draw();
    // the pixel font loads late: measure the glyphs again once it is in
    let alive = true;
    document.fonts?.ready.then(() => {
      if (!alive) return;
      findLedges();
      placeLedges();
      draw();
    });
    window.addEventListener('resize', resize);
    // with reduced motion there is no loop: move the letter caps on scroll
    const onScroll = () => {
      placeLedges();
      draw();
    };
    if (reduced) window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    if (!reduced) raf = requestAnimationFrame(loop);
    return () => {
      alive = false;
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return <canvas ref={ref} className="x26-snow" aria-hidden="true" />;
}
