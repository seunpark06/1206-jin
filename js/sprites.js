/* 모든 캐릭터·몬스터·아이템 스프라이트 (전부 코드로 찍은 오리지널 픽셀 아트) */
(function (JQ) {
  'use strict';
  const U = JQ.U, Pix = JQ.Pix;
  const S = JQ.sprites = {};
  const CW = 48, CH = 52, CX = 24, FOOT = 50; // 캐릭터 캔버스와 기준점

  /* ------------------------------------------------------------------ 사람 */
  /* pose: bob(몸 상하) hb(머리 상하) ll/rl(다리 [dx,들기]) la/ra(팔 각도, 0=아래) blink mouth swing(머리카락 흔들림) */
  function drawHuman(cfg, pose) {
    const P = Object.assign({ bob: 0, hb: 0, ll: [0, 0], rl: [0, 0], la: 0.15, ra: -0.15, blink: 0, mouth: 'smile', swing: 0, squash: 0 }, pose);
    const out = new Pix(CW, CH);
    const layer = fn => { const p = new Pix(CW, CH); fn(p); p.autoOutline(); out.blit(p); };
    const skin = cfg.skin, sk2 = U.mix(skin, '#e88f7a', 0.38);
    const hair = cfg.hair.color, h2 = U.shade(hair), h3 = U.mix(hair, '#ffe2bd', 0.34), hd = U.shade(hair, 2);
    const top = cfg.top.color, t2 = U.shade(top), t3 = U.light(top), ac = cfg.top.accent;
    const bot = cfg.bottom.color, b2 = U.shade(bot);
    const acc = cfg.accessories || [], acol = cfg.accessoryColor, ac2 = U.shade(acol);
    const by = FOOT - (cfg.top.style === 'dress' ? 17 : 18) + P.bob;            // 몸통 위
    const hy = by - 11 + P.hb;               // 머리 중심
    const hx = CX + 0;
    const st = cfg.hair.style, sw = P.swing;
    const dress = cfg.top.style === 'dress';

    /* 뒷머리 */
    if (['long', 'wave', 'ponytail', 'twintail', 'bob'].includes(st)) layer(p => {
      const len = st === 'bob' ? 10 : st === 'ponytail' || st === 'twintail' ? 6 : 21;
      for (let y = -6; y <= len; y++) {
        const t = U.clamp(y / len, 0, 1);
        const wav = st === 'wave' ? Math.round(Math.sin(y * 0.75) * (0.5 + t)) : 0;
        const w = 11.5 + (st === 'bob' ? t * 1 : t < 0.8 ? t * 0.8 : 1.2 - (t - 0.8) * 8);
        const ox = -Math.round(sw * t * t * 3);
        for (let x = -Math.round(w) + wav; x <= Math.round(w) + wav; x++) {
          const e = Math.abs(x - wav) / w;
          p.set(hx + x + ox, hy + y, e > 0.82 ? hd : (x + 60) % 4 === 0 && y > 4 ? hd : h2);
        }
      }
      if (st === 'ponytail') { for (let i = 0; i < 18; i++) p.ell(hx - 12 - Math.sin(i / 6) * 4 - sw * i / 6, hy - 4 + i, 3.4 - i * 0.12, 2.5, i % 5 === 0 ? h2 : hair); }
      if (st === 'twintail') { [-1, 1].forEach(d => { for (let i = 0; i < 18; i++) p.ell(hx + d * (13 + Math.sin(i / 5) * 3) - sw * i / 8, hy - 3 + i, 3.2 - i * 0.1, 2.2, i % 5 === 0 ? h2 : hair); }); }
    });

    /* 목도리 꼬리(뒤로 날림) */
    if (acc.includes('scarf')) layer(p => {
      for (let i = 0; i < 10; i++) { const yy = by + 2 + Math.round(Math.sin(i * 0.55 + sw * 2.2) * 1.4 + i * (0.55 - Math.abs(sw) * 0.5)); p.rect(CX - 7 - i, yy, 2, i > 7 ? 4 : 4, i % 4 < 2 ? acol : ac2); }
    });

    const arm = (p, sx, ang, dark) => {
      const ex = sx + Math.sin(ang) * 8, ey = by + 4 + Math.cos(ang) * 8;
      const c = dark ? t2 : top;
      const bare = dress;
      if (bare) { p.line(sx, by + 4, sx + (ex - sx) * 0.4, by + 4 + (ey - by - 4) * 0.4, dark ? t2 : t3, 5); p.line(sx + (ex - sx) * 0.4, by + 4 + (ey - by - 4) * 0.4, ex, ey, dark ? sk2 : skin, 3); }
      else { p.line(sx, by + 4, ex, ey - 0.5, c, 4); p.line(sx + (ex - sx) * 0.8, by + 4 + (ey - by - 4) * 0.8, ex, ey, cfg.top.style === 'tee' ? (dark ? sk2 : skin) : dark ? U.shade(ac) : ac, 4); }
      p.ell(ex + Math.sin(ang) * 1.5, ey + Math.cos(ang) * 1.5, 2, 2, dark ? sk2 : skin);
    };
    /* 뒤쪽 팔 */
    layer(p => arm(p, CX - 6, P.la, true));

    /* 다리 */
    const leg = (p, lx, l, dark) => {
      const fx = lx + l[0], fy = FOOT - l[1];
      const hipY = by + 10;
      const pants = cfg.bottom.style === 'pants' && !dress;
      const c = pants ? (dark ? b2 : bot) : (dark ? sk2 : skin);
      p.line(lx, hipY, fx, fy - 4, c, 5);
      p.rect(fx - 2, fy - 4, 4, 2, c);
      const sh = dark ? U.shade(cfg.shoes) : cfg.shoes;
      p.rect(fx - 3, fy - 2, 7, 3, sh); p.rect(fx - 2, fy - 3, 5, 1, sh); p.rect(fx - 3, fy, 7, 1, U.shade(cfg.shoes, 1));
      if (!dark) p.set(fx + 1, fy - 2, '#ffffff');
    };
    layer(p => leg(p, CX - 3, P.ll, true));
    layer(p => leg(p, CX + 3, P.rl, false));

    /* 몸통 */
    layer(p => {
      if (dress) {
        for (let y = 0; y < 14; y++) {
          const w = y < 5 ? 6 : 6 + (y - 5) * 0.62, ox = y > 6 ? -Math.round(sw * (y - 6) / 5) : 0;
          for (let x = -Math.round(w); x <= Math.round(w); x++) p.set(CX + x + ox, by + y, x < -w * 0.5 ? t2 : (x + 30) % 5 === 0 && y > 6 ? t2 : x > w * 0.3 && x < w * 0.6 ? t3 : top);
        }
        const oy = by + 13; for (let x = -11; x <= 11; x++) if (p.get(CX + x, oy)) { p.set(CX + x, oy, ac); if ((x + 20) % 4 < 2) p.set(CX + x, oy - 1, ac); }
        p.rect(CX - 6, by + 5, 13, 2, U.mix(top, '#c2406a', 0.5)); p.rect(CX + 1, by + 4, 3, 4, ac); p.set(CX + 2, by + 5, acol);
        for (let x = -4; x <= 4; x++) p.set(CX + x, by + (Math.abs(x) > 2 ? 0 : 1), ac);
      } else {
        for (let y = 0; y < 11; y++) {
          const w = y < 2 ? 6 : 6.6;
          for (let x = -Math.round(w); x <= Math.round(w); x++) p.set(CX + x, by + y, x < -3 ? t2 : x > 3 && x < 6 && y < 6 ? t3 : top);
        }
        if (cfg.bottom.style === 'skirt') for (let y = 8; y < 14; y++) for (let x = -7 - (y - 8) / 2; x <= 7 + (y - 8) / 2; x++) p.set(CX + x, by + y, Math.round(x + 30) % 4 === 0 ? b2 : bot);
        else { p.rect(CX - 7, by + 10, 15, 2, b2); if (cfg.bottom.style === 'shorts') p.rect(CX - 7, by + 11, 15, 2, bot); }
        if (cfg.top.style === 'hoodie') { p.rect(CX - 3, by + 6, 9, 4, t2); p.rect(CX - 2, by + 6, 7, 1, t3); p.set(CX, by + 3, ac).set(CX, by + 4, ac).set(CX, by + 5, ac).set(CX + 4, by + 3, ac).set(CX + 4, by + 4, ac); p.rect(CX - 7, by + 10, 14, 1, U.shade(top, 2)); }
        if (cfg.top.style === 'shirt') { p.rect(CX + 1, by, 2, 11, ac); for (let i = 2; i < 10; i += 3) p.set(CX + 2, by + i, t2); p.poly([[CX - 3, by], [CX + 2, by + 4], [CX - 1, by + 5]], ac); p.poly([[CX + 6, by], [CX + 2, by + 4], [CX + 5, by + 5]], ac); }
        if (cfg.top.style === 'knit') { for (let y = 3; y < 10; y += 3) for (let x = -5; x < 7; x += 2) p.set(CX + x, by + y + ((x >> 1) & 1), ac); }
        if (cfg.top.style === 'tee') p.rect(CX - 1, by + 4, 5, 4, ac);
      }
    });

    /* 앞쪽 팔 */
    layer(p => arm(p, CX + 6, P.ra, false));

    /* 목도리 */
    if (acc.includes('scarf')) layer(p => { p.ell(CX, by + 1, 8.6, 2.7, acol); for (let x = -7; x < 9; x += 4) { p.over(CX + x, by + 2, ac2); p.over(CX + x + 1, by + 2, ac2); p.over(CX + x, by + 3, ac2); } p.rect(CX - 6, by, 4, 1, U.light(acol)); });

    /* 얼굴 */
    layer(p => {
      p.ell(hx, hy + 0.5, 11, 10, skin, (x, y, u, v) => (v > 0.72 || u < -0.84) ? sk2 : skin);
      p.ell(hx - 10.5, hy + 3, 2, 2.6, sk2);
    });
    const dotE = (ex) => {
      const ey = hy + 1, c = cfg.eyes;
      if (P.blink === 1) { out.rect(ex, ey + 3, 3, 1, c); return; }
      if (P.blink === 2) { out.set(ex - 1, ey + 3, c); out.set(ex, ey + 2, c); out.rect(ex + 1, ey + 1, 1, 1, c); out.set(ex + 2, ey + 2, c); out.set(ex + 3, ey + 3, c); return; }
      out.rect(ex, ey, 3, 5, c); out.set(ex, ey, '#ffffff'); out.set(ex, ey + 1, '#ffffff'); out.set(ex + 1, ey, '#ffffff');
      out.rect(ex + 1, ey + 4, 2, 1, U.mix(c, '#c98a9a', 0.45)); out.set(ex + 2, ey + 3, U.mix(c, '#ffffff', 0.4));
      if (st !== 'dandy' && st !== 'short' && st !== 'curly') { out.set(ex - 1, ey, c); out.set(ex + 3, ey, c); out.set(ex + 3, ey - 1, c); }
    };
    dotE(hx - 5); dotE(hx + 5);
    if (P.blink !== 2 && (st === 'dandy' || st === 'short' || st === 'curly')) { out.rect(hx - 5, hy - 2, 3, 1, h2); out.rect(hx + 5, hy - 2, 3, 1, h2); }
    out.rect(hx - 8, hy + 6, 3, 2, cfg.blush); out.rect(hx + 7, hy + 6, 3, 2, cfg.blush);
    out.set(hx - 7, hy + 6, U.mix(cfg.blush, '#ffffff', .5)); out.set(hx + 8, hy + 6, U.mix(cfg.blush, '#ffffff', .5));
    const mc = '#b4505a';
    if (P.mouth === 'open') { out.rect(hx, hy + 6, 4, 2, '#93364a'); out.rect(hx + 1, hy + 8, 2, 1, '#ff9aa2'); }
    else if (P.mouth === 'o') out.rect(hx + 1, hy + 6, 2, 2, '#93364a');
    else { out.set(hx, hy + 6, mc); out.set(hx + 1, hy + 7, mc); out.set(hx + 2, hy + 7, mc); out.set(hx + 3, hy + 6, mc); }

    /* 앞머리 */
    layer(p => {
      const cy = hy - 1.5;
      const fringe = {
        dandy: x => x < -9 ? 3 : x < -6 ? 0 : x < -2 ? -1 : x < 1 ? -2 : x < 3 ? -4 : x < 7 ? -4 + ((x - 3) >> 1) : x < 10 ? -1 : 1,
        short: x => x < -9 ? 3 : -5 + ((x + 20) % 3),
        curly: x => x < -8 ? 5 : x > 8 ? 4 : -2 + Math.round(Math.sin(x * 1.3) * 1.4),
        long: x => x < -8 ? 11 : x > 9 ? 9 : -1 - Math.round(Math.abs(x - 3) * -0.12),
        wave: x => x < -8 ? 11 : x > 9 ? 9 : x < -2 ? 0 : x < 1 ? -2 : x < 4 ? -1 : 0,
        bob: x => x < -8 ? 9 : x > 9 ? 8 : -1,
        ponytail: x => x < -9 ? 5 : x > 9 ? 4 : x < 3 ? -1 - (x & 1) : -3 + (x >> 2),
        twintail: x => x < -9 ? 6 : x > 9 ? 5 : -1 - (Math.abs(x) & 1),
      }[st] || (x => -2);
      const male = st === 'dandy' || st === 'short' || st === 'curly', rx = male ? 11.7 : 12.4, ry = 11.6;
      for (let y = -14; y <= 13; y++) for (let x = -13; x <= 13; x++) {
        const lim = fringe(x) + hy;
        const X = hx + x, Y = hy + y;
        const u = x / rx, v = (Y - cy) / ry;
        const inCap = u * u + v * v <= 1 && Y <= lim;
        const side = (Math.abs(x) >= 9 && Math.abs(x) <= (male ? 11 : 12) && Y > cy && Y <= lim - Math.max(0, Math.abs(x) - 11) && !(x > 11));
        if (!inCap && !side) continue;
        let c = hair;
        if (Y >= lim - 1 || x < -9) c = h2;
        const band = Math.round(cy - 5.5 + x * x * 0.03);
        if ((Y === band || Y === band + 1) && x > -8 && x < 9 && (x + 20) % 5 !== 0) c = h3;
        if (u * u + v * v > 0.86 && Y < cy) c = h2;
        p.set(X, Y, c);
      }
      if (st === 'dandy') { p.line(hx - 2, hy - 12, hx + 3, hy - 14, hair, 2); p.line(hx + 3, hy - 13, hx + 7, hy - 13, hair, 2); p.set(hx + 1, hy - 4, h2).set(hx, hy - 3, h2).set(hx + 5, hy - 4, h2); }
      if (st === 'curly') for (let i = 0; i < 9; i++) { const a = Math.PI + i / 8 * Math.PI; p.ell(hx + Math.cos(a) * 11, cy + Math.sin(a) * 10, 3, 3, i & 1 ? hair : h2); }
      if (st === 'short') for (let i = -8; i <= 8; i += 4) p.line(hx + i, hy - 11, hx + i + 1, hy - 14, hair, 2);
    });

    /* 장신구 */
    if (acc.includes('ribbon')) layer(p => { const rx = hx - 8, ry = hy - 10; p.poly([[rx, ry + 2], [rx - 6, ry - 3], [rx - 6, ry + 7]], acol); p.poly([[rx + 1, ry + 2], [rx + 7, ry - 3], [rx + 7, ry + 7]], acol); p.over(rx - 4, ry + 1, ac2).over(rx - 4, ry + 3, ac2).over(rx + 5, ry + 1, ac2).over(rx + 5, ry + 3, ac2); p.rect(rx - 1, ry, 4, 4, ac2); p.rect(rx, ry + 1, 2, 2, acol); });
    if (acc.includes('hairpin')) layer(p => { p.rect(hx - 7, hy - 5, 5, 2, acol); });
    if (acc.includes('flower')) layer(p => { const fx = hx - 8, fy = hy - 8; [[0, -2], [2, 0], [0, 2], [-2, 0]].forEach(o => p.ell(fx + o[0], fy + o[1], 1.6, 1.6, acol)); p.rect(fx, fy, 1, 1, '#ffd75e'); });
    if (acc.includes('cap')) layer(p => { p.ell(hx, hy - 7, 12.5, 6.5, acol, (x, y, u, v) => v > 0.35 ? null : u < -0.5 ? ac2 : acol); p.rect(hx + 2, hy - 6, 14, 2, ac2); });
    if (acc.includes('glasses')) { const g = '#3a3048'; [-6, 4].forEach(o => { for (let i = 0; i < 5; i++) { out.set(hx + o + i, hy, g); out.set(hx + o + i, hy + 6, g); } for (let i = 0; i < 7; i++) { out.set(hx + o - 1, hy + i, g); out.set(hx + o + 5, hy + i, g); } }); out.rect(hx, hy + 2, 3, 1, g); }
    return out;
  }

  S.makeHuman = function (cfg) {
    const f = pose => drawHuman(cfg, pose).toCanvas();
    const set = {
      idle: [f({}), f({ bob: 0, hb: 1, la: 0.2, ra: -0.2, swing: 0.1 }), f({ bob: 1, hb: 0, la: 0.22, ra: -0.22, swing: 0.15 }), f({ bob: 0, hb: 0, swing: 0.05 })],
      blink: [f({ blink: 1 })],
      walk: [], jump: [f({ ll: [-2, 5], rl: [2, 3], la: -0.9, ra: 1.9, swing: -0.4, mouth: 'open' })],
      fall: [f({ ll: [-3, 1], rl: [3, 2], la: -2.0, ra: 2.2, swing: 1, mouth: 'o' })],
      hurt: [f({ ll: [-3, 2], rl: [2, 0], la: -1.6, ra: 1.6, blink: 2, mouth: 'o', swing: 0.5 })],
      happy: [f({ blink: 2, mouth: 'open', la: -2.3, ra: 2.3, hb: -1 }), f({ blink: 2, mouth: 'open', la: -2.6, ra: 2.6, bob: -2, ll: [-1, 2], rl: [1, 2], swing: 0.5 })],
      wave: [f({ ra: 2.2, mouth: 'open' }), f({ ra: 2.7, mouth: 'open', hb: 1 })],
      atk: [f({ ra: 2.9, la: -0.5, mouth: 'open', hb: -1, swing: -0.3 }), f({ ra: 1.15, la: 0.6, mouth: 'open', bob: 1, swing: 0.6 })],
      love: [f({ blink: 2, mouth: 'smile', la: 0.8, ra: -0.9 }), f({ blink: 2, mouth: 'smile', la: 0.8, ra: -0.9, hb: 1 })],
    };
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
      set.walk.push(f({ ll: [Math.round(-s * 5), Math.max(0, Math.round(-c * 3))], rl: [Math.round(s * 5), Math.max(0, Math.round(c * 3))], la: s * 0.85, ra: -s * 0.85, bob: Math.abs(s) > 0.8 ? 1 : Math.abs(c) > 0.9 ? -1 : 0, hb: 0, swing: 0.75 + c * 0.3 }));
    }
    const face = U.canvas(34, 34); face.ctx.drawImage(set.idle[0], CX - 17, FOOT - 46, 34, 34, 0, 0, 34, 34);
    const faceHappy = U.canvas(34, 34); faceHappy.ctx.drawImage(set.love[0], CX - 17, FOOT - 46, 34, 34, 0, 0, 34, 34);
    const left = {}; Object.keys(set).forEach(k => { left[k] = set[k].map(U.flipCanvas); });
    return { right: set, left, face, faceHappy, w: CW, h: CH, ox: CX, oy: FOOT + 1 };
  };

  /* ------------------------------------------------------------------ NPC */
  const npcCanvas = draw => [0, 1, 2, 3].map(i => { const out = new Pix(48, 52); const layer = fn => { const p = new Pix(48, 52); fn(p); p.autoOutline(); out.blit(p); }; draw(layer, out, [0, 1, 1, 0][i], i); return out.toCanvas(); });
  const eyes = (o, x1, x2, y, c, h) => { [x1, x2].forEach(x => { o.rect(x, y, 2, h || 4, c); o.set(x, y, '#ffffff'); }); };
  const NPC = {
    calendar: (L, o, b, i) => { // 달력 요정: 큰 달력을 등에 멘 초록 요정
      L(p => { const f = i % 2 ? 1 : -1; [[-1, 8], [1, 8]].forEach(([d]) => { p.ell(24 + d * 13, 24 + b + f, 6, 8, '#d9f6ee'); p.ell(24 + d * 12, 35 + b - f, 4, 5, '#b9e9de'); p.ell(24 + d * 13, 23 + b + f, 3, 4, '#f4fffb'); }); });
      L(p => { p.rect(20, 45, 3, 4, '#ffdcc0'); p.rect(26, 45, 3, 4, '#ffdcc0'); p.rect(19, 48, 5, 3, '#5a9a6a'); p.rect(26, 48, 5, 3, '#5a9a6a'); });
      L(p => p.poly([[18, 33 + b], [31, 33 + b], [35, 46], [14, 46]], (x, y) => x < 20 ? '#5fae78' : y > 43 ? '#f6f2c8' : (x % 5 === 0 ? '#5fae78' : '#7cc98f')));
      L(p => { p.rect(17, 36 + b, 15, 11, '#fffaf0'); p.rect(17, 36 + b, 15, 3, '#f0655f'); for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) p.rect(19 + x * 3, 41 + y * 3 + b, 2, 2, (x === 2 && y === 0) ? '#ff5f86' : '#c9bfd6'); p.set(20, 35 + b, '#8a7a9a').set(28, 35 + b, '#8a7a9a'); });
      L(p => { p.ell(17, 41 + b, 2.2, 2.2, '#ffe0c4'); p.ell(32, 41 + b, 2.2, 2.2, '#ffe0c4'); });
      L(p => { p.poly([[8, 22 + b], [14, 19 + b], [14, 26 + b]], '#f7cfae'); p.poly([[41, 22 + b], [35, 19 + b], [35, 26 + b]], '#f7cfae'); });
      L(p => p.ell(24, 22 + b, 11, 10, '#ffe0c4', (x, y, u, v) => v > 0.7 ? '#f7c3a4' : '#ffe0c4'));
      eyes(o, 19, 28, 22 + b, '#2f5b46', 5); o.rect(16, 27 + b, 3, 2, '#ffa79d'); o.rect(30, 27 + b, 3, 2, '#ffa79d'); o.rect(23, 28 + b, 3, 1, '#b4505a');
      L(p => { p.ell(24, 17 + b, 12, 8, '#f2d06b', (x, y, u, v) => v > 0.3 + ((x & 2) ? 0.3 : 0) ? null : v < -0.6 ? '#ffe9a6' : '#f2d06b'); p.poly([[13, 12 + b], [36, 12 + b], [27, 1 + b], [21, 3 + b]], (x, y) => x < 20 ? '#5fae78' : '#7cc98f'); p.rect(12, 11 + b, 25, 3, '#5fae78'); p.ell(25, 2 + b, 2, 2, '#fff3b0'); });
    },
    baker: (L, o, b) => { // 토끼 제빵사
      L(p => { p.ell(19, 49, 4, 2.5, '#f3dfe0'); p.ell(29, 49, 4, 2.5, '#fff6f4'); });
      L(p => p.ell(24, 41 + b, 10, 8.5, '#fff6f4', (x, y, u) => u < -0.6 ? '#f0dcdf' : '#fff6f4'));
      L(p => { p.rect(17, 37 + b, 14, 11, '#ffb7c6'); p.rect(17, 37 + b, 14, 1, '#ff92ab'); p.rect(21, 42 + b, 6, 4, '#ff9db2'); p.rect(22, 42 + b, 4, 1, '#fff'); });
      L(p => { p.ell(15, 40 + b, 3, 3, '#fff6f4'); p.ell(33, 39 + b, 3, 3, '#fff6f4'); });
      L(p => { p.rect(31, 36 + b, 13, 2, '#cfd4e8'); p.rect(33, 31 + b, 9, 5, '#fff1d0'); p.rect(33, 31 + b, 9, 2, '#ff9db2'); p.set(35, 33 + b, '#ff9db2').set(38, 33 + b, '#ff9db2').set(40, 33 + b, '#ff9db2'); p.rect(37, 28 + b, 1, 3, '#7ec8e8'); p.set(37, 27 + b, '#ffd75e'); });
      L(p => { [[17, -1], [31, 1]].forEach(([x, d]) => { p.ell(x - (d > 0 ? 0 : 0), 8 + b, 3.2, 9, '#fff6f4'); p.ell(x, 9 + b, 1.4, 6.5, '#ffb7c6'); }); });
      L(p => p.ell(24, 25 + b, 12, 10, '#fff6f4', (x, y, u, v) => v > 0.75 || u < -0.85 ? '#f0dcdf' : '#fff6f4'));
      eyes(o, 18, 28, 24 + b, '#4a3040', 5); o.rect(15, 29 + b, 3, 2, '#ffb0bb'); o.rect(31, 29 + b, 3, 2, '#ffb0bb'); o.rect(23, 28 + b, 2, 1, '#ff7f96'); o.set(22, 30 + b, '#a8556a').set(23, 31 + b, '#a8556a').set(24, 31 + b, '#a8556a').set(25, 30 + b, '#a8556a');
      L(p => { p.ell(20, 11 + b, 5, 4.5, '#ffffff'); p.ell(28, 11 + b, 5, 4.5, '#ffffff'); p.ell(24, 9 + b, 6, 5, '#ffffff'); p.rect(17, 12 + b, 15, 5, '#f1ecf7'); p.rect(17, 12 + b, 15, 2, '#ffffff'); });
    },
    cat: (L, o, b, i) => { // PC방 알바 냥이 (헤드셋)
      L(p => { const s = [0, 1, 2, 1][i]; for (let k = 0; k < 12; k++) p.ell(33 + Math.sin(k / 4) * 4 + k * 0.35 * (s / 2), 46 - k, 2, 2, k > 8 ? '#f2eef7' : '#5a5370'); });
      L(p => { p.ell(19, 49, 4, 2.4, '#f2eef7'); p.ell(28, 49, 4, 2.4, '#f2eef7'); });
      L(p => p.ell(24, 41 + b, 9, 8.5, '#6b6384', (x, y, u) => u < -0.5 ? '#564f6e' : '#6b6384'));
      L(p => { p.rect(17, 36 + b, 14, 10, '#f0a94b'); p.rect(17, 36 + b, 4, 10, '#d68b38'); p.rect(22, 39 + b, 6, 3, '#fff6e2'); p.rect(23, 40 + b, 4, 1, '#8a5a3a'); });
      L(p => { p.ell(16, 42 + b, 2.6, 2.6, '#f2eef7'); p.ell(32, 42 + b, 2.6, 2.6, '#f2eef7'); });
      L(p => { p.poly([[12, 24 + b], [13, 10 + b], [22, 17 + b]], '#6b6384'); p.poly([[37, 24 + b], [36, 10 + b], [27, 17 + b]], '#6b6384'); p.poly([[14, 20 + b], [15, 14 + b], [19, 18 + b]], '#ffb0bb'); p.poly([[35, 20 + b], [34, 14 + b], [30, 18 + b]], '#ffb0bb'); });
      L(p => p.ell(24, 25 + b, 12.5, 10, '#6b6384', (x, y, u, v) => (v > 0.1 && Math.abs(u) < 0.5 - (0.6 - v) * 0.3) ? '#f2eef7' : u < -0.8 ? '#564f6e' : '#6b6384'));
      [17, 28].forEach(x => { o.rect(x, 23 + b, 4, 4, '#ffe27a'); o.rect(x + 1, 23 + b, 2, 4, '#2d2440'); o.set(x + 1, 23 + b, '#fff'); });
      o.rect(23, 28 + b, 2, 1, '#ff8fa0'); o.set(21, 30 + b, '#564f6e').set(22, 31 + b, '#564f6e').set(23, 30 + b, '#564f6e').set(24, 30 + b, '#564f6e').set(25, 31 + b, '#564f6e').set(26, 30 + b, '#564f6e'); o.rect(13, 29 + b, 4, 1, '#f2eef7'); o.rect(32, 29 + b, 4, 1, '#f2eef7'); o.rect(14, 31 + b, 3, 1, '#f2eef7'); o.rect(32, 31 + b, 3, 1, '#f2eef7');
      L(p => { for (let a = 0; a <= 24; a++) { const t = Math.PI + a / 24 * Math.PI; p.rect(Math.round(24 + Math.cos(t) * 13), Math.round(24 + b + Math.sin(t) * 11), 2, 2, '#e9556b'); } p.rect(9, 22 + b, 4, 8, '#e9556b'); p.rect(36, 22 + b, 4, 8, '#e9556b'); p.rect(9, 23 + b, 2, 5, '#ff93a0'); });
    },
    robot: (L, o, b, i) => { // 포탈 로봇
      L(p => { p.rect(18, 46, 4, 4, '#8f9bc4'); p.rect(27, 46, 4, 4, '#8f9bc4'); p.rect(16, 49, 7, 2, '#6b76a3'); p.rect(26, 49, 7, 2, '#6b76a3'); });
      L(p => { p.rect(16, 34 + b, 17, 13, '#dfe6fb'); p.rect(16, 34 + b, 3, 13, '#b7c2e6'); p.rect(17, 33 + b, 15, 1, '#f4f7ff'); });
      o.map(['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'], { '#': i % 2 ? '#ff6f91' : '#ff8fab' }, 21, 37 + b);
      L(p => { p.rect(10, 36 + b, 5, 3, '#b7c2e6'); p.rect(9, 38 + b, 4, 5, '#8f9bc4'); p.rect(34, 36 + b, 5, 3, '#b7c2e6'); p.rect(36, 38 + b, 4, 5, '#8f9bc4'); });
      L(p => { p.rect(23, 7 + b, 2, 6, '#8f9bc4'); p.ell(24, 6 + b, 2.6, 2.6, i % 2 ? '#8dffdd' : '#5fe0c4'); });
      L(p => { p.rect(11, 14 + b, 26, 19, '#dfe6fb'); p.rect(12, 13 + b, 24, 1, '#f4f7ff'); p.rect(11, 14 + b, 4, 19, '#b7c2e6'); p.rect(8, 19 + b, 3, 8, '#8f9bc4'); p.rect(37, 19 + b, 3, 8, '#8f9bc4'); });
      o.rect(14, 17 + b, 21, 13, '#2d3560'); o.rect(15, 18 + b, 19, 1, '#3f4a80');
      if (i === 3) { o.rect(17, 23 + b, 4, 1, '#7df4ff'); o.rect(28, 23 + b, 4, 1, '#7df4ff'); } else [17, 28].forEach(x => { o.rect(x, 21 + b, 4, 4, '#7df4ff'); o.rect(x + 1, 22 + b, 2, 3, '#2d3560'); o.set(x, 20 + b, '#2d3560'); });
      o.rect(22, 26 + b, 5, 1, '#7df4ff'); o.set(21, 25 + b, '#7df4ff').set(27, 25 + b, '#7df4ff'); o.rect(15, 26 + b, 2, 1, '#ff8fab'); o.rect(32, 26 + b, 2, 1, '#ff8fab');
    },
    star: (L, o, b, i) => { // 별 꼬마
      const f = [0, -1, -2, -1][i];
      L(p => { p.ell(20, 47 + f, 2.5, 2.5, '#f0b24a'); p.ell(29, 47 + f, 2.5, 2.5, '#f0b24a'); });
      L(p => { const pts = []; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k & 1 ? 10.5 : 20; pts.push([24.5 + Math.cos(a) * r, 29 + f + Math.sin(a) * r]); } p.poly(pts, (x, y) => (x + y * 0.6 < 30 + f) ? '#fff0a8' : x + y * 0.5 > 50 + f ? '#f7b94d' : '#ffd966'); });
      L(p => p.ell(24.5, 30 + f, 11, 10, '#ffd966', (x, y, u, v) => u + v < -0.75 ? '#fff0a8' : u + v > 1 ? '#f7b94d' : '#ffd966'));
      eyes(o, 19, 28, 27 + f, '#5a3a2a', 5); o.rect(15, 32 + f, 3, 2, '#ff9d7a'); o.rect(31, 32 + f, 3, 2, '#ff9d7a'); o.rect(22, 32 + f, 5, 2, '#a0483c'); o.rect(23, 34 + f, 3, 1, '#ff9a8a');
      L(p => { p.poly([[13, 40 + f], [36, 40 + f], [33, 44 + f], [16, 44 + f]], '#8fd0ff'); p.rect(28, 43 + f, 4, 6, '#6fb6ee'); });
    },
  };
  S.npcs = {};
  S.makeNPCs = function () { Object.keys(NPC).forEach(k => { const fr = npcCanvas(NPC[k]); const face = U.canvas(34, 34); face.ctx.drawImage(fr[0], 7, 5, 34, 34, 0, 0, 34, 34); S.npcs[k] = { frames: fr, face, ox: 24, oy: 51 }; }); };

  /* ------------------------------------------------------------------ 푸딩 슬라임 */
  S.makeSlime = function (body, topc) {
    const make = (sq, face) => {
      const p = new Pix(36, 32), b2 = U.shade(body), b3 = U.light(body, 2);
      const h = 18 - sq, w = 11 + sq * 0.5, base = 30;
      for (let y = 0; y < h; y++) {
        const t = y / (h - 1), ww = w * Math.pow(Math.sin((0.25 + 0.75 * t) * Math.PI / 2), 0.7) - (y === h - 1 ? 1 : 0);
        const yy = base - h + 1 + y;
        for (let x = -Math.round(ww); x <= Math.round(ww); x++) {
          const u = x / ww;
          let c = u < -0.72 || t > 0.9 ? b2 : u > 0.2 && u < 0.5 && t > 0.3 && t < 0.5 ? U.light(body) : body;
          const drip = h * 0.3 + (((x + 40) % 7 < 3) ? 3 : 0);
          if (y < drip) c = y < 2 ? U.light(topc) : u < -0.6 || y > drip - 2 ? U.shade(topc) : topc;
          p.set(18 + x, yy, c);
        }
      }
      p.autoOutline();
      const top = base - h; // 새싹
      const q = new Pix(36, 32); q.line(18, top, 18, top - 3, '#6bbf6a', 1); q.ell(15, top - 4, 3, 1.8, '#7ed57a'); q.ell(21, top - 5, 3, 1.8, '#9be88f'); q.autoOutline(); p.blit(q);
      const ey = base - Math.round(h * 0.5) + 1;
      if (face === 'hit') { [13, 21].forEach(x => { p.set(x, ey, '#3a2a3a').set(x + 1, ey + 1, '#3a2a3a').set(x + 2, ey, '#3a2a3a').set(x + 2, ey + 2, '#3a2a3a').set(x, ey + 2, '#3a2a3a'); }); p.rect(17, ey + 3, 3, 2, '#93364a'); }
      else { [13, 21].forEach(x => { p.rect(x, ey, 2, 4, '#3a2a3a'); p.set(x, ey, '#fff'); }); p.rect(17, ey + 3, 3, 1, '#93364a'); p.set(16, ey + 2, '#93364a').set(20, ey + 2, '#93364a'); p.rect(10, ey + 4, 2, 1, '#ff9aa2'); p.rect(24, ey + 4, 2, 1, '#ff9aa2'); }
      p.rect(22, base - h + 4, 2, 2, b3); p.set(24, base - h + 6, b3);
      return p.toCanvas();
    };
    const fr = [make(0), make(2), make(4), make(1)], hit = make(9, 'hit');
    return { right: fr, left: fr.map(U.flipCanvas), hit, ox: 18, oy: 31 };
  };

  /* ------------------------------------------------------------------ 아이템 */
  const HEART = ['...####...####...', '..######.######..', '.###############.', '#################', '#################', '#################', '#################', '.###############.', '..#############..', '...###########...', '....#########....', '.....#######.....', '......#####......', '.......###.......', '........#........'];
  function heartPix(c, w) { // w: 가로 배율(회전)
    const p = new Pix(21, 19), c2 = U.mix(c, '#a01848', 0.42), c3 = U.mix(c, '#ffffff', 0.55);
    HEART.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '#') { const X = 10 + Math.round((x - 8) * w); p.set(X, 2 + y, (x - 8) + (y - 6) > 6 || y > 11 ? c2 : y < 2 ? U.mix(c, '#ffffff', 0.2) : c); } }));
    [[3, 3], [4, 3], [3, 4], [2, 5], [2, 4]].forEach(o => p.over(10 + Math.round((o[0] - 8 + 1) * w), 2 + o[1], c3)); p.over(10 + Math.round(-5 * w), 4, '#ffffff');
    return p.outline(U.mix(c, '#3c0c34', 0.7));
  }
  S.items = {};
  S.makeItems = function () {
    S.items.heart = [1, 0.85, 0.5, 0.2, 0.5, 0.85].map(w => heartPix('#ff5f86', w).toCanvas());
    S.items.heartGold = [1, 0.85, 0.5, 0.2, 0.5, 0.85].map(w => heartPix('#ffc84a', w).toCanvas());
    S.items.miniHeart = ['#ff5f86', '#ff93ad', '#ffc0cf', '#ffd75e'].map(c => U.pixFrom(['.##.##.', '#w#####', '#######', '.#####.', '..###..', '...#...'], { '#': c, w: '#ffffff' }).toCanvas());
    /* 추억의 조각: 폴라로이드 + 반짝임 */
    { const p = new Pix(22, 22); p.poly([[3, 4], [17, 2], [19, 18], [5, 20]], '#fffaf0'); p.poly([[5, 6], [16, 4], [17, 13], [6, 15]], (x, y) => y < 9 ? '#ffb58a' : y < 11 ? '#ff8fa8' : '#7d6bb0'); p.ell(12, 8, 2, 2, '#fff0b0'); p.set(9, 12, '#5a4a86').set(9, 11, '#ffd9c0').set(12, 12, '#5a4a86').set(12, 11, '#ffd9c0'); p.autoOutline(); S.items.shard = p.toCanvas(); }
    /* 별사탕 */
    S.items.candy = [0, 1, 2, 3].map(i => { const p = new Pix(13, 13), pts = []; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5 + i * 0.12, r = k & 1 ? 2.8 : 5.6; pts.push([6.5 + Math.cos(a) * r, 6.5 + Math.sin(a) * r]); } p.poly(pts, (x, y) => x + y < 11 ? '#fff6c8' : '#ffd54f'); p.outline('#b5713a'); return p.toCanvas(); });
    /* 뽀뽀 교환권 아이콘 */
    { const p = new Pix(32, 32); p.poly([[2, 11], [26, 5], [30, 21], [6, 27]], (x, y) => ((x + y) % 9 < 1) ? '#ffd9e2' : '#fff0f3'); for (let t = 0; t <= 24; t += 1) { p.over(2 + t, Math.round(11 - t * 0.25) + 1, '#ffc84a'); p.over(6 + t, Math.round(27 - t * 0.25) - 2, '#ffc84a'); } p.set(22, 8, '#e0688a').set(23, 11, '#e0688a').set(24, 14, '#e0688a').set(25, 17, '#e0688a').set(25, 20, '#e0688a'); p.autoOutline(); const q = new Pix(32, 32); /* 입술 */ q.poly([[7, 16], [10, 12], [13, 13], [16, 11], [20, 14], [17, 20], [11, 21]], (x, y) => y < 14 ? '#ff6f8e' : y === 16 ? '#a3244c' : '#ee3f6c'); q.set(10, 13, '#ffc0cf').set(11, 13, '#ffc0cf').set(16, 12, '#ffc0cf'); q.outline('#8a1c44'); p.blit(q); S.items.coupon = p.toCanvas(); }
    /* 칭호 메달 */
    { const p = new Pix(32, 32); p.poly([[9, 2], [15, 2], [17, 16], [13, 17]], '#ff7f9c'); p.poly([[17, 2], [23, 2], [19, 17], [15, 16]], '#e85a80'); p.ell(16, 20, 9, 9, '#ffd75e', (x, y, u, v) => u + v < -0.8 ? '#fff3bd' : u + v > 0.8 ? '#d9922e' : '#ffd75e'); p.ell(16, 20, 6.4, 6.4, '#f5b83d'); p.autoOutline(); p.blit(heartPixSmall('#ff5f86'), 12, 17); S.items.medal = p.toCanvas(); }
    /* 하트 주머니, 추억 앨범 */
    { const p = new Pix(32, 32); p.ell(16, 20, 11, 9, '#f2a15c', (x, y, u, v) => u < -0.6 || v > 0.7 ? '#c9763d' : u > 0.2 && v < -0.3 ? '#ffc98c' : '#f2a15c'); p.poly([[10, 4], [22, 4], [20, 11], [12, 11]], '#f2a15c'); p.rect(10, 10, 12, 3, '#ffe08a'); p.autoOutline(); p.blit(heartPixSmall('#ff5f86'), 12, 18); S.items.pouch = p.toCanvas(); }
    { const p = new Pix(32, 32); p.poly([[5, 6], [26, 4], [27, 26], [6, 28]], (x) => x < 9 ? '#5a66b8' : '#7c8ae0'); p.poly([[11, 9], [23, 8], [24, 18], [12, 19]], '#fffaf0'); p.poly([[12, 10], [22, 9], [23, 15], [13, 16]], '#ffb58a'); p.rect(12, 22, 12, 2, '#ffd75e'); p.autoOutline(); p.blit(heartPixSmall('#ff7f9c'), 14, 10); S.items.album = p.toCanvas(); }
    { const p = new Pix(32, 32); p.poly([[16, 4], [19, 12], [28, 12], [21, 18], [24, 27], [16, 22], [8, 27], [11, 18], [4, 12], [13, 12]], (x, y) => x + y < 28 ? '#fff6c8' : '#ffd54f'); p.outline('#b5713a'); S.items.candyIcon = p.toCanvas(); }
    S.items.bang = npcMark('#ffd54f', '#8a4a1e', ['.###.', '.###.', '.###.', '.###.', '..#..', '..#..', '.....', '.###.', '.###.']);
    S.items.check = npcMark('#8fe08a', '#2e6b3c', ['.......##', '......##.', '#....##..', '##..##...', '.####....', '..##.....']);
    S.items.lock = npcMark('#c9c4dc', '#4a4468', ['..###..', '.#...#.', '.#...#.', '#######', '###.###', '###.###', '#######']);
    S.items.bubble = (() => { const p = new Pix(30, 30); p.ell(15, 13, 13, 12, '#ffffff'); p.poly([[12, 23], [19, 23], [15, 29]], '#ffffff'); p.outline('#8a5a86'); return p.toCanvas(); })();
  };
  function heartPixSmall(c) { const p = new Pix(10, 9); p.map(['.##.##.', '#w#####', '#######', '.#####.', '..###..', '...#...'], { '#': c, w: '#fff' }, 1, 1); return p.outline(U.mix(c, '#3c0c34', 0.7)); }
  function npcMark(c, o, rows) { const w = rows[0].length + 2, p = new Pix(w, rows.length + 2); p.map(rows, { '#': c }, 1, 1); p.outline(o); return p.toCanvas(); }

  S.init = function () {
    const c = JQ_CONFIG.characters;
    S.boy = S.makeHuman(c.boyfriend); S.girl = S.makeHuman(c.girlfriend);
    S.makeNPCs(); S.makeItems();
    S.slimes = [S.makeSlime('#ffe39b', '#b8703c'), S.makeSlime('#ffc4d4', '#e8607f'), S.makeSlime('#c9f0c0', '#6bbf8a')];
  };
})(window.JQ);
