// Live Comment Overlay (versi web)
// Backend: Express + Socket.IO + tiktok-live-connector + youtube-chat
const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');

const PORT = process.env.PORT || 3000;
// ALLOWED_ORIGIN: alamat frontend (mis. https://nama.vercel.app), pisahkan koma. Kosong = semua.
const ORIGINS = (process.env.ALLOWED_ORIGIN || '*').split(',').map((s) => s.trim());
// ADMIN_KEY: kata sandi untuk menghubungkan/memutus platform. Kosong = tanpa kunci (hanya untuk lokal).
const ADMIN_KEY = process.env.ADMIN_KEY || '';

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: ORIGINS.includes('*') ? '*' : ORIGINS } });

app.get('/health', (_req, res) => res.json({ ok: true }));
// Mode lokal: backend sekaligus menyajikan folder frontend
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// ---------- Emoji bawaan TikTok: [kode] -> Unicode ----------
const TIKTOK_EMOJI = {
  smile: '🙂', happy: '😄', angry: '😠', cry: '😢', laughcry: '😂', joyful: '😆',
  wink: '😉', love: '😍', lovely: '🥰', kiss: '😘', cool: '😎', cute: '🥺',
  shock: '😱', surprised: '😮', wow: '😲', sleep: '😴', think: '🤔', scream: '😱',
  proud: '😌', embarrassed: '😳', sad: '😞', blush: '😊', thumbsup: '👍',
  clap: '👏', pray: '🙏', fire: '🔥', heart: '❤️', rose: '🌹', party: '🥳',
  evil: '😈', complacent: '😏', rage: '🤬', cutecry: '🥹', disdain: '😒',
  lol: '🤣', funny: '😜', nap: '😪', scowl: '😤', stun: '😵', yummy: '😋'
};
const unknownEmojiCodes = new Set(); // untuk diagnostik

function convertEmojiCodes(text) {
  return String(text || '').replace(/\[([a-z0-9_]+)\]/gi, (m, code) => {
    const hit = TIKTOK_EMOJI[code.toLowerCase()];
    if (hit) return hit;
    unknownEmojiCodes.add(code.toLowerCase());
    return m;
  });
}

// Pecah komentar jadi segmen teks/gambar (emote kreator TikTok)
function buildSegments(comment, emotes) {
  const text = convertEmojiCodes(comment);
  if (!emotes || !emotes.length) return [{ t: 'text', v: text }];
  const list = emotes
    .filter((e) => e && e.emoteImageUrl || (e && e.image && e.image.imageUrl))
    .map((e) => ({
      at: Number(e.placeInComment) || 0,
      url: e.emoteImageUrl || e.image.imageUrl
    }))
    .sort((a, b) => a.at - b.at);
  const out = [];
  let last = 0;
  for (const e of list) {
    const at = Math.min(Math.max(e.at, last), text.length);
    if (at > last) out.push({ t: 'text', v: text.slice(last, at) });
    out.push({ t: 'img', v: e.url });
    last = at;
  }
  if (last < text.length) out.push({ t: 'text', v: text.slice(last) });
  return out;
}

// ---------- Koneksi ----------
const sessions = { tiktok: null, youtube: null };

function status(platform, state, detail = '') {
  io.emit('status', { platform, state, detail });
  console.log(`[${platform}] ${state} ${detail}`);
}

function stop(platform) {
  const s = sessions[platform];
  if (!s) return;
  try { s.stop(); } catch (_) {}
  sessions[platform] = null;
}

// ----- TikTok -----
function startTikTok(username) {
  stop('tiktok');
  let WebcastPushConnection;
  try {
    ({ WebcastPushConnection } = require('tiktok-live-connector'));
  } catch (e) {
    return status('tiktok', 'error', 'Paket tiktok-live-connector belum terpasang (npm install)');
  }
  const uid = String(username || '').replace(/^@/, '').trim();
  if (!uid) return status('tiktok', 'error', 'Username kosong');

  const conn = new WebcastPushConnection(uid);
  let closed = false;
  let retryTimer = null;

  const connect = () => {
    status('tiktok', 'connecting', '@' + uid);
    conn.connect()
      .then(() => status('tiktok', 'connected', '@' + uid))
      .catch((err) => {
        status('tiktok', 'error', String(err && err.message || err));
        if (!closed) retryTimer = setTimeout(connect, 10000); // reconnect otomatis
      });
  };

  conn.on('chat', (d) => {
    io.emit('chat', {
      platform: 'tiktok',
      user: d.nickname || d.uniqueId,
      avatar: d.profilePictureUrl,
      segments: buildSegments(d.comment, d.emotes)
    });
  });
  conn.on('gift', (d) => {
    if (d.giftType === 1 && !d.repeatEnd) return; // abaikan streak yang belum selesai
    io.emit('gift', {
      platform: 'tiktok',
      user: d.nickname || d.uniqueId,
      avatar: d.profilePictureUrl,
      gift: d.giftName,
      icon: d.giftPictureUrl,
      count: d.repeatCount || 1,
      diamonds: (d.diamondCount || 0) * (d.repeatCount || 1)
    });
  });
  conn.on('follow', (d) => io.emit('follow', { platform: 'tiktok', user: d.nickname || d.uniqueId }));
  conn.on('member', (d) => io.emit('join', { platform: 'tiktok', user: d.nickname || d.uniqueId }));
  conn.on('like', (d) => io.emit('like', {
    platform: 'tiktok', user: d.nickname || d.uniqueId, count: d.likeCount, total: d.totalLikeCount
  }));
  conn.on('roomUser', (d) => io.emit('viewers', { platform: 'tiktok', count: d.viewerCount }));
  conn.on('streamEnd', () => status('tiktok', 'ended', 'Live berakhir'));
  conn.on('disconnected', () => {
    status('tiktok', 'disconnected');
    if (!closed) retryTimer = setTimeout(connect, 5000);
  });

  sessions.tiktok = {
    stop() { closed = true; clearTimeout(retryTimer); try { conn.disconnect(); } catch (_) {} }
  };
  connect();
}

// ----- YouTube -----
function startYouTube(input) {
  stop('youtube');
  let LiveChat;
  try {
    ({ LiveChat } = require('youtube-chat'));
  } catch (e) {
    return status('youtube', 'error', 'Paket youtube-chat belum terpasang (npm install)');
  }
  let raw = String(input || '').trim();
  if (!raw) return status('youtube', 'error', 'ID / URL kosong');

  // Terima URL penuh atau ID video langsung
  const m = raw.match(/[?&]v=([\w-]{11})/) || raw.match(/youtu\.be\/([\w-]{11})/) || raw.match(/\/live\/([\w-]{11})/);
  const opts = m ? { liveId: m[1] }
    : raw.startsWith('UC') ? { channelId: raw }
    : { liveId: raw };

  const chat = new LiveChat(opts);
  chat.on('start', (id) => status('youtube', 'connected', id));
  chat.on('end', () => status('youtube', 'ended', 'Live berakhir'));
  chat.on('error', (err) => status('youtube', 'error', String(err && err.message || err)));
  chat.on('chat', (item) => {
    const segments = (item.message || []).map((p) =>
      p.url ? { t: 'img', v: p.url } : { t: 'text', v: p.text || p.emojiText || '' }
    );
    const payload = {
      platform: 'youtube',
      user: item.author && item.author.name,
      avatar: item.author && item.author.thumbnail && item.author.thumbnail.url,
      segments,
      badges: {
        owner: !!item.isOwner, mod: !!item.isModerator,
        member: !!item.isMembership, verified: !!item.isVerified
      }
    };
    if (item.superchat) {
      io.emit('superchat', { ...payload, amount: item.superchat.amount, color: item.superchat.color });
    } else {
      io.emit('chat', payload);
    }
  });

  chat.start().then((ok) => {
    if (!ok) status('youtube', 'error', 'Live tidak ditemukan / belum mulai');
  });
  sessions.youtube = { stop() { try { chat.stop(); } catch (_) {} } };
  status('youtube', 'connecting', raw);
}

// ---------- Socket.IO ----------
io.on('connection', (socket) => {
  // Overlay (hanya menerima) tidak perlu kunci; panel kontrol wajib kunci bila ADMIN_KEY diisi
  const isAdmin = () => !ADMIN_KEY || (socket.handshake.auth && socket.handshake.auth.key) === ADMIN_KEY;
  const guard = (fn) => (...args) => {
    if (!isAdmin()) return socket.emit('status', { platform: 'tiktok', state: 'error', detail: 'Kunci admin salah' });
    fn(...args);
  };

  socket.on('connect-platform', guard(({ platform, id }) => {
    if (platform === 'tiktok') startTikTok(id);
    else if (platform === 'youtube') startYouTube(id);
  }));
  socket.on('disconnect-platform', guard(({ platform }) => {
    stop(platform);
    status(platform, 'disconnected');
  }));
  socket.on('overlay-command', guard((cmd) => io.emit('overlay-command', cmd))); // clear, dll
  socket.on('diagnostics', guard(() => {
    socket.emit('diagnostics', { unknownEmojiCodes: [...unknownEmojiCodes] });
  }));
});

server.listen(PORT, () => {
  console.log(`Kontrol : http://localhost:${PORT}/`);
  console.log(`Overlay : http://localhost:${PORT}/overlay.html   (pakai di OBS Browser Source)`);
  if (!ADMIN_KEY) console.log('Peringatan: ADMIN_KEY belum diisi. Isi sebelum dipasang di internet.');
});
