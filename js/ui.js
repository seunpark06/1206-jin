/* DOM UI: HUD, 대화창, 인벤토리, 모달, 보상, 크레딧 */
(function (JQ) {
  'use strict';
  const U = JQ.U, G = JQ.scenery, S = JQ.sprites, A = JQ.audio, SV = JQ.save;
  const $ = id => document.getElementById(id);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  const UI = JQ.ui = { u: 1, hooks: {} };
  const copy = (src, w, h) => { const c = el('canvas'); c.width = w || src.width; c.height = h || src.height; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(src, Math.round((c.width - src.width) / 2), Math.round((c.height - src.height) / 2)); return c; };

  /* ------------------------------------------------ 픽셀 창틀 만들기 */
  function frame(n, cols) { // n: 조각 크기(px). cols: 바깥→안 색, 마지막은 채움
    const s = n * 3, p = new JQ.Pix(s, s), fill = cols[cols.length - 1];
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const dx = Math.min(x, s - 1 - x), dy = Math.min(y, s - 1 - y); let d = Math.min(dx, dy);
      const cut = cols.cut === undefined ? 2 : cols.cut;
      if (dx + dy < cut) continue; if (dx + dy < cut + 1 + (cut > 2 ? 1 : 0)) d = 0; else if (cut > 1 && dx + dy < cut + 2 && d < 2) d = Math.min(d, 1) && 1 || (dx + dy === cut + 1 ? 0 : d);
      let c = cols[Math.min(d, cols.length - 1)]; if (typeof c === 'object') c = y < s / 2 ? c[0] : c[1];
      p.set(x, y, c || fill);
    }
    const src = p.toCanvas(), k = 4, o = U.canvas(s * k, s * k); o.ctx.drawImage(src, 0, 0, s * k, s * k);
    return 'url(' + o.toDataURL() + ')';
  }
  function initFrames() {
    const set = (k, v) => document.documentElement.style.setProperty(k, v);
    const win = ['#5a2f5c', ['#ffd0a8', '#e8a88c'], ['#fff0d8', '#fbdcbc'], ['#fffaf0', '#fff0dc'], '#fff6e6']; set('--f-win', frame(8, win));
    set('--f-sel', frame(8, ['#b03a66', ['#ff9db8', '#ee7a9c'], ['#ffe0e8', '#ffd0dc'], '#fff0f2', '#ffeef0']));
    set('--f-btn', frame(6, ['#6e2348', ['#ffb8cb', '#c2446e'], ['#f7829f', '#d9557e'], '#ee6a8e']));
    set('--f-btn2', frame(6, ['#6a4a5c', ['#fffdf4', '#d9b490'], ['#fff3dc', '#efcfa8'], '#ffe9c8']));
    set('--f-btn3', frame(6, ['#7a4420', ['#fff6c0', '#d98a2e'], ['#ffe27a', '#f0a93c'], '#ffcf52']));
    set('--f-dark', frame(6, ['#170c28', ['#8f78b8', '#5a4684'], ['#43306a', '#362658'], '#35255ae6']));
    set('--f-slot', frame(4, ['#a8786e', ['#e0b59c', '#fff4e2'], '#f7dcc0']));
    set('--f-slotsel', frame(4, ['#e0567c', ['#ffb0c4', '#ffd6de'], '#ffe6d8']));
    set('--f-slot2', frame(6, ['#a8786e', ['#ffe9cc', '#e8bfa0'], ['#f5cfae', '#fff4e2'], '#cfe8f5']));
    set('--f-key', frame(4, ['#7a5a7c', ['#ffffff', '#c9a8c0'], '#fff8fb']));
    set('--f-det', frame(6, ['#d9a88c', ['#fff0d8', '#fff8ea'], '#fffaf0']));
    const pad = (draw, round) => { const p = new JQ.Pix(30, 30); p.ell(14.5, 15.5, 13.5, 13.5, '#2a1a3ee0'); p.ell(14.5, 13.5, 13, 13, '#8f78b8'); p.ell(14.5, 14, 11.6, 11.6, round || '#f3e8ff', (x, y, uu, v) => v > 0.55 ? U.mix(round || '#f3e8ff', '#6a4a8c', 0.28) : round || '#f3e8ff'); draw(p); const s = p.toCanvas(), o = U.canvas(180, 180); o.ctx.drawImage(s, 0, 0, 180, 180); return 'url(' + o.toDataURL() + ')'; };
    set('--p-left', pad(p => p.poly([[8, 14], [17, 6], [17, 22]], '#6a3f86')));
    set('--p-right', pad(p => p.poly([[22, 14], [13, 6], [13, 22]], '#6a3f86')));
    set('--p-jump', pad(p => { p.poly([[14.5, 5], [22, 13], [7, 13]], '#ffffff'); p.rect(12, 13, 6, 8, '#ffffff'); }, '#ff8fae'));
    set('--p-atk', pad(p => { p.line(9, 22, 17, 12, '#8a5a3a', 3); p.ell(19, 9, 7, 4.5, '#ff6f93'); p.rect(13, 6, 2, 7, '#e0406a'); p.rect(24, 6, 2, 7, '#e0406a'); p.map(['.#.#.', '#####', '.###.', '..#..'], { '#': '#ffffff' }, 17, 7); }, '#ffcf52'));
    set('--p-act', pad(p => { p.rect(6, 8, 17, 10, '#fffaf0'); p.rect(7, 7, 15, 12, '#fffaf0'); p.rect(10, 19, 4, 3, '#fffaf0'); p.rect(10, 12, 2, 2, '#8a5a1e'); p.rect(14, 12, 2, 2, '#8a5a1e'); p.rect(18, 12, 2, 2, '#8a5a1e'); }, '#ffcf52'));
  }
  /* 아이콘 */
  const ICON = {
    bag: ['......######......', '.....#o....o#.....', '.....#......#.....', '...############...', '..#oooooooooooo#..', '..#oooooooooooo#..', '.#oooooooooooooo#.', '.#yyyyyyyyyyyyyy#.', '.#oooooo##oooooo#.', '.#ooooo#yy#ooooo#.', '.#oooooo##oooooo#.', '.#oooooooooooooo#.', '.#dddddddddddddd#.', '..##############..'],
    on: ['........##........', '.......#w#...#....', '......#ww#....#...', '..#####ww#.#...#..', '.#wwwwwww#..#..#..', '.#wwwwwww#..#..#..', '.#wwwwwww#..#..#..', '.#wwwwwww#..#..#..', '..#####ww#.#...#..', '......#ww#....#...', '.......#w#...#....', '........##........'],
    off: ['........##........', '.......#w#........', '......#ww#........', '..#####ww#.r...r..', '.#wwwwwww#..r.r...', '.#wwwwwww#...r....', '.#wwwwwww#..r.r...', '.#wwwwwww#.r...r..', '..#####ww#........', '......#ww#........', '.......#w#........', '........##........'],
    menu: ['..................', '.wwwwwwwwwwwwwwww.', '.wwwwwwwwwwwwwwww.', '.ssssssssssssssss.', '..................', '.wwwwwwwwwwwwwwww.', '.wwwwwwwwwwwwwwww.', '.ssssssssssssssss.', '..................', '.wwwwwwwwwwwwwwww.', '.wwwwwwwwwwwwwwww.', '.ssssssssssssssss.'],
  };
  const ipal = { '#': '#2a1a3e', o: '#f2a15c', y: '#ffe08a', d: '#c9763d', w: '#fff6e6', r: '#ff6f86', s: '#b8a0c8' };
  const icon = k => copy(U.pixFrom(ICON[k], ipal).toCanvas(), 22, 22);

  /* ------------------------------------------------ 로고 */
  UI.logo = function (text, scale, o) {
    o = o || {}; const src = G.text(text, '#fff', { bold: o.bold }); const k = scale, pad = 6, w = src.w * k + pad * 2, h = src.h * k + pad * 2;
    const m = new Uint8Array(w * h), at = (a, x, y) => x >= 0 && y >= 0 && x < w && y < h ? a[y * w + x] : 0;
    for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) if (src.get(x, y)) for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) m[(pad + y * k + j) * w + pad + x * k + i] = 1;
    // 대각선 계단 메우기(부드럽게)
    if (k > 1) for (let y = 0; y < src.h - 1; y++) for (let x = 0; x < src.w - 1; x++) { const a = src.get(x, y), b = src.get(x + 1, y), c = src.get(x, y + 1), d = src.get(x + 1, y + 1); const X = pad + (x + 1) * k, Y = pad + (y + 1) * k; if (a && d && !b && !c) { for (let i = 0; i < k - 1; i++) { m[(Y - 1) * w + X + i - 0] = i < k / 2 ? 1 : m[(Y - 1) * w + X + i]; m[Y * w + X - 1 - i] = i < k / 2 ? 1 : m[Y * w + X - 1 - i]; } } if (b && c && !a && !d) { for (let i = 0; i < k / 2; i++) { m[(Y - 1) * w + X - 1 - i] = 1; m[Y * w + X + i] = 1; } } }
    const dil = (a, r) => { const b = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let j = -r; j <= r && !v; j++) for (let i = -r; i <= r; i++) if (Math.abs(i) + Math.abs(j) <= r + (r > 1 ? 1 : 0) && at(a, x + i, y + j)) { v = 1; break; } b[y * w + x] = v; } return b; };
    const body = k > 1 && o.fat !== false ? dil(m, 1) : m, o1 = dil(body, 1), o2 = dil(o1, k > 1 ? 2 : 1);
    const c = U.canvas(w, h + 3), im = c.ctx.createImageData(w, h + 3), P = o.cols || ['#fffbe0', '#ffe98a', '#ffc94a', '#ff9a4f', '#f0687a'], ink = o.ink || '#7a2a5c', rim = o.rim || '#ffffff';
    const put = (x, y, col, al) => { const i = (y * w + x) * 4, v = U.hex(col); im.data[i] = v[0]; im.data[i + 1] = v[1]; im.data[i + 2] = v[2]; im.data[i + 3] = al || 255; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (o2[y * w + x] && y + 3 < h + 3) put(x, y + 3, o.shadow || '#4a1f5c', 200);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (body[y * w + x]) { const t = (y - pad) / (src.h * k * 0.95); let i = Math.floor(U.clamp(t, 0, 0.999) * P.length + (U.bayer(x, y) - .5) * 0.7); let col = P[U.clamp(i, 0, P.length - 1)]; if (k > 1 && !at(body, x, y - 1)) col = '#ffffff'; else if (k > 1 && !at(body, x, y + 1)) col = U.mix(col, '#b0305c', 0.4); put(x, y, col); }
      else if (o1[y * w + x]) put(x, y, ink); else if (o2[y * w + x]) put(x, y, rim);
    }
    c.ctx.putImageData(im, 0, 0); return c;
  };

  /* ------------------------------------------------ FX (하트 비·빛줄기) */
  const FX = UI.fx = {
    a: [], rays: 0, t: 0,
    size(w, h, s) { const c = $('fx'); c.width = w; c.height = h; c.style.width = w * s + 'px'; c.style.height = h * s + 'px'; },
    hearts(n, mode) { const c = $('fx'); for (let i = 0; i < n; i++) { const big = Math.random() < 0.28; this.a.push({ x: mode === 'burst' ? c.width / 2 : Math.random() * c.width, y: mode === 'burst' ? c.height * 0.55 : c.height + 20 + Math.random() * c.height * 0.7, vx: mode === 'burst' ? U.rand(-120, 120) : U.rand(-12, 12), vy: mode === 'burst' ? U.rand(-190, -30) : U.rand(-110, -50), g: mode === 'burst' ? 90 : 0, t: 0, life: mode === 'burst' ? U.rand(1.2, 2.2) : 4.5, img: big ? S.items.heart[0] : U.pick(S.items.miniHeart), sw: U.rand(0, 6) }); } },
    confetti(n) { const c = $('fx'); for (let i = 0; i < n; i++) this.a.push({ x: Math.random() * c.width, y: -10 - Math.random() * c.height, vx: U.rand(-14, 14), vy: U.rand(40, 85), g: 0, t: 0, life: 6, col: U.pick(['#ff8fae', '#ffd75e', '#8fd0ff', '#b79af0', '#a8f0a0', '#fff']), sw: U.rand(0, 6) }); },
    kiss: 0,
    draw(dt) {
      const c = $('fx'), x = c.getContext('2d'); if (!this.a.length && !this.kiss && !this.dirty) return; x.clearRect(0, 0, c.width, c.height); this.dirty = this.a.length > 0 || this.kiss > 0; x.imageSmoothingEnabled = false;
      for (let i = this.a.length - 1; i >= 0; i--) { const p = this.a[i]; p.t += dt; if (p.t > p.life || p.y < -30 || p.y > c.height + 400) { this.a.splice(i, 1); continue; } p.vy += p.g * dt; p.x += (p.vx + Math.sin(p.t * 3 + p.sw) * 14) * dt; p.y += p.vy * dt; if (p.col) { x.fillStyle = p.col; const f = Math.floor(p.t * 8 + p.sw) % 3; x.fillRect(Math.round(p.x), Math.round(p.y), f === 0 ? 4 : f === 1 ? 2 : 3, f === 0 ? 2 : 3); } else { if (p.t > p.life - 0.4 && Math.floor(p.t * 18) & 1) continue; x.drawImage(p.img, Math.round(p.x - p.img.width / 2), Math.round(p.y - p.img.height / 2)); } }
      if (this.kiss > 0) { this.kiss -= dt; const k = 1 - this.kiss / 2.2, im = S.items.coupon, s = k < 0.15 ? 1 + k / 0.15 * 4 : k < 0.22 ? 5 - (k - 0.15) * 8 : 4.5 + Math.sin(k * 26) * 0.2; x.globalAlpha = k > 0.85 ? (1 - k) / 0.15 : 1; const w = Math.round(im.width * s); x.drawImage(im, Math.round(c.width / 2 - w / 2), Math.round(c.height * 0.44 - w / 2), w, w); x.globalAlpha = 1; }
    },
  };

  /* ------------------------------------------------ HUD */
  UI.hudShow = v => { $('hud').hidden = !v; };
  let lastQ = '';
  UI.hud = function (q) {
    const r = SV.run; if (!r) return;
    $('hudLv').textContent = 'Lv.' + r.level; $('hudName').textContent = JQ_CONFIG.characters.boyfriend.name;
    $('hudHp').style.width = U.clamp(r.hp, 0, 100) + '%'; $('hudExp').style.width = U.clamp(r.exp / SV.need(r.level) * 100, 0, 100) + '%';
    if (q) { const key = q.title + q.label + q.val; $('quest').querySelector('.qt').textContent = '◆ ' + q.title; const s = $('quest').querySelector('.qp'); s.firstChild.textContent = q.label; s.lastChild.textContent = q.val; $('quest').classList.toggle('done', !!q.done); if (lastQ && lastQ !== key) { $('quest').classList.remove('pop'); void $('quest').offsetWidth; $('quest').classList.add('pop'); } lastQ = key; }
  };
  UI.mapName = function (label, name) { const m = $('mapname'); m.hidden = false; m.className = 'in'; m.querySelector('small').textContent = label; m.querySelector('div').textContent = name; clearTimeout(m._t); m._t = setTimeout(() => { m.className = 'out'; m._t = setTimeout(() => { m.hidden = true; }, 700); }, 2400); };
  UI.toast = function (text, img) { const t = el('div', 'toast'); if (img) t.append(copy(img)); t.append(el('span', '', text)); $('toasts').append(t); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 450); }, 2600); };
  UI.levelUp = function (lv) { const b = $('lvup'); b.replaceChildren(); const c = UI.logo('LEVEL UP!', 2); c.style.width = c.width * UI.u * 1 + 'px'; c.style.height = c.height * UI.u + 'px'; b.append(c); b.hidden = false; clearTimeout(b._t); b._t = setTimeout(() => { b.hidden = true; }, 1900); UI.toast('레벨 ' + lv + ' 달성!', S.items.candyIcon); };
  UI.soundIcon = function () { const on = SV.settings.bgm || SV.settings.sfx; $('btnSnd').replaceChildren(icon(on ? 'on' : 'off')); };
  UI.toggleAll = function () { const on = !(SV.settings.bgm || SV.settings.sfx); SV.settings.bgm = SV.settings.sfx = on; SV.saveSettings(); A.apply(); UI.soundIcon(); A.sfx('select'); return on; };
  UI.actReady = v => { const b = document.querySelector('[data-pad=act]'); if (b) { b.classList.toggle('ready', !!v); b.classList.toggle('talk', !!v); b.setAttribute('aria-label', v ? '대화' : '공격'); } };

  /* ------------------------------------------------ 대화창 */
  const D = { open: false, full: '', n: 0, t: 0, done: null, ready: false, age: 0, choice: null, mute: false };
  UI.dialogOpen = () => D.open;
  const FACES = { 여자친구: () => S.girl.face, 시스템: () => null };
  function setLine(l) {
    const isSys = l.who === '시스템'; D.open = true; D.full = l.text; D.n = 0; D.t = 0; D.ready = false; D.age = 0; document.body.classList.add('talk');
    const face = l.face || (FACES[l.who] ? FACES[l.who]() : null); $('dialog').hidden = false; $('dlgName').textContent = l.who; $('dlgName').classList.toggle('sys', isSys); $('dlgFace').hidden = !face;
    if (face) { const c = $('dlgFace').firstElementChild, x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, 34, 34); x.drawImage(face, 0, 0); }
    $('dlgText').textContent = ''; $('dlgNext').classList.remove('on');
  }
  function finishType() { D.n = D.full.length; $('dlgText').textContent = D.full; D.ready = true; if (!D.choice) $('dlgNext').classList.add('on'); else showChoices(); }
  UI.dialog = async function (lines) { $('dlgChoices').replaceChildren(); D.choice = null; for (const l of lines) await new Promise(r => { D.done = r; setLine(l); }); UI.closeDialog(); };
  UI.closeDialog = () => { document.body.classList.remove('talk'); D.open = false; D.done = null; D.choice = null; $('dialog').hidden = true; $('dlgChoices').replaceChildren(); };
  UI.ask = (line, choices, o) => new Promise(r => { $('dlgChoices').replaceChildren(); D.choice = { choices, sel: 0, r, o: o || {}, shown: false }; D.done = null; setLine(line); });
  function showChoices() {
    const c = D.choice; if (!c || c.shown) return; c.shown = true; const box = $('dlgChoices'); box.replaceChildren(); box.className = 'choices' + (c.choices.length >= 4 ? ' grid' : '');
    c.els = c.choices.map((t, i) => { const b = el('button', 'choice', (c.choices.length > 2 ? (i + 1) + '. ' : '') + t); b.style.animationDelay = i * 0.05 + 's'; b.addEventListener('click', e => { e.stopPropagation(); if (D.age > 0.2) choose(i); }); b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') selChoice(i); }); box.append(b); return b; }); selChoice(0, true);
  }
  function selChoice(i, quiet) { const c = D.choice; if (!c || !c.els) return; c.sel = (i + c.choices.length) % c.choices.length; c.els.forEach((b, k) => b.classList.toggle('sel', k === c.sel)); if (!quiet) A.sfx('select'); }
  function choose(i) { const c = D.choice; if (!c || !c.els) return; D.choice = null; A.sfx('confirm'); $('dlgChoices').replaceChildren(); c.r(i); }
  UI.advance = function () { if (!D.open || D.age < 0.12) return; if (!D.ready) { finishType(); return; } if (D.choice) return; const f = D.done; D.done = null; if (f) { A.sfx('select'); f(); } };
  UI.update = function (dt) {
    if (D.open) { D.age += dt; if (!D.ready) { D.t += dt; const n = Math.min(D.full.length, Math.floor(D.t * 26)); if (n > D.n) { D.n = n; $('dlgText').textContent = D.full.slice(0, n); if (D.full[n - 1] !== ' ' && n % 2) A.sfx('type'); if (n >= D.full.length) finishType(); } } }
    FX.draw(dt); if (UI.rollTick) UI.rollTick(dt);
  };

  /* ------------------------------------------------ 모달 */
  const stack = []; UI.modalOpen = () => stack.length > 0;
  function modal(title, cls, build, o) {
    o = o || {};
    return new Promise(res => {
      const veil = el('div', 'veil'), m = el('div', 'win modal ' + (cls || '')); let closed = false;
      const close = v => { if (closed) return; closed = true; veil.remove(); stack.splice(stack.indexOf(inst), 1); A.sfx('close'); JQ.input.reset(); res(v); };
      const inst = { close, btns: () => [...m.querySelectorAll('button:not(:disabled)')].filter(b => !b.classList.contains('x')), esc: o.esc !== false, key: o.key };
      if (title) { const h = el('h2', '', ''); h.append(el('span', '', title)); if (o.esc !== false) { const x = el('button', 'x', '×'); x.setAttribute('aria-label', '닫기'); x.addEventListener('click', () => close(null)); h.append(x); } m.append(h); }
      build(m, close, inst); veil.append(m); $('modals').append(veil); stack.push(inst); JQ.input.reset(); A.sfx('open');
      if (o.focus !== false) { const f = m.querySelector('.btn'); if (f && !JQ.input.touchMode) f.focus({ preventScroll: true }); }
    });
  }
  const acts = (list) => { const d = el('div', 'acts'); list.forEach(([t, f, c]) => { const b = el('button', 'btn ' + (c || ''), t); b.addEventListener('click', f); d.append(b); }); return d; };
  UI.confirm = (title, text, yes, no) => modal(title, '', (m, close) => { const b = el('div', 'body'); text.split('\n').forEach(t => b.append(el('div', '', t))); b.style.maxWidth = 'calc(360 * var(--u))'; m.append(b, acts([[yes || '확인', () => { A.sfx('confirm'); close(true); }], [no || '취소', () => close(false), 'alt']])); });
  UI.help = () => modal('조작 방법', '', (m, close) => {
    const b = el('div', 'body scroll'), cols = el('div', 'kcols'); let k = el('div', 'keys'); const row = (keys, t) => { const a = el('div'); keys.forEach(x => a.append(el('kbd', '', x))); k.append(a, el('div', '', t)); };
    k.append(el('h3', '', 'PC')); row(['←', '→'], '이동 (A, D)'); row(['Space'], '점프'); row(['J'], '뿅망치 공격 (F, Z)'); row(['E'], '대화·상호작용'); row(['I'], '인벤토리'); row(['Esc'], '메뉴');
    cols.append(k); k = el('div', 'keys'); k.append(el('h3', '', '모바일')); row(['◀', '▶'], '이동'); row(['▲'], '점프'); row(['망치'], '공격 (가까이 가면 대화)');
    cols.append(k); b.append(cols, el('div', 'note', '점프는 톡 눌러도 돼요. 몬스터는 뿅망치로 때리거나 밟아요. 부딪혀도 게임오버는 없어요. 살짝 밟아 보세요!')); m.append(b, acts([['확인', () => close()]]));
  });
  UI.menu = () => modal('메뉴', 'col', (m, close) => {
    const snd = (k, n) => { const b = el('button', 'btn alt', ''); const f = () => { b.textContent = n + (SV.settings[k] ? ' ON' : ' OFF'); }; f(); b.addEventListener('click', () => { SV.settings[k] = !SV.settings[k]; SV.saveSettings(); A.apply(); UI.soundIcon(); f(); A.sfx('select'); }); return b; };
    const a = acts([['계속하기', () => close()]]); a.append(snd('bgm', '배경음악'), snd('sfx', '효과음'));
    [['조작 방법', () => UI.help(), 'alt'], ['타이틀로', () => close('title'), 'alt'], ['처음부터 다시', async () => { if (await UI.confirm('처음부터 다시', '지금까지의 진행이 사라져요.\n받은 보상과 칭호는 그대로 남아요.', '다시 시작', '취소')) close('restart'); }, 'alt'], ['모든 기록 초기화', async () => { if (await UI.confirm('모든 기록 초기화', '진행 상태와 보상, 칭호, 쿠폰까지\n전부 지워져요. 되돌릴 수 없어요!', '전부 지우기', '취소')) close('wipe'); }, 'alt']].forEach(([t, f, c]) => { const b = el('button', 'btn ' + c, t); b.addEventListener('click', f); a.append(b); });
    m.append(a);
  });
  UI.questCard = () => modal('', 'qcard', (m, close) => {
    const q = JQ_CONFIG.story.questCard; const h = el('h2', ''); h.append(el('span', '', '새로운 퀘스트!')); m.append(h); const b = el('div', 'body');
    const n = el('div', '', '「' + q.name + '」'); n.style.color = '#c2446e'; const f = el('div', 'kv'); f.append(el('span', '', '의뢰인'), el('b', '', q.from)); const g = el('div', 'goal'); q.goal.forEach(t => g.append(el('div', '', t))); const r = el('div', 'kv'); r.append(el('span', '', '보상'), el('b', '', q.reward)); b.append(n, f, g, r); m.append(b, acts([['퀘스트 수락', () => { A.sfx('accept'); close(true); }]]));
  }, { esc: false });

  /* ------------------------------------------------ 인벤토리 */
  function items() {
    const r = SV.run, w = SV.reward, c = JQ_CONFIG.story.reward.coupon, out = [], total = JQ_CONFIG.quizzes.length;
    if (w.coupons > 0 || w.couponUsed > 0) out.push({ id: 'coupon', name: c.name, img: S.items.coupon, n: w.coupons, leg: 1, flavor: c.flavor, rows: c.rows });
    if (w.title) out.push({ id: 'title', name: '칭호 : ' + w.title, img: S.items.medal, flavor: '머리 위에 자랑스럽게 표시되는 칭호. 세상에 단 한 명만 가질 수 있다.', rows: [['등급', 'UNIQUE'], ['효과', '여자친구 앞에서 매력 +999']] });
    if (r && r.hearts.length) out.push({ id: 'heart', name: '하트 주머니', img: S.items.pouch, n: r.hearts.length, flavor: '설렘의 숲에서 모은 하트가 두근두근 담겨 있다.', rows: [['모은 하트', r.hearts.length + ' / 5']] });
    if (r && r.quizzes.length) out.push({ id: 'album', name: '추억 앨범', img: S.items.album, n: r.quizzes.length, flavor: '추억의 조각을 한 장씩 붙여 만든 앨범.', rows: [['추억의 조각', r.quizzes.length + ' / ' + total]] });
    if (r && r.candies.length) out.push({ id: 'candy', name: '별사탕', img: S.items.candyIcon, n: r.candies.length, flavor: '오독오독 달콤한 별사탕. 먹으면 경험치가 조금 오른다.', rows: [['경험치', '+4']] });
    return out;
  }
  UI.inventory = (focus) => modal('인벤토리', '', (m, close, inst) => {
    const body = el('div', 'body inv scroll'), left = el('div', 'left'), slots = el('div', 'slots'), det = el('div', 'det'); let sel = focus || null;
    const render = () => {
      const list = items(); if (!list.find(i => i.id === sel)) sel = list.length ? list[0].id : null; slots.replaceChildren();
      for (let i = 0; i < 12; i++) { const it = list[i], s = el('button', 'slot' + (it && it.id === sel ? ' sel' : '') + (it && it.leg ? ' leg' : '')); if (it) { s.append(copy(it.img, 32, 32)); if (it.n !== undefined) s.append(el('span', '', String(it.n))); s.setAttribute('aria-label', it.name); s.addEventListener('click', () => { sel = it.id; A.sfx('select'); render(); }); } else s.tabIndex = -1; slots.append(s); }
      det.replaceChildren(); const it = list.find(i => i.id === sel);
      if (!it) { det.append(el('p', '', '아직 비어 있어요. 모험을 떠나 볼까요?')); return; }
      det.append(el('h3', it.leg ? 'leg' : '', it.name), el('p', '', it.flavor)); const dl = el('dl'); it.rows.forEach(([a, b]) => dl.append(el('dt', '', a), el('dd', b === 'LEGENDARY' ? 'leg' : '', b))); det.append(dl);
      if (it.id === 'coupon') { if (SV.reward.coupons > 0) { const b = el('button', 'btn gold', '쿠폰 사용'); b.addEventListener('click', async () => { if (await UI.useCoupon()) render(); }); det.append(b); } else det.append(el('div', 'used', '사용 완료!')); }
    };
    const prof = el('div', 'prof'); const pr = (a, b) => { const d = el('div'); d.append(el('span', '', a), el('em', '', b)); prof.append(d); };
    if (SV.run) pr('레벨', 'Lv.' + SV.run.level); pr('애정도', '♥ ' + (SV.reward.affection || 0));
    left.append(slots, prof); body.append(left, det); m.append(body); render();
    inst.key = e => { if (e.code === 'KeyI') { close(null); return true; } if (['ArrowLeft', 'ArrowRight'].includes(e.code)) { const l = items(), i = l.findIndex(x => x.id === sel); if (l.length) { sel = l[(i + (e.code === 'ArrowRight' ? 1 : -1) + l.length) % l.length].id; A.sfx('select'); render(); } return true; } return false; };
  }, { focus: false });
  UI.useCoupon = async function () {
    const c = JQ_CONFIG.story.reward.coupon;
    const ok = await UI.confirm(c.name, '지금 바로 쿠폰을 사용할까요?\n(여자친구가 옆에 있는지 확인!)', '사용한다 ♥', '아껴 둔다'); if (!ok) return false;
    if (!c.reusable) SV.reward.coupons--; SV.reward.couponUsed++; SV.commit();
    A.sfx('kiss'); FX.kiss = 2.2; FX.hearts(60, 'burst'); FX.hearts(70, 'rain'); setTimeout(() => A.sfx('levelup'), 450);
    await new Promise(r => setTimeout(r, 2300));
    await modal('쿠폰 사용 완료', '', (m, close) => { const b = el('div', 'body'); b.style.textAlign = 'center'; b.append(el('div', '', '♥ 뽀뽀 교환권이 사용되었습니다! ♥'), el('div', 'note', '이 화면을 여자친구에게 보여 주세요.')); m.append(b, acts([['보여 줬다!', () => close()]])); }); return true;
  };

  /* ------------------------------------------------ 퀘스트 클리어 */
  UI.clearScreen = (from, to) => new Promise(res => {
    const R = JQ_CONFIG.story.reward, box = $('clear'); box.replaceChildren(); box.hidden = false;
    const lg = el('div', 'logo'), c = UI.logo('QUEST CLEAR!', 3, { bold: true, fat: false }); const avail = $('view').clientWidth * 0.92, k = Math.max(1, Math.min(UI.u * 1.0, avail / c.width)); c.style.width = c.width * k + 'px'; c.style.height = c.height * k + 'px'; lg.append(c);
    const card = el('div', 'win card'); card.append(el('h3', '', '획득 보상'));
    const rows = [[S.items.candyIcon, '경험치', '+' + R.exp, 'exp'], [S.items.heart[0], '애정도', '+' + R.affection], [S.items.shard, '추억의 조각', '수집 완료'], [S.items.medal, '칭호', R.title], [S.items.coupon, '아이템', R.coupon.name, 'leg']].map(([im, a, b, t]) => { const r = el('div', 'rw' + (t === 'leg' ? ' leg' : '')); r.append(copy(im, 32, 32), el('span', '', a), el('em', '', b)); card.append(r); return r; });
    const lv = el('div', 'rw'); lv.append(copy(S.items.medal, 32, 32), el('span', '', '레벨'), el('em', '', 'Lv.' + from + ' → Lv.' + to + '!')); card.append(lv); rows.push(lv);
    const ac = el('div', 'acts'), b = el('button', 'btn gold', '보상 받기'); ac.append(b); card.append(ac); box.append(lg, card);
    A.sfx('clear'); FX.confetti(120); FX.hearts(30, 'burst');
    rows.forEach((r, i) => setTimeout(() => { r.classList.add('on'); A.sfx(i === 4 ? 'shard' : i === 5 ? 'levelup' : 'confirm'); if (i === 4) FX.hearts(30, 'burst'); }, 1500 + i * 480));
    setTimeout(() => { ac.classList.add('on'); if (!JQ.input.touchMode) b.focus({ preventScroll: true }); }, 1500 + rows.length * 480 + 200);
    b.addEventListener('click', () => { if (!ac.classList.contains('on')) return; A.sfx('accept'); FX.hearts(40, 'burst'); box.hidden = true; res(); }, { once: true });
  });

  /* ------------------------------------------------ 크레딧 */
  UI.credits = () => new Promise(res => {
    const box = $('credits'); box.replaceChildren(); box.hidden = false; const roll = el('div', 'roll'); box.append(roll);
    JQ_CONFIG.story.credits.forEach(c => { if (c.big) { const lg = UI.logo(c.big, 3, { bold: true, fat: false }); const k = Math.max(1, Math.min(UI.u, $('view').clientWidth * 0.9 / lg.width)); lg.style.width = lg.width * k + 'px'; lg.style.height = lg.height * k + 'px'; roll.append(lg); } if (c.role) { const d = el('div', 'cr'); d.append(el('span', '', c.role), el('b', '', c.name)); roll.append(d); } if (c.line) roll.append(el('div', 'line', c.line)); if (c.small) roll.append(el('div', 'small', c.small)); });
    const h = $('view').clientHeight; let y = h, end = null, fast = false; const rh = roll.offsetHeight;
    const target = Math.min(h * 0.5, h - 170 * UI.u) - rh; roll.style.transform = 'translateY(' + y + 'px)';
    const skip = el('button', 'btn alt skip', '빨리 감기'); skip.addEventListener('click', () => { fast = true; skip.remove(); }); box.append(skip);
    UI.rollTick = dt => { y -= dt * 34 * UI.u * (fast ? 9 : 1); if (y <= target) { y = target; if (!end) { end = true; skip.remove(); const a = acts([['다시 플레이', () => done('replay')], ['보상함 보기', () => UI.inventory('coupon'), 'gold'], ['타이틀로', () => done('title'), 'alt']]); box.append(a); FX.hearts(24, 'rain'); } } roll.style.transform = 'translateY(' + Math.round(y) + 'px)'; };
    const done = v => { UI.rollTick = null; box.hidden = true; box.replaceChildren(); res(v); };
    UI.creditsAbort = () => { UI.rollTick = null; box.hidden = true; box.replaceChildren(); };
  });

  /* ------------------------------------------------ 타이틀 메뉴 */
  UI.titleMenu = () => new Promise(res => {
    $('title').hidden = false; const m = $('titleMenu'); m.replaceChildren(); $('titleFoot').textContent = JQ_CONFIG.story.footer;
    const btn = (t, f, c) => { const b = el('button', 'btn ' + (c || ''), t); b.addEventListener('click', f); return b; };
    const run = SV.load(), has = run && run.phase !== 'prologue'; let used = false; const go = v => { if (used) return; used = true; A.sfx('start'); res(v); };
    const start = btn('GAME START', async () => { if (has && !(await UI.confirm('새로운 모험', '저장된 모험이 있어요.\n처음부터 다시 시작할까요?', '새로 시작', '취소'))) return; go('new'); }, has ? 'alt big2' : 'big');
    if (has) { const st = { stage: '이어하기 - ' + JQ_CONFIG.story.stages[run.stage].name, reward: '이어하기 - 보상 받기', ending: '이어하기 - 엔딩' }[run.phase] || '이어하기'; m.append(btn(st, () => go('continue'), 'big')); }
    m.append(start); const row = el('div', 'row'); row.append(btn('조작 방법', () => UI.help(), 'alt'));
    const sb = btn('', () => { UI.toggleAll(); st(); }, 'alt'), st = () => { sb.textContent = (SV.settings.bgm || SV.settings.sfx) ? '사운드 ON' : '사운드 OFF'; }; st(); row.append(sb); m.append(row);
    if (SV.reward.clears > 0) m.append(btn('보상함 열기', () => UI.inventory('coupon'), 'gold'));
    if (!JQ.input.touchMode) m.querySelector('.btn').focus({ preventScroll: true });
  });

  /* ------------------------------------------------ 키보드 */
  JQ.input.onKey = function (e) {
    const ok = ['Enter', 'Space', 'KeyE', 'NumpadEnter'].includes(e.code), up = e.code === 'ArrowUp' || e.code === 'KeyW', down = e.code === 'ArrowDown' || e.code === 'KeyS';
    if (stack.length) {
      const top = stack[stack.length - 1]; if (top.key && top.key(e)) return true;
      if (e.code === 'Escape') { if (top.esc && !e.repeat) top.close(null); return true; }
      const b = top.btns().filter(x => x.classList.contains('btn')); nav(b, e, ok, up || e.code === 'ArrowLeft', down || e.code === 'ArrowRight'); return e.code !== 'Tab';
    }
    if (D.open) {
      if (D.choice && D.choice.els) { if (up || e.code === 'ArrowLeft') selChoice(D.choice.sel - 1); else if (down || e.code === 'ArrowRight') selChoice(D.choice.sel + 1); else if (ok && !e.repeat) { if (D.age > 0.25) choose(D.choice.sel); } else if (/^(Digit|Numpad)[1-9]$/.test(e.code)) { const i = +e.code.slice(-1) - 1; if (i < D.choice.choices.length) choose(i); } return true; }
      if (ok && !e.repeat) UI.advance(); return true;
    }
    for (const id of ['clear', 'credits', 'title']) if (!$(id).hidden) { const b = [...$(id).querySelectorAll('.btn')].filter(x => getComputedStyle(x).visibility !== 'hidden'); nav(b, e, ok, up || e.code === 'ArrowLeft', down || e.code === 'ArrowRight'); return e.code !== 'Tab'; }
    if (UI.hooks.key && !e.repeat) { if (e.code === 'KeyI') { UI.hooks.key('inv'); return true; } if (e.code === 'Escape') { UI.hooks.key('menu'); return true; } }
    return false;
  };
  function nav(b, e, ok, prev, next) { if (!b.length) return; const i = b.indexOf(document.activeElement); if (prev || next) { b[(i + (next ? 1 : -1) + b.length) % b.length].focus({ preventScroll: true }); A.sfx('select'); } else if (ok && !e.repeat) (b[i] || b[0]).click(); }

  /* ------------------------------------------------ 초기화 */
  UI.init = function () {
    initFrames(); $('btnInv').append(icon('bag')); $('btnMenu').append(icon('menu')); UI.soundIcon();
    const x = $('hudFace').getContext('2d'); x.drawImage(S.boy.face, 0, 0);
    $('dialog').addEventListener('click', () => UI.advance());
    $('btnInv').addEventListener('click', () => { $('btnInv').blur(); UI.hooks.key && UI.hooks.key('inv'); }); $('btnMenu').addEventListener('click', () => { $('btnMenu').blur(); UI.hooks.key && UI.hooks.key('menu'); }); $('btnSnd').addEventListener('click', () => { $('btnSnd').blur(); UI.toggleAll(); });
    JQ.input.initPad($('pad'));
  };
  UI.fade = (on) => new Promise(r => { $('fade').classList.toggle('on', on); setTimeout(r, 620); });
  UI.cine = v => document.body.classList.toggle('cine', v);
  UI.dirtyInv = v => $('btnInv').classList.toggle('new', v);
})(window.JQ);
