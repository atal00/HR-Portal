import { NextResponse } from 'next/server';
import { QR_ERROR_COOKIE_NAME, QR_VERIFY_COOKIE_NAME } from '@/lib/verification-token';

export async function POST() {
  const res = NextResponse.json({ cleared: true });
  res.cookies.delete({ name: QR_VERIFY_COOKIE_NAME, path: '/verify' });
  res.cookies.delete({ name: QR_ERROR_COOKIE_NAME, path: '/verify' });
  return res;
}
