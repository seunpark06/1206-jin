/* 게임 진행: 장면 전환, 메인 루프, 퀘스트 로직 */
(function (JQ) {
  'use strict';
  const U = JQ.U, G = JQ.scenery, S = JQ.sprites, A = JQ.audio, SV = JQ.save, UI = JQ.ui, I = JQ.input;
  const C = window.JQ_CONFIG, WH = JQ.WORLD_H, $ = id => document.getElementById(id);
  const cv = $('game'), ctx = cv.getContext('2d', { alpha: false }), ov = $('overlay'), octx = ov.getContext('2d');
  const Game = JQ.game = { scene: null, world: null, vw: 480, vh: 270, S2: 2, time: 0, iris: null, timers: [], gen: 0 };

  /* ------------------------------------------------ 화면 크기: 항상 정수 배율로 확대 */
  function resize() {
    const W = window.innerWidth, H = window.innerHeight, portrait = H > W * 1.05; document.body.classList.toggle('portrait', portrait);
    const view = $('view'), w = view.clientWidth || W, h = view.clientHeight || H, dpr = Math.min(window.devicePixelRatio || 1, 4);
    const dw = Math.round(w * dpr), dh = Math.round(h * dpr);
    let s = portrait ? Math.floor(dw / 262) : Math.round(dh / 255); if (!portrait && dw / s < 400) s = Math.floor(dw / 400);
    s = Math.max(1, s); while (dw / s > 820) s++;
    Game.vw = Math.max(120, Math.ceil(dw / s)); Game.vh = Math.max(120, Math.ceil(dh / s)); Game.S2 = s;
    cv.width = Game.vw; cv.height = Game.vh; cv.style.width = Game.vw * s / dpr + 'px'; cv.style.height = Game.vh * s / dpr + 'px';
    ov.width = dw; ov.height = dh; ov.style.width = w + 'px'; ov.style.height = h + 'px';
    const target = portrait ? Math.min(w / 372, 2) : Math.min(h / 400, w / 640), u = Math.max(portrait ? Math.min(1, w / 352) : 0.85, Math.min(3, Math.floor(target * dpr + 0.38) / dpr)) || 1;
    UI.u = u; document.documentElement.style.setProperty('--u', u + 'px');
    const fs = Math.max(1, Math.round(s)); UI.fx.size(Math.ceil(dw / fs), Math.ceil(dh / fs), fs / dpr);
    Game.tm = Math.max(1, Math.round(Math.max(s * 0.66, dpr * 0.8)));
    if (Game.world) Game.world.snapCam = true; if (Game.scene && Game.scene.resize) Game.scene.resize();
  }
  let rz; const onRz = () => { clearTimeout(rz); resize(); rz = setTimeout(resize, 250); };
  window.addEventListener('resize', onRz); window.addEventListener('orientationchange', onRz); if (window.visualViewport) window.visualViewport.addEventListener('resize', onRz);
  I.onMode = () => setTimeout(resize, 0);

  /* ------------------------------------------------ 루프 안에서 도는 타이머 */
  const later = Game.later = (t, f) => Game.timers.push({ t, f, gen: Game.gen });
  const wait = t => new Promise(r => later(t, r));
  const alive = g => { if (g !== Game.gen) throw new Stop(); };
  class Stop extends Error {}
  const run = f => Promise.resolve().then(f).catch(e => { if (!(e instanceof Stop)) console.error(e); });

  /* ------------------------------------------------ 장면 바꾸기 */
  function setScene(s) { Game.scene = s; I.reset(); document.body.classList.toggle('play', !!s.play); UI.hudShow(!!s.play); UI.cine(false); ['title', 'clear', 'credits', 'mapname'].forEach(i => { $(i).hidden = true; }); $('toasts').replaceChildren(); UI.closeDialog(); resize(); }
  function newGen() { Game.gen++; Game.timers = []; Game.iris = null; UI.fx.a.length = 0; if (UI.creditsAbort) UI.creditsAbort(); $('modals').replaceChildren(); return Game.gen; }
  const irisTo = (from, to, dur) => new Promise(r => { Game.iris = { from, to, t: 0, dur, r }; });

  /* ================================================ 타이틀 */
  function titleScene() {
    const bg = new JQ.Backdrop('title'), P = JQ.getProps(), parts = new JQ.Particles(); let t = 0, ground, logo, sub, deco = [], gw;
    const castle = G.castle(), mill = G.windmill(), isl = [G.island(3, 70, true), G.island(9, 46, false)], hs = [G.house({ w: 84, h: 52, wall: '#ffe6cc', roof: '#f0808c', doorColor: '#7a5a96' }), G.house({ w: 78, h: 50, wall: '#f5ecff', roof: '#8f9cf0', doorColor: '#5a6fb0' })];
    const sc = {
      resize() {
        gw = Game.vw; const H = new Float32Array(gw + 1); for (let x = 0; x <= gw; x++) H[x] = Math.round(34 + Math.sin(x / gw * 3.3 + 0.2) * -12 + Math.sin(x / 47) * 2); sc.H = H; ground = G.terrain(H, 110, 'forest', 0, gw);
        const narrow = Game.vw < 330, txt = C.story.title; const lines = narrow && txt.includes(' ') ? txt.split(' ') : [txt]; const maxW = Math.max(...lines.map(l => G.text(l, '#fff', { bold: false }).w)); const k = U.clamp(Math.floor((Game.vw - 24) / maxW), 2, 3);
        logo = lines.map(l => UI.logo(l, k, { bold: false })); sub = G.textCanvas(C.story.subtitle, '#ffffff', '#b03a72');
        const fl = C.story && [G.flower('#ff8fb0', 'daisy', '#4f9a5e'), G.flower('#ffc35e', 'tulip', '#4f9a5e'), G.flower('#b79af0', 'bell', '#4f9a5e'), G.flower('#ffffff', 'daisy', '#4f9a5e')], r = U.rng(4); deco = []; for (let x = 4; x < gw; x += 9 + r() * 14) deco.push({ f: fl[r() * 4 | 0], x: x | 0, p: r() * 6 });
      },
      update(dt) { t += dt; parts.update(dt); if (Math.random() < dt * 1.2) parts.hearts(sc.gx || 100, (sc.gy || 100) - 46, 1); },
      draw(dt) {
        const w = Game.vw, h = Game.vh, cam = t * 9; bg.draw(ctx, w, h, cam, 0, dt); const base = h - Math.max(h > w ? Math.ceil(178 * UI.u * Game.vh / Math.max(1, $('view').clientHeight)) : 78, Math.round(h * 0.25));
        isl.forEach((im, i) => ctx.drawImage(im, Math.round(i ? w * 0.86 - 33 : w * 0.06 - 10), Math.round((i ? h * 0.16 : h * 0.2) + Math.sin(t * 0.9 + i * 2) * 5)));
        ctx.globalAlpha = 0.92; ctx.drawImage(castle, Math.round(w * 0.5 - 75), base - 92); ctx.globalAlpha = 1;
        const gy = x => base + sc.H[U.clamp(Math.round(x), 0, gw)] - 34 + 8;
        ctx.drawImage(P.treeP, Math.round(w * 0.03 - 40), gy(w * 0.03) - P.treeP.height + 4); ctx.drawImage(P.treeA, Math.round(w * 0.97 - 60), gy(w * 0.97) - P.treeA.height + 4);
        ctx.drawImage(hs[0], Math.round(w * 0.22 - 50), gy(w * 0.22) - hs[0].height + 4); ctx.drawImage(hs[1], Math.round(w * 0.79 - 46), gy(w * 0.79) - hs[1].height + 4);
        const mx = Math.round(w * 0.9 - 35), my = gy(w * 0.9) - 92; ctx.drawImage(mill, mx, my); const hx = mx + 35, hy = my + 32; for (let k = 0; k < 4; k++) { const a = t * 0.8 + k * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a); for (let d = 3; d < 36; d++) { const X = hx + ca * d, Y = hy + sa * d; ctx.fillStyle = '#8a5a5c'; ctx.fillRect(Math.round(X), Math.round(Y), 2, 2); if (d > 9) { ctx.fillStyle = d % 6 < 1 ? '#d9a8a0' : '#fff6ea'; for (let s = 2; s < 9; s++) ctx.fillRect(Math.round(X - sa * s), Math.round(Y + ca * s), 1, 1); } } } ctx.fillStyle = '#6b3f52'; ctx.fillRect(hx - 2, hy - 2, 5, 5);
        ctx.drawImage(ground, 0, base - 34 + 8); if (base - 26 + 110 < h) { ctx.fillStyle = G.themes.forest.dirt[4]; ctx.fillRect(0, base + 84, w, h); }
        deco.forEach(d => { const k = Math.sin(t * 1.5 + d.p) > 0.35 ? 2 : Math.sin(t * 1.5 + d.p) < -0.35 ? 0 : 1; ctx.drawImage(d.f[k], d.x, gy(d.x + 7) - 16); });
        const nar = w < 330, bx = Math.round(nar ? w * 0.2 : w * 0.31), gx = Math.round(nar ? w * 0.8 : w * 0.69); sc.gx = gx; sc.gy = gy(gx);
        const b = S.boy.right.idle[Math.floor(t * 4) % 4], g = (Math.floor(t / 3) % 2 ? S.girl.left.wave[Math.floor(t * 4) % 2] : S.girl.left.idle[Math.floor(t * 4 + 1) % 4]); [[b, bx], [g, gx]].forEach(([im, x]) => { ctx.fillStyle = 'rgba(40,20,60,.25)'; ctx.fillRect(x - 10, gy(x), 20, 3); ctx.drawImage(im, x - S.boy.ox, gy(x) - S.boy.oy + 2); });
        parts.draw(ctx, 0, 0);
        let y = Math.round(nar ? h * 0.1 : Math.max(2, (h - 235) * 0.28)); logo.forEach((l, i) => { const bob = Math.round(Math.sin(t * 1.6 + i) * 2); ctx.drawImage(l, Math.round(w / 2 - l.width / 2), y + bob); y += l.height - 15; });
        y += 4; const rw = sub.width + 44, rx = Math.round(w / 2 - rw / 2), ry = y + 2; ctx.fillStyle = '#7a2a5c'; ctx.fillRect(rx - 10, ry + 8, 18, 17); ctx.fillRect(rx + rw - 8, ry + 8, 18, 17); ctx.fillStyle = '#c9527a'; ctx.fillRect(rx - 9, ry + 9, 16, 15); ctx.fillRect(rx + rw - 7, ry + 9, 16, 15); ctx.fillStyle = '#7a2a5c'; ctx.fillRect(rx, ry + 3, rw, 19); ctx.fillStyle = '#ff8fb0'; ctx.fillRect(rx + 1, ry + 4, rw - 2, 17); ctx.fillStyle = '#ffb8cd'; ctx.fillRect(rx + 1, ry + 4, rw - 2, 3); ctx.drawImage(sub, Math.round(w / 2 - sub.width / 2), ry + 3); [rx + 7, rx + rw - 15].forEach(x => ctx.drawImage(S.items.miniHeart[3], x, ry + 9));
        for (let i = 0; i < 5; i++) { const k = (t * 0.6 + i * 0.37) % 1, X = Math.round(w / 2 + Math.sin(i * 2.4) * Math.min(150, w * 0.4)), Y = Math.round(h * 0.08 + ((i * 37) % 52)); if (k < 0.3) { ctx.fillStyle = '#fff'; const z = k < 0.15 ? 2 : 1; ctx.fillRect(X - z, Y, z * 2 + 1, 1); ctx.fillRect(X, Y - z, 1, z * 2 + 1); } }
        bg.front(ctx, w, h, cam, 330 - h * 0.62, dt);
      },
    };
    return sc;
  }
  async function title() {
    const g = newGen(); Game.world = null; setScene(titleScene()); A.bgm('title'); A.duck(1); await UI.fade(false); alive(g);
    const v = await UI.titleMenu(); alive(g); await UI.fade(true); alive(g); $('title').hidden = true;
    if (v === 'new') { SV.newRun(); return prologue(); }
    const r = SV.run || SV.newRun();
    if (r.phase === 'stage') return stage(r.stage); if (r.phase === 'reward') return stage(3, 'reward'); if (r.phase === 'ending') return ending(); return prologue();
  }

  /* ================================================ 프롤로그 */
  async function prologue() {
    const g = newGen(); const bg = new JQ.Backdrop('night'); let t = 0;
    const letter = (() => { const p = new JQ.Pix(40, 30); p.rect(3, 5, 34, 22, '#fff6e6'); for (let i = 0; i < 17; i++) { p.set(3 + i, 5 + Math.round(i * 0.7), '#e0b59c'); p.set(36 - i, 5 + Math.round(i * 0.7), '#e0b59c'); } p.rect(3, 25, 34, 2, '#f0d4b8'); p.autoOutline(); p.ell(19.5, 17, 5, 5, '#e0456c'); p.map(['.#.#.', '#####', '.###.', '..#..'], { '#': '#ffc0cf' }, 17, 15); return p.toCanvas(); })(), glow = G.glow(70, '#ffe9b8', 1.6);
    setScene({ update(dt) { t += dt; }, draw(dt) { const w = Game.vw, h = Game.vh; bg.draw(ctx, w, h, t * 14, 0, dt); bg.front(ctx, w, h, t * 14, 0, dt); const k = U.clamp((t - 0.6) / 1.6, 0, 1), y = Math.round(U.lerp(-60, h * 0.32, U.easeOut(k)) + Math.sin(t * 2) * 4), x = Math.round(w / 2 + Math.sin(t * 1.4) * 22 * (1 - k)); ctx.globalAlpha = 0.6 + Math.sin(t * 3) * 0.15; ctx.drawImage(glow, x - 70, y - 70); ctx.globalAlpha = 1; ctx.drawImage(letter, x - 60 + 20, y - 45 + 15, 80, 60); } });
    A.bgm('hill'); await UI.fade(false); alive(g); await wait(1.4); alive(g);
    await UI.dialog(C.story.prologue); alive(g); await UI.questCard(); alive(g);
    UI.fx.hearts(26, 'burst'); await UI.fade(true); alive(g); return stage(1);
  }

  /* ================================================ 스테이지 */
  const quizTotal = () => C.quizzes.length;
  function questInfo() { const r = SV.run, st = C.story.stages[r.stage]; if (r.stage === 1) { const n = r.hearts.length, d = n >= 5; return { title: st.quest, label: d ? '포탈로 이동' : st.item, val: n + ' / 5', done: d }; } if (r.stage === 2) { const n = r.quizzes.length, d = n >= quizTotal(); return { title: st.quest, label: d ? '포탈로 이동' : st.item, val: n + ' / ' + quizTotal(), done: d }; } return { title: st.quest, label: '언덕 끝까지 걷기', val: '', done: false }; }
  function gainExp(n, x, y) { const ups = SV.addExp(n), w = Game.world; if (w) w.text('+' + n + ' EXP', x, y, '#ffe27a'); if (ups) levelUp(); UI.hud(questInfo()); }
  function levelUp() { const w = Game.world, p = w.player; later(0.35, () => { A.sfx('levelup'); UI.levelUp(SV.run.level); SV.run.hp = 100; for (let i = 0; i < 3; i++) w.parts.add({ x: p.x, y: p.y, kind: 'pillar', life: 0.9 + i * 0.2, size: 44 - i * 10 }); for (let i = 0; i < 30; i++) w.parts.add({ x: p.x + U.rand(-22, 22), y: p.y - U.rand(0, 10), vy: U.rand(-150, -50), life: U.rand(0.6, 1.2), kind: 'star', color: U.pick(['#fff6c8', '#ffd75e', '#fff']) }); w.parts.add({ x: p.x, y: p.y - 20, kind: 'ring', life: 0.6, color: '#ffd75e', size: 60 }); }); }
  const npcState = n => { const r = SV.run; if (r.quizzes.includes(n.quiz.id)) return 'done'; if (n.i === quizTotal() - 1 && r.quizzes.length < quizTotal() - 1) return 'locked'; return 'ready'; };

  async function stage(id, special) {
    const g = newGen(), r = SV.run; r.phase = special === 'reward' ? 'reward' : 'stage'; if (r.stage !== id) { r.stage = id; r.x = null; } r.hp = Math.max(r.hp, 60); SV.commit();
    const api = {
      later, npcState, toast: t => UI.toast(t),
      heart(h) { r.hearts.push(h.i); A.sfx('heart'); UI.toast('하트 획득! (' + r.hearts.length + '/5)', S.items.heart[0]); gainExp(25, h.x, h.y - 14); save(); if (r.hearts.length >= 5) openPortal(); },
      candy(h) { r.candies.push(id + ':' + h.i); A.sfx('candy'); r.hp = Math.min(100, r.hp + 3); gainExp(4, h.x, h.y - 10); },
      kill(m) { A.sfx('slime'); gainExp(m.k.exp, m.x, m.y - m.k.h - 22); if (!r.firstKill) { r.firstKill = true; UI.toast('몬스터 처치! 경험치 +' + m.k.exp, S.items.candyIcon); } },
      damage() { r.hp = Math.max(1, r.hp - 8); w.text('아얏!', w.player.x, w.player.y - 54, '#ff9aa8'); UI.hud(questInfo()); },
    };
    const w = Game.world = new JQ.World(id, api, { hearts: r.hearts, candies: r.candies, x: r.x, portal: r.portal[id] });
    w.player.title = SV.reward.title || ''; w.prebuild(); let stimer = 0, busy = false;
    const save = () => { if (w.player.safeX) r.x = Math.round(w.player.safeX); SV.commit(); };
    Game.saveNow = () => { if (Game.world === w && r.phase === 'stage') save(); };
    const lock = v => { w.locked = v; if (v) { w.player.vx = 0; } I.reset(); };

    async function openPortal() {
      if (w.portalOn) return; r.portal[id] = true; save(); busy = true; await wait(0.9); alive(g); lock(true); w.cam.focusX = w.def.portal; w.cam.focusY = w.groundAt(w.def.portal); UI.cine(true); await wait(0.9); alive(g); w.portalOn = true; A.sfx('portal'); w.parts.sparkle(w.def.portal, w.groundAt(w.def.portal) - 40, ['#d9b8ff', '#fff', '#ffb8e0']); w.cam.shake = 3; await wait(1.5); alive(g); w.cam.focusX = w.cam.focusY = null; UI.cine(false); UI.toast(C.story.portalOpen); await wait(0.5); alive(g); lock(false); busy = false; UI.hud(questInfo());
    }
    async function talkNpc(n) {
      busy = true; lock(true); const p = w.player, q = n.quiz, face = n.sp.face, who = q.npcName, st = npcState(n); if (Math.abs(p.x - n.x) > 2) p.face = n.x > p.x ? 1 : -1; n.hop = 0.35; A.sfx('bang'); w.cam.talk = 1; w.cam.focusX = n.x + (Game.vw > Game.vh ? Game.vw * 0.1 : 0);
      { const sd = p.x <= n.x ? -1 : 1, tx = n.x + sd * 32; if (!p.plat && Math.abs(w.groundAt(tx) - n.y) < 9 && Math.abs(p.x - tx) > 3) { p.goal = tx; p.goalV = 80; await wait(Math.abs(p.x - tx) / 80 + 0.08); alive(g); p.goal = null; } p.face = -sd; }
      const say = (...t) => UI.dialog(t.map(x => ({ who, text: x, face })));
      if (st === 'done') await say(q.done); else if (st === 'locked') await say((q.locked || '아직 열리지 않았어!').replace('{n}', quizTotal() - 1 - r.quizzes.length));
      else {
        await say(...q.hello); alive(g); let wrong = 0, ok = false;
        for (;;) {
          const i = await UI.ask({ who, text: q.question, face }, q.choices); alive(g);
          if (q.answer === 'all' || i === q.answer - 1) { ok = true; break; }
          A.sfx('wrong'); w.parts.add({ x: n.x, y: n.y - 50, kind: 'ring', life: 0.3, color: '#b79af0', size: 14 }); p.emote = null; const ws = q.wrong.length ? q.wrong : ['땡! 다시 한번 생각해 봐!']; await say(ws[wrong++ % ws.length]); alive(g);
          const again = await UI.ask({ who, text: '다시 도전해 볼래?', face }, ['다시 도전!', '조금 있다가']); alive(g); if (again === 1) break;
        }
        if (ok) { A.sfx('correct'); n.hop = 1.2; p.emote = 'happy'; p.setAnim('happy'); w.parts.hearts(n.x, n.y - 40, 12); UI.closeDialog(); await say(q.correct); alive(g); await flyShard(n); alive(g); r.quizzes.push(q.id); A.sfx('shard'); w.parts.sparkle(p.x, p.y - 30); UI.toast('추억의 조각 획득! (' + r.quizzes.length + '/' + quizTotal() + ')', S.items.shard); gainExp(40, p.x, p.y - 60); save(); await wait(0.8); p.emote = null; }
      }
      alive(g); UI.closeDialog(); w.cam.talk = 0; w.cam.focusX = null; lock(false); busy = false; if (r.quizzes.length >= quizTotal() && !w.portalOn) openPortal();
    }
    function flyShard(n) { return new Promise(res => { w.fly = { x0: n.x, y0: n.y - 46, t: 0, res }; }); }
    async function enterPortal() {
      busy = true; lock(true); const p = w.player; A.sfx('portal'); p.goal = w.def.portal; await wait(0.5); alive(g); p.hidden = true; w.parts.sparkle(p.x, p.y - 24, ['#d9b8ff', '#fff', '#ffb8e0']); w.parts.hearts(p.x, p.y - 24, 10); await wait(0.45); alive(g); await irisTo(1, 0, 0.8); alive(g); return stage(id + 1);
    }
    async function meeting() {
      busy = true; lock(true); const p = w.player, girl = w.girl; UI.cine(true); A.duck(0.6); p.face = 1; girl.face = -1; girl.setAnim('happy'); w.cam.focusX = (p.x + girl.x) / 2; w.cam.talk = 1; p.setAnim('idle'); await wait(0.5); alive(g);
      const [a, ...rest] = C.story.meeting; await UI.dialog([a]); alive(g); girl.setAnim('idle'); await UI.dialog(rest); alive(g);
      w.cam.talk = 0; const mid = Math.round((p.x + girl.x) / 2); p.goal = mid - 15; girl.goal = mid + 15; p.goalAnim = girl.goalAnim = 'love'; p.goalV = girl.goalV = 34; w.cam.focusX = mid; const walk = Math.max(Math.abs(p.x - mid + 15), Math.abs(girl.x - mid - 15)) / 34; await wait(walk + 0.25); alive(g);
      p.face = 1; girl.face = -1; p.emote = 'love'; p.setAnim('love'); girl.setAnim('love'); A.sfx('kiss'); w.love = true; w.parts.hearts(mid, p.y - 40, 40); w.parts.burst(mid, p.y - 34, 26, { colors: ['#ff8fae', '#ffd75e', '#fff'], kind: 'star', v0: 40, v1: 130, drag: 1.6, l0: 0.7, l1: 1.4 }); await wait(2.4); alive(g);
      r.phase = 'reward'; SV.commit(); return reward();
    }
    async function reward() {
      UI.cine(false); UI.hudShow(false); document.body.classList.remove('play'); A.bgm(null); const from = r.level; const rr = C.story.reward;
      const probe = JSON.stringify([r.exp, r.level]); SV.addExp(rr.exp); const to = r.level; [r.exp, r.level] = JSON.parse(probe); w.love = true;
      await UI.clearScreen(from, to); alive(g);
      SV.addExp(rr.exp); r.affection = (r.affection || 0) + rr.affection; SV.reward.affection = (SV.reward.affection || 0) + rr.affection; SV.reward.title = rr.title; SV.reward.clears++; SV.reward.coupons++; r.phase = 'ending'; SV.commit(); w.player.title = rr.title; A.bgm('ending'); A.duck(1);
      UI.toast('칭호 획득: ' + rr.title, S.items.medal); UI.toast(rr.coupon.name + ' 획득!', S.items.coupon); await wait(1.2); alive(g); await UI.inventory('coupon'); alive(g); await wait(0.4); await UI.fade(true); alive(g); return ending();
    }
    setScene({
      play: true,
      update(dt) {
        if (!busy && !UI.modalOpen() && !w.locked && (I.atkPressed || (I.actPressed && !w.near))) w.wantAtk = true;
        if (!busy && !UI.modalOpen() && I.actPressed && w.near) { const n = w.near; if (n.type === 'npc') run(() => talkNpc(n.npc)); else if (n.type === 'portal') run(enterPortal); else if (n.type === 'girl') run(meeting); else if (n.type === 'portalOff') { A.sfx('wrong'); UI.toast(id === 1 ? '하트를 5개 모아야 열려요.' : '추억의 조각을 모두 모아야 열려요.'); } }
        w.update(dt, I); w.camera(dt, Game.vw, Game.vh); r.hp = Math.min(100, r.hp + dt * 2.5); stimer += dt; if (stimer > 2.5) { stimer = 0; if (r.phase === 'stage') save(); UI.hud(questInfo()); } UI.actReady(w.near && !w.locked && w.near.type !== 'portalOff');
        if (w.love && Math.random() < dt * 16) w.parts.hearts((w.player.x + w.girl.x) / 2, w.player.y - 40, 1);
        if (w.fly) { const f = w.fly; f.t += dt / 0.9; const p = w.player, k = U.ease(Math.min(1, f.t)); f.x = U.lerp(f.x0, p.x, k); f.y = U.lerp(f.y0, p.y - 30, k) - Math.sin(k * Math.PI) * 46; if (Math.random() < 0.6) w.parts.add({ x: f.x + U.rand(-6, 6), y: f.y + U.rand(-6, 6), life: 0.5, kind: 'star', color: U.pick(['#fff6c8', '#ffb8e0', '#fff']) }); if (f.t >= 1) { w.fly = null; f.res(); } }
      },
      draw(dt) { w.draw(ctx, Game.vw, Game.vh, dt); if (w.fly && w.fly.x) ctx.drawImage(S.items.shard, Math.round(w.fly.x - 11 - w.ccx), Math.round(w.fly.y - 11 - w.ccy)); },
      overlay() { w.overlay(octx, Game.S2, Game.tm); },
    });
    if (special === 'reward') { const m = w.girl.x; w.player.x = m - 30; w.player.y = w.groundAt(w.player.x); w.girl.x = m; w.player.emote = 'love'; w.locked = true; w.girl.setAnim('love'); w.love = true; w.snapCam = true; busy = true; await UI.fade(false); alive(g); return reward(); }
    UI.hud(questInfo()); A.duck(1); A.bgm({ 1: 'forest', 2: 'village', 3: 'hill' }[id]); $('fade').classList.remove('on'); lock(true); w.camera(0, Game.vw, Game.vh); Game.iris = { from: 0, to: 0, t: 0, dur: 1 }; await wait(0.25); alive(g); await irisTo(0, 1, 0.9); alive(g); Game.iris = null;
    const st = C.story.stages[id]; UI.mapName(st.label, st.name); lock(false);
    if (id === 1 && !r.hearts.length) later(2.8, () => { UI.toast(I.touchMode ? '◀ ▶ 로 이동, 분홍 버튼으로 점프!' : '← → 이동, Space 점프!'); }); if (id === 1 && !r.hearts.length) later(6, () => { UI.toast(I.touchMode ? '노란 망치 버튼으로 몬스터를 뿅!' : 'J 키로 뿅망치를 휘둘러요!'); });
    if (id === 2 && !r.quizzes.length) later(2.8, () => UI.toast(I.touchMode ? '친구들 곁에서 말풍선 버튼!' : '친구들 곁에서 E 키로 대화!'));
    if (w.def.hearts.length && r.hearts.length >= 5 && !w.portalOn) openPortal(); if (id === 2 && r.quizzes.length >= quizTotal() && !w.portalOn) openPortal();
  }

  /* ================================================ 엔딩 */
  async function ending() {
    const g = newGen(); Game.world = null; const bg = new JQ.Backdrop('night'), parts = new JQ.Particles(), P = JQ.getProps(); let t = 0; const N = 768, H = new Float32Array(N + 1).map((_, x) => 20 + Math.round(Math.sin(x / N * Math.PI * 4) * 5)); let gr = G.terrain(H, 140, 'night', 0, N); const r0 = U.rng(8), fl = [G.flower('#f5b8ff', 'daisy', '#3f8f94'), G.flower('#b8d8ff', 'bell', '#3f8f94'), G.flower('#ffb8d8', 'tulip', '#3f8f94')], deco = []; for (let x = 0; x < N; x += 8 + r0() * 12) deco.push({ x: x | 0, f: fl[r0() * 3 | 0], p: r0() * 6 }); const pr = [['treeM', 120], ['lamp', 250], ['treeN', 420], ['crystalN', 520], ['treeM', 640], ['bushN', 330]];
    setScene({
      update(dt) { t += dt; parts.update(dt); if (Math.random() < dt * 2) parts.hearts(Game.vw / 2, Game.vh - 100, 1); },
      draw(dt) {
        const w = Game.vw, h = Game.vh, cam = t * 46, base = h - 74; bg.draw(ctx, w, h, cam, 0, dt); const off = cam % N;
        for (let k = -1; k < Math.ceil(w / N) + 1; k++) pr.forEach(([n, x]) => { const im = P[n], X = Math.round(x + k * N - off); if (X > -120 && X < w + 120) ctx.drawImage(im, X - (im.width >> 1), base + H[x] - 20 - im.height + 3); });
        for (let k = 0; k <= Math.ceil(w / N); k++) ctx.drawImage(gr, Math.round(k * N - off), base - 20); for (let k = 0; k <= Math.ceil(w / N); k++) deco.forEach(d => { const X = Math.round(d.x + k * N - off); if (X > -20 && X < w) ctx.drawImage(d.f[(Math.sin(t * 1.5 + d.p) > 0.3 ? 2 : Math.sin(t * 1.5 + d.p) < -0.3 ? 0 : 1)], X, base - 20 + H[d.x] - 16); });
        const gy = x => base - 20 + H[Math.floor(((x + off) % N + N) % N)]; const i = Math.floor(t * 9) % 8; [[S.boy.right.walk[i], w / 2 - 20], [S.girl.right.walk[(i + 3) % 8], w / 2 + 14]].forEach(([im, x]) => { x = Math.round(x); ctx.drawImage(im, x - S.boy.ox, Math.round(gy(x)) - S.boy.oy + 2); }); parts.draw(ctx, 0, 0); bg.front(ctx, w, h, cam, 0, dt);
      },
    });
    A.bgm('ending'); A.duck(1); await UI.fade(false); alive(g); const v = await UI.credits(); alive(g); await UI.fade(true); alive(g); SV.clearRun(); if (v === 'replay') { SV.newRun(); return prologue(); } return title();
  }

  /* ------------------------------------------------ HUD 버튼 */
  UI.hooks.key = async k => {
    if (!Game.scene || !Game.scene.play || UI.modalOpen() || UI.dialogOpen() || !$('clear').hidden) return; const g = Game.gen;
    if (k === 'inv') await UI.inventory(); else { const v = await UI.menu(); if (g !== Game.gen) return; if (v === 'title') { if (Game.saveNow) Game.saveNow(); newGen(); await UI.fade(true); run(title); } else if (v === 'wipe') { newGen(); await UI.fade(true); SV.wipe(); Game.saveNow = null; run(title); } else if (v === 'restart') { newGen(); await UI.fade(true); SV.newRun(); run(prologue); } }
  };

  /* ------------------------------------------------ 메인 루프 */
  const STEP = 1 / 60; let acc = 0, last = 0;
  function tick(dt) {
    Game.time += dt; const paused = UI.modalOpen();
    if (!paused) { for (let i = 0; i < Game.timers.length; i++) { const x = Game.timers[i]; x.t -= dt; if (x.t <= 0) { Game.timers.splice(i--, 1); if (x.gen === Game.gen) x.f(); } } if (Game.scene && Game.scene.update) Game.scene.update(dt); }
    if (Game.iris && Game.iris.r) { const s = Game.iris; s.t += dt; if (s.t >= s.dur) { const f = s.r; s.r = null; s.t = s.dur; f(); } }
    UI.update(dt); I.endFrame();
  }
  function render(dt) {
    if (!Game.scene) return; ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1; Game.scene.draw(UI.modalOpen() && Game.scene.play ? dt * 0.4 : dt);
    if (Game.iris) { const s = Game.iris, k = U.lerp(s.from, s.to, U.ease(Math.min(1, s.t / s.dur))), w = Game.vw, h = Game.vh, wd = Game.world; const px = wd ? wd.player.x - (wd.ccx || 0) : w / 2, py = wd ? wd.player.y - 20 - (wd.ccy || 0) : h / 2, R = k * Math.hypot(w, h); ctx.fillStyle = '#160c26'; for (let y = 0; y < h; y += 3) { const d = y - py, q = R * R - d * d; if (q <= 0) ctx.fillRect(0, y, w, 3); else { const x = Math.round(Math.sqrt(q) / 3) * 3; ctx.fillRect(0, y, px - x, 3); ctx.fillRect(px + x, y, w, 3); } } }
    octx.setTransform(1, 0, 0, 1, 0, 0); octx.clearRect(0, 0, ov.width, ov.height); octx.imageSmoothingEnabled = false; if (Game.scene.overlay && !(Game.iris && Math.max(Game.iris.from, Game.iris.to) >= 0)) Game.scene.overlay();
  }
  function loop(now) { requestAnimationFrame(loop); const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now; acc += dt; let n = 0; while (acc >= STEP && n++ < 6) { tick(STEP); acc -= STEP; } if (n >= 6) acc = 0; render(dt); }
  Game.step = sec => { for (let t = 0; t < sec; t += STEP) tick(STEP); render(STEP); }; // 테스트용
  Game.tick = tick; Game.render = render; Game.go = { title, stage, prologue, ending };
  window.addEventListener('pagehide', () => { if (Game.saveNow) Game.saveNow(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && Game.saveNow) Game.saveNow(); });

  async function boot() {
    try { await Promise.race([Promise.all([document.fonts.load('bold 16px JinPixel', '진이 abc'), document.fonts.load('16px JinPixel', '진이 abc')]), new Promise(r => setTimeout(r, 6000))]); } catch (e) { /* 글꼴 없이도 진행 */ }
    S.init(); UI.init(); if (window.matchMedia && matchMedia('(hover: none) and (pointer: coarse)').matches) I.setTouch(true); resize(); $('fade').classList.add('on'); requestAnimationFrame(loop); run(title); setTimeout(() => { $('boot').classList.add('off'); setTimeout(() => $('boot').remove(), 600); }, 60);
  }
  boot();
})(window.JQ);
