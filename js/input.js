/* 입력: 키보드 + 멀티터치 패드 */
(function (JQ) {
  'use strict';
  const key = { left: 0, right: 0, jump: 0, down: 0 }, pad = { left: 0, right: 0, jump: 0 };
  const pressed = { jump: false, act: false, atk: false };
  // e.code 를 쓰므로 한글 입력 상태에서도 그대로 동작한다
  const MAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'jump', ArrowUp: 'jump', KeyW: 'jump', ArrowDown: 'down', KeyS: 'down' };
  const I = JQ.input = {
    touchMode: false, onKey: null, enabled: false,
    get left() { return key.left || pad.left; }, get right() { return key.right || pad.right; }, get jump() { return key.jump || pad.jump; }, get down() { return key.down; },
    get jumpPressed() { return pressed.jump; }, get actPressed() { return pressed.act; }, get atkPressed() { return pressed.atk; },
    endFrame() { pressed.jump = pressed.act = pressed.atk = false; },
    reset() { key.left = key.right = key.jump = key.down = 0; pad.left = pad.right = pad.jump = 0; pressed.jump = pressed.act = pressed.atk = false; if (I.padReset) I.padReset(); },
    setTouch(v) { if (I.touchMode === v) return; I.touchMode = v; document.body.classList.toggle('touch', v); if (I.onMode) I.onMode(); },
  };
  window.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    I.setTouch(false);
    if (I.onKey && I.onKey(e)) { e.preventDefault(); return; }
    const m = MAP[e.code];
    if (m) { e.preventDefault(); if (!e.repeat) { key[m] = 1; if (m === 'jump') pressed.jump = true; } }
    if (e.code === 'KeyE' && !e.repeat) { e.preventDefault(); pressed.act = true; }
    if ((e.code === 'KeyJ' || e.code === 'KeyF' || e.code === 'KeyZ') && !e.repeat) { e.preventDefault(); pressed.atk = true; }
  });
  window.addEventListener('keyup', e => { const m = MAP[e.code]; if (m) key[m] = 0; });
  window.addEventListener('blur', () => I.reset());
  document.addEventListener('visibilitychange', () => { if (document.hidden) I.reset(); });
  window.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') I.setTouch(true); }, { capture: true, passive: true });

  /* 터치 패드: 포인터마다 어느 버튼 위인지 추적 → 멀티터치, 누른 채 미끄러지기 지원 */
  I.initPad = function (root) {
    const btns = [...root.querySelectorAll('[data-pad]')], owner = new Map();
    const hit = (x, y, from) => {
      let best = null, bd = 1e9;
      for (const b of btns) { const r = b.getBoundingClientRect(); if (!r.width) continue; const px = Math.max(10, r.width * 0.18); if (x > r.left - px && x < r.right + px && y > r.top - px && y < r.bottom + px) { const d = Math.hypot(x - (r.left + r.right) / 2, y - (r.top + r.bottom) / 2); if (d < bd) { bd = d; best = b; } } }
      return best;
    };
    const sync = () => { const on = new Set([...owner.values()].filter(Boolean).map(b => b.dataset.pad)); ['left', 'right', 'jump'].forEach(k => { const v = on.has(k) ? 1 : 0; if (k === 'jump' && v && !pad.jump) pressed.jump = true; pad[k] = v; }); btns.forEach(b => b.classList.toggle('on', on.has(b.dataset.pad))); };
    I.padReset = () => { owner.clear(); btns.forEach(b => b.classList.remove('on')); };
    root.addEventListener('pointerdown', e => {
      const b = hit(e.clientX, e.clientY); if (!b) return; e.preventDefault();
      try { root.setPointerCapture(e.pointerId); } catch (_) { /* 합성 이벤트 */ }
      owner.set(e.pointerId, b); if (b.dataset.pad === 'act') pressed.act = true; sync();
      if (navigator.vibrate) { try { navigator.vibrate(8); } catch (_) { /* 미지원 */ } }
    });
    root.addEventListener('pointermove', e => { if (!owner.has(e.pointerId)) return; const b = hit(e.clientX, e.clientY), was = owner.get(e.pointerId); if (b && b !== was && was && (was.dataset.pad === 'left' || was.dataset.pad === 'right') && (b.dataset.pad === 'left' || b.dataset.pad === 'right')) { owner.set(e.pointerId, b); sync(); } });
    const up = e => { if (owner.delete(e.pointerId)) sync(); };
    root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up); root.addEventListener('lostpointercapture', up);
  };

  /* 스크롤·핀치·더블탭 확대 방지 (스크롤이 필요한 패널만 예외) */
  document.addEventListener('touchmove', e => { if (e.touches.length > 1 || !(e.target.closest && e.target.closest('.scroll'))) e.preventDefault(); }, { passive: false });
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(n => document.addEventListener(n, e => e.preventDefault(), { passive: false }));
  document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
  document.addEventListener('contextmenu', e => e.preventDefault());
  let lastEnd = 0; document.addEventListener('touchend', e => { const n = Date.now(); if (n - lastEnd < 320 && !(e.target.closest && e.target.closest('button,.btn,.scroll,#dialog'))) e.preventDefault(); lastEnd = n; }, { passive: false });
})(window.JQ);
