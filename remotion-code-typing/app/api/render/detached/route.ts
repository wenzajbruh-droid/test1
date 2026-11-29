import { createSandbox, addBundleToSandbox, renderMediaOnVercel } from '@remotion/vercel';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 300;

export async function POST() {
  try {
    const sandbox = await createSandbox();
    await addBundleToSandbox({ sandbox, bundleDir: './build' });

    const { sandboxId, cmdId } = await renderMediaOnVercel({
      sandbox,
      compositionId: 'CodeTyping',
      inputProps: {},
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
