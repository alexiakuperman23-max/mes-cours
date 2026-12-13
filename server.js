// Petit serveur pour « Piloter un projet UX » : sert la présentation
// et relaie en direct les votes des téléphones (WebSocket, sans dépendance).
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const PUB = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent((req.url || '/').split('?')[0]);
  // /lundi -> /lundi/ (pour que deck.js et les musiques se chargent)
  if (/^\/[a-z]+$/.test(p) && fs.existsSync(path.join(PUB, p, 'index.html'))) { res.writeHead(301, { Location: p + '/' }); return res.end(); }
  // /nonverbal : cours stocke dans le dossier « nonverbal » a la racine du depot
  let BASE = PUB;
  if (p === '/nonverbal') { res.writeHead(301, { Location: '/nonverbal/' }); return res.end(); }
  if (p.startsWith('/nonverbal/')) { BASE = path.join(__dirname, 'nonverbal'); p = p.slice('/nonverbal'.length); }
  if (p.endsWith('/')) p += 'index.html';
  const file = path.normalize(path.join(BASE, p));
  if (!file.startsWith(BASE)) { res.writeHead(403); return res.end(); }
  const type = TYPES[path.extname(file)] || 'application/octet-stream';
  // Videos : lecture par plages (necessaire a Safari et aux telephones)
  if (path.extname(file) === '.mp4') {
    fs.stat(file, (err, st) => {
      if (err || !st.isFile()) { res.writeHead(404); return res.end('Introuvable'); }
      const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
      if (!m) {
        res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Accept-Ranges': 'bytes' });
        return fs.createReadStream(file).pipe(res);
      }
      const a = m[1] === '' ? Math.max(0, st.size - Number(m[2])) : Number(m[1]);
      const b = m[1] === '' || m[2] === '' ? st.size - 1 : Math.min(Number(m[2]), st.size - 1);
      if (a > b || a >= st.size) { res.writeHead(416, { 'Content-Range': 'bytes */' + st.size }); return res.end(); }
      res.writeHead(206, { 'Content-Type': type, 'Content-Range': 'bytes ' + a + '-' + b + '/' + st.size, 'Content-Length': b - a + 1, 'Accept-Ranges': 'bytes' });
      fs.createReadStream(file, { start: a, end: b }).pipe(res);
    });
    return;
  }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Introuvable'); }
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

// ---- WebSocket minimal ----
const rooms = new Map(); // nom -> Map(id -> {sock, p})
const frame = (str) => {
  const b = Buffer.from(str);
  let h;
  if (b.length < 126) h = Buffer.from([0x81, b.length]);
  else if (b.length < 65536) { h = Buffer.alloc(4); h[0] = 0x81; h[1] = 126; h.writeUInt16BE(b.length, 2); }
  else { h = Buffer.alloc(10); h[0] = 0x81; h[1] = 127; h.writeBigUInt64BE(BigInt(b.length), 2); }
  return Buffer.concat([h, b]);
};
const send = (sock, obj) => { try { if (!sock.destroyed) sock.write(frame(JSON.stringify(obj))); } catch (e) {} };

server.on('upgrade', (req, sock) => {
  const u = new URL(req.url, 'http://x');
  const key = req.headers['sec-websocket-key'];
  if (u.pathname !== '/ws' || !key) return sock.destroy();
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  sock.setNoDelay(true);
  sock.setKeepAlive(true, 20000);

  const name = (u.searchParams.get('room') || 'cours').slice(0, 40);
  if (!rooms.has(name)) rooms.set(name, new Map());
  const room = rooms.get(name);
  const id = crypto.randomBytes(6).toString('hex');
  room.set(id, { sock, p: {} });
  send(sock, { t: 'hello', you: id, peers: [...room.entries()].map(([i, v]) => ({ id: i, p: v.p })) });

  const bye = () => {
    if (!room.has(id)) return;
    room.delete(id);
    for (const [, v] of room) send(v.sock, { t: 'l', peer: id });
    if (!room.size) rooms.delete(name);
  };

  let buf = Buffer.alloc(0), parts = [];
  sock.on('data', (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    while (buf.length >= 2) {
      const fin = buf[0] & 0x80, op = buf[0] & 0x0f, masked = buf[1] & 0x80;
      let len = buf[1] & 0x7f, off = 2;
      if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
      if (len > 1e6) return sock.destroy();
      const mk = masked ? 4 : 0;
      if (buf.length < off + mk + len) return;
      let data = buf.subarray(off + mk, off + mk + len);
      if (masked) { const m = buf.subarray(off, off + 4); data = Buffer.from(data.map((b, i) => b ^ m[i % 4])); }
      buf = buf.subarray(off + mk + len);
      if (op === 0x8) { bye(); return sock.end(); }
      if (op === 0x9) { try { sock.write(Buffer.concat([Buffer.from([0x8a, data.length]), data])); } catch (e) {} continue; }
      if (op === 0xa) continue;
      if (op === 0x1 || op === 0x0) {
        parts.push(data);
        if (!fin) continue;
        const txt = Buffer.concat(parts).toString('utf8'); parts = [];
        let m; try { m = JSON.parse(txt); } catch (e) { continue; }
        if (m && m.t === 'p' && m.p && typeof m.p === 'object') {
          const me = room.get(id); if (!me) continue;
          me.p = m.p;
          for (const [i, v] of room) if (i !== id) send(v.sock, { t: 'u', peer: id, p: m.p });
        }
      }
    }
  });
  sock.on('close', bye);
  sock.on('error', bye);
});

server.listen(PORT, () => console.log('Présentation prête sur le port ' + PORT));
