/* 몬스터와 뿅망치 공격
 * 종류: slime(푸딩 슬라임) burr(밤송이, 밟으면 따가움) shroom(버섯돌이, 2대) bee(꿀벌, 날아다님)
 * 스테이지 배치는 js/stages.js 의 mobs: [종류, x, 이동범위, {y, color}] */
(function (JQ) {
  'use strict';
  const U = JQ.U, Pix = JQ.Pix, S = JQ.sprites;
  const M = JQ.mobs = {};

  /* ------------------------------------------------ 스프라이트 */
  const whiteCache = new WeakMap();
  M.white = c => { let w = whiteCache.get(c); if (!w) { w = U.canvas(c.width, c.height); w.ctx.drawImage(c, 0, 0); w.ctx.globalCompositeOperation = 'source-in'; w.ctx.fillStyle = '#ffffff'; w.ctx.fillRect(0, 0, c.width, c.height); whiteCache.set(c, w); } return w; };
  const eyes = (p, x1, x2, y, angry) => { const c = '#3a1c24'; [x1, x2].forEach(x => { p.rect(x, y, 2, 3, c); p.set(x, y, '#fff'); }); if (angry) { p.line(x1 - 1, y - 2, x1 + 2, y - 1, c); p.line(x2 + 2, y - 2, x2 - 1, y - 1, c); } };

  function burrFrames() {
    return [0, 1].map(f => {
      const out = new Pix(30, 28), q = new Pix(30, 28), cx = 15, cy = 15 - f, r = 9, n = 14, L = r + 4 + f;
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + Math.PI / n; if (Math.sin(a) > 0.6) continue; const ex = cx + Math.cos(a) * L, ey = cy + Math.sin(a) * L; out.line(cx + Math.cos(a) * (r - 1), cy + Math.sin(a) * (r - 1), ex, ey, '#6a2412', 2); out.rect(Math.round(ex) - 1, Math.round(ey) - 1, 2, 2, '#ffd23f'); }
      q.ell(cx, cy, r, r * 0.92, null, (x, y, u, v) => (u + v < -0.7 ? '#ffb15a' : u + v > 0.75 ? '#c2461f' : '#ef6b2e')); q.outline('#5a1e10'); out.blit(q);
      eyes(out, cx - 4, cx + 2, cy - 1, true); out.rect(cx - 1, cy + 3, 3, 1, '#3a1c24'); out.rect(cx - 6, cy + 2, 2, 1, '#ff9aa2'); out.rect(cx + 5, cy + 2, 2, 1, '#ff9aa2');
      out.rect(cx - 5 + f * 2, 25, 3, 2, '#5a1e10'); out.rect(cx + 2 - f * 2, 25, 3, 2, '#5a1e10');
      return out.toCanvas();
    });
  }
  function shroomFrames() {
    return [0, 1, 2, 3].map(f => {
      const p = new Pix(32, 34), L = new Pix(32, 34), st = [0, 1, 0, -1][f];
      L.rect(9 + st, 29, 6, 4, '#8a4a3a'); L.rect(18 - st, 29, 6, 4, '#8a4a3a');
      L.ell(16, 22, 8, 8, null, (x, y, u) => (u < -0.5 ? '#ecd7b8' : '#fff1dc'));
      L.ell(16, 12, 14, 10, null, (x, y, u, v) => (v > 0.45 ? null : u + v < -0.9 ? '#ff9a8c' : u > 0.55 || v > 0.2 ? '#c8403f' : '#f0605a'));
      [[10, 6, 2.2], [20, 5, 1.8], [24, 11, 1.6], [7, 12, 1.5], [15, 10, 1.4]].forEach(d => L.ell(d[0], d[1], d[2], d[2] * 0.8, '#fff6ea'));
      L.autoOutline(); p.blit(L);
      eyes(p, 12, 18, 19, true); p.rect(14, 24, 4, 1, '#3a1c24'); p.rect(10, 23, 2, 1, '#ffb0a8'); p.rect(21, 23, 2, 1, '#ffb0a8');
      return p.toCanvas();
    });
  }
  function beeFrames() {
    return [0, 1].map(f => {
      const p = new Pix(30, 26), W = new Pix(30, 26), B = new Pix(30, 26);
      if (f) { W.ell(12, 6, 5, 3.2, '#e8f6ff'); W.ell(18, 5, 4, 2.6, '#cfeaff'); } else { W.ell(10, 9, 6, 2.6, '#e8f6ff'); W.ell(19, 9, 5, 2.2, '#cfeaff'); }
      W.outline('#6a7ea0'); p.blit(W);
      B.ell(15, 15, 9, 7, null, (x, y, u) => (((x + 40) % 6) < 2 && u < 0.45 ? '#5a3424' : u < -0.6 ? '#e8a82a' : '#ffd94a'));
      B.poly([[5, 14], [1, 15], [5, 17]], '#5a3424'); B.autoOutline(); p.blit(B);
      eyes(p, 17, 21, 13, false); p.rect(19, 18, 2, 1, '#a83a40'); p.rect(23, 16, 2, 1, '#ff9aa2');
      p.line(19, 8, 21, 4, '#5a3424'); p.line(22, 8, 25, 5, '#5a3424'); p.set(21, 4, '#ffd94a').set(25, 5, '#ffd94a');
      return p.toCanvas();
    });
  }
  /* 뿅망치: 손잡이 아래끝(8,23)이 회전 중심 */
  function hammer() {
    const p = new Pix(18, 25);
    p.rect(7, 9, 3, 15, '#c98a52'); p.rect(7, 9, 1, 15, '#e8b07a'); p.rect(6, 21, 5, 3, '#8a5a86');
    p.ell(8.5, 5, 8.5, 4.6, null, (x, y, u, v) => (Math.abs(u) > 0.78 ? '#e0406a' : v < -0.35 ? '#ffc0d2' : '#ff7fa3'));
    p.autoOutline();
    p.map(['.#.#.', '#####', '.###.', '..#..'], { '#': '#ffffff' }, 6, 3);
    return p.toCanvas();
  }
  M.init = function () {
    if (M.sp) return;
    M.sp = { burr: burrFrames(), shroom: shroomFrames(), bee: beeFrames(), hammer: hammer() };
    M.sp.burrL = M.sp.burr.map(U.flipCanvas); M.sp.shroomL = M.sp.shroom.map(U.flipCanvas); M.sp.beeL = M.sp.bee.map(U.flipCanvas);
  };

  /* ------------------------------------------------ 종류별 성질 */
  const KIND = {
    slime: { hp: 1, exp: 8, w: 13, h: 18, stomp: true, say: ['말랑!', '뿅!'] },
    burr: { hp: 1, exp: 10, w: 11, h: 20, stomp: false, say: ['퍽!', '데굴!'] },
    shroom: { hp: 2, exp: 16, w: 12, h: 28, stomp: true, say: ['뿅!', '퐁!'] },
    bee: { hp: 1, exp: 12, w: 11, h: 14, stomp: true, say: ['윙~', '뿅!'], fly: true },
  };
  M.KIND = KIND;

  M.create = function (w, D) {
    M.init();
    const list = [];
    (D.slimes || []).forEach(s => list.push(['slime', s[0], s[1], { color: s[2] }]));
    (D.thorns || []).forEach(x => list.push(['burr', x, 22]));
    (D.mobs || []).forEach(m => list.push(m));
    return list.map(([kind, x, r, o]) => {
      o = o || {}; const k = KIND[kind];
      return { kind, k, x, bx: x, r: r || 40, by: o.y || 0, y: 0, hp: k.hp, dir: Math.random() < 0.5 ? -1 : 1, at: Math.random() * 6, hop: Math.random(), air: 0, vy: 0, kx: 0, dead: 0, flash: 0, squash: 0, sheet: kind === 'slime' ? S.slimes[o.color || 0] : null };
    });
  };
  M.box = (w, m) => ({ x0: m.x - m.k.w, x1: m.x + m.k.w, y0: m.y - m.k.h, y1: m.y });

  M.update = function (w, dt) {
    const p = w.player;
    for (const m of w.mobs) {
      if (m.flash > 0) m.flash -= dt; if (m.squash > 0) m.squash -= dt;
      if (m.dead > 0) { m.dead -= dt; if (m.dead <= 0) { m.x = m.bx; m.hp = m.k.hp; m.kx = 0; m.air = 0; w.parts.burst(m.x, (m.k.fly ? m.by : w.groundAt(m.x)) - 10, 10, { color: '#fff', kind: 'star', v0: 20, v1: 60, drag: 2 }); } continue; }
      m.at += dt;
      // 맞았을 때 밀림
      if (m.kx) { const nx = m.x + m.kx * dt; if (m.k.fly || Math.abs(w.groundAt(nx) - w.groundAt(m.x)) < 8) m.x = nx; m.kx *= Math.exp(-9 * dt); if (Math.abs(m.kx) < 4) m.kx = 0; }
      if (m.kind === 'slime') {
        m.hop -= dt;
        if (m.hop <= 0 && m.air === 0) { m.air = 0.0001; m.vy = -120; m.hop = U.rand(0.7, 1.3); if (Math.abs(m.x + m.dir * 24 - m.bx) > m.r) m.dir = m.x > m.bx ? -1 : 1; }
        if (m.air > 0) { m.vy += 520 * dt; m.air += -m.vy * dt; const nx = m.x + m.dir * 42 * dt; if (Math.abs(w.groundAt(nx) - w.groundAt(m.x)) < 6) m.x = nx; else m.dir *= -1; if (m.air <= 0) m.air = 0; }
        m.y = w.groundAt(m.x) - m.air;
      } else if (m.kind === 'bee') {
        const tx = m.bx + Math.sin(m.at * 0.8) * m.r; m.dir = Math.cos(m.at * 0.8) >= 0 ? 1 : -1; m.x += (tx - m.x) * Math.min(1, dt * 4); m.y = m.by + Math.sin(m.at * 2.6) * 7;
      } else { // 걷는 몬스터
        if (!m.kx) { const sp = m.kind === 'burr' ? 16 : 24, nx = m.x + m.dir * sp * dt; if (Math.abs(nx - m.bx) > m.r || Math.abs(w.groundAt(nx) - w.groundAt(m.x)) > 4) m.dir *= -1; else m.x = nx; }
        m.y = w.groundAt(m.x);
      }
      // 플레이어와 부딪힘
      if (w.locked || p.wet || p.hidden) continue;
      const b = M.box(w, m);
      if (p.x + 6 > b.x0 && p.x - 6 < b.x1 && p.y > b.y0 + 2 && p.y - 34 < b.y1) {
        if (m.k.stomp && p.vy > 60 && p.y < b.y0 + 10) { M.damage(w, m, 1, 0, true); p.vy = -280; p.jumping = false; p.sx = 0.85; p.sy = 1.15; }
        else w.hurt(m.x);
      }
    }
  };
  M.damage = function (w, m, n, dir, stomp) {
    m.hp -= n; m.flash = 0.14; m.kx = dir * 150; m.squash = 0.3;
    const cy = m.y - m.k.h / 2;
    w.parts.burst(m.x, cy, 9, { colors: ['#fff', '#ffd75e', '#ff9dc0'], kind: 'star', v0: 30, v1: 100, drag: 3 });
    if (m.hp <= 0) {
      m.dead = 9; w.cam.shake = Math.max(w.cam.shake, 2);
      w.parts.burst(m.x, cy, 16, { colors: ['#fff', '#ffe39b', '#ffc4d4', '#b8f0ff'], kind: 'star', v0: 40, v1: 130, drag: 2.5 });
      w.parts.add({ x: m.x, y: cy, kind: 'ring', life: 0.35, color: '#fff6c8', size: 18 });
      w.text(U.pick(m.k.say), m.x, m.y - m.k.h - 10, '#ffd0de');
      w.api.kill(m, stomp);
    } else { w.text('뿅!', m.x, m.y - m.k.h - 8, '#ffffff'); JQ.audio.sfx('bonk'); }
  };

  /* 뿅망치 휘두르기: 공격 중 판정 */
  M.swing = function (w, p) {
    const reach = { x0: p.face > 0 ? p.x + 2 : p.x - 36, x1: p.face > 0 ? p.x + 36 : p.x - 2, y0: p.y - 50, y1: p.y + 4 };
    let hit = false;
    for (const m of w.mobs) {
      if (m.dead > 0 || p.hits.has(m)) continue; const b = M.box(w, m);
      if (b.x1 > reach.x0 && b.x0 < reach.x1 && b.y1 > reach.y0 && b.y0 < reach.y1) { p.hits.add(m); M.damage(w, m, 1, p.face, false); hit = true; }
    }
    if (hit) { w.freeze = 0.06; JQ.audio.sfx('bonk'); }
  };

  /* ------------------------------------------------ 그리기 */
  M.draw = function (w, ctx, cx, cy, vis) {
    const t = w.t;
    for (const m of w.mobs) {
      if (!vis(m.x - 20, 40)) continue;
      if (m.dead > 0) { if (m.kind === 'slime' && m.squash > 0) ctx.drawImage(m.sheet.hit, Math.round(m.x - m.sheet.ox - cx), Math.round(m.y - m.sheet.oy + 1 - cy)); continue; }
      let img, ox, oy;
      if (m.kind === 'slime') { const f = m.air > 0 ? 0 : Math.floor(m.at * 5) % 4; img = (m.dir > 0 ? m.sheet.right : m.sheet.left)[f]; ox = m.sheet.ox; oy = m.sheet.oy - 1; }
      else if (m.kind === 'burr') { img = (m.dir > 0 ? M.sp.burr : M.sp.burrL)[Math.floor(m.at * 4) & 1]; ox = 15; oy = 27; }
      else if (m.kind === 'shroom') { img = (m.dir > 0 ? M.sp.shroom : M.sp.shroomL)[Math.floor(m.at * 6) & 3]; ox = 16; oy = 33; }
      else { img = (m.dir > 0 ? M.sp.bee : M.sp.beeL)[Math.floor(m.at * 14) & 1]; ox = 15; oy = 20; }
      if (!m.k.fly) w.shadow(ctx, m.x - cx, w.groundAt(m.x) - cy, 10); else { const g = Math.min(w.groundAt(m.x), w.platBelowXY(m.x, m.y)); if (g < JQ.WORLD_H) w.shadow(ctx, m.x - cx, g - cy, 5); }
      const sq = m.squash > 0 ? 1 + m.squash * 0.6 : 1, wdt = Math.round(img.width * sq), hgt = Math.round(img.height / sq);
      const X = Math.round(m.x - ox * sq - cx), Y = Math.round(m.y - oy / sq - cy) + (img.height - hgt) * 0;
      ctx.drawImage(m.flash > 0 ? M.white(img) : img, X, Y + (oy - oy / sq > 0 ? 0 : 0), wdt, hgt);
      if (m.k.hp > 1 && m.hp < m.k.hp) { ctx.fillStyle = '#3a1c24'; ctx.fillRect(Math.round(m.x - 9 - cx), Math.round(m.y - m.k.h - 9 - cy), 18, 4); ctx.fillStyle = '#ff6f86'; ctx.fillRect(Math.round(m.x - 8 - cx), Math.round(m.y - m.k.h - 8 - cy), Math.round(16 * m.hp / m.k.hp), 2); }
    }
  };
  /* 플레이어 손에 든 뿅망치와 휘두른 자국 */
  M.drawHammer = function (w, ctx, cx, cy) {
    const p = w.player; if (!(p.atk > 0) || p.hidden) return;
    const k = 1 - p.atk / M.ATK, a = k < 0.28 ? U.lerp(-0.6, -2.0, k / 0.28) : U.lerp(-2.0, 2.15, U.easeOut(Math.min(1, (k - 0.28) / 0.38)));
    const hx = Math.round(p.x + p.face * 5 - cx), hy = Math.round(p.y - 22 - cy);
    if (k > 0.3 && k < 0.85) { const a0 = -2.0, a1 = a; for (let s = a0; s < a1; s += 0.07) { const r = 25, al = 1 - (a1 - s) / 4; ctx.globalAlpha = Math.max(0, al) * 0.85; ctx.fillStyle = s > a1 - 0.5 ? '#ffffff' : '#ffd0e0'; ctx.fillRect(Math.round(hx + p.face * Math.sin(s) * r) - 1, Math.round(hy - Math.cos(s) * r) - 1, 3, 3); ctx.fillRect(Math.round(hx + p.face * Math.sin(s) * (r - 4)), Math.round(hy - Math.cos(s) * (r - 4)), 2, 2); } ctx.globalAlpha = 1; }
    ctx.save(); ctx.translate(hx, hy); ctx.scale(p.face, 1); ctx.rotate(a); ctx.drawImage(M.sp.hammer, -8, -23); ctx.restore();
  };
  M.ATK = 0.3;
})(window.JQ);
