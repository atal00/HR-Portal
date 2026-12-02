import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { rateLimiter } from '@/lib/rate-limit';

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || '127.0.0.1';

    // Rate limit: max 15 verification lookups per minute per IP
    const rateCheck = rateLimiter.check(`verify:${ip}`, 15, 60 * 1000);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          status: 'RATE_LIMITED',
          error: `Verification rate limit exceeded. Please wait ${rateCheck.resetSeconds} seconds before trying again.`,
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(rateCheck.resetSeconds),
          },
        }
      );
    }

    const body = await req.json().catch(() => null);
    const rawId = typeof body?.verificationId === 'string' ? body.verificationId.trim().toUpperCase() : '';

    if (!rawId || rawId.length < 5 || rawId.length > 100) {
      return NextResponse.json(
        { status: 'NOT_FOUND', error: 'Please enter a valid Verification ID (minimum 5 characters).' },
        { status: 400 }
      );
    }

    const userAgent = req.headers.get('user-agent') || 'Browser';
    const result = await db.verification.verifyPublic(rawId, ip, userAgent);

    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    });
  } catch (error: any) {
    return NextResponse.json({ status: 'NOT_FOUND', error: error.message || 'Verification failed' }, { status: 500 });
  }
}
