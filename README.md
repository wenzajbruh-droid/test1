# Live Comment Overlay (versi web)

Overlay komentar live TikTok & YouTube untuk OBS Browser Source.

```
frontend/   halaman statis (panel kontrol + overlay)  -> deploy ke Vercel
backend/    server Node + Socket.IO                    -> deploy ke Render/Railway/VPS
```

Kenapa dipisah: Vercel hanya menjalankan serverless function singkat, jadi tidak bisa
menjaga koneksi terus-menerus ke live TikTok/YouTube. Bagian itu harus di server yang menyala terus.

## A. Jalan lokal (paling mudah)

```bash
cd backend
npm install
npm start
```
Buka `http://localhost:3000/`. Biarkan `frontend/config.js` kosong.

## B. Frontend di Vercel + backend di Render

### 1. Backend (Render)
1. Push folder proyek ini ke GitHub.
2. Render → New → Blueprint (atau Web Service), pilih repo. `render.yaml` sudah disiapkan
   (root `backend`, build `npm install`, start `npm start`).
3. Isi environment variable:
   - `ADMIN_KEY` = kata sandi buatan sendiri (wajib, supaya orang lain tidak bisa memakai panel)
   - `ALLOWED_ORIGIN` = alamat Vercel kamu, mis. `https://nama-proyek.vercel.app`
4. Catat alamat backend, mis. `https://live-comment-overlay-backend.onrender.com`.

### 2. Frontend (Vercel)
1. Edit `frontend/config.js`:
   ```js
   window.BACKEND_URL = 'https://live-comment-overlay-backend.onrender.com';
   ```
2. Vercel → Add New Project → pilih repo → **Root Directory: `frontend`**,
   Framework Preset: Other, tanpa build command.
3. Buka alamat Vercel, isi **Kunci admin** (sama dengan `ADMIN_KEY`), lalu hubungkan TikTok/YouTube.
4. Salin URL overlay dari panel ke OBS Browser Source (lebar 500, tinggi 800).

### Catatan penting
- Paket gratis Render tidur saat tidak dipakai (bangun ±30–60 detik). Buka panel dulu
  sebelum mulai live, atau pakai paket berbayar.
- TikTok kadang memblokir IP datacenter. Jika koneksi TikTok gagal terus di Render,
  jalankan backend di komputer sendiri (opsi A) atau di VPS lain.
- Library `tiktok-live-connector` dan `youtube-chat` tidak resmi dan bisa rusak jika
  platform berubah. Update paket secara berkala.

## Parameter URL overlay

| Parameter | Fungsi |
|-----------|--------|
| `server`  | Alamat backend (diisi otomatis oleh panel) |
| `max`     | Jumlah pesan maksimum (default 30) |
| `size`    | Ukuran font (px) |
| `ttl`     | Hapus pesan otomatis setelah N detik |
| `sound=1` | Bunyi saat gift |
| `events=0`| Sembunyikan follow/like |
| `join=1`  | Tampilkan event join |
| `bg=1`    | Latar gelap untuk pratinjau |
| `demo=1`  | Data dummy untuk tes tampilan |
