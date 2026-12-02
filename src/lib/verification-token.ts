import crypto from 'crypto';
import { getSessionSecret } from './auth';

export const QR_VERIFY_COOKIE_NAME = 'varsaka_qr_verify';
export const QR_ERROR_COOKIE_NAME = 'varsaka_qr_error';

const QR_DOMAIN_PREFIX = 'varsaka-qr-v1:';
const COOKIE_DOMAIN_PREFIX = 'varsaka-qr-cookie-v1:';

function signHmac(prefix: string, payload: string, bytes: number = 16): string {
  const secret = getSessionSecret();
  return crypto
    .createHmac('sha256', secret)
    .update(`${prefix}${payload}`)
    .digest()
    .subarray(0, bytes)
    .toString('base64url');
}

function timingSafeMatch(actual: string, expected: string): boolean {
  const a = Buffer.from(actual);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Generates an unforgeable HMAC-signed QR token for a document's verification_id.
 * Nobody can modify the token in the URL to query another document.
 */
export function createSignedQrToken(verificationId: string): string {
  const cleanId = verificationId.trim().toUpperCase();
  const encodedId = Buffer.from(cleanId, 'utf-8').toString('base64url');
  const sig = signHmac(QR_DOMAIN_PREFIX, encodedId, 16);
  return `${encodedId}.${sig}`;
}

/**
 * Verifies a signed QR token and returns the underlying verification_id, or null if invalid/tampered.
 */
export function verifySignedQrToken(token: string): string | null {
  try {
    if (!token || typeof token !== 'string') return null;
    const parts = token.trim().split('.');
    if (parts.length !== 2) return null;

    const [encodedId, sig] = parts;
    if (!encodedId || !sig) return null;

    const expectedSig = signHmac(QR_DOMAIN_PREFIX, encodedId, 16);
    if (!timingSafeMatch(sig, expectedSig)) return null;

    const decoded = Buffer.from(encodedId, 'base64url').toString('utf-8').trim().toUpperCase();
    if (!decoded || decoded.length < 5 || decoded.length > 100) return null;

    return decoded;
  } catch {
    return null;
  }
}

/**
 * Creates a short-lived signed cookie value used to transfer a verified QR scan to /verify
 * without exposing any document identifier in the browser URL.
 */
export function createSignedQrCookieValue(verificationId: string, ttlSeconds: number = 30): string {
  const cleanId = verificationId.trim().toUpperCase();
  const payloadObj = {
    v: cleanId,
    exp: Date.now() + ttlSeconds * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payloadObj), 'utf-8').toString('base64url');
  const sig = signHmac(COOKIE_DOMAIN_PREFIX, encoded, 32);
  return `${encoded}.${sig}`;
}

/**
 * Verifies the short-lived QR transfer cookie and returns the verification_id if valid and unexpired.
 */
export function verifySignedQrCookieValue(cookieValue: string): string | null {
  try {
    if (!cookieValue || typeof cookieValue !== 'string') return null;
    const parts = cookieValue.trim().split('.');
    if (parts.length !== 2) return null;

    const [encoded, sig] = parts;
    if (!encoded || !sig) return null;

    const expectedSig = signHmac(COOKIE_DOMAIN_PREFIX, encoded, 32);
    if (!timingSafeMatch(sig, expectedSig)) return null;

    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8'));
    if (!parsed || typeof parsed.v !== 'string' || typeof parsed.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;

    return parsed.v;
  } catch {
    return null;
  }
}
