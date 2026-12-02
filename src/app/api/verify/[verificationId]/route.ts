import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json(
    {
      status: 'FORBIDDEN',
      error: 'Direct URL verification is disabled. Please verify using the Verification ID form or official QR code.',
    },
    { status: 403 }
  );
}
