/* 8비트 사운드 — Web Audio API 로 직접 합성(음원 파일 없음) */
(function (JQ) {
  'use strict';
  let ac = null, master, bgmG, sfxG, pulse25, pulse12, noiseBuf, echo;
  const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const freq = n => { const m = /^([A-G])([#b]?)(\d)$/.exec(n); const s = N[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12; return 440 * Math.pow(2, (s - 69) / 12); };
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const CH = { C: [0, 4, 7], Dm: [2, 5, 9], Em: [4, 7, 11], F: [5, 9, 12], G: [7, 11, 14], Am: [9, 12, 16], Bb: [10, 14, 17], Gm: [7, 10, 14] };

  const TRACKS = {
    title: { bpm: 96, lead: 'p25', vol: 0.9, chords: 'F G Em Am F G C C Am Em F C F G C C', mel: 'A5 . G5 . A5 . C6 . B5 . G5 . D5 . . . G5 . E5 . G5 . B5 . A5 . . . E5 . . - A5 . G5 . A5 . C6 . D6 . B5 . G5 . B5 . C6 . . . G5 . E5 . C5 . . . - . . - E5 . A5 . C6 . B5 A5 G5 . . . B5 . . - A5 . C6 . F5 . A5 . G5 . . . E5 . . - F5 . A5 . C6 . A5 . B5 . D6 . B5 . G5 . C6 . . . . . . . - . . - . . . -' },
    forest: { bpm: 132, lead: 'p25', drums: 1, chords: 'C G Am Em F C F G C G Am Em F C G C', mel: 'E5 . G5 . C6 . B5 A5 G5 . D5 . G5 . . - A5 . C6 . E6 . D6 C6 B5 . G5 . E5 . . - F5 . A5 . C6 . A5 F5 E5 . G5 . C6 . G5 E5 F5 . A5 . G5 . F5 E5 D5 . E5 F5 G5 . . - C5 D5 E5 . G5 . E5 . D5 E5 D5 . B4 . . - C5 D5 E5 . A5 . G5 . E5 . . . - . . - F5 E5 F5 . A5 . C6 . G5 . E5 . C5 . E5 . D5 . F5 . A5 . B5 . C6 . . . G5 . . -' },
    village: { bpm: 104, lead: 'tri', drums: 2, chords: 'F C Dm Bb F C Bb C F C Dm Bb F C Bb F', mel: 'A4 . C5 . F5 . E5 D5 C5 . . . G4 . . - F4 . A4 . D5 . C5 A4 Bb4 . . . D5 . . - A4 . C5 . F5 . G5 A5 G5 . E5 . C5 . . - D5 . F5 . D5 C5 Bb4 . C5 . . . . . . - A5 . . G5 F5 . C5 . G5 . . F5 E5 . C5 . F5 . . E5 D5 . A4 . D5 . . . F5 . . - A5 . . G5 F5 . A5 . G5 . C5 . E5 . G5 . F5 . D5 . E5 . G5 . F5 . . . . . . -' },
    hill: { bpm: 80, lead: 'sine', echo: 1, chords: 'Am F C G Am F G C F G Em Am F G C C', mel: 'E5 . . . A5 . B5 . C6 . . B5 A5 . . . G5 . . . E5 . G5 . D5 . . . . . . - E5 . . . A5 . B5 . C6 . D6 . E6 . C6 . B5 . . A5 G5 . B5 . C6 . . . . . . - A5 . . G5 F5 . A5 . B5 . . A5 G5 . D5 . G5 . . . B5 . . . A5 . . . E5 . . - F5 . A5 . C6 . F6 . E6 . D6 . B5 . G5 . C6 . . . . . . . - . . - . . . -' },
    ending: { bpm: 112, lead: 'p25', drums: 1, chords: 'F G C Am F G C C F G Em Am Dm G C C', mel: 'C6 . A5 . F5 . A5 C6 B5 . G5 . D5 . G5 . E5 . G5 . C6 . E6 . C6 . A5 . E5 . . - F5 . A5 . C6 . D6 . B5 . D6 . G5 . B5 . C6 . . . E5 . G5 . C6 . . . - . . - A5 . C6 . F6 . E6 D6 D6 . B5 . G5 . . - B5 . G5 . E5 . G5 . A5 . . . C6 . . - F5 . A5 . D6 . C6 A5 B5 . G5 . A5 . B5 . C6 . . . G5 . E5 . C5 . . . - . . -' },
  };
  Object.values(TRACKS).forEach(t => { t.c = t.chords.split(' '); t.m = t.mel.split(' '); });

  function env(g, t, a, peak, d, sus, len, r) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * sus), t + a + d); g.gain.setValueAtTime(Math.max(0.0001, peak * sus), Math.max(t + a + d, t + len)); g.gain.exponentialRampToValueAtTime(0.0001, Math.max(t + a + d, t + len) + r); }
  function osc(type, f) { const o = ac.createOscillator(); if (type === 'p25') o.setPeriodicWave(pulse25); else if (type === 'p12') o.setPeriodicWave(pulse12); else o.type = type === 'tri' ? 'triangle' : type; o.frequency.value = f; return o; }
  function tone(dst, type, f, t, len, vol, o) {
    o = o || {}; const s = osc(type, f), g = ac.createGain(); s.connect(g); g.connect(dst);
    if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + len);
    if (o.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.5; lg.gain.value = f * 0.006; l.connect(lg); lg.connect(s.frequency); l.start(t + 0.12); l.stop(t + len + 0.3); }
    env(g, t, o.a || 0.006, vol, o.d || 0.06, o.s === undefined ? 0.6 : o.s, len, o.r || 0.06);
    s.start(t); s.stop(t + len + 0.35);
  }
  function noise(dst, t, len, vol, hp, lp) { const s = ac.createBufferSource(); s.buffer = noiseBuf; const f = ac.createBiquadFilter(); f.type = hp ? 'highpass' : 'lowpass'; f.frequency.value = hp || lp || 1200; const g = ac.createGain(); s.connect(f); f.connect(g); g.connect(dst); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.start(t, Math.random() * 0.5); s.stop(t + len + 0.02); }
  function wave(duty) { const n = 24, re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) re[k] = 2 / (k * Math.PI) * Math.sin(k * Math.PI * duty); return ac.createPeriodicWave(re, im); }

  const seq = (notes, step, type, vol, o) => { const t = ac.currentTime + 0.01; notes.forEach((n, i) => { if (n) tone(sfxG, type, typeof n === 'number' ? n : freq(n), t + i * step, (o && o.len) || step * 0.9, vol, o); }); };
  const SFX = {
    jump: () => tone(sfxG, 'p25', 300, ac.currentTime, 0.14, 0.16, { to: 640 }),
    land: () => noise(sfxG, ac.currentTime, 0.07, 0.16, 0, 500),
    step: () => noise(sfxG, ac.currentTime, 0.04, 0.05, 0, 900),
    heart: () => { seq(['E5', 'G5', 'C6', 'E6'], 0.06, 'p25', 0.17); seq([0, 0, 'G6', 'C7'], 0.07, 'sine', 0.12, { len: 0.2 }); },
    candy: () => seq(['B5', 'E6'], 0.06, 'p25', 0.13, { len: 0.1 }),
    shard: () => { seq(['C5', 'E5', 'G5', 'B5', 'C6', 'E6', 'G6'], 0.065, 'p25', 0.14, { len: 0.16 }); },
    hurt: () => { tone(sfxG, 'p25', 420, ac.currentTime, 0.18, 0.18, { to: 130 }); noise(sfxG, ac.currentTime, 0.1, 0.1, 0, 1600); },
    splash: () => { noise(sfxG, ac.currentTime, 0.45, 0.25, 0, 1500); tone(sfxG, 'sine', 500, ac.currentTime + 0.08, 0.2, 0.12, { to: 180 }); },
    swing: () => { noise(sfxG, ac.currentTime, 0.12, 0.12, 2400); tone(sfxG, 'tri', 260, ac.currentTime, 0.1, 0.12, { to: 520 }); },
    bonk: () => { tone(sfxG, 'p25', 980, ac.currentTime, 0.07, 0.16, { to: 1900 }); tone(sfxG, 'sine', 620, ac.currentTime, 0.12, 0.22, { to: 1250 }); noise(sfxG, ac.currentTime, 0.04, 0.12, 3000); },
    slime: () => { tone(sfxG, 'sine', 240, ac.currentTime, 0.12, 0.3, { to: 520 }); tone(sfxG, 'p25', 520, ac.currentTime + 0.1, 0.08, 0.1, { to: 880 }); },
    type: () => tone(sfxG, 'p12', 720 + Math.random() * 60, ac.currentTime, 0.018, 0.045, { r: 0.015 }),
    select: () => tone(sfxG, 'p25', 660, ac.currentTime, 0.04, 0.1),
    confirm: () => seq(['G5', 'C6'], 0.06, 'p25', 0.14),
    open: () => seq(['C5', 'G5', 'C6'], 0.045, 'tri', 0.28),
    close: () => seq(['C6', 'G5', 'C5'], 0.045, 'tri', 0.25),
    correct: () => seq(['C5', 'E5', 'G5', 'C6', 'G5', 'C6'], 0.085, 'p25', 0.16),
    wrong: () => seq(['E4', 'Eb4', 'D4'], 0.12, 'p25', 0.13, { len: 0.11 }),
    portal: () => { tone(sfxG, 'sine', 220, ac.currentTime, 0.7, 0.22, { to: 1400 }); seq(['C5', 'G5', 'D6', 'A6'], 0.12, 'tri', 0.2, { len: 0.3 }); },
    levelup: () => { seq(['G4', 'C5', 'E5', 'G5', 'E5', 'G5', 'C6'], 0.09, 'p25', 0.17); seq(['C4', 0, 'G4', 0, 'C5', 0, 'E5'], 0.09, 'tri', 0.3); seq([0, 0, 0, 0, 0, 0, 0, 'E6', 'G6', 'C7'], 0.09, 'sine', 0.1, { len: 0.25 }); },
    bang: () => seq(['A5', 'E6'], 0.07, 'p25', 0.16, { len: 0.1 }),
    start: () => { seq(['C5', 'E5', 'G5', 'C6', 'E6', 'G6', 'C7'], 0.07, 'p25', 0.15, { len: 0.14 }); },
    accept: () => seq(['G4', 'G4', 'C5', 'E5', 'G5'], 0.1, 'p25', 0.17),
    stamp: () => { noise(sfxG, ac.currentTime, 0.12, 0.3, 0, 700); tone(sfxG, 'tri', 160, ac.currentTime, 0.12, 0.4, { to: 70 }); },
    kiss: () => { tone(sfxG, 'sine', 900, ac.currentTime, 0.06, 0.2, { to: 1700 }); noise(sfxG, ac.currentTime + 0.05, 0.05, 0.16, 2500); seq([0, 0, 'E6', 'G6', 'C7', 'E7'], 0.07, 'sine', 0.13, { len: 0.18 }); },
    clear: () => { const a = ['C5', 'C5', 'C5', 'C5', 0, 'Ab4', 0, 'Bb4', 0, 'C5', 0, 'Bb4', 'C5']; seq(a, 0.12, 'p25', 0.18, { len: 0.12 }); seq(['E4', 'E4', 'E4', 'E4', 0, 'C4', 0, 'D4', 0, 'E4', 0, 'D4', 'E4'], 0.12, 'p12', 0.12, { len: 0.12 }); seq([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'G5', 'C6', 'E6', 'G6', 'C7'], 0.11, 'tri', 0.24, { len: 0.3 }); },
  };
  let cur = null, step = 0, nextT = 0, timer = null, fadeTo = 1;

  function schedule() {
    if (!ac || !cur || ac.state !== 'running') return;
    const tr = TRACKS[cur], st = 60 / tr.bpm / 2;
    if (nextT < ac.currentTime - 0.5) nextT = ac.currentTime + 0.05;
    while (nextT < ac.currentTime + 0.22) {
      const i = step % tr.m.length, bar = Math.floor(i / 8), k = i % 8, ch = CH[tr.c[bar % tr.c.length]], t = nextT;
      const n = tr.m[i];
      if (n !== '.' && n !== '-') { let l = 1; while (i + l < tr.m.length && tr.m[i + l] === '.') l++; const len = Math.min(l * st * 0.94, 1.6); const v = tr.lead === 'p25' ? 0.085 : tr.lead === 'tri' ? 0.2 : 0.17; const dst = tr.echo ? echo.in : bgmG; tone(dst, tr.lead, freq(n), t, len, v, { vib: l > 2, s: 0.55, d: 0.16, r: 0.1 }); if (tr.lead === 'tri') tone(bgmG, 'p12', freq(n), t, len * 0.7, 0.028, { s: 0.3, d: 0.1 }); if (tr.lead === 'sine') tone(dst, 'tri', freq(n) * 2, t, len * 0.5, 0.03, { s: 0.2, d: 0.2 }); }
      const arp = [0, 1, 2, 1, 0, 2, 1, 2][k];
      tone(tr.echo ? echo.in : bgmG, tr.echo ? 'sine' : 'p12', mtof(60 + ch[arp] + (tr.echo ? 12 : 0)), t, st * 0.7, tr.echo ? 0.05 : 0.022, { s: 0.3, d: 0.08 });
      if (k === 0 || k === 4 || (k === 3 && tr.drums === 1)) tone(bgmG, 'tri', mtof(36 + ch[k === 4 ? 2 : 0] % 12 + (ch[0] % 12 > 7 ? 0 : 0)), t, st * (k === 3 ? 0.8 : 2.2), 0.2, { s: 0.6, d: 0.1 });
      if (tr.drums) { if (k === 0 || (k === 5 && tr.drums === 1)) tone(bgmG, 'sine', 120, t, 0.09, 0.22, { to: 45, s: 0.2 }); if (k === 4 || (tr.drums === 1 && k === 2 && false)) noise(bgmG, t, 0.1, 0.06, 1800); if (k % 2 === 1 || tr.drums === 1) noise(bgmG, t, 0.03, 0.02, 6000); }
      step++; nextT += st;
    }
  }
  function unlock() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      try { ac = new AC(); } catch (e) { return; }
      master = ac.createGain(); master.gain.value = 0.85; const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
      bgmG = ac.createGain(); sfxG = ac.createGain(); bgmG.connect(master); sfxG.connect(master);
      pulse25 = wave(0.25); pulse12 = wave(0.125);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const ein = ac.createGain(), dl = ac.createDelay(1), fb = ac.createGain(); dl.delayTime.value = 0.36; fb.gain.value = 0.36; ein.connect(bgmG); ein.connect(dl); dl.connect(fb); fb.connect(dl); fb.connect(bgmG); echo = { in: ein };
      A.apply(); timer = setInterval(schedule, 70);
    }
    if (ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {});
  }
  const A = JQ.audio = {
    unlock,
    get ready() { return !!ac && ac.state === 'running'; },
    apply() { if (!ac) return; const s = JQ.save.settings; bgmG.gain.setTargetAtTime(s.bgm ? 0.75 * fadeTo : 0, ac.currentTime, 0.08); sfxG.gain.setTargetAtTime(s.sfx ? 0.9 : 0, ac.currentTime, 0.02); },
    sfx(n) { if (ac && ac.state === 'running' && JQ.save.settings.sfx && SFX[n]) SFX[n](); },
    bgm(n) { if (cur === n) return; cur = n; step = 0; if (ac) { nextT = ac.currentTime + 0.25; } else nextT = 0; },
    duck(v) { fadeTo = v; this.apply(); },
    tracks: Object.keys(TRACKS), sfxNames: Object.keys(SFX),
  };
  ['pointerdown', 'touchend', 'keydown', 'click'].forEach(e => window.addEventListener(e, unlock, { passive: true, capture: true }));
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => {}); else ac.resume().catch(() => {}); });
})(window.JQ);
