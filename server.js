// Untuk dijalankan lokal / Render / Railway: npm start
const http = require('http');
const fs = require('fs');
const path = require('path');
const events = require('./api/events');

const PORT = process.env.PORT || 3000;

http.createServer((req, res) => {
  if (req.url.startsWith('/events') || req.url.startsWith('/api/events')) return events(req, res);
  fs.readFile(path.join(__dirname, 'index.html'), (err, html) => {
    if (err) { res.writeHead(404); return res.end('index.html tidak ditemukan'); }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  });
}).listen(PORT, () => console.log(`Overlay berjalan di http://localhost:${PORT}`));
