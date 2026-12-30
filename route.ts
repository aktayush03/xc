import { db } from '@/lib/supabase';
import { NextRequest, NextResponse } from 'next/server';
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code');
  const ok = code && !(await (await db()).auth.exchangeCodeForSession(code)).error;
  return NextResponse.redirect(new URL(ok ? '/dashboard' : '/login?m=That link is invalid or expired.', process.env.SITE_URL));
}
