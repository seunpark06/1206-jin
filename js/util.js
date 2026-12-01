/* 공용 유틸: 색, 난수, 픽셀 버퍼 */
window.JQ = window.JQ || {};
(function (JQ) {
  'use strict';
  const U = JQ.U = {};
  U.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  U.easeOut = t => 1 - Math.pow(1 - t, 3);
  U.back = t => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  U.rng = seed => {
    let s = seed >>> 0 || 1;
    return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  };
  U.hash = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  U.noise1 = (x, seed) => { const i = Math.floor(x), f = x - i, t = f * f * (3 - 2 * f); return U.lerp(U.hash(i, seed || 0), U.hash(i + 1, seed || 0), t); };
  U.rand = (a, b) => a + Math.random() * (b - a);
  U.pick = a => a[Math.floor(Math.random() * a.length)];
  U.canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.ctx = c.getContext('2d'); c.ctx.imageSmoothingEnabled = false; return c; };

  /* 색 */
  U.hex = h => { if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; const n = parseInt(h.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  U.toHex = (r, g, b) => '#' + [r, g, b].map(v => U.clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
  U.mix = (a, b, t) => { const A = U.hex(a), B = U.hex(b); return U.toHex(U.lerp(A[0], B[0], t), U.lerp(A[1], B[1], t), U.lerp(A[2], B[2], t)); };
  const memo = {};
  const m = (k, f) => memo[k] || (memo[k] = f());
  U.shade = (c, n) => m('s' + c + (n || 1), () => U.mix(c, n === 2 ? '#3c2352' : '#5a3a72', n === 2 ? 0.42 : 0.24));
  U.light = (c, n) => m('l' + c + (n || 1), () => U.mix(c, '#fff6da', n === 2 ? 0.6 : 0.34));
  U.ink = c => m('i' + c, () => U.mix(c, '#2c1a3a', 0.72));

  U.BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
  U.bayer = (x, y) => U.BAYER[(y & 3) * 4 + (x & 3)];

  /* 픽셀 버퍼 — 모든 스프라이트는 이 위에 찍어서 만든다 */
  class Pix {
    constructor(w, h) { this.w = w; this.h = h; this.d = new Array(w * h).fill(null); }
    get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.d[y * this.w + x]; }
    set(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; return this; }
    /* 이미 칠해진 곳에만 칠하기(명암용) */
    over(x, y, c) { x = Math.round(x); y = Math.round(y); if (this.get(x, y)) this.set(x, y, c); return this; }
    rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
    ell(cx, cy, rx, ry, c, fn) {
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const u = (x - cx) / rx, v = (y - cy) / ry;
        if (u * u + v * v <= 1) { const k = fn ? fn(x, y, u, v) : c; if (k) this.set(x, y, k); }
      }
      return this;
    }
    line(x0, y0, x1, y1, c, t) {
      t = t || 1;
      const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1;
      for (let i = 0; i <= n; i++) {
        const x = U.lerp(x0, x1, i / n), y = U.lerp(y0, y1, i / n);
        if (t === 1) { this.set(x, y, c); continue; }
        const o = (t - 1) / 2;
        for (let j = 0; j < t; j++) for (let k = 0; k < t; k++) {
          if (t > 3 && (j === 0 || j === t - 1) && (k === 0 || k === t - 1)) continue;
          this.set(Math.round(x - o) + k, Math.round(y - o) + j, c);
        }
      }
      return this;
    }
    poly(pts, c) {
      let y0 = Infinity, y1 = -Infinity;
      pts.forEach(p => { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
      for (let y = Math.floor(y0); y <= y1; y++) {
        const xs = [];
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length];
          if ((a[1] <= y + .5 && b[1] > y + .5) || (b[1] <= y + .5 && a[1] > y + .5)) xs.push(a[0] + (y + .5 - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
        }
        xs.sort((a, b) => a - b);
        for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) this.set(x, y, typeof c === 'function' ? c(x, y) : c);
      }
      return this;
    }
    map(rows, pal, ox, oy) { rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) this.set((ox || 0) + x, (oy || 0) + y, pal[ch]); })); return this; }
    outline(c) {
      const add = [];
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.get(x, y) && (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1))) add.push(x, y);
      for (let i = 0; i < add.length; i += 2) this.set(add[i], add[i + 1], c);
      return this;
    }
    /* 이웃 색에 맞춘 어두운 테두리 */
    autoOutline() {
      const add = [];
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.get(x, y)) {
        const n = this.get(x, y + 1) || this.get(x, y - 1) || this.get(x - 1, y) || this.get(x + 1, y);
        if (n) add.push([x, y, U.ink(n)]);
      }
      add.forEach(a => this.set(a[0], a[1], a[2]));
      return this;
    }
    blit(o, dx, dy) { for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { const c = o.d[y * o.w + x]; if (c) this.set(x + (dx || 0), y + (dy || 0), c); } return this; }
    toCanvas() {
      const c = U.canvas(this.w, this.h), im = c.ctx.createImageData(this.w, this.h);
      for (let i = 0; i < this.d.length; i++) if (this.d[i]) {
        const s = this.d[i], v = U.hex(s);
        im.data[i * 4] = v[0]; im.data[i * 4 + 1] = v[1]; im.data[i * 4 + 2] = v[2];
        im.data[i * 4 + 3] = s.length === 9 ? parseInt(s.slice(7), 16) : 255;
      }
      c.ctx.putImageData(im, 0, 0); return c;
    }
  }
  JQ.Pix = Pix;
  U.flipCanvas = c => { const o = U.canvas(c.width, c.height); o.ctx.translate(c.width, 0); o.ctx.scale(-1, 1); o.ctx.drawImage(c, 0, 0); return o; };
  U.pixFrom = (rows, pal) => { const p = new Pix(Math.max(...rows.map(r => r.length)), rows.length); return p.map(rows, pal); };
})(window.JQ);
