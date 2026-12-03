/* 월드: 지형·물리·카메라·파티클·렌더링 */
(function (JQ) {
  'use strict';
  const U = JQ.U, G = JQ.scenery, S = JQ.sprites;
  const WH = JQ.WORLD_H;
  const PHY = JQ.PHY = { run: 132, acc: 1000, dec: 1250, air: 760, jump: -374, g: 980, gFall: 1120, maxFall: 430, coyote: 0.1, buffer: 0.13 };

  /* ============================================================ 파티클 */
  class Particles {
    constructor() { this.a = []; }
    add(o) { if (this.a.length < 420) this.a.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, life: 1, t: 0, size: 2, color: '#fff', kind: 'px', drag: 0 }, o)); }
    burst(x, y, n, o) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = U.rand(o.v0 || 20, o.v1 || 80); this.add(Object.assign({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v }, o, { color: Array.isArray(o.colors) ? U.pick(o.colors) : o.color, life: U.rand(o.l0 || 0.4, o.l1 || 0.9) })); } }
    sparkle(x, y, colors) { this.burst(x, y, 14, { colors: colors || ['#fff6c8', '#ffd75e', '#ffffff', '#ff9db2'], kind: 'star', v0: 20, v1: 95, drag: 2.5, l0: 0.4, l1: 0.8 }); this.add({ x, y, kind: 'ring', life: 0.4, color: '#fff6c8', size: 22 }); }
    hearts(x, y, n) { for (let i = 0; i < n; i++) this.add({ x: x + U.rand(-14, 14), y: y + U.rand(-8, 8), vx: U.rand(-34, 34), vy: U.rand(-70, -24), g: -6, kind: 'heart', life: U.rand(0.9, 1.9), img: U.pick(S.items.miniHeart), drag: 0.8, sway: U.rand(0, 6) }); }
    dust(x, y, n, c) { for (let i = 0; i < n; i++) this.add({ x: x + U.rand(-5, 5), y, vx: U.rand(-40, 40), vy: U.rand(-28, -4), life: U.rand(0.25, 0.5), size: U.pick([2, 3]), color: c || '#fff3df', drag: 3 }); }
    splash(x, y) { this.burst(x, y, 24, { colors: ['#e8fbff', '#9fe0ff', '#6cc4f5'], v0: 40, v1: 150, g: 420, l0: 0.4, l1: 0.8, size: 2 }); }
    update(dt) { const a = this.a; for (let i = a.length - 1; i >= 0; i--) { const p = a[i]; p.t += dt; if (p.t >= p.life) { a[i] = a[a.length - 1]; a.pop(); continue; } p.vy += p.g * dt; if (p.drag) { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; } p.x += p.vx * dt; p.y += p.vy * dt; } }
    draw(ctx, cx, cy) {
      for (const p of this.a) {
        const x = Math.round(p.x - cx + (p.sway !== undefined ? Math.sin(p.t * 5 + p.sway) * 3 : 0)), y = Math.round(p.y - cy), k = p.t / p.life;
        if (p.kind === 'px') { ctx.fillStyle = p.color; const s = k > 0.6 ? Math.max(1, p.size - 1) : p.size; ctx.fillRect(x, y, s, s); }
        else if (p.kind === 'star') { ctx.fillStyle = p.color; const s = k < 0.4 ? 2 : k < 0.75 ? 1 : 0; ctx.fillRect(x, y, 1, 1); if (s) { ctx.fillRect(x - s, y, s * 2 + 1, 1); ctx.fillRect(x, y - s, 1, s * 2 + 1); } }
        else if (p.kind === 'heart') { if (k > 0.75 && (Math.floor(p.t * 20) & 1)) continue; ctx.drawImage(p.img, x - 3, y - 3); }
        else if (p.kind === 'ring') { ctx.fillStyle = p.color; const r = p.size * U.easeOut(k), n = 20; for (let i = 0; i < n; i++) { const a = i / n * 6.283; ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), k < 0.5 ? 2 : 1, k < 0.5 ? 2 : 1); } }
        else if (p.kind === 'pillar') { ctx.globalAlpha = (1 - k) * 0.8; const w = p.size * (1 - k * 0.5); ctx.fillStyle = '#fff6c8'; ctx.fillRect(x - w / 2, y - 200, w, 200); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - w / 4, y - 200, w / 2, 200); ctx.globalAlpha = 1; }
      }
    }
  }
  JQ.Particles = Particles;

  /* ============================================================ 배경 */
  class Backdrop {
    constructor(name) {
      this.name = name; this.d = G.backdrops[name](); this.t = 0; this.skyC = null;
      const r = U.rng(99); this.stars = [];
      if (this.d.stars) for (let i = 0; i < (this.d.stars === 'faint' ? 40 : 170); i++) this.stars.push({ x: r(), y: Math.pow(r(), 1.3) * 0.72, s: r(), p: r() * 6.3, big: r() > 0.9, c: ['#ffffff', '#fff3c4', '#cfe0ff', '#ffd9f0'][r() * 4 | 0] });
      this.meteors = []; this.mt = 1.5;
      this.flies = []; if (this.d.fireflies) for (let i = 0; i < 34; i++) this.flies.push({ x: r() * 900, y: r() * 150, p: r() * 6.3, s: 0.4 + r() * 0.8 });
      this.petals = []; for (let i = 0; i < 22; i++) this.petals.push({ x: r() * 700, y: r() * 420, p: r() * 6.3, s: 0.5 + r() * 0.8, c: this.d.petals[i % this.d.petals.length] });
      this.bf = []; if (this.d.butterflies) for (let i = 0; i < 7; i++) this.bf.push({ x: 120 + i * 380 + r() * 120, y: 262 + r() * 40, p: r() * 6.3, c: this.d.butterflies[i % 3] });
      this.flyGlow = G.glow(9, '#f3ffa8', 1.4);
    }
    milky(w, h) { if (this._mw === w) return this._m; const a = new G.Art(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.abs((y - h * 0.5) + (x - w * 0.45) * 0.42 + Math.sin(x / 40) * 10) / 46; if (d < 1) { const n = U.noise1(x / 13, 3) * 0.5 + U.noise1(y / 9 + x / 30, 5) * 0.5; const v = (1 - d) * 0.55 * (0.4 + n); if (v > U.bayer(x, y) * 0.9) a.set(x, y, v > 0.4 ? '#a58ad6' : '#6a5cb4'); else if (U.hash(x, y) > 0.985) a.set(x, y, '#e6dcff'); } } this._mw = w; return this._m = a.toCanvas(); }
    draw(ctx, w, h, camX, gap, dt) {
      const d = this.d; this.t += dt; const t = this.t;
      if (!this.skyC || this.skyC.height !== h) this.skyC = G.gradient(64, h, d.sky);
      for (let x = 0; x < w; x += 64) ctx.drawImage(this.skyC, x, 0);
      if (d.milky) { ctx.globalAlpha = 0.55; ctx.drawImage(this.milky(w, Math.round(h * 0.72)), 0, 0); ctx.globalAlpha = 1; }
      for (const s of this.stars) { const a = Math.sin(t * (1 + s.s * 2.5) + s.p); const x = Math.round((s.x * (w + 40) - camX * 0.015 + 4000) % (w + 40)), y = Math.round(s.y * h); if (this.d.stars === 'faint' && a < 0.1) continue; ctx.fillStyle = s.c; if (a > -0.55) ctx.fillRect(x, y, 1, 1); if (s.big && a > 0.35) { ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); if (a > 0.8) { ctx.fillRect(x - 2, y, 5, 1); ctx.fillRect(x, y - 2, 1, 5); } } }
      const s = d.sun; if (s) { const x = Math.round(w * s.x - camX * 0.012), y = Math.round(h * s.y + gap * 0.04); const gl = s.glow; ctx.globalAlpha = 0.85 + Math.sin(t * 1.3) * 0.1; ctx.drawImage(gl, x - gl.width / 2, y - gl.height / 2); ctx.globalAlpha = 1; ctx.drawImage(s.disc, x - (s.disc.width >> 1), y - (s.disc.height >> 1)); }
      if (d.shooting) { this.mt -= dt; if (this.mt < 0) { this.mt = U.rand(0.9, 2.6); this.meteors.push({ x: U.rand(w * 0.2, w * 1.1), y: U.rand(-10, h * 0.3), t: 0, l: U.rand(0.6, 1.1) }); } for (let i = this.meteors.length - 1; i >= 0; i--) { const m = this.meteors[i]; m.t += dt; if (m.t > m.l) { this.meteors.splice(i, 1); continue; } m.x -= 190 * dt; m.y += 92 * dt; const k = 1 - m.t / m.l; for (let j = 0; j < 26 * k; j++) { ctx.globalAlpha = (1 - j / 26) * k; ctx.fillStyle = j < 4 ? '#ffffff' : '#cfe0ff'; ctx.fillRect(Math.round(m.x + j * 2), Math.round(m.y - j * 0.97), 2, 1); } ctx.globalAlpha = 1; } }
      d.layers.forEach((l) => {
        const cw = l.c.width, off = (((camX * l.par + t * l.sp) % cw) + cw) % cw;
        const y = l.top !== undefined ? Math.round(l.top + (h - 270) * 0.35 + gap * l.par * 0.4) : Math.round(h - l.c.height + l.y + gap * (0.25 + l.par * 0.75));
        if (l.alpha) ctx.globalAlpha = l.alpha;
        for (let x = -Math.round(off); x < w; x += cw) ctx.drawImage(l.c, x, y);
        ctx.globalAlpha = 1;
        if (l.top === undefined && y + l.c.height < h) { if (!l.base) { const p = l.c.getContext('2d').getImageData(3, l.c.height - 1, 1, 1).data; l.base = 'rgb(' + p[0] + ',' + p[1] + ',' + p[2] + ')'; l.bare = p[3] < 255; } if (!l.bare) { ctx.fillStyle = l.base; ctx.fillRect(0, y + l.c.height, w, h); } }
      });
      if (d.rays) { for (let i = 0; i < 4; i++) { ctx.globalAlpha = 0.07 + Math.sin(t * 0.7 + i * 1.8) * 0.035; ctx.fillStyle = '#fffbe0'; const x = w * (0.3 + i * 0.2) - ((camX * 0.1) % 60); ctx.beginPath(); ctx.moveTo(x + 60, 0); ctx.lineTo(x + 92 + i * 6, 0); ctx.lineTo(x - 60 + i * 8, h); ctx.lineTo(x - 130, h); ctx.fill(); } ctx.globalAlpha = 1; }
    }
    front(ctx, w, h, camX, camY, dt) {
      const t = this.t;
      for (const p of this.petals) { p.y += (14 + p.s * 16) * dt; p.x += Math.sin(t * 1.3 + p.p) * 10 * dt - 10 * p.s * dt; const W = w + 40, x = Math.round((((p.x - camX * (0.5 + p.s * 0.5)) % W) + W) % W - 20), y = Math.round(((p.y % (h + 30)) + h + 30) % (h + 30) - 15); ctx.fillStyle = p.c; const f = Math.floor(t * 4 * p.s + p.p) & 3; if (f === 0) ctx.fillRect(x, y, 3, 2); else if (f === 1) { ctx.fillRect(x, y, 2, 2); ctx.fillRect(x + 1, y + 1, 2, 2); } else if (f === 2) ctx.fillRect(x, y, 1, 3); else { ctx.fillRect(x + 1, y, 2, 2); ctx.fillRect(x, y + 1, 2, 1); } }
      for (const b of this.bf) { const x = Math.round(b.x + Math.sin(t * 0.7 + b.p) * 46 - camX), y = Math.round(b.y + Math.sin(t * 1.9 + b.p * 2) * 16 - camY); if (x < -10 || x > w + 10) continue; const o = Math.floor(t * 9 + b.p) % 3; ctx.fillStyle = '#4a3050'; ctx.fillRect(x, y - 1, 1, 4); ctx.fillStyle = b.c; if (o === 0) { ctx.fillRect(x - 3, y - 2, 3, 3); ctx.fillRect(x + 1, y - 2, 3, 3); ctx.fillRect(x - 2, y + 1, 2, 2); ctx.fillRect(x + 1, y + 1, 2, 2); } else if (o === 1) { ctx.fillRect(x - 2, y - 2, 2, 4); ctx.fillRect(x + 1, y - 2, 2, 4); } else { ctx.fillRect(x - 1, y - 3, 1, 4); ctx.fillRect(x + 1, y - 3, 1, 4); } ctx.fillStyle = '#fff8'; ctx.fillRect(x - 2, y - 1, 1, 1); }
      for (const f of this.flies) { const a = Math.sin(t * 1.7 * f.s + f.p); const W = w + 60, x = Math.round((((f.x + Math.sin(t * 0.5 + f.p) * 24 - camX * 0.9) % W) + W) % W - 30), y = Math.round(h - 40 - f.y + Math.sin(t * 0.9 * f.s + f.p * 3) * 14); if (a < -0.3) continue; ctx.globalAlpha = U.clamp(a + 0.3, 0, 1) * 0.8; ctx.drawImage(this.flyGlow, x - 9, y - 9); ctx.fillStyle = '#fbffd8'; ctx.fillRect(x, y, 2, 2); ctx.globalAlpha = 1; }
    }
  }
  JQ.Backdrop = Backdrop;

  /* ============================================================ 글자 오버레이 캐시 */
  const tcache = new Map();
  JQ.label = (str, color, outline) => { const k = str + '|' + color + '|' + (outline || ''); let c = tcache.get(k); if (!c) { if (tcache.size > 260) tcache.clear(); c = G.textCanvas(str, color, outline); tcache.set(k, c); } return c; };

  /* ============================================================ 공용 소품 스프라이트 */
  let PROPS = null, portalFrames = null;
  function buildProps() {
    if (PROPS) return; const R = G.ramps, T = G.trunk;
    const lazy = {}; const def = (k, f) => { let v; Object.defineProperty(lazy, k, { get: () => v || (v = f()) }); };
    def('treeA', () => G.tree(3, 40, R.green, T.day)); def('treeB', () => G.tree(8, 50, R.green, T.day, ['#ff6f6f', '#c94a5a', '#ffb0a0'])); def('treeP', () => G.tree(5, 42, R.pink, T.day));
    def('treeO', () => G.tree(12, 44, R.autumn, T.dusk)); def('treeR', () => G.tree(17, 50, R.olive, T.dusk)); def('treeN', () => G.tree(21, 44, R.night, T.night)); def('treeM', () => G.tree(25, 46, R.nightPink, T.night)); def('treeBig', () => G.tree(29, 72, R.nightPink, T.night));
    def('bush', () => G.bush(4, 40, R.green, ['#ffb0c4', '#ffffff'])); def('bushN', () => G.bush(6, 40, R.night, ['#f5b8ff', '#cfe0ff']));
    def('mush', () => G.mushroom('#ff7f86')); def('mushB', () => G.mushroom('#b79af0')); def('rock', () => G.rock(2, 34, ['#8a7a94', '#a89cb4', '#c9c0d0', '#e8e2ea']));
    def('sign', () => G.sign(1)); def('lamp', () => G.lamp()); def('bench', () => G.bench()); def('barrel', () => G.barrel()); def('stall', () => G.stall('#f0748a', '#fff4ea')); def('well', () => G.well());
    def('crystal', () => G.crystal('#8fb8ff')); def('crystalN', () => G.crystal('#c79aff'));
    def('houseA', () => G.house({ w: 96, h: 62, wall: '#ffe6cc', roof: '#e8707a', doorColor: '#7a5a96', door: 0.5 })); def('houseB', () => G.house({ w: 112, h: 66, wall: '#fff0d9', roof: '#f0a95c', doorColor: '#b5576a', door: 0.35, windows: [[0.72, 0.3]] })); def('houseC', () => G.house({ w: 104, h: 64, wall: '#e6dcf5', roof: '#6f86d6', doorColor: '#4a6fb0', door: 0.5 }));
    def('pcbang', () => G.pcbang());
    PROPS = lazy;
    portalFrames = [];
    for (let f = 0; f < 16; f++) { const a = new G.Art(50, 72), P = ['#5b3fd0', '#7d5cf0', '#a884ff', '#d9b8ff', '#ffd9f2', '#ffffff']; for (let y = -32; y <= 32; y++) for (let x = -21; x <= 21; x++) { const u = x / 21, v = y / 32, q = Math.sqrt(u * u + v * v); if (q > 1) continue; const ang = Math.atan2(v, u) + q * 4.2 - f / 16 * 6.283; let k = (Math.sin(ang * 3) + 1) / 2 * 2.6 + q * 1.5 + (U.bayer(x + 64, y + 64) - .5) * 0.9; if (q < 0.22) k = 5; if (q > 0.9) k = 4.4; a.set(25 + x, 36 + y, P[U.clamp(Math.floor(k), 0, 5)]); } portalFrames.push(a.toCanvas()); }
  }
  JQ.getProps = () => { buildProps(); return PROPS; };

  /* ============================================================ 사람 액터(플레이어·여자친구 공용) */
  class Actor {
    constructor(sheet, name, x, y) { Object.assign(this, { sheet, name, x, y, vx: 0, vy: 0, face: 1, onGround: true, anim: 'idle', at: 0, sx: 1, sy: 1, coyote: 0, buf: 0, stun: 0, inv: 0, plat: null, safeX: x, stepT: 0, hidden: false, emote: null, title: '' }); this.blinkT = 2; }
    frame() {
      const set = this.face > 0 ? this.sheet.right : this.sheet.left, a = set[this.anim] || set.idle; let i = 0;
      if (this.anim === 'walk') i = Math.floor(this.at * 13) % a.length;
      else if (this.anim === 'idle') { if (this.blinkT < 0.13) return set.blink[0]; i = Math.floor(this.at * 4) % a.length; }
      else i = Math.floor(this.at * 4) % a.length;
      return a[i];
    }
    tick(dt) { this.at += dt; this.blinkT -= dt; if (this.blinkT < 0) this.blinkT = U.rand(2, 4.2); this.sx = U.lerp(this.sx, 1, 1 - Math.exp(-14 * dt)); this.sy = U.lerp(this.sy, 1, 1 - Math.exp(-14 * dt)); }
    setAnim(a) { if (this.anim !== a) { this.anim = a; this.at = 0; } }
    draw(ctx, cx, cy) {
      if (this.hidden || (this.inv > 0 && (Math.floor(this.inv * 14) & 1))) return;
      const f = this.frame(), w = Math.round(f.width * this.sx), h = Math.round(f.height * this.sy);
      ctx.drawImage(f, Math.round(this.x - cx) - Math.round(this.sheet.ox * this.sx), Math.round(this.y - cy) - Math.round(this.sheet.oy * this.sy) + 1, w, h);
    }
  }
  JQ.Actor = Actor;

  /* ============================================================ 월드 */
  class World {
    constructor(id, api, saved) {
      buildProps();
      this.id = id; this.api = api; const D = this.def = JQ.stages[id]; this.w = D.w; this.t = 0;
      this.buildGround(D.ground);
      this.bg = new Backdrop(D.theme);
      this.parts = new Particles(); this.texts = [];
      this.cam = { x: 0, y: 0, shake: 0, zoomX: null };
      this.portalOn = !!saved.portal; this.portalK = this.portalOn ? 1 : 0;
      this.platforms = D.platforms.map(p => { const o = p[4] || {}; const img = G.platform(p[0], p[3], D.theme); return { kind: p[0], x: p[1], y: p[2], bx: p[1], by: p[2], w: p[3], img, o, dx: 0, dy: 0, sink: 0 }; });
      this.hearts = D.hearts.map((h, i) => ({ i, x: h[0], y: h[1], got: (saved.hearts || []).includes(i) }));
      this.candies = D.candies.map((h, i) => ({ i, x: h[0], y: h[1], got: (saved.candies || []).includes(id + ':' + i) }));
      this.slimes = D.slimes.map(s => ({ x: s[0], bx: s[0], r: s[1], sheet: S.slimes[s[2]], dir: 1, hop: Math.random(), y: 0, vy: 0, air: 0, dead: 0, at: Math.random() * 3 }));
      this.thorns = D.thorns.map(x => ({ x })); this.thornImg = G.burr(); this.warnGlow = G.glow(22, '#ffe08a', 1.6);
      this.npcs = [];
      if (D.npcSpots) JQ_CONFIG.quizzes.forEach((q, i) => { const x = D.npcSpots[i]; if (x === undefined) return; this.npcs.push({ quiz: q, i, x, y: this.groundAt(x), sp: S.npcs[q.npc] || S.npcs.star, at: i * 0.7, hop: 0 }); });
      const p = JQ_CONFIG.characters;
      const sx = U.clamp(saved.x || D.start, 40, this.w - 40);
      this.player = new Actor(S.boy, p.boyfriend.name, sx, this.groundAt(sx)); this.player.isPlayer = true; if (this.player.y > WH) { this.player.x = D.start; this.player.y = this.groundAt(D.start); }
      this.girl = D.girl ? new Actor(S.girl, p.girlfriend.name, D.girl, this.groundAt(D.girl)) : null; if (this.girl) this.girl.face = -1;
      this.placeProps(D); this.chunks = [];
      this.near = null; this.locked = false; this.snapCam = true; this.girlNear = false;
      this.lampGlow = G.glow(34, '#ffe6a0', 1.7); this.padGlow = G.glow(44, id === 3 ? '#d9b8ff' : '#c9a8ff', 1.6);
      this.candyT = 0;
    }
    buildGround(pts) {
      const H = this.H = new Float32Array(this.w + 1).fill(9999); this.water = [];
      for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1]; if (a[1] === null || b[1] === null) { if (a[1] === null && b[1] === null) this.water.push({ x0: a[0], x1: b[0] }); continue; } if (a[0] === b[0]) continue; for (let x = a[0]; x <= b[0]; x++) { const t = (x - a[0]) / (b[0] - a[0]), s = t * t * (3 - 2 * t); H[x] = Math.round(U.lerp(a[1], b[1], s)); } }
      // 절벽에서는 오른쪽 구간 값을 우선
      this.waterY = 348;
    }
    groundAt(x) { return this.H[U.clamp(Math.round(x), 0, this.w)]; }
    placeProps(D) {
      this.props = []; this.lights = [];
      D.props.forEach(p => {
        const [k, x, o] = [p[0], p[1], p[2] || {}]; const img = k === 'fence' ? G.fence(o.n || 3) : PROPS[k]; if (!img) return;
        const y = k === 'fence' || img.width > 80 ? Math.max(this.groundAt(x - img.width * 0.3), this.groundAt(x + img.width * 0.3), this.groundAt(x)) : this.groundAt(x); if (y > WH) return;
        this.props.push({ img, x: Math.round(x - img.width / 2), y: Math.round(y - img.height + 2), z: img.width > 70 || o.back ? 0 : 1, k });
        if (k === 'lamp') this.lights.push({ x, y: y - 48 }); if (k === 'crystalN' || k === 'crystal') this.lights.push({ x, y: y - 14, c: 1 });
      });
      this.props.sort((a, b) => a.z - b.z);
      const r = U.rng(this.id * 77 + 5); this.flora = []; const fl = D.flowers.map(f => G.flower(f[0], f[1], D.flowerStem)); const T = G.themes[D.theme].grass; const gr = [1, 2, 3].map(i => G.grass([T[1], T[2], T[3]], i));
      for (let x = 6; x < this.w; x += 6 + r() * 9) { const y = this.groundAt(x); if (y > WH || Math.abs(y - this.groundAt(x + 6)) > 5 || Math.abs(y - this.groundAt(x - 6)) > 5) continue; const isF = r() < D.density * 0.55; const set = isF ? fl[r() * fl.length | 0] : gr[r() * 3 | 0]; if (!isF && D.theme === 'village' && r() < 0.6) continue; this.flora.push({ set, x: Math.round(x - 7), y: Math.round(y - set[0].height + 2), p: r() * 6, f: r() < 0.28 }); }
      this.lanternImgs = [G.lantern('#ff8f7a'), G.lantern('#ffd06b'), G.lantern('#ff9dc0')];
      this.lanterns = (D.lanterns || []).map(l => { const a = []; const y0 = Math.min(this.groundAt(l[0]), this.groundAt(l[1])) - 96; for (let x = l[0]; x <= l[1]; x += 2) { const t = (x - l[0]) / (l[1] - l[0]); a.push([x, Math.round(y0 + Math.sin(t * Math.PI) * 18)]); } return a; });
    }
    terrainChunk(i) { let c = this.chunks[i]; if (!c) { const w = Math.min(256, this.w - i * 256); if (w <= 0) return null; c = this.chunks[i] = G.terrain(this.H, WH + 60, this.def.theme, i * 256, w); } return c; }
    prebuild() { for (let i = 0; i * 256 < this.w; i++) this.terrainChunk(i); }

    /* -------------------------------------------------------- 물리 */
    solidAt(x, feet) { return this.groundAt(x) < feet - 7; }
    movePlayer(dt, inp) {
      const p = this.player; p.tick(dt); if (p.inv > 0) p.inv -= dt; if (p.stun > 0) p.stun -= dt;
      const can = !this.locked && p.stun <= 0;
      const dir = can ? (inp.right ? 1 : 0) - (inp.left ? 1 : 0) : 0;
      if (can && inp.jumpPressed) p.buf = PHY.buffer; else p.buf -= dt;
      if (p.onGround) p.coyote = PHY.coyote; else p.coyote -= dt;
      if (dir) { p.face = dir; const a = p.onGround ? PHY.acc : PHY.air; p.vx = U.clamp(p.vx + dir * a * dt, -PHY.run, PHY.run); if (p.onGround && Math.sign(p.vx) !== dir) p.vx += dir * a * dt; }
      else if (p.stun <= 0) { const d = (p.onGround ? PHY.dec : PHY.dec * 0.45) * dt; p.vx = Math.abs(p.vx) <= d ? 0 : p.vx - Math.sign(p.vx) * d; }
      // 아래 점프(발판 내려가기)
      if (can && p.buf > 0 && inp.down && p.plat) { p.drop = 0.2; p.plat = null; p.onGround = false; p.buf = 0; p.coyote = 0; p.y += 3; }
      if (p.drop > 0) p.drop -= dt;
      if (p.buf > 0 && p.coyote > 0) { p.vy = PHY.jump; p.onGround = false; p.plat = null; p.coyote = 0; p.buf = 0; p.jumping = true; p.sx = 0.82; p.sy = 1.18; this.parts.dust(p.x, p.y, 6); JQ.audio.sfx('jump'); }
      // 키보드만 짧게 누르면 조금 낮게. 터치는 톡 눌러도 항상 최대 높이(짧은 점프도 모든 발판에 닿는다)
      if (p.jumping && !inp.touchMode && !inp.jump && !this.locked && p.vy < -265) { p.vy = -265; p.jumping = false; }
      if (p.vy >= 0) p.jumping = false;
      // 이동 발판에 실려 가기
      if (p.plat && p.onGround) { p.x += p.plat.dx; p.y += p.plat.dy; }
      // 가로
      const was = p.onGround, oy = p.y; let nx = p.x + p.vx * dt;
      const ahead = Math.sign(p.vx) * 6;
      if (p.vx && this.solidAt(nx + ahead, p.y)) { p.vx = 0; nx = p.x; }
      p.x = U.clamp(nx, 12, this.w - 12);
      // 세로
      if (p.onGround) {
        if (p.plat) { const q = p.plat; if (p.x < q.x - 5 || p.x > q.x + q.w + 5) { p.onGround = false; p.plat = null; p.vy = 0; } else { p.y = q.y; } }
        else { const g = this.groundAt(p.x); if (g - p.y <= 5 + Math.abs(p.vx) * dt * 2 && g - p.y > -12) p.y = g; else if (g > p.y) { p.onGround = false; p.vy = 0; } else p.y = g; }
      }
      if (!p.onGround) {
        p.vy = Math.min(PHY.maxFall, p.vy + (p.vy > 0 ? PHY.gFall : PHY.g) * dt); p.y += p.vy * dt;
        if (p.vy >= 0) {
          if (!(p.drop > 0)) for (const q of this.platforms) if (p.x > q.x - 5 && p.x < q.x + q.w + 5 && oy <= q.y + 3 - Math.min(0, q.dy) + Math.max(0, q.dy) && p.y >= q.y) { this.land(p, q.y, q); break; }
          if (!p.onGround) { const g = this.groundAt(p.x); if (p.y >= g && oy <= g + 12) this.land(p, g, null); else if (p.y >= g) { this.land(p, g, null); } }
        }
      }
      // 벽 속 보정
      for (const s of [-1, 1]) if (this.solidAt(p.x + s * 6, p.y) && !p.plat) { p.x -= s * Math.min(1.5, 90 * dt); }
      // 안전 지점
      if (p.onGround && !p.plat && this.groundAt(p.x - 26) < WH && this.groundAt(p.x + 26) < WH) p.safeX = p.x;
      // 물
      if (p.y > this.waterY + 14 && this.groundAt(p.x) > WH && !p.wet) this.fallWater(p);
      // 애니메이션
      if (p.stun > 0) p.setAnim('hurt');
      else if (!p.onGround) p.setAnim(p.vy < 40 ? 'jump' : 'fall');
      else if (Math.abs(p.vx) > 14) { p.setAnim('walk'); p.stepT -= dt; if (p.stepT <= 0) { p.stepT = 0.29; JQ.audio.sfx('step'); this.parts.dust(p.x - p.face * 5, p.y - 1, 2); } }
      else if (p.emote) p.setAnim(p.emote); else p.setAnim('idle');
    }
    land(p, y, plat) { const hard = p.vy > 230; p.y = y; p.vy = 0; p.onGround = true; p.plat = plat; if (hard) { p.sx = 1.2; p.sy = 0.82; this.parts.dust(p.x, p.y - 1, 8); JQ.audio.sfx('land'); } if (plat) plat.sink = 2; }
    fallWater(p) { p.wet = true; this.parts.splash(p.x, this.waterY); JQ.audio.sfx('splash'); p.hidden = true; p.stun = 1; p.vx = 0; this.api.later(0.75, () => { p.wet = false; p.hidden = false; p.x = p.safeX; p.y = this.groundAt(p.safeX) - 40; p.vy = 0; p.onGround = false; p.plat = null; p.stun = 0; p.inv = 1.2; this.parts.burst(p.x, p.y - 10, 16, { colors: ['#e8fbff', '#9fe0ff'], kind: 'star', v0: 20, v1: 70, drag: 2 }); this.api.toast(JQ_CONFIG.story.water); }); }
    hurt(fromX) { const p = this.player; if (p.inv > 0 || p.wet || this.locked) return; p.stun = 0.38; p.inv = 1.3; p.vx = (p.x < fromX ? -1 : 1) * 170; p.vy = -190; p.onGround = false; p.plat = null; this.cam.shake = 4; JQ.audio.sfx('hurt'); this.api.damage(); this.parts.burst(p.x, p.y - 18, 8, { colors: ['#fff', '#ffd75e'], kind: 'star', v0: 40, v1: 90, drag: 3 }); }

    /* -------------------------------------------------------- 갱신 */
    update(dt, inp) {
      this.t += dt; const p = this.player;
      for (const q of this.platforms) { const ox = q.x, oy = q.y; if (q.o.mx) q.x = q.bx + Math.sin(this.t * 6.283 / q.o.t) * q.o.mx; if (q.o.my) q.y = q.by + Math.sin(this.t * 6.283 / q.o.t) * q.o.my; q.dx = q.x - ox; q.dy = q.y - oy; q.sink = U.lerp(q.sink, 0, 1 - Math.exp(-8 * dt)); }
      this.movePlayer(dt, inp);
      if (this.girl) { this.girl.tick(dt); this.moveScripted(this.girl, dt); }
      this.moveScripted(p, dt);
      const px = p.x, py = p.y - 18;
      for (const h of this.hearts) if (!h.got && Math.abs(h.x - px) < 17 && Math.abs(h.y - py) < 27) { h.got = true; this.parts.sparkle(h.x, h.y, ['#ff5f86', '#ff93ad', '#fff', '#ffd75e']); this.parts.hearts(h.x, h.y, 8); this.api.heart(h); }
      for (const h of this.candies) if (!h.got && Math.abs(h.x - px) < 14 && Math.abs(h.y - py) < 24) { h.got = true; this.parts.burst(h.x, h.y, 7, { colors: ['#fff6c8', '#ffd75e'], kind: 'star', v0: 15, v1: 55, drag: 2.5 }); this.api.candy(h); }
      for (const s of this.slimes) {
        if (s.dead > 0) { s.dead -= dt; if (s.dead <= 0) { s.x = s.bx; this.parts.burst(s.x, this.groundAt(s.x) - 8, 10, { color: '#fff', kind: 'star', v0: 20, v1: 60, drag: 2 }); } continue; }
        s.at += dt; s.hop -= dt;
        if (s.hop <= 0 && s.air === 0) { s.air = 0.0001; s.vy = -120; s.hop = U.rand(0.7, 1.3); if (Math.abs(s.x + s.dir * 24 - s.bx) > s.r) s.dir = s.x > s.bx ? -1 : 1; }
        if (s.air > 0) { s.vy += 520 * dt; s.air += -s.vy * dt; const nx = s.x + s.dir * 42 * dt; if (Math.abs(this.groundAt(nx) - this.groundAt(s.x)) < 6) s.x = nx; else s.dir *= -1; if (s.air <= 0) s.air = 0; }
        const sy = this.groundAt(s.x) - s.air;
        if (Math.abs(s.x - p.x) < 18 && p.y > sy - 20 && p.y - 34 < sy && !this.locked && !p.wet) {
          if (p.vy > 60 && p.y < sy - 4) { s.dead = 7; s.squash = 0.35; p.vy = -270; p.jumping = false; p.sx = 0.85; p.sy = 1.15; this.parts.burst(s.x, sy - 8, 12, { colors: ['#fff', '#ffe39b', '#ffc4d4'], kind: 'star', v0: 30, v1: 90, drag: 2.5 }); this.api.slime(s); }
          else this.hurt(s.x);
        }
      }
      for (const t of this.thorns) if (Math.abs(t.x - p.x) < 19 && p.y > this.groundAt(t.x) - 11 && p.y < this.groundAt(t.x) + 6) this.hurt(t.x);
      for (const s of this.slimes) if (s.squash > 0) s.squash -= dt;
      for (const n of this.npcs) { n.at += dt; if (n.hop > 0) n.hop -= dt; }
      if (this.portalOn) { this.portalK = Math.min(1, this.portalK + dt * 1.4); if (Math.random() < dt * 14) this.parts.add({ x: this.def.portal + U.rand(-24, 24), y: this.groundAt(this.def.portal) - U.rand(0, 60), vy: -24, life: 0.9, kind: 'star', color: U.pick(['#e6ccff', '#fff', '#ffb8e0']) }); }
      if (this.id === 3 && Math.random() < dt * 5) this.parts.add({ x: this.cam.x + U.rand(0, 500), y: WH - U.rand(40, 120), vy: -12, vx: U.rand(-5, 5), life: 1.6, kind: 'star', color: U.pick(['#cfe0ff', '#ffd9f0', '#fff6c8']) });
      // 상호작용 대상
      this.near = null;
      if (!this.locked && p.onGround) {
        let best = 34; for (const n of this.npcs) { const d = Math.abs(n.x - p.x); if (d < best && Math.abs(n.y - p.y) < 44) { best = d; this.near = { type: 'npc', npc: n, x: n.x, y: n.y - 76 }; } }
        if (this.def.portal && this.portalOn && Math.abs(this.def.portal - p.x) < 26) this.near = { type: 'portal', x: this.def.portal, y: this.groundAt(this.def.portal) - 84 };
        if (this.def.portal && !this.portalOn && Math.abs(this.def.portal - p.x) < 26) this.near = { type: 'portalOff', x: this.def.portal, y: this.groundAt(this.def.portal) - 84 };
        if (this.girl && Math.abs(this.girl.x - p.x) < 62) this.near = { type: 'girl', x: this.girl.x, y: this.girl.y - 78 };
      }
      if (this.girl) { const gn = Math.abs(this.girl.x - p.x) < 150; if (gn && !this.girlNear && !this.locked) { JQ.audio.sfx('bang'); this.parts.hearts(this.girl.x, this.girl.y - 52, 6); } this.girlNear = gn; if (gn && !this.locked) { this.girl.setAnim('wave'); if (Math.random() < dt * 3.5) this.parts.hearts(this.girl.x, this.girl.y - 48, 1); } else if (!this.locked) this.girl.setAnim('idle'); }
      this.parts.update(dt);
      for (let i = this.texts.length - 1; i >= 0; i--) { const x = this.texts[i]; x.t += dt; if (x.t > x.life) this.texts.splice(i, 1); }
    }
    moveScripted(a, dt) { if (a.goal === undefined || a.goal === null) return; const d = a.goal - a.x, v = (a.goalV || 46) * dt; if (Math.abs(d) <= v) { a.x = a.goal; a.goal = null; a.setAnim(a.goalAnim || 'idle'); if (a.goalDone) { const f = a.goalDone; a.goalDone = null; f(); } } else { a.x += Math.sign(d) * v; a.face = Math.sign(d); a.setAnim('walk'); } a.y = this.groundAt(a.x); }
    text(str, x, y, color, o) { this.texts.push(Object.assign({ str, x, y, color, t: 0, life: 1.15 }, o)); }

    /* -------------------------------------------------------- 카메라 */
    camera(dt, vw, vh) {
      const p = this.player, c = this.cam;
      const look = this.locked ? 0 : p.face * 26 + p.vx * 0.12;
      const talk = c.talk ? (vh > vw * 1.1 ? Math.round(vh * 0.27) : 44) : 0; let tx = (c.focusX !== undefined && c.focusX !== null ? c.focusX : p.x + look) - vw / 2, ty = (c.focusY !== undefined && c.focusY !== null ? c.focusY : p.y) - vh * 0.64;
      tx = U.clamp(tx, 0, Math.max(0, this.w - vw)); ty = Math.min(ty + talk, WH - vh + talk); if (vh >= WH) ty = WH - vh + talk;
      if (this.snapCam) { c.x = tx; c.y = ty; this.snapCam = false; } else { c.x = U.lerp(c.x, tx, 1 - Math.exp(-5 * dt)); c.y = U.lerp(c.y, ty, 1 - Math.exp(-(p.vy > 200 ? 8 : 4) * dt)); }
      c.x = U.clamp(c.x, 0, Math.max(0, this.w - vw)); c.y = Math.min(c.y, WH - vh + 160);
      if (vw > this.w) c.x = (this.w - vw) / 2;
      c.shake = Math.max(0, c.shake - dt * 14);
    }

    /* -------------------------------------------------------- 그리기 */
    draw(ctx, vw, vh, dt) {
      const c = this.cam, t = this.t, p = this.player;
      const cx = Math.round(c.x + (c.shake ? U.rand(-c.shake, c.shake) : 0)), cy = Math.round(c.y + (c.shake ? U.rand(-c.shake, c.shake) * 0.6 : 0));
      const gap = Math.max(0, WH - vh - cy);
      this.bg.draw(ctx, vw, vh, cx, gap, dt);
      const vis = (x, w) => x + w > cx - 4 && x < cx + vw + 4;
      for (const q of this.props) if (q.z === 0 && vis(q.x, q.img.width)) this.drawProp(ctx, q, cx, cy);
      for (const l of this.lanterns) { if (!vis(l[0][0], l[l.length - 1][0] - l[0][0])) continue; ctx.fillStyle = '#4a3a64'; l.forEach(a => ctx.fillRect(a[0] - cx, a[1] - cy, 2, 1)); l.forEach((a, i) => { if (i % 16 === 8) { const im = this.lanternImgs[(i >> 4) % 3], s = Math.round(Math.sin(t * 1.6 + i) * 1); ctx.globalAlpha = 0.5; ctx.drawImage(this.lampGlow, a[0] - cx - 34, a[1] - cy - 24); ctx.globalAlpha = 1; ctx.drawImage(im, a[0] - cx - 6 + s, a[1] - cy); } }); }
      for (const q of this.props) if (q.z === 1 && vis(q.x, q.img.width)) this.drawProp(ctx, q, cx, cy);
      if (this.def.portal) this.drawPortal(ctx, cx, cy);
      for (const f of this.flora) if (!f.f && vis(f.x, 16)) this.drawFlora(ctx, f, cx, cy);
      // 물
      for (const w of this.water) if (vis(w.x0, w.x1 - w.x0)) { const y = this.waterY - cy, x0 = w.x0 - cx, ww = w.x1 - w.x0; ctx.fillStyle = '#5fb8e8'; ctx.fillRect(x0, y, ww, vh - y + 4); ctx.fillStyle = '#4a9cd8'; ctx.fillRect(x0, y + 14, ww, vh); ctx.fillStyle = '#3c80c4'; ctx.fillRect(x0, y + 30, ww, vh); ctx.fillStyle = '#d4f5ff'; for (let x = 0; x < ww; x += 2) { const s = Math.round(Math.sin(x / 13 + t * 2.4) * 1.4); ctx.fillRect(x0 + x, y + s, 2, 2); } ctx.fillStyle = '#a8e4fa'; for (let i = 0; i < 7; i++) { const x = ((i * 37 + t * 12) % (ww - 14)); ctx.fillRect(Math.round(x0 + x), y + 6 + (i * 7) % 26, 8 + (i % 3) * 3, 1); } }
      const i0 = Math.floor(cx / 256); for (let i = Math.max(0, i0); i * 256 < cx + vw; i++) { const ch = this.terrainChunk(i); if (ch) ctx.drawImage(ch, i * 256 - cx, -cy); }
      if (cy + vh > WH + 60) { ctx.fillStyle = G.themes[this.def.theme].dirt[4]; ctx.fillRect(0, WH + 60 - cy, vw, vh); }
      for (const q of this.platforms) if (vis(q.x - 4, q.w + 8)) ctx.drawImage(q.img, Math.round(q.x - q.img.ox - cx), Math.round(q.y - q.img.oy + q.sink - cy));
      for (const x of this.thorns) if (vis(x.x - 22, 44)) { const gy = Math.round(this.groundAt(x.x)) - cy, X = x.x - cx; ctx.globalAlpha = 0.35 + Math.sin(t * 4 + x.x) * 0.15; ctx.drawImage(this.warnGlow, X - 22, gy - 38); ctx.globalAlpha = 1; ctx.drawImage(this.thornImg[Math.floor(t * 3 + x.x) & 1], X - 22, gy - 34); }
      // 아이템
      this.hearts.forEach(h => { if (h.got || !vis(h.x - 12, 24)) return; const y = Math.round(h.y + Math.sin(t * 3 + h.i) * 3); ctx.globalAlpha = 0.6 + Math.sin(t * 4 + h.i) * 0.2; ctx.drawImage(this.heartGlow || (this.heartGlow = G.glow(24, '#ffd0de', 1.5)), h.x - 24 - cx, y - 24 - cy); ctx.globalAlpha = 1; const f = S.items.heart[Math.floor(t * 8 + h.i * 2) % 6]; ctx.drawImage(f, h.x - 10 - cx, y - 9 - cy); if (Math.random() < dt * 3) this.parts.add({ x: h.x + U.rand(-13, 13), y: y + U.rand(-12, 12), life: 0.5, kind: 'star', color: '#fff' }); });
      this.candies.forEach(h => { if (h.got || !vis(h.x - 8, 16)) return; ctx.drawImage(S.items.candy[Math.floor(t * 5 + h.i) % 4], h.x - 6 - cx, Math.round(h.y + Math.sin(t * 3.4 + h.i) * 2) - 6 - cy); });
      // 몬스터
      for (const s of this.slimes) { if (!vis(s.x - 18, 36)) continue; const y = this.groundAt(s.x) - s.air; if (s.dead > 0) { if (s.squash > 0) ctx.drawImage(s.sheet.hit, Math.round(s.x - s.sheet.ox - cx), Math.round(y - s.sheet.oy + 1 - cy)); continue; } this.shadow(ctx, s.x - cx, this.groundAt(s.x) - cy, 11); const f = s.air > 0 ? 0 : Math.floor(s.at * 5) % 4; ctx.drawImage((s.dir > 0 ? s.sheet.right : s.sheet.left)[f], Math.round(s.x - s.sheet.ox - cx), Math.round(y - s.sheet.oy + 1 - cy)); }
      // NPC
      for (const n of this.npcs) { if (!vis(n.x - 24, 48)) continue; this.shadow(ctx, n.x - cx, n.y - cy, 13); const hop = n.hop > 0 ? Math.round(Math.abs(Math.sin(n.hop * 9)) * 7) : 0; ctx.drawImage(n.sp.frames[Math.floor(n.at * 3) % 4], n.x - n.sp.ox - cx, Math.round(n.y) - n.sp.oy + 1 - hop - cy); const st = this.api.npcState(n); const im = st === 'done' ? S.items.check : st === 'locked' ? S.items.lock : S.items.bang; const y = Math.round(n.y - 66 + Math.sin(t * 4 + n.i) * 2.5 - cy); if (!(this.near && this.near.npc === n)) ctx.drawImage(im, n.x - (im.width >> 1) - cx, y); }
      // 캐릭터
      if (this.girl) { this.shadow(ctx, this.girl.x - cx, this.girl.y - cy, 11); this.girl.draw(ctx, cx, cy); }
      if (!p.hidden) { const q = p.plat && p.onGround ? p.y : Math.min(this.groundAt(p.x), this.platBelow(p)); if (q < WH) this.shadow(ctx, p.x - cx, q - cy, U.clamp(11 - (q - p.y) * 0.06, 4, 11)); }
      p.draw(ctx, cx, cy);
      if (this.girl && this.girlNear && !this.locked) { const y = Math.round(this.girl.y - 80 + Math.abs(Math.sin(t * 5)) * -4 - cy), gx = Math.round(this.girl.x - cx); ctx.drawImage(S.items.heart[0], gx - 20, y); ctx.drawImage(S.items.bang, gx + 5, y + 4); }
      for (const f of this.flora) if (f.f && vis(f.x, 16)) this.drawFlora(ctx, f, cx, cy + 0);
      ctx.globalCompositeOperation = 'lighter';
      if (this.def.theme !== 'forest') for (const l of this.lights) if (vis(l.x - 40, 80)) { ctx.globalAlpha = (l.c ? 0.22 : 0.42) + Math.sin(t * 2 + l.x) * 0.04; ctx.drawImage(l.c ? this.padGlow : this.lampGlow, Math.round(l.x - (l.c ? 44 : 34) - cx), Math.round(l.y - (l.c ? 44 : 34) - cy)); }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      this.parts.draw(ctx, cx, cy);
      this.bg.front(ctx, vw, vh, cx, cy, dt);
      this.ccx = cx; this.ccy = cy;
    }
    platBelow(p) { let y = 9999; for (const q of this.platforms) if (p.x > q.x - 5 && p.x < q.x + q.w + 5 && q.y >= p.y - 2 && q.y < y) y = q.y; return y; }
    shadow(ctx, x, y, r) { ctx.fillStyle = 'rgba(40,20,60,.22)'; x = Math.round(x); y = Math.round(y); ctx.fillRect(x - r, y, r * 2, 2); ctx.fillRect(x - r + 2, y - 1, r * 2 - 4, 4); }
    drawFlora(ctx, f, cx, cy) { const s = Math.sin(this.t * 1.5 + f.p + f.x * 0.01); const d = this.player.x - (f.x + 7); let k = s > 0.35 ? 2 : s < -0.35 ? 0 : 1; if (Math.abs(d) < 12 && Math.abs(this.player.vx) > 30) k = this.player.vx > 0 ? 2 : 0; ctx.drawImage(f.set[k], f.x - cx, f.y - cy); }
    drawProp(ctx, q, cx, cy) { ctx.drawImage(q.img, q.x - cx, q.y - cy); if (q.img.neon) { const n = q.img.neon, on = Math.sin(this.t * 3) > -0.2 || Math.sin(this.t * 23) > 0; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = on ? 0.28 : 0.1; ctx.fillStyle = '#ff6fc0'; const x = q.x + n.x - cx, y = q.y + n.y - cy; for (let i = 0; i < n.w; i += 4) { ctx.fillStyle = (Math.floor(i / 4 + this.t * 6) & 3) ? '#7a2f6f' : '#ffe27a'; ctx.globalAlpha = on ? 0.9 : 0.3; ctx.fillRect(x + i + 1, y + 1, 2, 2); ctx.fillRect(x + i + 1, y + n.h - 3, 2, 2); } ctx.globalAlpha = on ? 0.14 : 0.04; ctx.fillStyle = '#ff6fc0'; ctx.fillRect(x - 4, y - 4, n.w + 8, n.h + 8); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; } }
    drawPortal(ctx, cx, cy) {
      const x = this.def.portal - cx, y = Math.round(this.groundAt(this.def.portal)) - cy, k = U.easeOut(this.portalK); if (x < -80 || x > 900) return;
      if (k > 0) { ctx.globalAlpha = 0.75 * k; ctx.drawImage(this.padGlow, x - 66, y - 106, 132, 132); ctx.globalAlpha = 1; const f = portalFrames[Math.floor(this.t * 14) % 16], w = Math.round(50 * k), h = Math.round(72 * (0.3 + 0.7 * k)); ctx.drawImage(f, x - (w >> 1), y - 4 - h, w, h); for (let i = 0; i < 8; i++) { const a = this.t * 1.8 + i * 0.785; ctx.fillStyle = i & 1 ? '#ffffff' : '#ffc4ea'; ctx.fillRect(Math.round(x + Math.cos(a) * 27), Math.round(y - 40 + Math.sin(a) * 36), 2, 2); } }
      ctx.fillStyle = '#3b2c5c'; ctx.fillRect(x - 33, y - 5, 66, 8); ctx.fillStyle = this.portalOn ? '#b79af0' : '#8f86a8'; ctx.fillRect(x - 31, y - 4, 62, 5); ctx.fillStyle = this.portalOn ? '#e6d4ff' : '#b8b0cc'; ctx.fillRect(x - 31, y - 4, 62, 2); ctx.fillStyle = '#3b2c5c'; for (let i = -24; i <= 24; i += 12) ctx.fillRect(x + i, y - 1, 4, 2);
      [-1, 1].forEach(d => { const X = x + d * 30; ctx.fillStyle = '#3b2c5c'; ctx.fillRect(X - 5, y - 24, 10, 22); ctx.fillStyle = '#8f86a8'; ctx.fillRect(X - 4, y - 23, 8, 20); ctx.fillStyle = '#b8b0cc'; ctx.fillRect(X - 4, y - 23, 3, 20); ctx.fillStyle = '#3b2c5c'; ctx.fillRect(X - 4, y - 33, 8, 10); ctx.fillStyle = this.portalOn ? (Math.sin(this.t * 5 + d) > 0 ? '#ffd9f2' : '#c9a8ff') : '#6a628a'; ctx.fillRect(X - 3, y - 32, 6, 8); ctx.fillStyle = '#fff'; if (this.portalOn) ctx.fillRect(X - 2, y - 31, 2, 2); });
    }
    /* 고해상도 글자(닉네임·피격/획득 텍스트·상호작용 표시) */
    overlay(ctx, S2, m) {
      const cx = this.ccx || 0, cy = this.ccy || 0;
      const put = (img, wx, wy, al) => { const w = img.width * m, h = img.height * m; ctx.globalAlpha = al === undefined ? 1 : al; ctx.drawImage(img, Math.round((wx - cx) * S2 - w / 2), Math.round((wy - cy) * S2 - h / 2), w, h); ctx.globalAlpha = 1; };
      const plate = (str, wx, wy, color) => { const im = JQ.label(str, color, '#2a1a3a'), w = im.width * m + 4 * m, h = 17 * m; ctx.fillStyle = 'rgba(38,24,58,.62)'; const X = Math.round((wx - cx) * S2 - w / 2), Y = Math.round((wy - cy) * S2 - h / 2); ctx.fillRect(X + m, Y, w - 2 * m, h); ctx.fillRect(X, Y + m, w, h - 2 * m); put(im, wx, wy - m * 0.25 / S2); };
      const step = 18 * m / S2;
      for (const n of this.npcs) plate(n.quiz.npcName, n.x, n.y + 3 + step / 2, '#ffe9a0');
      if (this.girl) { plate(this.girl.name, this.girl.x, this.girl.y + 3 + step / 2, '#ffc4d8'); }
      const p = this.player; if (!p.hidden) { const top = p.y - 48 - step / 2; plate(p.name, p.x, top, '#ffffff'); if (p.title) plate(p.title, p.x, top - step, '#ffd75e'); }
      for (const x of this.texts) { const k = x.t / x.life; put(JQ.label(x.str, x.color, '#3a1f46'), x.x, x.y - U.easeOut(k) * 26, k > 0.7 ? (1 - k) / 0.3 : 1); }
      if (this.near && !this.locked) { const touch = JQ.input.touchMode; const str = this.near.type === 'portalOff' ? '아직 닫혀 있다' : (touch ? '대화' : 'E'); const s2 = this.near.type === 'portal' ? (touch ? '입장' : 'E 입장') : this.near.type === 'portalOff' ? str : touch ? '대화' : 'E 대화'; const y = this.near.y + Math.sin(this.t * 5) * 2 - (this.near.type === 'girl' ? 12 : 4); const im = JQ.label(s2, '#5a2f5c'), w = im.width * m + 8 * m, h = 20 * m, X = Math.round((this.near.x - cx) * S2 - w / 2), Y = Math.round((y - cy) * S2 - h / 2); ctx.fillStyle = '#5a2f5c'; ctx.fillRect(X - m, Y, w + 2 * m, h); ctx.fillRect(X, Y - m, w, h + 2 * m); ctx.fillStyle = '#fff6e6'; ctx.fillRect(X, Y, w, h); ctx.fillStyle = '#5a2f5c'; ctx.fillRect(X + w / 2 - 3 * m, Y + h, 6 * m, 2 * m); ctx.fillRect(X + w / 2 - m, Y + h + 2 * m, 2 * m, 2 * m); put(im, this.near.x, y); }
    }
  }
  JQ.World = World;
})(window.JQ);
