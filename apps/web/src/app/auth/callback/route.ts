import type { EmailOtpType } from '@supabase/supabase-js';
import { NextResponse, type NextRequest } from 'next/server';
import { createUserClient } from '@/lib/supabase/server';

/** Куда вернуть после входа: только пути этого же сайта. */
function safeNext(next: string | null): string {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/me';
}

/**
 * Возврат из письма со ссылкой для входа. Поддерживает оба формата Supabase:
 * ?code=… (стандартное письмо) и ?token_hash=…&type=… (своё письмо с шаблоном).
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  const next = safeNext(searchParams.get('next'));

  const db = await createUserClient();
  let ok = false;
  if (db && code) {
    ok = !(await db.auth.exchangeCodeForSession(code)).error;
  } else if (db && tokenHash && type) {
    ok = !(await db.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  }

  const url = request.nextUrl.clone();
  url.search = '';
  if (ok) {
    url.pathname = next;
  } else {
    url.pathname = '/login';
    url.searchParams.set('error', 'link');
  }
  return NextResponse.redirect(url);
}
