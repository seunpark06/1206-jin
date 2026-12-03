/* 배경·지형·소품 아트 — 전부 코드로 그리는 픽셀 아트 */
(function (JQ) {
  'use strict';
  const U = JQ.U, Pix = JQ.Pix;
  const G = JQ.scenery = {};

  /* 큰 그림용 빠른 픽셀 캔버스 */
  const c32memo = {};
  const c32 = h => { if (typeof h === 'number') return h; let v = c32memo[h]; if (v === undefined) { const c = U.hex(h); v = c32memo[h] = (255 << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0; } return v; };
  class Art {
    constructor(w, h, wrap) { this.w = w; this.h = h; this.wrap = wrap; this.d = new Uint32Array(w * h); }
    set(x, y, c) { x |= 0; y |= 0; if (this.wrap) x = ((x % this.w) + this.w) % this.w; else if (x < 0 || x >= this.w) return; if (y < 0 || y >= this.h) return; this.d[y * this.w + x] = c32(c); }
    get(x, y) { if (this.wrap) x = ((x % this.w) + this.w) % this.w; else if (x < 0 || x >= this.w) return 0; if (y < 0 || y >= this.h) return 0; return this.d[y * this.w + x]; }
    rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); }
    /* 음영이 있는 뭉게뭉게 덩어리(구름·나뭇잎·수풀) */
    blobs(list, ramp, o) {
      o = o || {};
      const lx = o.lx === undefined ? -0.5 : o.lx, ly = o.ly === undefined ? -0.85 : o.ly, rough = o.rough || 0, dither = o.dither === undefined ? 0.8 : o.dither, flat = o.flat;
      const R = ramp.map(c32), n = R.length;
      list.forEach((b, bi) => {
        const r = b.r, ry = b.ry || r;
        for (let y = Math.floor(b.y - ry - 3); y <= b.y + ry + 3; y++) {
          if (flat !== undefined && y > flat) break;
          for (let x = Math.floor(b.x - r - 3); x <= b.x + r + 3; x++) {
            const dx = (x - b.x) / r, dy = (y - b.y) / ry;
            let q = dx * dx + dy * dy;
            if (rough) { const a = Math.atan2(dy, dx) * 3.2; q /= Math.pow(1 + (U.noise1(a * 2 + 40, bi * 7 + 3) - 0.5) * rough + (U.hash(x >> 1, (y >> 1) + bi * 31) - 0.5) * rough * 0.5, 2); }
            if (q > 1) continue;
            const L = -(dx * -lx + dy * -ly) * -1;          // 빛 방향 성분
            let t = 0.5 + (dx * lx + dy * ly) * 0.5 - (q > 0.82 && dy > 0 ? 0.12 : 0);
            t += (b.t || 0);
            if (rough) t += (U.hash(x >> 1, y + bi) - 0.5) * 0.16;
            t = U.clamp(t, 0, 0.999) * n;
            let i = Math.floor(t); if ((t - i) > 1 - (1 - U.bayer(x, y)) * 0 && false) i++;
            if (t - i > U.bayer(x, y) * dither + (1 - dither) * 0.999 && i < n - 1) i++;
            this.set(x, y, R[Math.min(n - 1, i)]);
          }
        }
      });
      return this;
    }
    toCanvas() { const c = U.canvas(this.w, this.h); const im = c.ctx.createImageData(this.w, this.h); new Uint32Array(im.data.buffer).set(this.d); c.ctx.putImageData(im, 0, 0); return c; }
  }
  G.Art = Art;

  /* 세로 그라데이션(디더링) */
  G.gradient = (w, h, stops) => {
    const a = new Art(w, h, true), cols = stops.map(s => s[1]), N = 26;
    const lut = []; for (let i = 0; i <= N; i++) { const t = i / N; let k = 0; while (k < stops.length - 2 && t > stops[k + 1][0]) k++; lut.push(c32(U.mix(cols[k], cols[k + 1], U.clamp((t - stops[k][0]) / (stops[k + 1][0] - stops[k][0]), 0, 1)))); }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const t = y / h * N, i = Math.floor(t); a.d[y * w + x] = lut[Math.min(N, i + (t - i > U.bayer(x, y) ? 1 : 0))]; }
    return a.toCanvas();
  };

  /* ---------------------------------------------------------------- 반복 배경 레이어 */
  const W = 720;
  G.clouds = (seed, h, n, ramp, sMin, sMax) => {
    const a = new Art(W, h, true), r = U.rng(seed);
    for (let i = 0; i < n; i++) {
      const cx = (i + r() * 0.7) / n * W, s = U.lerp(sMin, sMax, r()), base = 20 + s + r() * (h - s - 30), list = [];
      const k = 4 + Math.floor(r() * 3);
      for (let j = 0; j < k; j++) { const t = (j / (k - 1) - 0.5) * 2; list.push({ x: cx + t * s * 1.9, y: base - (1 - t * t) * s * 0.45 - r() * 3, r: s * (0.45 + (1 - Math.abs(t)) * 0.5) }); }
      a.blobs(list.sort((p, q) => p.y - q.y), ramp, { flat: base + 1, lx: -0.35, ly: -0.95 });
    }
    return a.toCanvas();
  };
  G.ridge = (seed, h, amp, freq, cols, o) => { // 산 능선
    o = o || {};
    const a = new Art(W, h, true), c = cols.map(c32);
    const f = x => { let v = 0; const ks = o.ks || [1, 2, 3, 5]; ks.forEach((k, i) => { v += Math.sin(x / W * Math.PI * 2 * k * freq + seed * (i + 1) * 1.7) / (i + 1); }); if (o.jag) { const s = W / (freq * 8); const p = ((x + seed * 40) % s) / s; v += (0.5 - Math.abs(p - 0.5)) * o.jag; } return v; };
    for (let x = 0; x < W; x++) {
      const top = Math.round(h - (h * 0.5) - f(x) * amp), sl = f(x + 3) - f(x - 3);
      for (let y = Math.max(0, top); y < h; y++) {
        const d = y - top; let i;
        const lit = sl < 0 ? 0.35 : 0;
        const t = U.clamp(d / (h * 0.55), 0, 1) * (c.length - 1) - lit + (o.snow && d < 7 + U.hash(x >> 1, 1) * 6 ? -2 : 0);
        i = U.clamp(Math.floor(t + U.bayer(x, y)), 0, c.length - 1);
        a.d[y * W + x] = c[i];
      }
    }
    return a.toCanvas();
  };
  G.treeline = (seed, h, n, rMin, rMax, ramp, o) => { // 나무 꼭대기 숲
    o = o || {};
    const a = new Art(W, h, true), r = U.rng(seed), list = [];
    for (let i = 0; i < n; i++) { const x = (i + r() * 0.8) / n * W, rr = U.lerp(rMin, rMax, r()), y = h * (o.base || 0.55) - r() * h * (o.vary || 0.25); list.push({ x, y, r: rr, ry: rr * (o.tall || 1) }); for (let k = 0; k < 2; k++) list.push({ x: x + (r() - 0.5) * rr * 2, y: y + rr * (0.5 + r() * 0.6), r: rr * 0.72 }); }
    for (let x = 0; x < W; x += rMin * 1.1) list.push({ x: x + r() * 5, y: h * (o.base || 0.55) + rMin * (0.35 + r() * 0.5), r: rMin * (0.9 + r() * 0.3), t: -0.08 });
    list.sort((p, q) => p.y - q.y);
    a.rect(0, Math.floor(h * 0.82), W, h, ramp[0]);
    a.blobs(list, ramp, { rough: o.rough === undefined ? 0.3 : o.rough });
    for (let x = 0; x < W; x++) { let seen = false; for (let y = 0; y < h; y++) { if (a.d[y * W + x]) seen = true; else if (seen) a.d[y * W + x] = c32(ramp[0]); } }
    return a.toCanvas();
  };
  G.pines = (seed, h, n, cols) => {
    const a = new Art(W, h, true), r = U.rng(seed);
    for (let i = 0; i < n; i++) {
      const cx = Math.round((i + r()) / n * W), hh = h * (0.45 + r() * 0.5), w = hh * 0.22;
      for (let y = 0; y < hh; y++) { const t = y / hh, seg = (t * 5) % 1, ww = w * (t * 0.75 + 0.12) * (0.6 + seg * 0.55); for (let x = -Math.round(ww); x <= ww; x++) a.set(cx + x, h - hh + y, x < -ww * 0.1 + (U.bayer(x + cx, y) - .5) * 4 ? cols[1] : seg > 0.8 ? cols[2] : cols[0]); }
    }
    return a.toCanvas();
  };
  G.trunks = (seed, h, n, trunk, ramp) => { // 중경 나무(기둥+잎)
    const a = new Art(W, h, true), r = U.rng(seed);
    for (let i = 0; i < n; i++) {
      const x = Math.round((i + 0.2 + r() * 0.6) / n * W), tw = 5 + Math.floor(r() * 4), top = h * (0.25 + r() * 0.2);
      for (let y = Math.floor(top); y < h; y++) { const f = y > h - 14 ? (y - h + 14) * 0.4 : 0; for (let k = -tw / 2 - f; k <= tw / 2 + f; k++) a.set(x + k + Math.sin(y / 22 + i) * 2, y, k < -tw * 0.15 ? trunk[1] : k > tw * 0.25 ? trunk[2] : trunk[0]); }
      const list = [], s = 20 + r() * 12; for (let k = 0; k < 9; k++) { const an = r() * 6.3, d = r() * s; list.push({ x: x + Math.cos(an) * d * 1.2, y: top + Math.sin(an) * d * 0.7, r: s * (0.45 + r() * 0.3) }); }
      a.blobs(list.sort((p, q) => q.r - p.r), ramp, { rough: 0.35 });
    }
    return a.toCanvas();
  };
  G.bushes = (seed, h, n, ramp, flowers) => {
    const a = new Art(W, h, true), r = U.rng(seed), list = [];
    for (let i = 0; i < n; i++) { const x = (i + r()) / n * W, rr = 8 + r() * 9; list.push({ x, y: h - 10 - r() * 8, r: rr }); list.push({ x: x + rr, y: h - 5, r: rr * 0.7 }); }
    a.rect(0, h - 10, W, 10, ramp[0]); a.blobs(list, ramp, { rough: 0.35 });
    if (flowers) for (let i = 0; i < n * 5; i++) { const x = Math.floor(r() * W), y = Math.floor(h - 4 - r() * 18); if (a.get(x, y)) { const c = flowers[Math.floor(r() * flowers.length)]; a.set(x, y - 1, c); a.set(x - 1, y, c); a.set(x + 1, y, c); a.set(x, y + 1, c); a.set(x, y, '#fff3b8'); } }
    return a.toCanvas();
  };
  G.skyline = (seed, h, cols, lit) => { // 마을 실루엣
    const a = new Art(W, h, true), r = U.rng(seed); let x = 0;
    while (x < W - 20) {
      const w = 24 + Math.floor(r() * 26), hh = 24 + Math.floor(r() * 34), y = h - hh - 12, tower = r() < 0.18;
      const ww = tower ? 16 : w, top = tower ? y - 26 : y;
      a.rect(x, top, ww, h - top, cols[0]); a.rect(x, top, 3, h - top, cols[1]);
      const rh = tower ? 26 : 14 + Math.floor(r() * 8);
      for (let k = 0; k < rh; k++) { const t = k / rh, hw = (ww / 2 + 4) * t; for (let j = -hw; j <= hw; j++) a.set(x + ww / 2 + j, top - rh + k, j < -hw * 0.2 ? cols[3] : cols[2]); }
      if (r() < 0.6 && !tower) a.rect(x + ww * 0.7, top - rh + 2, 5, 12, cols[0]);
      for (let wy = top + 7; wy < h - 14; wy += 12) for (let wx = x + 5; wx < x + ww - 6; wx += 10) { const on = r() < 0.62; a.rect(wx, wy, 4, 6, on ? lit[Math.floor(r() * lit.length)] : cols[1]); if (on) a.rect(wx, wy + 3, 4, 1, cols[0]); }
      x += ww + (r() < 0.4 ? Math.floor(r() * 10) : 0);
    }
    a.rect(0, h - 12, W, 12, cols[0]);
    return a.toCanvas();
  };
  G.disc = (r, cols) => { const a = new Art(r * 2 + 2, r * 2 + 2); for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const q = Math.sqrt(x * x + y * y) / r; if (q <= 1) a.set(x + r, y + r, cols[U.clamp(Math.floor((1 - q) * cols.length * 0.999 + (U.bayer(x + 64, y + 64) - .5) * 0.9), 0, cols.length - 1)]); } return a.toCanvas(); };
  G.glow = (r, color, pow) => { const c = U.canvas(r * 2, r * 2), im = c.ctx.createImageData(r * 2, r * 2), k = U.hex(color); for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) { const q = Math.sqrt((x - r) * (x - r) + (y - r) * (y - r)) / r; let a = q < 1 ? Math.pow(1 - q, pow || 2) : 0; a = Math.floor(a * 8 + U.bayer(x, y)) / 8; const i = (y * r * 2 + x) * 4; im.data[i] = k[0]; im.data[i + 1] = k[1]; im.data[i + 2] = k[2]; im.data[i + 3] = a * 255; } c.ctx.putImageData(im, 0, 0); return c; };
  G.moon = r => { const a = new Art(r * 2 + 2, r * 2 + 2); const cr = [[-0.3, -0.25, 0.24], [0.25, 0.2, 0.3], [0.35, -0.4, 0.14], [-0.35, 0.4, 0.17], [-0.05, 0.6, 0.1]]; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const u = x / r, v = y / r, q = u * u + v * v; if (q > 1) continue; let t = 0.75 - (u * 0.45 + v * 0.3) - q * 0.2; cr.forEach(c => { const d = Math.hypot(u - c[0], v - c[1]); if (d < c[2]) t -= 0.2; }); a.set(x + r, y + r, ['#c9bce8', '#e2d4ee', '#f7e9e2', '#fff6d8', '#fffceb'][U.clamp(Math.floor(t * 5 + (U.bayer(x + 64, y + 64) - .5) * 0.7), 0, 4)]); } return a.toCanvas(); };

  /* 떠 있는 섬(타이틀) */
  G.island = (seed, w, withHouse) => {
    const h = Math.round(w * 0.9), a = new Art(w + 20, h + 60), cx = w / 2 + 10, gy = 50, r = U.rng(seed);
    for (let x = -w / 2; x <= w / 2; x++) { const t = Math.abs(x) / (w / 2), dep = (1 - t * t) * h * 0.55 * (0.75 + U.noise1(x / 5, seed) * 0.5); for (let y = 0; y < dep; y++) { const k = y / h * 2.4 + U.bayer(x + 100, y) * 0.5 + (x < 0 ? 0.1 : -0.1); a.set(cx + x, gy + y, k < 0.5 ? '#c99a86' : k < 0.95 ? '#a5788a' : '#7f6390'); } const g = 5 + U.hash(x >> 1, seed) * 5; for (let y = -2; y < g * (1 - t * 0.5); y++) a.set(cx + x, gy + y, y < 0 ? '#d4f2a6' : y < 3 ? '#a8dd8d' : '#77bd86'); }
    if (withHouse) { const hs = G.house({ w: 34, h: 24, wall: '#fff1dd', roof: '#ff9d9d', lit: false, small: true }); a.stamp(hs, cx - hs.width / 2, gy - hs.height + 1); }
    a.blobs([{ x: cx + w * 0.3, y: gy - 10, r: 9 }, { x: cx + w * 0.36, y: gy - 5, r: 7 }, { x: cx - w * 0.36, y: gy - 5, r: 7 }], ['#5ea57d', '#7cc488', '#a5dd90', '#d2f2a4'], { rough: 0.3 });
    return a.toCanvas();
  };
  Art.prototype.stamp = function (cv, x, y) { const im = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height), d = new Uint32Array(im.data.buffer); for (let j = 0; j < cv.height; j++) for (let i = 0; i < cv.width; i++) { const v = d[j * cv.width + i]; if (v >>> 24) this.set(Math.round(x) + i, Math.round(y) + j, v); } };

  /* ---------------------------------------------------------------- 소품 */
  G.tree = (seed, size, ramp, trunk, fruit) => {
    const w = size * 2.6 | 0, h = size * 2.7 | 0, a = new Art(w, h), r = U.rng(seed), cx = w / 2, ty = h * 0.4;
    for (let y = Math.floor(ty); y < h; y++) { const t = (y - ty) / (h - ty), hw = size * (0.13 + Math.pow(t, 4) * 0.16); for (let x = -hw; x <= hw; x++) { const u = x / hw; a.set(cx + x + Math.sin(t * 3 + seed) * 2, y, u < -0.6 || u > 0.85 ? trunk[2] : u > 0.1 && u < 0.5 ? trunk[1] : (U.hash(x | 0, y >> 2) > 0.82 ? trunk[2] : trunk[0])); } }
    const list = []; for (let k = 0; k < 13; k++) { const an = k / 13 * 6.283 + r(), d = size * (0.35 + r() * 0.42); list.push({ x: cx + Math.cos(an) * d * 1.15, y: ty + Math.sin(an) * d * 0.72 - size * 0.12, r: size * (0.34 + r() * 0.14) }); }
    list.sort((p, q) => q.y - p.y); list.push({ x: cx - 2, y: ty - size * 0.22, r: size * 0.52, t: 0.05 }, { x: cx - size * 0.3, y: ty - size * 0.4, r: size * 0.3, t: 0.08 });
    a.blobs(list, ramp, { rough: 0.32 });
    if (fruit) for (let k = 0; k < size * 0.5; k++) { const x = cx + (r() - 0.5) * size * 2, y = ty + (r() - 0.6) * size * 1.2; if (a.get(x, y) && a.get(x + 2, y + 2)) { a.set(x, y, fruit[0]); a.set(x + 1, y, fruit[0]); a.set(x, y + 1, fruit[1]); a.set(x + 1, y + 1, fruit[1]); a.set(x, y, fruit[2] || fruit[0]); } }
    return outlineArt(a, ramp.ink).toCanvas();
  };
  function outlineArt(a, c) { const o = []; for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) if (!a.get(x, y) && (a.get(x - 1, y) || a.get(x + 1, y) || a.get(x, y - 1) || a.get(x, y + 1))) o.push(x, y); if (c) for (let i = 0; i < o.length; i += 2) a.set(o[i], o[i + 1], c); return a; }
  G.bush = (seed, w, ramp, fl) => { const a = new Art(w + 8, 30), r = U.rng(seed), l = []; for (let i = 0; i < 6; i++) { const t = i / 5; l.push({ x: 8 + t * (w - 10), y: 20 - Math.sin(t * Math.PI) * 5 - r() * 2, r: 7 + r() * 3 }); } a.blobs(l, ramp, { rough: 0.3, flat: 28 }); for (let i = 0; i < 9; i++) { const x = r() * w + 4, y = 8 + r() * 16; if (fl && a.get(x, y)) { const c = fl[i % fl.length]; a.set(x, y, '#fff3b8'); a.set(x - 1, y, c); a.set(x + 1, y, c); a.set(x, y - 1, c); a.set(x, y + 1, c); } } return outlineArt(a, ramp.ink).toCanvas(); };
  /* 흔들리는 꽃·풀: 3프레임 */
  G.flower = (c, kind, stem) => [-1, 0, 1].map(s => { const p = new Pix(14, 18); const g = stem || '#5fae6a'; p.line(7, 17, 7 + s * 0.6, 8, g, 1); p.set(5, 14, g).set(4, 13, g).set(9, 13, U.light(g)).set(10, 12, U.light(g)); const x = 7 + s, y = 6; if (kind === 'tulip') { p.rect(x - 2, y - 2, 5, 5, c); p.set(x - 2, y - 3, c).set(x, y - 3, c).set(x + 2, y - 3, c); p.rect(x + 1, y - 1, 2, 4, U.shade(c)); p.set(x - 1, y - 1, U.light(c, 2)); } else if (kind === 'bell') { p.ell(x, y, 2.5, 3, c); p.set(x - 1, y - 1, '#fff'); p.rect(x - 2, y + 2, 5, 1, U.shade(c)); } else { [[0, -2], [2, -1], [2, 1], [0, 2], [-2, 1], [-2, -1]].forEach(o => p.rect(x + o[0] - (o[0] < 0 ? 0 : 0), y + o[1], 2, 2, c)); p.rect(x, y, 2, 2, '#ffe27a'); p.set(x - 2, y - 1, U.light(c, 2)); } return p.outline(U.mix(c, '#3a2050', 0.6)).toCanvas(); });
  G.grass = (cols, seed) => [-1, 0, 1].map(s => { const p = new Pix(16, 12), r = U.rng(seed); for (let i = 0; i < 6; i++) { const x = 3 + i * 2, hh = 4 + r() * 5, b = (r() - 0.5) * 3 + s; p.line(x, 11, x + b, 11 - hh, cols[i % cols.length], 1); } return p.toCanvas(); });
  G.mushroom = c => { const p = new Pix(22, 20); p.rect(8, 10, 6, 9, '#fff3df'); p.rect(8, 10, 2, 9, '#e8d2bd'); p.ell(11, 9, 9, 7, c, (x, y, u, v) => v > 0.3 ? null : u < -0.5 ? U.shade(c) : c); p.rect(4, 10, 14, 1, U.shade(c)); [[8, 5], [14, 7], [5, 8], [11, 8]].forEach(o => p.rect(o[0], o[1], 2, 2, '#fff8ea')); return p.autoOutline().toCanvas(); };
  G.rock = (seed, w, cols) => { const a = new Art(w + 4, w * 0.7 | 0), h = a.h; a.blobs([{ x: w * 0.35, y: h * 0.62, r: w * 0.32, ry: h * 0.5 }, { x: w * 0.68, y: h * 0.7, r: w * 0.28, ry: h * 0.4 }], cols, { rough: 0.2, flat: h - 1 }); return outlineArt(a, '#4a3f5c').toCanvas(); };
  G.sign = dir => { const p = new Pix(30, 30); p.rect(14, 12, 3, 18, '#a5703f'); p.rect(14, 12, 1, 18, '#c98d52'); p.poly([[3, 3], [21, 3], [27, 8], [21, 13], [3, 13]], (x, y) => y < 5 ? '#f0c48a' : y > 11 ? '#b87d48' : '#dda868'); p.rect(7, 7, 11, 2, '#8a5a33'); p.poly([[14, 5], [18, 8], [14, 11]], '#8a5a33'); p.autoOutline(); const c = p.toCanvas(); return dir < 0 ? U.flipCanvas(c) : c; };
  G.fence = n => { const p = new Pix(n * 10 + 4, 18); p.rect(1, 6, n * 10 + 2, 2, '#e8cfae'); p.rect(1, 12, n * 10 + 2, 2, '#cfae88'); for (let i = 0; i <= n; i++) { const x = 1 + i * 10; p.rect(x, 2, 3, 15, '#fff1dc'); p.rect(x + 2, 2, 1, 15, '#d9bd98'); p.set(x + 1, 1, '#fff1dc'); } return p.autoOutline().toCanvas(); };
  G.lamp = () => { const p = new Pix(22, 62); p.rect(10, 18, 3, 43, '#564a72'); p.rect(10, 18, 1, 43, '#75689a'); p.rect(7, 58, 9, 3, '#564a72'); p.rect(8, 17, 7, 2, '#75689a'); p.poly([[6, 5], [17, 5], [15, 17], [8, 17]], (x, y) => x < 9 ? '#ffd98a' : '#fff3c4'); p.rect(5, 4, 13, 2, '#564a72'); p.rect(8, 2, 7, 2, '#564a72'); p.rect(11, 0, 1, 2, '#75689a'); return p.autoOutline().toCanvas(); };
  G.bench = () => { const p = new Pix(38, 20); p.rect(2, 3, 34, 3, '#d99a66'); p.rect(2, 7, 34, 2, '#b87848'); p.rect(1, 11, 36, 3, '#e8ad78'); p.rect(4, 14, 3, 6, '#564a72'); p.rect(31, 14, 3, 6, '#564a72'); p.rect(4, 3, 2, 9, '#564a72'); p.rect(32, 3, 2, 9, '#564a72'); return p.autoOutline().toCanvas(); };
  G.barrel = () => { const p = new Pix(22, 24); for (let y = 0; y < 22; y++) { const w = 7 + Math.sin(y / 21 * Math.PI) * 2.2; for (let x = -Math.round(w); x <= w; x++) p.set(11 + x, 1 + y, y === 4 || y === 5 || y === 16 || y === 17 ? '#8f86a8' : x < -w * 0.4 ? '#a5693f' : (x + 20) % 4 === 0 ? '#b87a48' : '#cf9058'); } return p.autoOutline().toCanvas(); };
  G.stall = (c1, c2) => { const p = new Pix(64, 56); p.rect(5, 20, 3, 35, '#a5703f'); p.rect(56, 20, 3, 35, '#a5703f'); p.rect(8, 24, 48, 14, '#7a4f58'); p.rect(4, 38, 56, 17, '#d99a66'); p.rect(4, 38, 56, 3, '#f0c48a'); for (let x = 8; x < 58; x += 8) p.rect(x, 42, 1, 12, '#b87848'); [['#ff7f7f', 9], ['#ffc35e', 19], ['#8fd07f', 29], ['#ff9db2', 39], ['#b79af0', 48]].forEach(([c, x]) => { for (let i = 0; i < 3; i++) p.ell(x + i * 3 - 1, 36 - (i === 1 ? 2 : 0), 2.4, 2.4, c); p.set(x, 34, '#fff'); }); for (let i = 0; i < 7; i++) { const c = i & 1 ? c2 : c1; for (let y = 0; y < 16; y++) { const sx = 6 + i * 7.6 - y * (3 - i) * 0.16, ww = 8; p.rect(sx, 5 + y, ww, 1, y < 3 ? U.light(c) : c); } p.ell(6 + i * 8.8 - 1.5, 21, 4.2, 3.2, c); } return p.autoOutline().toCanvas(); };
  G.well = () => { const p = new Pix(44, 54); p.rect(8, 16, 3, 24, '#a5703f'); p.rect(33, 16, 3, 24, '#a5703f'); p.poly([[22, 1], [43, 17], [1, 17]], (x, y) => y % 5 === 0 ? '#b5576a' : x < 22 ? '#e8889a' : '#d06f84'); p.rect(21, 17, 2, 12, '#d9c0a0'); p.rect(18, 27, 8, 7, '#cf9058'); p.rect(4, 36, 36, 17, '#a59cc0'); for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) p.rect(5 + x * 7 + (y & 1 ? 3 : 0) - 1, 37 + y * 5, 6, 4, (x + y) & 1 ? '#c4bcda' : '#b4abd0'); p.rect(2, 34, 40, 3, '#d9d2ea'); return p.autoOutline().toCanvas(); };
  G.lantern = c => { const p = new Pix(13, 18); p.rect(6, 0, 1, 4, '#564a72'); p.ell(6, 9, 5, 5.5, c, (x, y, u) => u < -0.4 ? U.shade(c) : u < 0.3 && u > -0.1 ? U.light(c, 2) : c); p.rect(4, 3, 5, 1, '#8a5a33'); p.rect(4, 15, 5, 1, '#8a5a33'); p.rect(6, 16, 1, 2, '#ffd75e'); return p.autoOutline().toCanvas(); };
  G.crystal = c => { const p = new Pix(26, 30); p.poly([[12, 2], [17, 10], [16, 29], [9, 29], [8, 9]], (x, y) => x < 11 ? U.shade(c) : x > 14 ? c : U.light(c, 2)); p.poly([[20, 12], [24, 17], [23, 29], [17, 29], [17, 17]], (x) => x < 20 ? U.shade(c) : U.light(c)); p.poly([[4, 16], [8, 20], [8, 29], [2, 29], [1, 20]], (x) => x < 4 ? U.shade(c) : c); return p.autoOutline().toCanvas(); };
  /* 장애물: 밤송이 가시(초록·파랑 배경과 반대되는 주황·노랑으로 눈에 잘 띄게). 2프레임 */
  G.burr = () => [0, 1].map(f => {
    const p = new Pix(48, 36), out = new Pix(48, 36);
    const one = (cx, cy, r, face) => {
      const q = new Pix(48, 36), n = r > 8 ? 14 : 10, sp = r + 4 + f;
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + Math.PI / n, L = sp; if (Math.sin(a) > 0.5) continue; const ex = cx + Math.cos(a) * L, ey = cy + Math.sin(a) * L; out.line(cx + Math.cos(a) * (r - 1), cy + Math.sin(a) * (r - 1), ex, ey, '#6a2412', r > 8 ? 2 : 1); out.rect(Math.round(ex) - (r > 8 ? 1 : 0), Math.round(ey) - (r > 8 ? 1 : 0), r > 8 ? 2 : 1, r > 8 ? 2 : 1, '#ffd23f'); }
      q.ell(cx, cy, r, r * 0.92, null, (x, y, u, v) => (u + v < -0.7 ? '#ffb15a' : u + v > 0.75 ? '#c2461f' : '#ef6b2e'));
      q.outline('#5a1e10'); out.blit(q);
      if (face) { const c = '#4a1c14'; out.rect(cx - 4, cy - 1, 2, 3, c); out.rect(cx + 2, cy - 1, 2, 3, c); out.set(cx - 4, cy - 1, '#fff').set(cx + 2, cy - 1, '#fff'); out.line(cx - 5, cy - 3, cx - 2, cy - 2, c); out.line(cx + 5, cy - 3, cx + 2, cy - 2, c); out.rect(cx - 1, cy + 3, 3, 1, c); out.rect(cx - 6, cy + 2, 2, 1, '#ff9aa2'); out.rect(cx + 5, cy + 2, 2, 1, '#ff9aa2'); }
    };
    one(36, 27 - f, 6, false); one(19, 22 + f, 11, true);
    p.blit(out);
    return p.toCanvas();
  });
  G.thorn = () => { const p = new Pix(36, 20), r = U.rng(5); for (let k = 0; k < 4; k++) { let px = 2 + k * 8, py = 19; for (let i = 0; i < 12; i++) { const x = px + 1, y = 19 - Math.sin(i / 12 * Math.PI) * (9 + (k & 1) * 4); p.line(px, py, x, y, k & 1 ? '#7a5f9a' : '#5f4a86', 2); if (i % 3 === 1) p.line(x, y, x + (r() - 0.5) * 6, y - 4, '#d9b8f0', 1); px = x; py = y; } } [[8, 9], [22, 7], [29, 12]].forEach(o => { p.ell(o[0], o[1], 2.2, 2.2, '#ff8fb5'); p.set(o[0], o[1], '#ffe27a'); }); return p.autoOutline().toCanvas(); };
  G.bubbleCloud = w => { const a = new Art(w + 8, 26), l = []; for (let i = 0; i < 6; i++) { const t = i / 5; l.push({ x: 9 + t * (w - 10), y: 14 - Math.sin(t * Math.PI) * 2, r: 8 }); } a.blobs(l, ['#bfd9f5', '#dcecfb', '#f5fbff', '#ffffff'], { flat: 20 }); return outlineArt(a, '#8fb0dc').toCanvas(); };

  /* 집 */
  G.house = o => {
    const w = o.w, h = o.h, rh = Math.round(w * (o.small ? 0.55 : 0.5)), ov = o.small ? 4 : 8, p = new Pix(w + ov * 2 + 4, h + rh + 14), x0 = ov + 2, y0 = rh + 10;
    const wl = o.wall, w2 = U.shade(wl), rf = o.roof, r2 = U.shade(rf), r3 = U.light(rf), wood = o.wood || '#a5703f', wd2 = U.shade(wood);
    if (o.chimney !== false && !o.small) { p.rect(x0 + w * 0.74, 4, 9, rh * 0.8, '#b58a86'); p.rect(x0 + w * 0.74, 4, 3, rh * 0.8, '#97706f'); p.rect(x0 + w * 0.74 - 1, 3, 11, 3, '#cba7a0'); }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) p.set(x0 + x, y0 + y, x < 4 || y < 4 ? w2 : (U.hash(x >> 1, (y >> 1) + w) > 0.95 ? w2 : wl));
    for (let y = 0; y < rh; y++) { const hw = (w / 2) * (y / rh); for (let x = -hw; x <= hw; x++) p.set(x0 + w / 2 + x, y0 - rh + y + 2, x < -hw * 0.5 ? w2 : wl); }
    if (!o.small) { p.rect(x0, y0, w, 3, wood); p.rect(x0, y0 + h - 4, w, 4, '#a59cb5'); for (let x = 0; x < w; x += 7) p.rect(x0 + x, y0 + h - 4, 1, 4, '#867da0'); p.rect(x0, y0, 3, h - 4, wood); p.rect(x0 + w - 3, y0, 3, h - 4, wd2); }
    // 지붕: 두께 있는 박공
    for (let k = -2; k < (o.small ? 5 : 9); k++) { for (let t = 0; t <= 1; t += 0.5 / w) { const yy = y0 - rh + t * (rh + 5) + k, dx = t * (w / 2 + ov); const c = k < 0 ? r3 : k > (o.small ? 2 : 5) ? r2 : ((Math.floor(t * w / 7) + (k >> 1)) & 1 ? rf : U.mix(rf, r2, 0.35)); p.set(x0 + w / 2 - dx, yy, k < 0 ? r3 : c); p.set(x0 + w / 2 + dx, yy, k < 0 ? rf : U.mix(c, r2, 0.4)); } }
    const win = (wx, wy, s) => { const lit = o.lit !== false; p.rect(wx - 2, wy - 2, s + 4, s + 6, wood); p.rect(wx, wy, s, s + 2, lit ? '#ffdf8a' : '#9fd0ea'); for (let y = 0; y < s + 2; y++) for (let x = 0; x < s; x++) if (x + y < s * 0.7) p.set(wx + x, wy + y, lit ? '#fff3c0' : '#cfeeff'); p.rect(wx + (s >> 1), wy, 1, s + 2, wood); p.rect(wx, wy + (s >> 1) + 1, s, 1, wood); if (!o.small) { p.rect(wx - 3, wy + s + 3, s + 6, 4, '#b87848'); for (let i = 0; i < s + 4; i += 3) { p.rect(wx - 2 + i, wy + s + 1, 2, 2, ['#ff8fa8', '#ffd75e', '#ffffff'][(i / 3 | 0) % 3]); p.set(wx - 1 + i, wy + s + 3, '#6bbf7a'); } } };
    const dw = o.small ? 7 : 16, dh = o.small ? 12 : 26, dx = x0 + Math.round(w * (o.door === undefined ? 0.5 : o.door) - dw / 2), dy = y0 + h - dh;
    p.rect(dx - 2, dy - 2, dw + 4, dh + 2, wd2); p.rect(dx, dy, dw, dh, o.doorColor || '#8a5a86'); p.rect(dx, dy, 2, dh, U.light(o.doorColor || '#8a5a86')); p.rect(dx + dw - 4, dy + dh / 2, 2, 2, '#ffd75e'); if (!o.small) { p.rect(dx + 3, dy + 4, dw - 6, 7, o.lit === false ? '#9fd0ea' : '#ffdf8a'); }
    if (!o.small) { (o.windows || [[0.2, 0.28], [0.8, 0.28]]).forEach(q => win(Math.round(x0 + w * q[0] - 6), Math.round(y0 + h * q[1]), 12)); p.ell(x0 + w / 2, y0 - rh * 0.38, 6, 6, wood); p.ell(x0 + w / 2, y0 - rh * 0.38, 4, 4, '#ffdf8a'); p.rect(x0 + w / 2, y0 - rh * 0.38 - 4, 1, 9, wood); }
    else { win(x0 + 4, y0 + 5, 5); win(x0 + w - 9, y0 + 5, 5); }
    return p.autoOutline().toCanvas();
  };

  /* 글자 → 픽셀 */
  G.text = (str, color, o) => {
    o = o || {}; const c = U.canvas(8, 8), f = (o.bold === false ? '' : 'bold ') + '16px JinPixel, monospace'; c.ctx.font = f;
    const w = Math.ceil(c.ctx.measureText(str).width) + 4, t = U.canvas(w, 20); t.ctx.font = f; t.ctx.fillStyle = '#fff'; t.ctx.textBaseline = 'alphabetic'; t.ctx.fillText(str, 1, 15);
    const d = t.ctx.getImageData(0, 0, w, 20).data, p = new Pix(w, 20);
    for (let i = 0; i < w * 20; i++) if (d[i * 4 + 3] > 110) p.d[i] = color;
    return p;
  };
  G.textCanvas = (str, color, outline, o) => { const p = G.text(str, color, o); if (outline) p.outline(outline); return p.toCanvas(); };

  /* 추억의 PC방 */
  G.pcbang = () => {
    const w = 150, h = 118, p = new Pix(w + 24, h + 46), x0 = 12, y0 = 44;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const br = ((x + ((y >> 2) & 1) * 5) % 10 === 0) || (y & 3) === 3; p.set(x0 + x, y0 + y, x < 5 ? '#8a5f78' : br ? '#a3708a' : '#bd879c'); }
    p.rect(x0 - 5, y0 - 5, w + 10, 8, '#6b5f94'); p.rect(x0 - 5, y0 - 5, w + 10, 2, '#8f82bd'); p.rect(x0, y0 + 56, w, 5, '#6b5f94'); p.rect(x0, y0 + 56, w, 1, '#8f82bd');
    // 2층 창문: 모니터 불빛과 손님 실루엣
    for (let i = 0; i < 4; i++) { const wx = x0 + 9 + i * 35; p.rect(wx - 2, y0 + 12, 30, 34, '#55497d'); p.rect(wx, y0 + 14, 26, 30, '#2c2f66'); for (let y = 0; y < 30; y++) for (let x = 0; x < 26; x++) if (x + y < 22 && x + y > 14) p.set(wx + x, y0 + 14 + y, '#3d4388'); p.rect(wx + 4, y0 + 30, 11, 8, '#1b1c40'); p.rect(wx + 5, y0 + 31, 9, 6, ['#7df4ff', '#ff9dd0', '#a8ffb0', '#ffe27a'][i]); p.rect(wx + 9, y0 + 38, 2, 3, '#1b1c40'); p.rect(wx, y0 + 41, 26, 3, '#7a5a5a'); p.ell(wx + 20, y0 + 34, 4, 4, '#1b1c40'); p.ell(wx + 20, y0 + 42, 5.5, 5, '#1b1c40', (x, y) => y > y0 + 43 ? null : '#1b1c40'); p.rect(wx + 17, y0 + 33, 1, 3, ['#7df4ff', '#ff9dd0', '#a8ffb0', '#ffe27a'][i]); p.rect(wx + 13, y0 + 12, 1, 34, '#55497d'); }
    // 1층: 유리문과 포스터
    p.rect(x0 + 52, y0 + 72, 46, 46, '#55497d'); p.rect(x0 + 54, y0 + 74, 20, 44, '#ffcf8a'); p.rect(x0 + 76, y0 + 74, 20, 44, '#ffcf8a'); for (let y = 0; y < 44; y++) for (let x = 0; x < 42; x++) if ((x + y) % 34 < 7 && x !== 20 && x !== 21) p.over(x0 + 54 + x, y0 + 74 + y, '#ffe6b8'); p.rect(x0 + 71, y0 + 94, 2, 9, '#fff'); p.rect(x0 + 78, y0 + 94, 2, 9, '#fff');
    p.rect(x0 + 48, y0 + 66, 54, 7, '#e9556b'); for (let i = 0; i < 9; i++) p.rect(x0 + 48 + i * 6, y0 + 66, 3, 9, i & 1 ? '#fff4ea' : '#e9556b');
    [[12, '#7cc4ff', '#ffe27a'], [112, '#ff9db2', '#b79af0']].forEach(([px, c, d]) => { p.rect(x0 + px, y0 + 72, 27, 34, '#fffaf0'); p.rect(x0 + px + 2, y0 + 74, 23, 20, c); p.ell(x0 + px + 13, y0 + 84, 7, 7, d); p.blit(U.pixFrom(['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'], { '#': '#ff5f86' }), x0 + px + 10, y0 + 81); p.rect(x0 + px + 4, y0 + 97, 19, 2, '#8a7a9a'); p.rect(x0 + px + 4, y0 + 101, 13, 2, '#c9bfd6'); });
    // 간판
    p.rect(x0 + 12, y0 - 36, w - 24, 30, '#2c2450'); p.rect(x0 + 14, y0 - 34, w - 28, 26, '#3a2f68'); p.rect(x0 + 28, y0 - 6, 4, 4, '#55497d'); p.rect(x0 + w - 32, y0 - 6, 4, 4, '#55497d');
    p.autoOutline();
    const c = p.toCanvas();
    const t1 = G.textCanvas('추억의 PC방', '#fff6c8'), t2 = G.textCanvas('추억의 PC방', '#ff8fd0');
    const nx = Math.round(x0 + w / 2 - t1.width / 2), ny = y0 - 32;
    c.ctx.drawImage(t2, nx + 1, ny + 1); c.ctx.drawImage(t1, nx, ny);
    const sm = G.textCanvas('24시', '#8dffdd', null, { bold: false }); c.ctx.drawImage(sm, x0 + 7, y0 + 46);
    c.neon = { x: x0 + 12, y: y0 - 36, w: w - 24, h: 30 };
    return c;
  };
  G.windmill = () => { const p = new Pix(70, 96); p.poly([[24, 28], [46, 28], [54, 95], [16, 95]], (x, y) => x < 27 ? '#e0c4b8' : (y % 14 === 0) ? '#e8d2c2' : '#fff1dd'); p.poly([[35, 8], [50, 30], [20, 30]], (x) => x < 34 ? '#ff9d9d' : '#e87f8c'); p.rect(29, 78, 12, 17, '#8a5a86'); p.rect(31, 50, 8, 10, '#ffdf8a'); p.rect(34, 50, 1, 10, '#a5703f'); p.autoOutline(); const c = p.toCanvas(); c.hub = [35, 32]; return c; };
  G.castle = () => { const p = new Pix(150, 130); const tw = (x, y, w, h, r, c) => { p.rect(x, y, w, h, '#f6e6f7'); p.rect(x, y, 4, h, '#d9c4e6'); p.rect(x - 2, y, w + 4, 4, '#e6d4ef'); p.poly([[x + w / 2, y - r], [x + w + 4, y + 1], [x - 4, y + 1]], (xx) => xx < x + w / 2 - 1 ? c : U.shade(c)); p.rect(x + w / 2 - 2, y + 10, 4, 8, '#b79ad6'); p.rect(x + w / 2, y - r - 8, 1, 8, '#b79ad6'); p.rect(x + w / 2 + 1, y - r - 8, 6, 4, '#ff8fb0'); }; tw(20, 60, 18, 70, 30, '#9fb4f5'); tw(112, 64, 18, 66, 28, '#9fb4f5'); p.rect(36, 76, 78, 54, '#f6e6f7'); for (let x = 36; x < 114; x += 10) p.rect(x, 71, 6, 5, '#f6e6f7'); tw(46, 44, 20, 86, 32, '#c4a5f0'); tw(84, 50, 20, 80, 30, '#c4a5f0'); tw(64, 30, 22, 100, 26, '#ff9fc0'); p.rect(67, 104, 16, 26, '#a58ac6'); p.ell(74.5, 104, 8, 8, '#a58ac6'); return p.autoOutline().toCanvas(); };

  /* ---------------------------------------------------------------- 지형 */
  const THEMES = G.themes = {
    forest: { grass: ['#e6f7a0', '#b5e07a', '#86cb6c', '#5dad66', '#418a5e'], dirt: ['#d9a36b', '#c48a58', '#a8714d', '#8a5a48', '#6c4645'], stone: ['#e8c49a', '#b58560'], ink: '#4a3246' },
    village: { grass: ['#ffe9b0', '#e3c987', '#c2a873', '#93905e', '#6b7558'], dirt: ['#c98f78', '#b0766c', '#935f64', '#74495a', '#59384e'], stone: ['#e0b49c', '#9a6a70'], ink: '#40284a', path: ['#f2d6bd', '#d9b5a5', '#b58f95', '#8f6f85'] },
    night: { grass: ['#b0f0d8', '#6fcfc0', '#4aa6a8', '#357f92', '#295f7c'], dirt: ['#5a5a94', '#4a4b84', '#3d3d72', '#312f60', '#26244e'], stone: ['#7d80b8', '#3d3a72'], ink: '#1b1840' },
  };
  G.terrain = (H, worldH, theme, x0, w) => { // H: 열별 지면 높이
    const T = THEMES[theme], a = new Art(w, worldH), g = T.grass.map(c32), d = T.dirt.map(c32);
    const hAt = x => H[U.clamp(x, 0, H.length - 1)];
    const smooth = x => { let v = 0, n = 0; for (let k = -72; k <= 72; k += 6) { const q = hAt(x + k); if (q < worldH) { v += q; n++; } } return n ? v / n : hAt(x); };
    for (let i = 0; i < w; i++) {
      const x = x0 + i, top = Math.round(hAt(x)); if (top >= worldH) continue;
      const sm = smooth(x);
      const gth = 7 + U.noise1(x / 5, 9) * 5 + (U.hash(x >> 1, 4) > 0.72 ? 3 : 0);
      for (let y = top; y < worldH; y++) {
        const dep = y - top; let c;
        // 절벽 옆면까지 거리
        let sideL = 9, sideR = 9; for (let k = 1; k < 7; k++) { if (sideL === 9 && hAt(x - k) > y) sideL = k; if (sideR === 9 && hAt(x + k) > y) sideR = k; }
        const side = Math.min(sideL, sideR), gg = gth - (side < 4 ? 0 : 0);
        if (dep === 0) c = side === 1 ? c32(T.ink) : g[0];
        else if (side === 1) c = c32(T.ink);
        else if (dep < gg) { const t = dep / gg * 4; c = g[U.clamp(Math.floor(t + U.bayer(x, y) * 0.9 + 0.2), 0, 4)]; if (T.path && dep < 9) { const row = dep >> 2, off = (row & 1) * 6, cx = (x + off) % 12; c = c32(dep % 4 === 3 || cx === 0 ? T.path[3] : dep % 4 === 0 ? T.path[0] : cx > 8 ? T.path[2] : T.path[1]); if (dep === 0) c = c32(T.path[0]); } }
        else if (dep < gg + 2) c = d[4];
        else {
          const t = U.clamp((y - sm + 6) / 84, 0, 1) * 2.6 + (U.noise1(x / 9 + 3, (y >> 3) + 5) - 0.5) * 1.1 + (side < 4 ? 0.9 - (sideR < sideL ? 0 : 0.5) : 0);
          c = d[U.clamp(Math.floor(t + U.bayer(x, y) * 0.8), 0, 4)];
          // 박힌 돌
          const gx = Math.floor(x / 22), gy = Math.floor((y + gx * 7) / 18);
          if (U.hash(gx, gy + 77) > 0.5) { const sx = gx * 22 + 6 + U.hash(gx, gy) * 10, sy = gy * 18 - gx * 7 + 5 + U.hash(gy, gx) * 8, r = 2.5 + U.hash(gx + 9, gy) * 3.2; const u = (x - sx) / r, v = (y - sy) / (r * 0.75), q = u * u + v * v; if (q < 1 && dep > gg + 6) c = u + v < -0.5 ? c32(T.stone[0]) : u + v > 0.7 ? d[4] : c32(U.mix(T.stone[0], T.stone[1], 0.5)); }
        }
        a.d[y * w + i] = c;
      }
    }
    return a.toCanvas();
  };
  /* 발판 */
  G.platform = (kind, w, theme) => {
    const T = THEMES[theme];
    if (kind === 'cloud') { const c = G.bubbleCloud(w); c.oy = 6; c.ox = 4; return c; }
    if (kind === 'wood') { const p = new Pix(w + 4, 16); p.rect(2, 1, w, 6, '#d99a66'); p.rect(2, 1, w, 2, '#f0c48a'); p.rect(2, 6, w, 2, '#a86a45'); for (let x = 0; x < w; x += 12) { p.rect(2 + x, 1, 1, 7, '#8a5540'); p.set(4 + x, 4, '#7a4a3a'); } p.rect(6, 8, 4, 6, '#a86a45'); p.rect(w - 6, 8, 4, 6, '#a86a45'); p.autoOutline(); const c = p.toCanvas(); c.ox = 2; c.oy = 1; return c; }
    if (kind === 'awning') { const p = new Pix(w + 6, 20); for (let i = 0; i < w; i += 8) { const c = (i / 8) & 1 ? '#fff4ea' : '#f0748a'; p.rect(3 + i, 2, Math.min(8, w - i), 10, c); p.ell(3 + i + 3.5, 12, 3.6, 3, c); } p.rect(2, 1, w + 2, 3, '#b8506c'); p.autoOutline(); const c = p.toCanvas(); c.ox = 3; c.oy = 1; return c; }
    if (kind === 'stone') { const p = new Pix(w + 4, 18); for (let y = 0; y < 14; y++) for (let x = 0; x < w; x++) { const r = y >> 2, cx = (x + (r & 1) * 7) % 14; const ed = y > 8 ? (y - 8) * 1.2 : 0; if (x < ed || x > w - 1 - ed) continue; p.set(2 + x, 2 + y, y < 1 ? T.grass[0] : y < 3 ? T.grass[1 + ((x + y) & 1)] : cx === 0 || y % 4 === 3 ? T.dirt[4] : T.dirt[1 + (cx > 9 ? 1 : 0)]); } p.autoOutline(); const c = p.toCanvas(); c.ox = 2; c.oy = 2; return c; }
    // 기본: 떠 있는 풀섬
    const h = 26, a = new Art(w + 8, h + 4), g = T.grass, d = T.dirt;
    for (let x = 0; x < w; x++) { const t = Math.abs(x - w / 2) / (w / 2), dep = Math.max(6, (1 - Math.pow(t, 3)) * 17 * (0.7 + U.noise1(x / 5, w) * 0.6)), gt = 5 + U.noise1(x / 4, w + 3) * 4; const rise = t > 0.94 ? 2 : t > 0.88 ? 1 : 0; for (let y = rise; y < dep; y++) a.set(4 + x, 2 + y, y === rise ? g[0] : y < gt ? g[U.clamp(Math.floor(y / gt * 4 + U.bayer(x, y)), 0, 4)] : y < gt + 1 ? d[4] : d[U.clamp(Math.floor((y - gt) / 5 + (x < w * 0.3 ? 1 : 0) + U.bayer(x, y)), 0, 4)]); if (U.hash(x, w) > 0.93) for (let y = 0; y < 5; y++) a.set(4 + x + (y > 2 ? 1 : 0), 2 + dep + y, g[3]); }
    const c = outlineArt(a, T.ink).toCanvas(); c.ox = 4; c.oy = 2; return c;
  };

  /* ---------------------------------------------------------------- 테마별 배경 묶음 */
  const L = (c, par, o) => Object.assign({ c, par, y: 0, py: 0.1, sp: 0 }, o || {});
  G.backdrops = {
    forest: () => ({
      sky: [[0, '#7cc8f2'], [0.35, '#a9e2f5'], [0.65, '#dff5e6'], [0.85, '#fff6d6'], [1, '#fff0c8']],
      sun: { glow: G.glow(110, '#fff6c8', 1.7), disc: G.disc(20, ['#fff3b8', '#fff8d4', '#fffdf0']), x: 0.76, y: 0.2 },
      layers: [
        L(G.clouds(11, 110, 5, ['#c5e2f5', '#dff1fb', '#f4fbff', '#ffffff'], 14, 24), 0.04, { top: 6, sp: 3 }),
        L(G.clouds(23, 120, 4, ['#b5d8f0', '#d4ebfa', '#f0faff', '#ffffff'], 18, 34), 0.09, { top: 44, sp: 6 }),
        L(G.ridge(2, 150, 17, 1, ['#b9dfe6', '#a9d6df', '#b5dfdc', '#cbe9dc'], { jag: 1.8, snow: false }), 0.12, { y: -88 }),
        L(G.ridge(5, 120, 12, 2, ['#9fd6bf', '#a8dcbe', '#b8e4c2', '#cdeecb']), 0.2, { y: -76 }),
        L(G.treeline(31, 110, 26, 13, 22, ['#6fb59a', '#82c59f', '#9bd6a5', '#b8e6b0']), 0.32, { y: -62 }),
        L(G.trunks(8, 150, 9, ['#8a7a70', '#a89484', '#6f6266'], ['#4f9a7c', '#64b182', '#82c98a', '#a8de95', '#cdf0a8']), 0.48, { y: -44 }),
        L(G.bushes(14, 60, 30, ['#4f9a6f', '#63b276', '#83c97d', '#aadf88'], ['#ffd0dc', '#fff0b8', '#ffffff']), 0.66, { y: -30 }),
      ],
      rays: true, petals: ['#ffc4d6', '#ffe0ea', '#fff0b8'], butterflies: ['#ffb84f', '#8fb8ff', '#ff9dc4'],
    }),
    village: () => ({
      sky: [[0, '#5b5aa8'], [0.25, '#9a6fb5'], [0.5, '#f08fa0'], [0.72, '#ffb88a'], [0.9, '#ffe0a3'], [1, '#ffedc2']],
      sun: { glow: G.glow(150, '#ffe6a3', 1.5), disc: G.disc(38, ['#ffb27a', '#ffcf86', '#ffe6a0', '#fff6cf']), x: 0.63, y: 0.5 },
      layers: [
        L(G.clouds(41, 100, 5, ['#b878b0', '#e0899f', '#ffab96', '#ffd0a5', '#ffe9c0'], 12, 20), 0.04, { top: 0, sp: 2 }),
        L(G.clouds(57, 110, 4, ['#a86aa8', '#d67fa0', '#ff9f94', '#ffc9a0', '#ffe6bd'], 16, 30), 0.08, { top: 40, sp: 5 }),
        L(G.ridge(3, 150, 16, 1, ['#b57aa8', '#bf82a6', '#d093a3', '#e3a79f'], { jag: 1.4 }), 0.12, { y: -86 }),
        L(G.treeline(77, 100, 30, 9, 17, ['#8a5f98', '#9a6a9c', '#b27aa0', '#cf8f9f'], { base: 0.6 }), 0.22, { y: -72 }),
        L(G.skyline(19, 130, ['#7a5590', '#8d649a', '#9a5f88', '#b87890'], ['#ffd98a', '#ffe9b0', '#ffc27a']), 0.36, { y: -56 }),
        L(G.treeline(88, 80, 34, 8, 15, ['#54427c', '#654c86', '#7f5a8e', '#a36f92'], { base: 0.6 }), 0.5, { y: -44 }),
        L(G.bushes(91, 50, 32, ['#4a3c70', '#5a4a78', '#74597f', '#9a7084'], ['#ffd0a0', '#ffb0b0']), 0.68, { y: -28 }),
      ],
      petals: ['#ffb87a', '#ff9a86', '#ffd79a'], butterflies: ['#ffd27a', '#ff9db2'],
    }),
    night: () => ({
      sky: [[0, '#12133f'], [0.3, '#23236b'], [0.55, '#433a92'], [0.75, '#7357b0'], [0.9, '#b07cc4'], [1, '#e0a3cb']],
      stars: true, milky: true,
      sun: { glow: G.glow(120, '#e6dcff', 1.6), disc: G.moon(32), x: 0.52, y: 0.24 },
      layers: [
        L(G.clouds(61, 90, 4, ['#3a3680', '#4d4696', '#6858ac', '#8f74c4'], 10, 18), 0.05, { top: 60, sp: 2.5, alpha: 0.75 }),
        L(G.ridge(7, 150, 18, 1, ['#4f4a9e', '#5a51a6', '#6f5db0', '#8a6cba'], { jag: 1.8 }), 0.1, { y: -84 }),
        L(G.ridge(9, 120, 13, 2, ['#3f4292', '#464a9a', '#5455a4', '#6a62ae']), 0.2, { y: -72 }),
        L(G.pines(15, 90, 40, ['#33397f', '#4a52a0', '#2b2f70']), 0.32, { y: -56 }),
        L(G.treeline(21, 80, 30, 9, 16, ['#28316e', '#2f3d7c', '#3c5090', '#5070a8'], { base: 0.6 }), 0.46, { y: -44 }),
        L(G.bushes(34, 50, 34, ['#233366', '#2b4276', '#38608c', '#4f8aa4'], ['#b8d8ff', '#f0c4ff', '#ffffff']), 0.66, { y: -28 }),
      ],
      fireflies: true, shooting: true, petals: ['#c9d8ff', '#f0d4ff'],
    }),
    title: () => ({
      sky: [[0, '#8fb4f5'], [0.3, '#b9c8fa'], [0.55, '#f0cdf0'], [0.75, '#ffd9d9'], [0.9, '#fff0cf'], [1, '#fff6dc']],
      stars: 'faint',
      sun: { glow: G.glow(150, '#fff3d0', 1.5), disc: G.disc(26, ['#fff0c0', '#fff8dc', '#fffdf4']), x: 0.5, y: 0.46 },
      layers: [
        L(G.clouds(5, 110, 5, ['#c4bdf0', '#dccdf5', '#f5e2fa', '#ffffff'], 14, 26), 0.05, { top: 4, sp: 4 }),
        L(G.clouds(7, 120, 4, ['#b9b4ec', '#d6c8f2', '#f2def7', '#ffffff'], 18, 34), 0.1, { top: 56, sp: 8 }),
        L(G.ridge(4, 150, 17, 1, ['#c4c4f0', '#cdc9f0', '#dcd2f0', '#eadcf0'], { jag: 1.7, snow: false }), 0.14, { y: -74 }),
        L(G.ridge(6, 120, 12, 2, ['#a9d6cf', '#b5dfcf', '#c8e9d0', '#def2d4']), 0.22, { y: -62 }),
        L(G.treeline(9, 100, 28, 10, 18, ['#7abfa5', '#8ccfa8', '#a8dfae', '#c9efb8']), 0.34, { y: -46 }),
        L(G.bushes(3, 60, 30, ['#58a87c', '#6cbf80', '#8dd388', '#b5e694'], ['#ffd0dc', '#fff0b8', '#ffffff']), 0.6, { y: -22 }),
      ],
      rays: false, petals: ['#ffb7cf', '#ffd6e4', '#fff0f5'], butterflies: ['#ffb84f', '#8fb8ff', '#ff9dc4'],
    }),
  };
  G.ramps = {
    green: Object.assign(['#3f8a64', '#55a56a', '#78c272', '#a3da80', '#d4f09a'], { ink: '#2e5450' }),
    pink: Object.assign(['#c9708f', '#e08aa3', '#f5a8b8', '#ffc8d0', '#ffe6e6'], { ink: '#7a3f66' }),
    autumn: Object.assign(['#a8524f', '#cf6f52', '#eb935c', '#ffbb70', '#ffdf98'], { ink: '#5c2f48' }),
    olive: Object.assign(['#5a6a58', '#74835c', '#98a064', '#c2bd74', '#e6d890'], { ink: '#3c3450' }),
    night: Object.assign(['#233a72', '#2c5084', '#3a7296', '#58a0aa', '#90d4c4'], { ink: '#161a48' }),
    nightPink: Object.assign(['#5a4a98', '#7a5cb0', '#a078c6', '#cc9cdc', '#f5ccf0'], { ink: '#2a1f5c' }),
  };
  G.trunk = { day: ['#a8744f', '#c99468', '#7a5044'], dusk: ['#8f5c58', '#b87a68', '#643f50'], night: ['#4a4680', '#6560a0', '#343068'] };
})(window.JQ);
