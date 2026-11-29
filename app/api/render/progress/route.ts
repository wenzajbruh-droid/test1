import { getRenderProgress } from '../../../../vendor/remotion-vercel.mjs';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const sandboxId = searchParams.get('sandboxId');
  const cmdId = searchParams.get('cmdId');
  if (!sandboxId || !cmdId) {
    return NextResponse.json({ error: 'Missing params' }, { status: 400 });
  }

  const p = await getRenderProgress({ sandboxId, cmdId });

  if (p.stage === 'done') return NextResponse.json({ status: 'done', url: p.url });
  if (p.stage === 'error') return NextResponse.json({ status: 'error', error: p.message }, { status: 500 });
  if (p.stage === 'expired') return NextResponse.json({ status: 'expired' }, { status: 410 });
  return NextResponse.json({ status: 'rendering', overallProgress: p.overallProgress });
}
