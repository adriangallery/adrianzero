/**
 * Pixel snow that piles up at the bottom of the screen.
 *
 * Cheap on purpose: a low-res canvas (1 snow pixel = 4 CSS px) scaled up with
 * `image-rendering: pixelated`, ~30 fps, paused while the tab is hidden, and a
 * static pile (no falling flakes) with prefers-reduced-motion. Each column keeps
 * its own snow height; flakes land on it, slide off steep edges and, when the
 * pile is full, it slowly melts so it never covers the page.
 *
 * Elements marked `data-snow-ledge` (the title glyphs) also catch snow. The
 * real outline of each glyph is rasterised once in an offscreen canvas (top
 * pixel per column), and anchored on the page with a 0×0 `.x26-snow-base`
 * marker that sits on the glyph's baseline: no font-metric guessing, so it
 * lands on the letter in every browser. `data-snow-tilt="-4"` = parent rotated.
 * A full letter lets flakes through, so the floor keeps getting snow.
 */

import { useEffect, useRef } from 'react';

const PX = 4;
const MAX_PILE = 9; // in snow pixels (= 36 CSS px)
const FRAME_MS = 33;
const LEDGE_MAX = 3; // snow on the letters, in snow pixels
const LEDGE_CATCH = 0.7; // share of flakes that stick when they hit a letter
const CAP_SHADOW = 5; // CSS px: the title's white text-shadow cap sits above the glyph

interface Ledge {
  el: HTMLElement;
  base: HTMLElement;
  pts: { x: number; y: number }[]; // glyph top outline, CSS px from the baseline marker
  x0: number;
  len: number;
  tops: Float32Array; // snow px per column, NaN = no glyph there
  pile: Float32Array;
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
    const raster = document.createElement('canvas');
    const rctx = raster.getContext('2d', { willReadFrequently: true });

    // top pixel of the glyph in every 1-px column, relative to its baseline end
    const outline = (el: HTMLElement): { x: number; y: number }[] => {
      if (!rctx) return [];
      const cs = getComputedStyle(el);
      const font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      if (document.fonts && !document.fonts.check(font)) return []; // pixel font not in yet
      const ch = (el.textContent || '').trim();
      const fs = parseFloat(cs.fontSize) || 16;
      rctx.font = font;
      const adv = rctx.measureText(ch).width;
      const W = Math.ceil(adv) + 2;
      const H = Math.ceil(fs * 1.6);
      const baseY = Math.round(fs * 1.25);
      raster.width = W;
      raster.height = H;
      rctx.font = font;
      rctx.textBaseline = 'alphabetic';
      rctx.fillStyle = '#000';
      rctx.fillText(ch, 0, baseY);
      const data = rctx.getImageData(0, 0, W, H).data;
      const tilt = (Number(el.dataset.snowTilt) || 0) * (Math.PI / 180);
      const cos = Math.cos(tilt);
      const sin = Math.sin(tilt);
      const pts: { x: number; y: number }[] = [];
      for (let x = 0; x < W; x++) {
        for (let y = 0; y < H; y++) {
          if (data[(y * W + x) * 4 + 3] > 128) {
            // local point relative to the marker (end of the glyph, on the baseline), then rotate
            const lx = x + 0.5 - adv;
            const ly = y - baseY;
            pts.push({ x: lx * cos - ly * sin, y: lx * sin + ly * cos });
            break;
          }
        }
      }
      return pts;
    };

    const findLedges = () => {
      const old = new Map(ledges.map((l) => [l.el, l]));
      ledges = [];
      for (const el of Array.from(document.querySelectorAll<HTMLElement>('[data-snow-ledge]'))) {
        const base = el.querySelector<HTMLElement>('.x26-snow-base');
        if (!base) continue;
        const prev = old.get(el);
        ledges.push({
          el,
          base,
          pts: outline(el),
          x0: prev?.x0 ?? 0,
          len: prev?.len ?? 0,
          tops: prev?.tops ?? new Float32Array(0),
          pile: prev?.pile ?? new Float32Array(0),
        });
      }
    };

    // where each letter is now (it moves with scroll): one rect per letter
    const placeLedges = () => {
      for (const l of ledges) {
        if (!l.pts.length) continue;
        const m = l.base.getBoundingClientRect();
        let lo = Infinity;
        let hi = -Infinity;
        for (const p of l.pts) {
          const c = Math.floor((m.left + p.x) / PX);
          if (c < lo) lo = c;
          if (c > hi) hi = c;
        }
        const len = hi - lo + 1;
        if (len !== l.len || lo !== l.x0) {
          const old = l.pile;
          const shift = lo - l.x0;
          l.pile = new Float32Array(len);
          for (let i = 0; i < len; i++) {
            const j = i + shift;
            if (j >= 0 && j < old.length) l.pile[i] = old[j];
          }
          if (reduced && !old.length) l.pile.fill(2);
          if (l.tops.length !== len) l.tops = new Float32Array(len);
        }
        l.x0 = lo;
        l.len = len;
        l.tops.fill(NaN);
        for (const p of l.pts) {
          const i = Math.floor((m.left + p.x) / PX) - lo;
          const y = (m.top + p.y - CAP_SHADOW) / PX;
          if (!(l.tops[i] <= y)) l.tops[i] = y;
        }
      }
    };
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
          const top = l.tops[i];
          if (Number.isNaN(top)) continue;
          const x = l.x0 + i;
          const y = Math.round(top);
          if (y < 0 || y > h + LEDGE_MAX || x < 0 || x >= w) continue;
          ctx.fillStyle = '#f0f4ff';
          ctx.fillRect(x, y - ph, 1, ph);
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
          if (i < 0 || i >= l.len || Number.isNaN(l.tops[i])) continue;
          if (l.pile[i] >= LEDGE_MAX) continue; // full letter: the flake falls past it
          const surface = Math.round(l.tops[i]) - Math.floor(l.pile[i]);
          if (prevY < surface && f.y >= surface && Math.random() < LEDGE_CATCH) {
            l.pile[i] += f.big ? 0.75 : 0.5;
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
        const tp = l.tops;
        // same-height neighbours share their snow; a column whose neighbour is a gap
        // or a drop is an edge and sheds a little (rounded caps, never a slab)
        const flat = (a: number, b: number) => Math.abs(Math.round(tp[a]) - Math.round(tp[b])) <= 1;
        for (let i = 0; i < l.len; i++) {
          if (Number.isNaN(tp[i])) { p[i] = 0; continue; }
          const left = i > 0 && !Number.isNaN(tp[i - 1]) && flat(i, i - 1);
          const right = i < l.len - 1 && !Number.isNaN(tp[i + 1]) && flat(i, i + 1);
          if (left && p[i] - p[i - 1] >= 2) { p[i] -= 0.25; p[i - 1] += 0.25; }
          else if (right && p[i] - p[i + 1] >= 2) { p[i] -= 0.25; p[i + 1] += 0.25; }
          if (!left || !right) p[i] = Math.max(0, p[i] - 0.004);
        }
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
