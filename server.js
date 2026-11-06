const http = require('http');
const fs = require('fs');
const path = require('path');
const { TikTokLiveConnection, WebcastEvent } = require('tiktok-live-connector');

const PORT = process.env.PORT || 3000;

function pick(d) {
  const u = d.user || {};
  const pic = u.profilePicture || {};
  return {
    uniqueId: u.uniqueId || d.uniqueId || 'unknown',
    avatar: (pic.url && pic.url[0]) || (pic.urls && pic.urls[0]) || d.profilePictureUrl || ''
  };
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (url.pathname === '/events') {
    const username = (url.searchParams.get('username') || '').replace('@', '').trim();
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': '*'
    });
    const send = (event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

    if (!username) { send('fail', { message: 'Username kosong' }); return res.end(); }

    const conn = new TikTokLiveConnection(username);

    conn.connect()
      .then(state => send('connected', { roomId: state.roomId }))
      .catch(err => { send('fail', { message: String(err.message || err) }); res.end(); });

    conn.on(WebcastEvent.CHAT, d => {
      const p = pick(d);
      send('chat', { user: p.uniqueId, avatar: p.avatar, comment: d.comment });
    });

    conn.on(WebcastEvent.GIFT, d => {
      const gd = d.giftDetails || {};
      const giftType = gd.giftType ?? d.giftType;
      const repeatEnd = d.repeatEnd;
      // Gift beruntun: kirim hanya saat selesai; gift biasa: langsung
      if (giftType === 1 && !repeatEnd) return;
      const p = pick(d);
      send('gift', {
        user: p.uniqueId,
        avatar: p.avatar,
        giftName: gd.giftName || d.giftName || 'Gift',
        count: d.repeatCount || 1
      });
    });

    conn.on(WebcastEvent.STREAM_END, () => send('streamEnd', {}));
    conn.on('disconnected', () => { try { send('streamEnd', {}); } catch (e) {} });

    const ping = setInterval(() => res.write(': ping\n\n'), 20000);
    req.on('close', () => {
      clearInterval(ping);
      try { conn.disconnect(); } catch (e) {}
    });
    return;
  }

  // Sajikan index.html
  fs.readFile(path.join(__dirname, 'index.html'), (err, html) => {
    if (err) { res.writeHead(404); return res.end('index.html tidak ditemukan'); }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  });
});

server.listen(PORT, () => console.log(`Overlay berjalan di http://localhost:${PORT}`));
