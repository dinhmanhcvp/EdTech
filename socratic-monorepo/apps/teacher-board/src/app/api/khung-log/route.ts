import { NextRequest, NextResponse } from 'next/server';

// shortcut: giữ báo cáo đo khung trong bộ nhớ máy chủ (mất khi khởi động lại), đủ để kiểm khung lúc lắp đặt
let last: unknown = null;

export async function POST(req: NextRequest) {
  const body = await req.text();
  if (body.length > 400_000) return NextResponse.json({ error: 'too_large' }, { status: 413 });
  try {
    last = { at: new Date().toISOString(), report: JSON.parse(body) };
  } catch {
    return NextResponse.json({ error: 'bad_json' }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}

export async function GET() {
  return NextResponse.json(last ?? { report: null });
}
