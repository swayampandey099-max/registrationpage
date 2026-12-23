import { useState } from 'react';
import type { User } from 'firebase/auth';
import { CheckCircle2, Loader2, Mail, X } from 'lucide-react';
import { EVENT_DETAILS, type RegistrationRecord } from '../types';
import {
  clearCachedGmailToken,
  connectGmailAccount,
  getCachedGmailToken,
  GmailAuthError,
  sendPassConfirmationViaGmail,
} from '../lib/gmail';

interface GmailSendModalProps {
  record: RegistrationRecord;
  user: User | null;
  onClose: () => void;
  onSent: (senderEmail: string | null) => Promise<void> | void;
}

export function GmailSendModal({ record, user, onClose, onSent }: GmailSendModalProps) {
  const [gmailToken, setGmailToken] = useState<string | null>(() => getCachedGmailToken());
  const [senderEmail, setSenderEmail] = useState<string | null>(user?.email ?? null);
  const [connecting, setConnecting] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function handleConnectGoogle() {
    setConnecting(true);
    setError('');
    try {
      const result = await connectGmailAccount();
      setGmailToken(result.accessToken);
      setSenderEmail(result.user.email ?? null);
    } catch {
      setError('Sign-in was cancelled or blocked. Please allow pop-ups and try again.');
    } finally {
      setConnecting(false);
    }
  }

  async function handleConfirmSend() {
    if (!gmailToken) return;
    setSending(true);
    setError('');
    try {
      await sendPassConfirmationViaGmail(record, gmailToken, senderEmail);
      await onSent(senderEmail);
      setSent(true);
    } catch (err) {
      if (err instanceof GmailAuthError) {
        clearCachedGmailToken();
        setGmailToken(null);
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : 'Failed to send email via Gmail.');
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 safe-px"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gmail-modal-title"
    >
      <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-[28px] bg-white border border-black/[0.08] shadow-2xl p-5 sm:p-7 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#F5F5F7] flex items-center justify-center shrink-0">
              <Mail className="w-5 h-5 text-[#1D1D1F]" />
            </div>
            <div>
              <h2 id="gmail-modal-title" className="font-display text-lg font-bold text-[#1D1D1F]">
                Send via Gmail
              </h2>
              <p className="text-xs text-[#6E6E73]">Confirm before sending</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-full text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-[#F5F5F7] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {sent ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div className="text-xs text-emerald-900 leading-relaxed">
                <p className="font-semibold">Confirmation email sent</p>
                <p className="mt-1">
                  Delivered to <span className="font-semibold">{record.email}</span>
                  {senderEmail ? ` from ${senderEmail}` : ''} with code{' '}
                  <span className="font-mono font-semibold">{record.uniqueCode}</span>.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 rounded-full bg-[#1D1D1F] text-white text-xs font-semibold hover:bg-black/85 transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <div className="rounded-2xl bg-[#F5F5F7] p-4 space-y-2 text-xs text-[#515154]">
              <div className="flex justify-between gap-3">
                <span className="text-[#6E6E73]">To</span>
                <span className="font-semibold text-[#1D1D1F] text-right break-all">
                  {record.email}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#6E6E73]">Subject</span>
                <span className="font-medium text-[#1D1D1F] text-right">
                  {EVENT_DETAILS.emailTitle} — Pass Confirmed ({record.uniqueCode})
                </span>
              </div>
              {gmailToken && senderEmail && (
                <div className="flex justify-between gap-3">
                  <span className="text-[#6E6E73]">From</span>
                  <span className="font-medium text-[#1D1D1F] text-right break-all">
                    {senderEmail}
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <span className="text-[#6E6E73]">Includes</span>
                <span className="text-[#1D1D1F] text-right">
                  4-digit code {record.uniqueCode}, venue, dress code & ₹{Number(record.amount || 1).toFixed(2)} invoice
                </span>
              </div>
            </div>

            {!gmailToken ? (
              <div className="space-y-3">
                <p className="text-xs text-[#515154] leading-relaxed">
                  Connect your Google account to send this farewell pass confirmation directly from
                  Gmail.
                </p>
                <button
                  type="button"
                  disabled={connecting}
                  onClick={() => void handleConnectGoogle()}
                  className="w-full inline-flex items-center justify-center gap-3 px-5 py-3 rounded-full bg-white border border-[#747775] text-[#1F1F1F] text-sm font-medium hover:bg-[#F8F9FA] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {connecting ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#1F1F1F]" />
                  ) : (
                    <svg
                      version="1.1"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 48 48"
                      className="w-4 h-4 shrink-0"
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                      <path fill="none" d="M0 0h48v48H0z" />
                    </svg>
                  )}
                  <span>{connecting ? 'Connecting…' : 'Sign in with Google'}</span>
                </button>
              </div>
            ) : (
              <p className="text-xs text-[#515154] leading-relaxed">
                This will send the confirmation email immediately from{' '}
                <span className="font-semibold text-[#1D1D1F]">
                  {senderEmail || 'your Gmail account'}
                </span>{' '}
                to <span className="font-semibold text-[#1D1D1F]">{record.email}</span>.
              </p>
            )}

            {error && <p className="text-xs text-red-600">{error}</p>}

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-full border border-black/[0.14] text-xs font-semibold text-[#1D1D1F] hover:bg-[#F5F5F7] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              {gmailToken && (
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => void handleConfirmSend()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1D1D1F] text-white text-xs font-semibold hover:bg-black/85 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {sending ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Sending…</span>
                    </>
                  ) : (
                    <>
                      <Mail className="w-3.5 h-3.5" />
                      <span>Confirm & Send Email</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
