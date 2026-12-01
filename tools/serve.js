/* 로컬 확인용 정적 서버: node tools/serve.js [포트]  (GitHub Pages 처럼 /하위경로/ 에서도 열어 볼 수 있다) */
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), port = +process.argv[2] || 8123, sub = '/jini-adventure/';
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.png': 'image/png' };
http.createServer((q, s) => {
  let p = decodeURIComponent(q.url.split('?')[0]);
  if (p === '/') { s.writeHead(302, { Location: sub }); return s.end(); }
  if (!p.startsWith(sub)) { s.writeHead(404); return s.end('404'); }
  p = p.slice(sub.length) || 'index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end('404'); }
  s.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s);
}).listen(port, '127.0.0.1', () => console.log('http://localhost:' + port + sub));
