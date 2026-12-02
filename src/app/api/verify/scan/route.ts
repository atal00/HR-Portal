import { NextRequest, NextResponse } from 'next/server';
import { rateLimiter } from '@/lib/rate-limit';
import { getPublicVerificationBaseUrl } from '@/lib/utils';
import {
  QR_ERROR_COOKIE_NAME,
  QR_VERIFY_COOKIE_NAME,
  createSignedQrCookieValue,
  verifySignedQrToken,
} from '@/lib/verification-token';

function resolveOrigin(req: NextRequest): string {
  const forwardedHost = req.headers.get('x-forwarded-host')?.split(',')[0].trim();
  const host = forwardedHost || req.headers.get('host')?.split(',')[0].trim();
  const forwardedProto = req.headers.get('x-forwarded-proto')?.split(',')[0].trim();

  if (host) {
    const proto = forwardedProto || (host.includes('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https');
    return `${proto}://${host}`;
  }
  return getPublicVerificationBaseUrl();
}

export async function GET(req: NextRequest) {
  const origin = resolveOrigin(req);
  const isHttps = origin.startsWith('https://');
  const redirectUrl = new URL('/verify', origin);

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || '127.0.0.1';
  const rateCheck = rateLimiter.check(`verify-scan:${ip}`, 20, 60 * 1000);
  if (!rateCheck.allowed) {
    const res = NextResponse.redirect(redirectUrl, { status: 302 });
    res.cookies.set(QR_ERROR_COOKIE_NAME, 'rate_limited', {
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttps,
      path: '/verify',
      maxAge: 30,
    });
    res.cookies.delete({ name: QR_VERIFY_COOKIE_NAME, path: '/verify' });
    return res;
  }

  const token = req.nextUrl.searchParams.get('t') || '';
  const verificationId = verifySignedQrToken(token);

  const res = NextResponse.redirect(redirectUrl, { status: 302 });

  if (!verificationId) {
    res.cookies.set(QR_ERROR_COOKIE_NAME, 'invalid_qr', {
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttps,
      path: '/verify',
      maxAge: 30,
    });
    res.cookies.delete({ name: QR_VERIFY_COOKIE_NAME, path: '/verify' });
    return res;
  }

  const cookieVal = createSignedQrCookieValue(verificationId, 30);
  res.cookies.set(QR_VERIFY_COOKIE_NAME, cookieVal, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    path: '/verify',
    maxAge: 30,
  });
  res.cookies.delete({ name: QR_ERROR_COOKIE_NAME, path: '/verify' });

  return res;
}
