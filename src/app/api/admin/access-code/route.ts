import { NextRequest, NextResponse } from 'next/server';
import { adminClient, requireHighCommand } from '@/lib/serverAdmin';
import { ACCESS_COOKIE, ACCESS_HOURS, createAccessToken, currentCode, forgetCachedCode } from '@/lib/access';

// The website access code. Only advisors can see or change it. It is stored where only the server can read it.
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function GET(req: NextRequest) {
  const caller = await requireHighCommand(req);
  if (!caller || caller.role !== 'advisor') return fail('Advisors only', 403);
  forgetCachedCode();
  return NextResponse.json({ code: await currentCode() });
}

export async function PUT(req: NextRequest) {
  try {
    const caller = await requireHighCommand(req);
    if (!caller || caller.role !== 'advisor') return fail('Advisors only', 403);
    const { code } = await req.json();
    const next = String(code ?? '').trim();
    if (next.length < 4) return fail('The access code must be at least 4 characters');
    if (next.length > 64) return fail('The access code is too long');
    const { data, error } = await adminClient()
      .from('access_settings')
      .upsert({ id: 1, code: next, updated_at: new Date().toISOString(), updated_by: caller.id })
      .select('code');
    if (error) return fail(error.message, 500);
    if (!data?.length) return fail('The code was not saved', 500);
    forgetCachedCode();
    // Everyone else's saved access is now invalid; keep this advisor in so they are not locked out of the page they are on.
    const res = NextResponse.json({ ok: true });
    res.cookies.set(ACCESS_COOKIE, await createAccessToken(), { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: ACCESS_HOURS * 3600 });
    return res;
  } catch (e: any) {
    return fail(e.message, 500);
  }
}
