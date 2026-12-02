import React from 'react';
import { cookies, headers } from 'next/headers';
import { db } from '@/lib/db';
import {
  QR_ERROR_COOKIE_NAME,
  QR_VERIFY_COOKIE_NAME,
  verifySignedQrCookieValue,
} from '@/lib/verification-token';
import { VerifyClient } from '@/components/verify/VerifyClient';

export const dynamic = 'force-dynamic';

export default async function VerificationLandingPage() {
  const cookieStore = await cookies();
  const headerStore = await headers();

  const qrCookie = cookieStore.get(QR_VERIFY_COOKIE_NAME)?.value;
  const errorCookie = cookieStore.get(QR_ERROR_COOKIE_NAME)?.value;

  if (qrCookie) {
    const verificationId = verifySignedQrCookieValue(qrCookie);
    if (verificationId) {
      const ip = headerStore.get('x-forwarded-for')?.split(',')[0].trim() || '127.0.0.1';
      const userAgent = headerStore.get('user-agent') || 'QR-Scanner';
      const result = await db.verification.verifyPublic(verificationId, ip, userAgent);

      return <VerifyClient initialResult={result} fromQrScan={true} />;
    }

    return (
      <VerifyClient
        initialError="Your QR verification session expired. Please scan the document QR code again or enter the Verification ID below."
      />
    );
  }

  if (errorCookie) {
    const message =
      errorCookie === 'rate_limited'
        ? 'Too many QR verification attempts. Please wait a minute and try again.'
        : 'Invalid or tampered QR verification link. Please scan an official Varsaka Labs QR code or enter the Verification ID below.';

    return <VerifyClient initialError={message} />;
  }

  return <VerifyClient />;
}
