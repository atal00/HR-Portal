'use client';

import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Search,
  Lock,
  QrCode,
  FileCheck2,
  AlertCircle,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Building2,
  FileText,
  User,
  Clock,
  ArrowLeft,
  Loader2,
} from 'lucide-react';
import { PublicVerificationResult } from '@/types/database';
import { formatDate } from '@/lib/utils';

interface VerifyClientProps {
  initialResult?: PublicVerificationResult | null;
  initialError?: string;
  fromQrScan?: boolean;
}

export function VerifyClient({
  initialResult = null,
  initialError = '',
  fromQrScan = false,
}: VerifyClientProps) {
  const [token, setToken] = useState('');
  const [error, setError] = useState(initialError);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PublicVerificationResult | null>(initialResult);
  const [queriedToken, setQueriedToken] = useState(initialResult?.verification_id || '');

  // Consume one-time QR scan / error cookies after SSR handoff so a new tab or later reload stays clean
  useEffect(() => {
    if (fromQrScan || initialError) {
      fetch('/api/verify/clear', { method: 'POST' }).catch(() => {});
    }
  }, [fromQrScan, initialError]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanToken = token.trim().toUpperCase();
    if (!cleanToken) {
      setError('Please enter a valid Verification ID.');
      return;
    }
    if (cleanToken.length < 5) {
      setError('Verification ID must be at least 5 characters long.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ verificationId: cleanToken }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error || 'Unable to verify document credential. Please try again.');
        return;
      }

      setQueriedToken(cleanToken);
      setResult(data as PublicVerificationResult);
    } catch {
      setError('Network error while contacting verification registry. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setError('');
    setToken('');
    setQueriedToken('');
    fetch('/api/verify/clear', { method: 'POST' }).catch(() => {});
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-between py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-xl mx-auto w-full">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 justify-center mb-2">
            <div className="h-12 w-12 rounded-xl bg-white border border-slate-200 shadow-2xs flex items-center justify-center p-1 shrink-0 overflow-hidden">
              <img
                src="/brand/varsaka-logo.png"
                alt="Varsaka Labs"
                width={40}
                height={40}
                style={{ height: '36px', width: '36px', objectFit: 'contain' }}
                className="h-9 w-9 object-contain"
              />
            </div>
            <div className="text-left">
              <span className="text-2xl font-black text-blue-950 tracking-wider block">VARSAKA LABS</span>
              <span className="text-[10px] text-blue-700 uppercase tracking-widest font-bold block">
                Official Credential Verification Engine
              </span>
            </div>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Cryptographically registered employee credentials &amp; official document registry
          </p>
        </div>

        {!result ? (
          /* Verification Entry Card */
          <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
            {/* Card Top Banner */}
            <div className="bg-gradient-to-r from-blue-700 to-indigo-800 text-white p-6 text-center">
              <div className="inline-flex items-center justify-center p-3 bg-white/20 rounded-full mb-3 backdrop-blur-xs">
                <ShieldCheck className="h-10 w-10 text-white" />
              </div>
              <h1 className="text-xl font-bold tracking-tight">VERIFY AN OFFICIAL DOCUMENT</h1>
              <p className="text-xs text-blue-100 mt-1">
                Enter the unique verification token printed on your letter, contract, or certificate.
              </p>
            </div>

            {/* Form Body */}
            <div className="p-6 sm:p-8 space-y-6">
              <form onSubmit={handleVerify} className="space-y-4">
                <div>
                  <label
                    htmlFor="verification-input"
                    className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider"
                  >
                    Verification ID / Token
                  </label>
                  <div className="relative">
                    <Search className="h-5 w-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="verification-input"
                      type="text"
                      required
                      disabled={loading}
                      value={token}
                      onChange={(e) => {
                        setToken(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="e.g. VVR-REL-187C428E or VVR-EXP-2026-001001"
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-300 rounded-lg text-sm font-mono font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 uppercase tracking-wider disabled:opacity-60"
                    />
                  </div>
                  {error && (
                    <div className="flex items-center gap-1.5 text-xs text-rose-600 font-semibold mt-1.5">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold shadow-md transition cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Verifying Credential...
                    </>
                  ) : (
                    <>
                      <FileCheck2 className="h-4 w-4" />
                      Verify Document Credential
                    </>
                  )}
                </button>
              </form>

              {/* Verification Instructions Guide */}
              <div className="space-y-3 pt-2 border-t border-slate-100 text-xs text-slate-600">
                <div className="flex items-start gap-3 bg-slate-50 border border-slate-200/80 rounded-lg p-3">
                  <QrCode className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-slate-800">QR Code Instant Verification</div>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                      All authentic Varsaka Labs documents feature a secure, tamper-evident QR code. Scanning the code with any smartphone camera opens this registry directly with zero manual entry.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 bg-slate-50 border border-slate-200/80 rounded-lg p-3">
                  <FileCheck2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-slate-800">Where to find the Verification ID</div>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                      Look at the bottom footer of your official letter, relieving document, experience certificate, or award. The alphanumeric token begins with{' '}
                      <span className="font-mono font-bold text-slate-700">VVR-</span>.
                    </p>
                  </div>
                </div>
              </div>

              {/* Privacy Safeguard Notice */}
              <div className="pt-2 border-t border-slate-100 flex items-start gap-2.5 text-[10px] text-slate-400">
                <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Privacy Policy:</strong> To protect personal privacy and comply with enterprise data guidelines, sensitive details (including compensation, PAN, banking coordinates, and private residential contact data) are never exposed via public verification routes.
                </span>
              </div>
            </div>

            {/* Bottom Registry Strip */}
            <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex items-center justify-center text-xs">
              <span className="text-slate-500 font-mono text-[10px]">
                Varsaka Central Registry • TLS 1.3 Encrypted
              </span>
            </div>
          </div>
        ) : (
          /* Verification Result Card */
          <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
            {/* Status Header Banner */}
            {result.status === 'VALID' && (
              <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white p-6 text-center">
                <div className="inline-flex items-center justify-center p-3 bg-white/20 rounded-full mb-3 backdrop-blur-xs">
                  <CheckCircle2 className="h-10 w-10 text-white" />
                </div>
                <h1 className="text-xl font-bold tracking-tight">DOCUMENT VERIFIED</h1>
                <p className="text-xs text-emerald-100 mt-1">
                  This document is authentic, registered, and issued by Varsaka Labs.
                </p>
              </div>
            )}

            {result.status === 'PENDING_APPROVAL' && (
              <div className="bg-gradient-to-r from-amber-600 to-yellow-600 text-white p-6 text-center">
                <div className="inline-flex items-center justify-center p-3 bg-white/20 rounded-full mb-3 backdrop-blur-xs">
                  <Clock className="h-10 w-10 text-white" />
                </div>
                <h1 className="text-xl font-bold tracking-tight">DOCUMENT PENDING APPROVAL</h1>
                <p className="text-xs text-amber-100 mt-1">
                  This document has been submitted and is currently pending authorized approval. It has NOT been officially verified or issued.
                </p>
              </div>
            )}

            {result.status === 'REJECTED' && (
              <div className="bg-gradient-to-r from-rose-600 to-red-700 text-white p-6 text-center">
                <div className="inline-flex items-center justify-center p-3 bg-white/20 rounded-full mb-3 backdrop-blur-xs">
                  <XCircle className="h-10 w-10 text-white" />
                </div>
                <h1 className="text-xl font-bold tracking-tight">DOCUMENT REJECTED</h1>
                <p className="text-xs text-rose-100 mt-1">
                  This document was rejected during internal review and is NOT an authentic issued document.
                </p>
              </div>
            )}

            {result.status === 'REVOKED' && (
              <div className="bg-gradient-to-r from-red-700 to-slate-900 text-white p-6 text-center">
                <div className="inline-flex items-center justify-center p-3 bg-white/20 rounded-full mb-3 backdrop-blur-xs">
                  <XCircle className="h-10 w-10 text-white" />
                </div>
                <h1 className="text-xl font-bold tracking-tight">DOCUMENT REVOKED</h1>
                <p className="text-xs text-rose-100 mt-1">
                  This document has been formally invalidated and revoked by the issuing authority.
                </p>
              </div>
            )}

            {result.status === 'NOT_FOUND' && (
              <div className="bg-gradient-to-r from-slate-600 to-slate-800 text-white p-6 text-center">
                <div className="inline-flex items-center justify-center p-3 bg-white/20 rounded-full mb-3 backdrop-blur-xs">
                  <AlertTriangle className="h-10 w-10 text-white" />
                </div>
                <h1 className="text-xl font-bold tracking-tight">RECORD NOT FOUND</h1>
                <p className="text-xs text-amber-100 mt-1">
                  No official document with this verification token exists in the registry.
                </p>
              </div>
            )}

            {/* Details Body */}
            <div className="p-6 sm:p-8 space-y-6">
              {result.status === 'VALID' && (
                <>
                  <div className="border border-emerald-100 bg-emerald-50/50 rounded-lg p-4 space-y-3 text-xs">
                    <div className="flex items-center justify-between border-b border-emerald-100 pb-2">
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <FileText className="h-4 w-4 text-emerald-600" />
                        Document Title:
                      </span>
                      <span className="font-bold text-slate-900 text-right">{result.document_title}</span>
                    </div>

                    <div className="flex items-center justify-between border-b border-emerald-100 pb-2">
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <User className="h-4 w-4 text-emerald-600" />
                        Recipient / Candidate Name:
                      </span>
                      <span className="font-bold text-slate-900">{result.candidate_name}</span>
                    </div>

                    <div className="flex items-center justify-between border-b border-emerald-100 pb-2">
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <Building2 className="h-4 w-4 text-emerald-600" />
                        Document Type:
                      </span>
                      <span className="font-mono font-semibold text-slate-800">{result.document_type}</span>
                    </div>

                    <div className="flex items-center justify-between border-b border-emerald-100 pb-2">
                      <span className="text-slate-500">Document Identifier:</span>
                      <span className="font-mono text-slate-800 font-semibold">{result.document_number}</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Verification ID:</span>
                      <span className="font-mono font-bold text-blue-700">{result.verification_id}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 p-3 rounded-lg text-xs text-slate-600">
                    <ShieldCheck className="h-5 w-5 text-blue-600 shrink-0" />
                    <div>
                      <span className="font-bold text-slate-800">Authorized Signatory:</span> {result.authorized_signatory}
                      <div className="text-[10px] text-slate-400">Varsaka Labs Central Document Repository</div>
                    </div>
                  </div>
                </>
              )}

              {result.status === 'PENDING_APPROVAL' && (
                <div className="space-y-4">
                  <div className="border border-amber-200 bg-amber-50/60 rounded-lg p-4 space-y-3 text-xs">
                    <div className="flex justify-between border-b border-amber-100 pb-2">
                      <span className="text-slate-500">Document Title:</span>
                      <span className="font-bold text-slate-900">{result.document_title}</span>
                    </div>
                    <div className="flex justify-between border-b border-amber-100 pb-2">
                      <span className="text-slate-500">Recipient Name:</span>
                      <span className="font-bold text-slate-900">{result.candidate_name}</span>
                    </div>
                    <div className="flex justify-between border-b border-amber-100 pb-2">
                      <span className="text-slate-500">Document Type:</span>
                      <span className="font-semibold text-slate-800">{result.document_type}</span>
                    </div>
                    <div className="flex justify-between border-b border-amber-100 pb-2">
                      <span className="text-slate-500">Verification Token:</span>
                      <span className="font-mono font-bold text-amber-900">{result.verification_id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Lifecycle Status:</span>
                      <span className="font-bold text-amber-700 uppercase">PENDING FORMAL APPROVAL</span>
                    </div>
                  </div>

                  <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-lg text-amber-900 text-xs flex items-start gap-2.5">
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block font-bold">Authenticity Not Established:</strong>
                      This document draft has not received formal authorization or executive seal from Varsaka Labs. It cannot be used as an official credential.
                    </div>
                  </div>
                </div>
              )}

              {result.status === 'REJECTED' && (
                <div className="space-y-4">
                  <div className="border border-red-200 bg-red-50/50 rounded-lg p-4 space-y-3 text-xs">
                    <div className="flex justify-between border-b border-red-100 pb-2">
                      <span className="text-slate-500">Document Title:</span>
                      <span className="font-bold text-slate-900">{result.document_title}</span>
                    </div>
                    <div className="flex justify-between border-b border-red-100 pb-2">
                      <span className="text-slate-500">Recipient Name:</span>
                      <span className="font-bold text-slate-900">{result.candidate_name}</span>
                    </div>
                    <div className="flex justify-between border-b border-red-100 pb-2">
                      <span className="text-slate-500">Verification Token:</span>
                      <span className="font-mono font-bold text-red-900">{result.verification_id}</span>
                    </div>
                    <div className="pt-1">
                      <span className="text-slate-500 block mb-1">Reason for Rejection:</span>
                      <div className="p-2.5 bg-white border border-red-200 rounded text-red-950 font-medium">
                        &quot;{result.rejection_reason || 'Document was rejected during approval review.'}&quot;
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {result.status === 'REVOKED' && (
                <div className="border border-red-200 bg-red-50/50 rounded-lg p-4 space-y-3 text-xs">
                  <div className="flex justify-between border-b border-red-100 pb-2">
                    <span className="text-slate-500">Document Title:</span>
                    <span className="font-bold text-slate-900">{result.document_title}</span>
                  </div>
                  <div className="flex justify-between border-b border-red-100 pb-2">
                    <span className="text-slate-500">Recipient Name:</span>
                    <span className="font-bold text-slate-900">{result.candidate_name}</span>
                  </div>
                  {result.revoked_at && (
                    <div className="flex justify-between border-b border-red-100 pb-2">
                      <span className="text-slate-500">Revoked On:</span>
                      <span className="font-semibold text-red-800">{formatDate(result.revoked_at)}</span>
                    </div>
                  )}
                  <div className="pt-1">
                    <span className="text-slate-500 block mb-1">Official Reason for Revocation:</span>
                    <div className="p-2.5 bg-white border border-red-200 rounded text-red-950 font-medium">
                      &quot;{result.revocation_reason || 'Administrative revocation as per internal compliance review.'}&quot;
                    </div>
                  </div>
                </div>
              )}

              {result.status === 'NOT_FOUND' && (
                <div className="text-center py-4 text-xs text-slate-600 space-y-2">
                  <p>
                    The token <span className="font-mono font-bold text-slate-800">{queriedToken || result.verification_id}</span> is not registered.
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Please verify that you entered the complete ID correctly or scan the official QR code located at the bottom of your certificate.
                  </p>
                </div>
              )}

              {/* Privacy Safeguard Notice */}
              <div className="pt-2 border-t border-slate-100 flex items-start gap-2.5 text-[10px] text-slate-400">
                <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Privacy Policy:</strong> To protect personal privacy and comply with enterprise data guidelines, sensitive details (including compensation, PAN, banking coordinates, and private residential contact data) are never exposed via public verification routes.
                </span>
              </div>

              <button
                type="button"
                onClick={handleReset}
                className="w-full py-2.5 px-4 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold transition cursor-pointer flex items-center justify-center gap-2"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Verify Another Document
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="text-center text-[11px] text-slate-400 mt-8">
        © {new Date().getFullYear()} Varsaka Labs • All rights reserved.
      </footer>
    </div>
  );
}
