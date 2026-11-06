// tiktok-live-connector v1 (CommonJS) -> aman di Vercel
const { WebcastPushConnection } = require('tiktok-live-connector');

module.exports = function handler(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const username = (url.searchParams.get('username') || '').replace('@', '').trim();

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no'
  });
  const send = (event, data) => { try { res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`); } catch (e) {} };
  send('hello', {});

  if (!username) { send('fail', { message: 'Username kosong' }); return res.end(); }

  let conn;
  try {
    conn = new WebcastPushConnection(username);
  } catch (err) {
    console.error('init error:', err && err.stack);
    send('fail', { message: 'Init gagal: ' + ((err && err.message) || err) });
    return res.end();
  }

  conn.connect()
    .then(state => send('connected', { roomId: state.roomId }))
    .catch(err => {
      console.error('connect error:', err && (err.stack || err));
      send('fail', { message: String((err && err.message) || err) });
      res.end();
    });

  conn.on('chat', d => send('chat', {
    user: d.uniqueId || d.nickname || 'unknown',
    avatar: d.profilePictureUrl || '',
    comment: d.comment
  }));

  conn.on('gift', d => {
    if (d.giftType === 1 && !d.repeatEnd) return; // streak belum selesai
    send('gift', {
      user: d.uniqueId || d.nickname || 'unknown',
      avatar: d.profilePictureUrl || '',
      giftName: d.giftName || 'Gift',
      count: d.repeatCount || 1
    });
  });

  conn.on('streamEnd', () => send('streamEnd', {}));
  conn.on('disconnected', () => send('streamEnd', {}));

  const ping = setInterval(() => { try { res.write(': ping\n\n'); } catch (e) {} }, 15000);
  req.on('close', () => {
    clearInterval(ping);
    try { conn.disconnect(); } catch (e) {}
  });
};
