import { createSandbox, addBundleToSandbox, renderMediaOnVercel } from '../../../../vendor/remotion-vercel.mjs';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 300;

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

    return NextResponse.json({ sandboxId, cmdId });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Render failed' },
      { status: 500 }
    );
  }
}
