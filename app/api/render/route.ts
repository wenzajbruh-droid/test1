import { createSandbox, addBundleToSandbox, renderMediaOnVercel, getRenderProgress } from '../../../vendor/remotion-vercel.mjs';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
// Batas paket Hobby Vercel: maksimal 300 detik
export const maxDuration = 300;

// Render di Vercel Sandbox memakai mode detached (versi @remotion/vercel ini tidak punya mode blob untuk mode biasa),
// lalu server menunggu sampai selesai dan mengembalikan URL video.
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    // Batasi panjang kode dari klien; kosong berarti pakai contoh bawaan
    const code = typeof body.code === 'string' ? body.code.slice(0, 5000) : '';
    const sandbox = await createSandbox();
    await addBundleToSandbox({ sandbox, bundleDir: './build' });

    const { sandboxId, cmdId } = await renderMediaOnVercel({
      sandbox,
      compositionId: 'CodeTyping',
      inputProps: { code: code || undefined },
      detached: true,
      vercelBlob: {
        blobToken: process.env.BLOB_READ_WRITE_TOKEN!,
        access: 'public',
      },
    });

    for (;;) {
      const p = await getRenderProgress({ sandboxId, cmdId });
      if (p.stage === 'done') return NextResponse.json({ success: true, url: p.url });
      if (p.stage === 'error') throw new Error(p.message);
      if (p.stage === 'expired') throw new Error('Render kedaluwarsa');
      await new Promise((r) => setTimeout(r, 2000));
    }
  } catch (error) {
    console.error('[RENDER_ERROR]', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
