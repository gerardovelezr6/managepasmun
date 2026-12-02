// Global conference access code: signed, expiring cookie. Uses Web Crypto so it runs in
// both the Edge middleware and Node route handlers.
export const ACCESS_COOKIE = 'mp_access';
export const ACCESS_HOURS = 72;

const enc = new TextEncoder();

function secret() {
  return process.env.ACCESS_COOKIE_SECRET || '';
}

// The access code lives in the database (advisors change it in the app). The CONFERENCE_ACCESS_CODE
// environment variable is the fallback while the database value is empty or unreachable.
let cache: { code: string; at: number } | null = null;
export function forgetCachedCode() {
  cache = null;
}
export async function currentCode(): Promise<string> {
  if (cache && Date.now() - cache.at < 10_000) return cache.code;
  let code = process.env.CONFERENCE_ACCESS_CODE || '';
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) {
    try {
      const res = await fetch(`${url}/rest/v1/access_settings?id=eq.1&select=code`, { headers: { apikey: key, Authorization: `Bearer ${key}` }, cache: 'no-store' });
      if (res.ok) {
        const rows = (await res.json()) as { code: string }[];
        if (rows[0]?.code) code = rows[0].code;
      }
    } catch {
      // keep the fallback
    }
  }
  cache = { code, at: Date.now() };
  return code;
}

async function hmac(message: string, code: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret() + '|' + code), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export async function accessConfigured() {
  return Boolean((await currentCode()) && secret());
}

export async function codeMatches(input: string) {
  return (await accessConfigured()) && safeEqual(input.trim(), await currentCode());
}

// Changing the access code (or ACCESS_COOKIE_SECRET) invalidates every existing cookie.
export async function createAccessToken() {
  const exp = Date.now() + ACCESS_HOURS * 3600 * 1000;
  return `${exp}.${await hmac(String(exp), await currentCode())}`;
}

export async function verifyAccessToken(token?: string) {
  if (!token || !(await accessConfigured())) return false;
  const [exp, sig] = token.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return safeEqual(sig, await hmac(exp, await currentCode()));
}
