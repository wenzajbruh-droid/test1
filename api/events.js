// tiktok-live-connector v2 hanya ESM -> harus dimuat dengan import() dinamis
let libPromise;
const loadLib = () => (libPromise ||= import('tiktok-live-connector'));

function pick(d) {
  const u = d.user || {};
  const pic = u.profilePicture || {};
  return {
    uniqueId: u.uniqueId || d.uniqueId || 'unknown',
    avatar: (pic.url && pic.url[0]) || (pic.urls && pic.urls[0]) || d.profilePictureUrl || ''
  };
}

module.exports = async function handler(req, res) {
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

  let TikTokLiveConnection, WebcastEvent;
  try {
    ({ TikTokLiveConnection, WebcastEvent } = await loadLib());
  } catch (err) {
    send('fail', { message: 'Gagal memuat library: ' + ((err && err.message) || err) });
    return res.end();
  }

  let conn;
  try {
    conn = new TikTokLiveConnection(username, {
      processInitialData: true,
      fetchRoomInfoOnConnect: true,
      enableExtendedGiftInfo: false
    });
  } catch (err) {
    console.error('TikTokLiveConnection init error:', err && err.stack);
    send('fail', { message: 'Init gagal: ' + ((err && err.message) || err) });
    return res.end();
  }

  conn.connect()
    .then(state => send('connected', { roomId: state.roomId }))
    .catch(err => { send('fail', { message: String((err && err.message) || err) }); res.end(); });

  conn.on(WebcastEvent.CHAT, d => {
    const p = pick(d);
    send('chat', { user: p.uniqueId, avatar: p.avatar, comment: d.comment });
  });

  conn.on(WebcastEvent.GIFT, d => {
    const gd = d.giftDetails || {};
    const giftType = gd.giftType ?? d.giftType;
    if (giftType === 1 && !d.repeatEnd) return;
    const p = pick(d);
    send('gift', { user: p.uniqueId, avatar: p.avatar, giftName: gd.giftName || d.giftName || 'Gift', count: d.repeatCount || 1 });
  });

  conn.on(WebcastEvent.STREAM_END, () => send('streamEnd', {}));

  const ping = setInterval(() => { try { res.write(': ping\n\n'); } catch (e) {} }, 15000);
  req.on('close', () => {
    clearInterval(ping);
    try { conn.disconnect(); } catch (e) {}
  });
};
