import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';
export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const s = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: { getAll: () => req.cookies.getAll(), setAll: (all) => {
      all.forEach(c => req.cookies.set(c.name, c.value));
      res = NextResponse.next({ request: req });
      all.forEach(c => res.cookies.set(c.name, c.value, c.options));
    } },
  });
  const { data } = await s.auth.getUser();
  if (!data.user) return NextResponse.redirect(new URL('/login', req.url));
  return res;
}
export const config = { matcher: ['/dashboard/:path*'] };
