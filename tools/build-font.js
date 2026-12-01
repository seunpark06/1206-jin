/* JinPixel — 이 프로젝트를 위해 직접 그린 16px 한글 픽셀 폰트 생성기 (의존성 없음)
 * 실행: node tools/build-font.js          →  assets/fonts/JinPixel.ttf
 *       node tools/build-font.js --bold   →  assets/fonts/JinPixel-Bold.ttf
 * 초성·중성·종성을 배치에 맞게 픽셀로 그린 뒤 TTF 합성 글리프로 조합해 한글 11,172자를 모두 지원한다. */
const fs = require('fs'), path = require('path');
const BOLD = process.argv.includes('--bold');
const PX = 64, EM = 1024, ASC = 13, DESC = 3;

/* ---------- 픽셀 그리기 ---------- */
class Grid {
  constructor() { this.s = new Set(); }
  p(x, y) { this.s.add(Math.round(x) + ',' + Math.round(y)); }
  l(x0, y0, x1, y1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (;;) {
      this.p(x0, y0);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
  }
  poly(str, ox, oy) {
    for (const seg of str.split('|')) {
      const pts = seg.trim().split(/\s+/).map(t => t.split(',').map(Number));
      if (pts.length === 1) this.p(pts[0][0] + ox, pts[0][1] + oy);
      for (let i = 1; i < pts.length; i++) this.l(pts[i - 1][0] + ox, pts[i - 1][1] + oy, pts[i][0] + ox, pts[i][1] + oy);
    }
  }
  rows(rows, ox, oy) { rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') this.p(ox + x, oy + y); })); }
}

/* ---------- 자음 ---------- */
const DBL = { 'ㄲ': 'ㄱㄱ', 'ㄸ': 'ㄷㄷ', 'ㅃ': 'ㅂㅂ', 'ㅆ': 'ㅅㅅ', 'ㅉ': 'ㅈㅈ', 'ㄳ': 'ㄱㅅ', 'ㄵ': 'ㄴㅈ', 'ㄶ': 'ㄴㅎ', 'ㄺ': 'ㄹㄱ', 'ㄻ': 'ㄹㅁ', 'ㄼ': 'ㄹㅂ', 'ㄽ': 'ㄹㅅ', 'ㄾ': 'ㄹㅌ', 'ㄿ': 'ㄹㅍ', 'ㅀ': 'ㄹㅎ', 'ㅄ': 'ㅂㅅ' };
function cons(g, c, x0, y0, x1, y1, tall) {
  if (DBL[c]) {
    const w = x1 - x0 + 1, hw = Math.floor((w - 1) / 2);
    cons(g, DBL[c][0], x0, y0, x0 + hw - 1, y1, false);
    cons(g, DBL[c][1], x1 - hw + 1, y0, x1, y1, false);
    return;
  }
  const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, ym = Math.round(y0 + h / 2);
  const H = (y, a = x0, b = x1) => g.l(a, y, b, y), V = (x, a = y0, b = y1) => g.l(x, a, x, b);
  const sio = (ty) => {
    const hh = y1 - ty, c0 = Math.floor(cx);
    const k = Math.max(0, Math.min(hh - 1, Math.round(hh * 0.3)));
    V(c0, ty, ty + k);
    g.l(c0, ty + k, x0, y1); g.l(c0, ty + k, x1, y1);
  };
  const ring = (a, b, t, u) => {
    const ww = b - a, hh = u - t;
    if (hh < 2 || ww < 2) { g.l(a, t, b, t); g.l(a, u, b, u); g.l(a, t, a, u); g.l(b, t, b, u); return; }
    const big = ww >= 5 && hh >= 5;
    const k = big ? 2 : 1, kx = ww >= 6 ? 2 : k;
    g.l(a + kx, t, b - kx, t); g.l(a + kx, u, b - kx, u);
    g.l(a, t + k, a, u - k); g.l(b, t + k, b, u - k);
    if (kx === 2) { g.p(a + 1, t + (big ? 1 : 0)); g.p(b - 1, t + (big ? 1 : 0)); g.p(a + 1, u - (big ? 1 : 0)); g.p(b - 1, u - (big ? 1 : 0)); }
  };
  switch (c) {
    case 'ㄱ': H(y0); if (tall) { const k = Math.round(h * 0.45); V(x1, y0, y0 + k); g.l(x1, y0 + k, x0 + Math.round(w * 0.2), y1); } else V(x1); break;
    case 'ㅋ': H(y0); H(ym); if (tall) { V(x1, y0, ym); g.l(x1, ym, x0 + Math.round(w * 0.25), y1); } else V(x1); break;
    case 'ㄴ': V(x0); H(y1); break;
    case 'ㄷ': H(y0); V(x0); H(y1); break;
    case 'ㅌ': H(y0); V(x0); H(ym); H(y1); break;
    case 'ㄹ': H(y0); V(x1, y0, ym); H(ym); V(x0, ym, y1); H(y1); break;
    case 'ㅁ': H(y0); H(y1); V(x0); V(x1); break;
    case 'ㅂ': V(x0); V(x1); H(ym); H(y1); break;
    case 'ㅅ': sio(y0); break;
    case 'ㅇ': { const mw = Math.min(w, Math.round(h * 1.5) + 1); const a = Math.round(cx - mw / 2); ring(a, a + mw, y0, y1); break; }
    case 'ㅈ': H(y0); sio(y0); break;
    case 'ㅊ': { const gap = h >= 8 ? 2 : 1, d = w > 6 ? 1 : 0; H(y0, Math.floor(cx) - d, Math.floor(cx) + d); H(y0 + gap); sio(y0 + gap); break; }
    case 'ㅍ': H(y0); H(y1); { const k = Math.max(1, Math.round(w * 0.26)); V(x0 + k); V(x1 - k); } break;
    case 'ㅎ': {
      const gap = h >= 8 ? 2 : 1, d = w > 6 ? 1 : 0;
      H(y0, Math.floor(cx) - d, Math.floor(cx) + d); H(y0 + gap);
      const t = y0 + gap + (h - gap >= 6 ? 2 : 1), hh = y1 - t;
      const mw = Math.min(w - (w > 4 ? 2 : 0), Math.round(hh * 1.6) + 1), a = Math.round(cx - mw / 2);
      ring(a, a + mw, t, y1); break;
    }
  }
}
/* ---------- 모음 ---------- */
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', JONG = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
const VERT = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅣ', HORI = 'ㅗㅛㅜㅠㅡ', MIX = { 'ㅘ': 'ㅗㅏ', 'ㅙ': 'ㅗㅐ', 'ㅚ': 'ㅗㅣ', 'ㅝ': 'ㅜㅓ', 'ㅞ': 'ㅜㅔ', 'ㅟ': 'ㅜㅣ', 'ㅢ': 'ㅡㅣ' };
function vert(g, v, b, mid) {
  const V = x => g.l(x, 0, x, b), T = (a, c, y) => g.l(a, y, c, y);
  const t1 = mid - 1, t2 = mid + 2;
  switch (v) {
    case 'ㅏ': V(11); T(12, 13, mid); break;
    case 'ㅑ': V(11); T(12, 13, t1); T(12, 13, t2); break;
    case 'ㅓ': V(12); T(9, 11, mid); break;
    case 'ㅕ': V(12); T(9, 11, t1); T(9, 11, t2); break;
    case 'ㅣ': V(12); break;
    case 'ㅐ': V(10); V(13); T(11, 12, mid); break;
    case 'ㅒ': V(10); V(13); T(11, 12, t1); T(11, 12, t2); break;
    case 'ㅔ': V(10); V(13); T(8, 9, mid); break;
    case 'ㅖ': V(10); V(13); T(8, 9, t1); T(8, 9, t2); break;
  }
}
function jungGrid(v, fin) {
  const g = new Grid();
  if (VERT.includes(v)) vert(g, v, fin ? 8 : 14, fin ? 4 : 6);
  else if (HORI.includes(v)) {
    const H = y => g.l(0, y, 14, y), S = (x, a, b) => g.l(x, a, x, b);
    if (!fin) ({ 'ㅗ': () => { S(7, 9, 11); H(12); }, 'ㅛ': () => { S(5, 9, 11); S(9, 9, 11); H(12); }, 'ㅜ': () => { H(9); S(7, 10, 14); }, 'ㅠ': () => { H(9); S(5, 10, 14); S(9, 10, 14); }, 'ㅡ': () => H(11) })[v]();
    else ({ 'ㅗ': () => { S(7, 6, 6); H(7); }, 'ㅛ': () => { S(5, 6, 6); S(9, 6, 6); H(7); }, 'ㅜ': () => { H(6); S(7, 7, 8); }, 'ㅠ': () => { H(6); S(5, 7, 8); S(9, 7, 8); }, 'ㅡ': () => H(7) })[v]();
  } else {
    const [a, b] = MIX[v], H = (y) => g.l(0, y, 8, y), S = (x, p, q) => g.l(x, p, x, q);
    if (!fin) ({ 'ㅗ': () => { S(4, 8, 9); H(10); }, 'ㅜ': () => { H(8); S(4, 9, 13); }, 'ㅡ': () => H(10) })[a]();
    else ({ 'ㅗ': () => { S(4, 6, 6); H(7); }, 'ㅜ': () => { H(6); S(4, 7, 8); }, 'ㅡ': () => H(7) })[a]();
    vert(g, b, fin ? 8 : 14, a === 'ㅜ' && !fin ? 11 : fin ? 4 : 6);
  }
  return g;
}
function choBox(v, fin) {
  const narrow = 'ㅔㅖ'.includes(v) ? [0, 6] : 'ㅐㅒ'.includes(v) ? [0, 7] : 'ㅓㅕ'.includes(v) ? [1, 7] : [1, 8];
  if (VERT.includes(v)) return fin ? [narrow[0], 1, narrow[1], 7, 1] : [narrow[0], 2, narrow[1], 11, 1];
  if (HORI.includes(v)) {
    if (!fin) return 'ㅜㅠ'.includes(v) ? [2, 0, 12, 6, 0] : v === 'ㅡ' ? [2, 1, 12, 8, 0] : [2, 1, 12, 7, 0];
    return v === 'ㅡ' ? [2, 0, 12, 5, 0] : [2, 0, 12, 4, 0];
  }
  const a = MIX[v][0], b = MIX[v][1], xr = 'ㅔ'.includes(b) ? 6 : 7;
  if (!fin) return a === 'ㅜ' ? [1, 1, xr, 6, 1] : a === 'ㅡ' ? [1, 1, xr, 7, 1] : [1, 0, xr, 6, 1];
  return a === 'ㅡ' ? [1, 0, xr, 5, 1] : [1, 0, xr, 4, 1];
}
/* ---------- ASCII ---------- */
const A = {
  'A': '0,9 0,3 2,0 3,0 5,3 5,9|0,6 5,6', 'B': '0,0 0,9|0,0 4,0|5,1 5,3|0,4 4,4|5,5 5,8|0,9 4,9', 'C': '5,1 4,0 1,0 0,1 0,8 1,9 4,9 5,8',
  'D': '0,0 0,9 3,9 5,7 5,2 3,0 0,0', 'E': '5,0 0,0 0,9 5,9|0,4 4,4', 'F': '5,0 0,0 0,9|0,4 4,4', 'G': '5,1 4,0 1,0 0,1 0,8 1,9 4,9 5,8 5,5 3,5',
  'H': '0,0 0,9|5,0 5,9|0,4 5,4', 'I': '1,0 5,0|3,0 3,9|1,9 5,9', 'J': '5,0 5,8 4,9 1,9 0,8 0,7', 'K': '0,0 0,9|5,0 1,4|1,5 5,9', 'L': '0,0 0,9 5,9',
  'M': '0,9 0,0|6,0 6,9|1,1 3,4 5,1|3,4 3,5', 'N': '0,9 0,0|5,0 5,9|1,1 1,2 4,6 4,7', 'O': '1,0 4,0 5,1 5,8 4,9 1,9 0,8 0,1 1,0', 'P': '0,9 0,0 4,0 5,1 5,4 4,5 0,5',
  'Q': '1,0 4,0 5,1 5,8 4,9 1,9 0,8 0,1 1,0|3,7 6,10', 'R': '0,9 0,0 4,0 5,1 5,3 4,4 0,4|2,4 5,9', 'S': '5,1 4,0 1,0 0,1 0,3 1,4 4,4 5,5 5,8 4,9 1,9 0,8',
  'T': '0,0 6,0|3,0 3,9', 'U': '0,0 0,8 1,9 4,9 5,8 5,0', 'V': '0,0 0,4 2,8 3,9 4,8 6,4 6,0', 'W': '0,0 0,7 1,9 3,5 5,9 6,7 6,0', 'X': '0,0 0,1 5,8 5,9|5,0 5,1 0,8 0,9',
  'Y': '0,0 0,2 3,5 6,2 6,0|3,5 3,9', 'Z': '0,0 5,0 5,1 0,8 0,9 5,9',
  'a': '1,3 4,3 5,4 5,9|5,6 1,6 0,7 0,8 1,9 4,9 5,8', 'b': '0,0 0,9 4,9 5,8 5,4 4,3 1,3 0,4', 'c': '5,4 4,3 1,3 0,4 0,8 1,9 4,9 5,8', 'd': '5,0 5,9 1,9 0,8 0,4 1,3 4,3 5,4',
  'e': '0,6 5,6 5,4 4,3 1,3 0,4 0,8 1,9 5,9', 'f': '4,0 3,0 2,1 2,9|0,3 4,3', 'g': '5,3 5,11 4,12 1,12|5,3 1,3 0,4 0,8 1,9 5,9', 'h': '0,0 0,9|0,4 1,3 4,3 5,4 5,9',
  'i': '2,0|2,3 2,9', 'j': '4,0|4,3 4,11 3,12 1,12', 'k': '0,0 0,9|5,3 1,6 5,9', 'l': '1,0 2,0 2,8 3,9', 'm': '0,3 0,9|1,3 2,3 3,4 3,9|4,3 5,3 6,4 6,9', 'n': '0,3 0,9|0,4 1,3 4,3 5,4 5,9',
  'o': '1,3 4,3 5,4 5,8 4,9 1,9 0,8 0,4 1,3', 'p': '0,12 0,3 4,3 5,4 5,8 4,9 0,9', 'q': '5,12 5,3 1,3 0,4 0,8 1,9 5,9', 'r': '0,3 0,9|0,5 2,3 4,3', 's': '5,3 1,3 0,4 0,5 1,6 4,6 5,7 5,8 4,9 0,9',
  't': '2,0 2,8 3,9 4,9|0,3 4,3', 'u': '0,3 0,8 1,9 4,9 5,8|5,3 5,9', 'v': '0,3 0,5 2,8 2,9|5,3 5,5 3,8 3,9', 'w': '0,3 0,8 1,9 3,7 5,9 6,8 6,3', 'x': '0,3 5,8 5,9|5,3 0,8 0,9', 'y': '0,3 0,8 1,9 5,9|5,3 5,11 4,12 1,12', 'z': '0,3 5,3 0,8 0,9 5,9',
  '0': '1,0 4,0 5,1 5,8 4,9 1,9 0,8 0,1 1,0', '1': '1,2 3,0 3,9|1,9 5,9', '2': '0,1 1,0 4,0 5,1 5,3 0,8 0,9 5,9', '3': '0,1 1,0 4,0 5,1 5,3 4,4 2,4|4,4 5,5 5,8 4,9 1,9 0,8', '4': '4,9 4,0 0,5 0,6 5,6',
  '5': '5,0 0,0 0,4 4,4 5,5 5,8 4,9 1,9 0,8', '6': '4,0 1,0 0,1 0,8 1,9 4,9 5,8 5,5 4,4 1,4', '7': '0,1 0,0 5,0 5,2 2,7 2,9', '8': '1,0 4,0 5,1 5,3 4,4 1,4 0,3 0,1 1,0|1,4 0,5 0,8 1,9 4,9 5,8 5,5 4,4', '9': '1,9 4,9 5,8 5,1 4,0 1,0 0,1 0,4 1,5 5,5',
  '!': '2,0 2,6|2,9', '"': '1,0 1,2|4,0 4,2', '#': '1,1 1,9|4,1 4,9|0,3 5,3|0,7 5,7', '$': '5,2 4,1 1,1 0,2 0,3 1,4 4,5 5,6 5,7 4,8 1,8 0,7|2,0 2,9', '%': '0,1 1,1 1,2 0,2 0,1|5,0 0,9|4,8 5,8 5,9 4,9 4,8',
  '&': '5,9 1,3 1,1 2,0 3,0 4,1 4,2 0,6 0,8 1,9 3,9 5,6', "'": '2,0 2,2', '(': '3,0 1,3 1,7 3,10', ')': '2,0 4,3 4,7 2,10', '*': '2,1 2,7|0,2 4,6|4,2 0,6', '+': '0,5 4,5|2,3 2,7', ',': '2,8 2,9 1,11', '-': '0,5 4,5',
  '.': '1,8 2,8|1,9 2,9', '/': '5,0 0,9', ':': '2,3 2,4|2,8 2,9', ';': '2,3 2,4|2,8 2,9 1,11', '<': '4,1 0,5 4,9', '=': '0,4 5,4|0,7 5,7', '>': '0,1 4,5 0,9', '?': '0,1 1,0 4,0 5,1 5,3 2,5 2,6|2,9',
  '@': '5,9 1,9 0,8 0,1 1,0 4,0 5,1 5,6 3,6 2,5 2,4 3,3 5,3', '[': '3,0 1,0 1,10 3,10', '\\': '0,0 5,9', ']': '1,0 3,0 3,10 1,10', '^': '0,2 2,0 4,2', '_': '0,11 6,11', '`': '1,0 2,1', '{': '3,0 2,1 2,4 1,5 2,6 2,9 3,10', '|': '2,0 2,11', '}': '1,0 2,1 2,4 3,5 2,6 2,9 1,10', '~': '0,5 1,4 2,4 3,5 4,5 5,4',
  '·': '2,5 3,5|2,6 3,6', '“': '1,0 0,2|4,0 3,2', '”': '1,0 0,2|4,0 3,2', '‘': '2,0 1,2', '’': '2,0 1,2',
};
const W = { // 전각 기호
  '♥': ['..###...###..', '.#####.#####.', '#############', '#############', '#############', '.###########.', '..#########..', '...#######...', '....#####....', '.....###.....', '......#......'],
  '♡': ['..###...###..', '.#...#.#...#.', '#.....#.....#', '#...........#', '#...........#', '.#.........#.', '..#.......#..', '...#.....#...', '....#...#....', '.....#.#.....', '......#......'],
  '★': ['......#......', '......#......', '.....###.....', '.....###.....', '#############', '.###########.', '...#######...', '...#######...', '..####.####..', '..##.....##..', '.#.........#.'],
  '☆': ['......#......', '......#......', '.....#.#.....', '.....#.#.....', '######.######', '.##.......##.', '...#.....#...', '...#.....#...', '..#..###..#..', '..###...###..', '.##.......##.'],
  '▶': ['#........', '###......', '#####....', '#######..', '#########', '#######..', '#####....', '###......', '#........'],
  '◀': ['........#', '......###', '....#####', '..#######', '#########', '..#######', '....#####', '......###', '........#'],
  '▼': ['###########', '.#########.', '..#######..', '...#####...', '....###....', '.....#.....'],
  '▲': ['.....#.....', '....###....', '...#####...', '..#######..', '.#########.', '###########'],
  '←': ['...#.......', '..##.......', '.###.......', '###########', '.###.......', '..##.......', '...#.......'],
  '→': ['.......#...', '.......##..', '.......###.', '###########', '.......###.', '.......##..', '.......#...'],
  '↑': ['...#...', '..###..', '.#####.', '#######', '...#...', '...#...', '...#...', '...#...', '...#...', '...#...'],
  '↓': ['...#...', '...#...', '...#...', '...#...', '...#...', '...#...', '#######', '.#####.', '..###..', '...#...'],
  '×': ['#.......#', '.#.....#.', '..#...#..', '...#.#...', '....#....', '...#.#...', '..#...#..', '.#.....#.', '#.......#'],
  '✓': ['.........#', '........##', '.......##.', '#.....##..', '##...##...', '.##.##....', '..###.....', '...#......'],
  '♪': ['....#....', '....##...', '....#.##.', '....#...#', '....#...#', '....#....', '..###....', '.####....', '.####....', '..##.....'],
  '…': ['', '', '', '', '', '', '', '', '##..##..##', '##..##..##'],
  '◆': ['.....#.....', '....###....', '...#####...', '..#######..', '.#########.', '..#######..', '...#####...', '....###....', '.....#.....'],
  '●': ['..#####..', '.#######.', '#########', '#########', '#########', '#########', '#########', '.#######.', '..#####..'],
  '「': ['#####', '#....', '#....', '#....', '', '', '', '', '', '', ''], '」': ['', '', '', '', '', '', '', '....#', '....#', '....#', '#####'],
  '※': ['#....#....#', '.#.......#.', '..#.....#..', '...#...#...', '#...#.#...#', '.....#.....', '#...#.#...#', '...#...#...', '..#.....#..', '.#.......#.', '#....#....#'],
};
/* ---------- 외곽선 추적 ---------- */
function contours(g) {
  const cells = new Set(g.s);
  if (BOLD) for (const k of g.s) { const [x, y] = k.split(',').map(Number); if (!g.s.has((x + 2) + ',' + y) || g.s.has((x + 1) + ',' + y)) cells.add((x + 1) + ',' + y); }
  const edges = new Map();
  const add = (x0, y0, x1, y1) => { const k = x0 + ',' + y0; if (!edges.has(k)) edges.set(k, []); edges.get(k).push([x1, y1]); };
  for (const k of cells) {
    const [x, y] = k.split(',').map(Number);
    if (!cells.has(x + ',' + (y - 1))) add(x, y, x + 1, y);
    if (!cells.has((x + 1) + ',' + y)) add(x + 1, y, x + 1, y + 1);
    if (!cells.has(x + ',' + (y + 1))) add(x + 1, y + 1, x, y + 1);
    if (!cells.has((x - 1) + ',' + y)) add(x, y + 1, x, y);
  }
  const out = [];
  while (edges.size) {
    const start = edges.keys().next().value.split(',').map(Number);
    let cur = start, dir = null; const pts = [];
    do {
      const k = cur.join(','), arr = edges.get(k); let i = 0;
      if (arr.length > 1 && dir) { i = arr.findIndex(n => { const d = [n[0] - cur[0], n[1] - cur[1]]; return dir[0] * d[1] - dir[1] * d[0] > 0; }); if (i < 0) i = 0; }
      const n = arr.splice(i, 1)[0]; if (!arr.length) edges.delete(k);
      const d = [n[0] - cur[0], n[1] - cur[1]];
      if (!dir || d[0] !== dir[0] || d[1] !== dir[1]) pts.push(cur);
      dir = d; cur = n;
    } while (cur[0] !== start[0] || cur[1] !== start[1]);
    const f = [pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]];
    if (Math.sign(f[0]) === Math.sign(dir[0]) && Math.sign(f[1]) === Math.sign(dir[1])) pts.shift();
    out.push(pts.map(([x, y]) => [x * PX, (ASC - y) * PX]));
  }
  return out;
}
/* ---------- 글리프 테이블 ---------- */
const glyphs = [], cmap = new Map(), cache = new Map();
const addG = (adv, g) => { glyphs.push({ adv: adv * PX, c: contours(g) }); return glyphs.length - 1; };
{ const g = new Grid(); g.poly('1,2 6,2 6,12 1,12 1,2', 0, 0); addG(8, g); }
glyphs.push({ adv: 6 * PX, c: [] }); cmap.set(32, 1); cmap.set(0xA0, 1);
for (const ch in A) {
  const g = new Grid(); g.poly(A[ch], 1, 3);
  const slim = "!'.,:;il|`‘’·".includes(ch);
  cmap.set(ch.codePointAt(0), addG((slim ? 6 : 'MWmwTVY_'.includes(ch) ? 9 : 8) + (BOLD ? 1 : 0), g));
}
for (const ch in W) {
  const g = new Grid(), r = W[ch], ww = Math.max(...r.map(s => s.length));
  g.rows(r, 1, ch === '…' ? 3 : Math.round(8 - r.length / 2));
  cmap.set(ch.codePointAt(0), addG(Math.max(ww + 3, 10), g));
}
const jamo = 'ㄱㄲㄳㄴㄵㄶㄷㄸㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅃㅄㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
[...jamo].forEach((j, i) => { let g; if (JUNG.includes(j)) g = jungGrid(j, false); else { g = new Grid(); cons(g, j, 2, 2, 12, 12, false); } cmap.set(0x3131 + i, addG(16, g)); });
const part = (key, mk) => { if (!cache.has(key)) cache.set(key, addG(16, mk())); return cache.get(key); };
for (let i = 0; i < 11172; i++) {
  const c = CHO[Math.floor(i / 588)], v = JUNG[Math.floor((i % 588) / 28)], f = JONG[i % 28], fin = f !== ' ';
  const b = choBox(v, fin), comps = [];
  comps.push(part('c' + c + b.join(), () => { const g = new Grid(); cons(g, c, b[0], b[1], b[2], b[3], !!b[4]); return g; }));
  comps.push(part('v' + v + fin, () => jungGrid(v, fin)));
  if (fin) comps.push(part('f' + f, () => { const g = new Grid(); cons(g, f, 2, 10, 13, 14, false); return g; }));
  glyphs.push({ adv: EM, comps }); cmap.set(0xAC00 + i, glyphs.length - 1);
}
/* ---------- TTF 쓰기 ---------- */
class Buf {
  constructor() { this.a = []; }
  u8(v) { this.a.push(v & 255); return this; }
  u16(v) { this.a.push((v >> 8) & 255, v & 255); return this; }
  u32(v) { this.a.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255); return this; }
  str(s) { for (const c of s) this.a.push(c.charCodeAt(0)); return this; }
  get len() { return this.a.length; }
}
const glyf = new Buf(), loca = [], box = []; let maxPts = 0, maxCon = 0, mCP = 0, mCC = 0;
glyphs.forEach((g) => {
  loca.push(glyf.len);
  if (g.c) {
    if (!g.c.length) { box.push(null); return; }
    const pts = g.c.flat(), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const bb = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    box.push(bb); g.np = pts.length; g.nc = g.c.length;
    maxPts = Math.max(maxPts, pts.length); maxCon = Math.max(maxCon, g.c.length);
    glyf.u16(g.c.length); bb.forEach(v => glyf.u16(v));
    let e = -1; g.c.forEach(c => { e += c.length; glyf.u16(e); }); glyf.u16(0);
    pts.forEach(() => glyf.u8(1));
    let px = 0, py = 0;
    pts.forEach(p => { glyf.u16(p[0] - px); px = p[0]; });
    pts.forEach(p => { glyf.u16(p[1] - py); py = p[1]; });
  } else {
    const bs = g.comps.map(i => box[i]), bb = [Math.min(...bs.map(b => b[0])), Math.min(...bs.map(b => b[1])), Math.max(...bs.map(b => b[2])), Math.max(...bs.map(b => b[3]))];
    box.push(bb);
    mCP = Math.max(mCP, g.comps.reduce((s, i) => s + glyphs[i].np, 0)); mCC = Math.max(mCC, g.comps.reduce((s, i) => s + glyphs[i].nc, 0));
    glyf.u16(-1); bb.forEach(v => glyf.u16(v));
    g.comps.forEach((i, n) => { glyf.u16(0x0002 | 0x0004 | 0x0400 | (n < g.comps.length - 1 ? 0x0020 : 0)); glyf.u16(i); glyf.u8(0).u8(0); });
  }
  while (glyf.len % 4) glyf.u8(0);
});
loca.push(glyf.len);
const T = {};
{ const b = new Buf(); loca.forEach(o => b.u32(o)); T.loca = b; T.glyf = glyf; }
{ const b = new Buf(); b.u32(0x10000).u16(glyphs.length).u16(maxPts).u16(maxCon).u16(mCP).u16(mCC).u16(2).u16(0).u16(0).u16(0).u16(0).u16(0).u16(0).u16(0).u16(3).u16(1); T.maxp = b; }
{ const b = new Buf(); glyphs.forEach((g, i) => b.u16(g.adv).u16(box[i] ? box[i][0] : 0)); T.hmtx = b; }
const bbs = box.filter(Boolean), mm = (f, k) => bbs.reduce((s, b) => f(s, b[k]), bbs[0][k]);
const X0 = mm(Math.min, 0), Y0 = mm(Math.min, 1), X1 = mm(Math.max, 2), Y1 = mm(Math.max, 3);
{ const b = new Buf(); b.u32(0x10000).u16(ASC * PX).u16(-DESC * PX).u16(0).u16(EM).u16(X0).u16(0).u16(X1).u16(1).u16(0).u16(0).u16(0).u16(0).u16(0).u16(0).u16(0).u16(glyphs.length); T.hhea = b; }
{ const b = new Buf(); b.u32(0x10000).u32(0x10000).u32(0).u32(0x5F0F3CF5).u16(3).u16(EM).u32(0).u32(3800000000).u32(0).u32(3800000000).u16(X0).u16(Y0).u16(X1).u16(Y1).u16(0).u16(8).u16(2).u16(1).u16(0); T.head = b; }
{ const b = new Buf(); b.u16(4).u16(900).u16(BOLD ? 700 : 400).u16(5).u16(0); for (const v of [650, 700, 0, 140, 650, 700, 0, 480, 50, 260]) b.u16(v); b.u16(0); for (let i = 0; i < 10; i++) b.u8(0); b.u32(1).u32(0x01000000).u32(0).u32(0).str('SEUN').u16(0x40).u16(32).u16(0xD7A3).u16(ASC * PX).u16(-DESC * PX).u16(0).u16(ASC * PX).u16(DESC * PX).u32(1 << 19).u32(0).u16(448).u16(640).u16(0).u16(32).u16(1); T['OS/2'] = b; }
{ const names = { 1: 'JinPixel', 2: 'Regular', 3: 'JinPixel 1.0', 4: 'JinPixel', 5: 'Version 1.0', 6: 'JinPixel-Regular' }; const ks = Object.keys(names), b = new Buf(), s = new Buf(); b.u16(0).u16(ks.length).u16(6 + 12 * ks.length); ks.forEach(k => { const o = s.len; for (const c of names[k]) s.u16(c.charCodeAt(0)); b.u16(3).u16(1).u16(0x409).u16(+k).u16(s.len - o).u16(o); }); b.a.push(...s.a); T.name = b; }
{ const b = new Buf(); b.u32(0x30000).u32(0).u16(-100).u16(50).u32(0).u32(0).u32(0).u32(0).u32(0); T.post = b; }
{
  const cs = [...cmap.keys()].sort((a, b) => a - b), seg = [];
  cs.forEach(c => { const g = cmap.get(c), l = seg[seg.length - 1]; if (l && c === l.e + 1 && g - c === l.d) l.e = c; else seg.push({ s: c, e: c, d: g - c }); });
  seg.push({ s: 0xFFFF, e: 0xFFFF, d: 1 });
  const n = seg.length, p = 2 ** Math.floor(Math.log2(n)), b = new Buf();
  b.u16(0).u16(1).u16(3).u16(1).u32(12); b.u16(4).u16(16 + n * 8).u16(0).u16(n * 2).u16(p * 2).u16(Math.log2(p)).u16(n * 2 - p * 2);
  seg.forEach(s => b.u16(s.e)); b.u16(0); seg.forEach(s => b.u16(s.s)); seg.forEach(s => b.u16(s.d)); seg.forEach(() => b.u16(0)); T.cmap = b;
}
const tags = Object.keys(T).sort(), n = tags.length, p = 2 ** Math.floor(Math.log2(n)), file = new Buf();
file.u32(0x10000).u16(n).u16(p * 16).u16(Math.log2(p)).u16(n * 16 - p * 16);
const sum = a => { let s = 0; for (let i = 0; i < a.length; i += 4) s = (s + (((a[i] << 24) | ((a[i + 1] || 0) << 16) | ((a[i + 2] || 0) << 8) | (a[i + 3] || 0)) >>> 0)) >>> 0; return s; };
let off = 12 + n * 16, headOff; const body = [];
tags.forEach(t => { const a = T[t].a; file.str(t).u32(sum(a)).u32(off).u32(a.length); if (t === 'head') headOff = off; const pad = (4 - a.length % 4) % 4; body.push([a, pad]); off += a.length + pad; });
let all = file.a; body.forEach(([a, k]) => { all = all.concat(a); for (let i = 0; i < k; i++) all.push(0); });
const adj = (0xB1B0AFBA - sum(all)) >>> 0; [24, 16, 8, 0].forEach((s, i) => { all[headOff + 8 + i] = (adj >>> s) & 255; });
const out = path.join(__dirname, '../assets/fonts', BOLD ? 'JinPixel-Bold.ttf' : 'JinPixel.ttf');
fs.writeFileSync(out, Buffer.from(all)); console.log(out, all.length, 'bytes', glyphs.length, 'glyphs');
