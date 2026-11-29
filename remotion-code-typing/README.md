# Remotion Code Typing (Vercel Sandbox)

Render video "code typing" on-demand, simpan ke Vercel Blob, unduh via tombol Download.

## Dev
```bash
npm install
npm run bundle
npm run dev
```

## Deploy
1. Push ke GitHub → import di Vercel.
2. Storage → Create Blob Store → Connect to project → Redeploy.
3. Pastikan `BLOB_READ_WRITE_TOKEN` ada di env.
4. Bundle Remotion dibuat via `npm run bundle` sebelum `next build`.
