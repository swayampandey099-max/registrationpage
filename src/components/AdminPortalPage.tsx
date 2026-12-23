import { useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  Search,
} from 'lucide-react';
import {
  EVENT_DETAILS,
  VALIDATION,
  type RegistrationRecord,
} from '../types';
import {
  approveEntryPermanently,
  confirmRegistrationPayment,
  formatTimestamp,
  lookupRegistrationByCode,
  updateEmailDispatchStatus,
} from '../lib/registrations';
import { GmailSendModal } from './GmailSendModal';

interface AdminPortalPageProps {
  user: User | null;
  authReady: boolean;
  onSignInGoogle: () => Promise<User | null>;
  onSignOut: () => Promise<void>;
  onExitAdmin: () => void;
}

export function AdminPortalPage({
  user,
  onExitAdmin,
}: AdminPortalPageProps) {
  const [codeInput, setCodeInput] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [selected, setSelected] = useState<RegistrationRecord | null>(null);

  const [approvalChecked, setApprovalChecked] = useState(false);
  const [locking, setLocking] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const [adminUtr, setAdminUtr] = useState('');
  const [confirmingPayment, setConfirmingPayment] = useState(false);
  const [showGmailModal, setShowGmailModal] = useState(false);

  async function handleLookup(e: FormEvent) {
    e.preventDefault();
    const cleaned = codeInput.replace(/\D/g, '').slice(0, 4);
    setLookupError('');
    setActionError('');
    setActionSuccess('');
    setApprovalChecked(false);
    setAdminUtr('');

    if (!VALIDATION.codeRegex.test(cleaned)) {
      setSelected(null);
      setLookupError('Enter a valid 4-digit numeric code (1000–9999).');
      return;
    }

    setLookupLoading(true);
    try {
      const found = await lookupRegistrationByCode(cleaned);
      if (!found) {
        setSelected(null);
        setLookupError('Not available');
      } else {
        setSelected(found);
        setApprovalChecked(found.entryApproved);
      }
    } catch {
      setSelected(null);
      setLookupError('Not available');
    } finally {
      setLookupLoading(false);
    }
  }

  async function handleConfirmPayment() {
    if (!selected || selected.entryApproved) return;
    const cleanedUtr = adminUtr.trim();
    if (cleanedUtr.length < 4) {
      setActionError('Enter a valid payment reference / UTR (at least 4 characters).');
      return;
    }

    setConfirmingPayment(true);
    setActionError('');
    setActionSuccess('');
    try {
      await confirmRegistrationPayment(selected.id, 'upi_qr', cleanedUtr);
      setSelected({
        ...selected,
        paymentStatus: 'paid',
        paymentMethod: 'upi_qr',
        utrReference: cleanedUtr,
      });
      setActionSuccess('Payment confirmed. You may now approve and lock entry.');
      setAdminUtr('');
    } catch {
      setActionError('Could not confirm payment status.');
    } finally {
      setConfirmingPayment(false);
    }
  }

  async function handleLockEntryApproval() {
    if (!selected || !approvalChecked || selected.entryApproved) return;
    if (selected.paymentStatus !== 'paid') {
      setActionError('Confirm payment received before approving entry.');
      return;
    }

    setLocking(true);
    setActionError('');
    setActionSuccess('');
    try {
      await approveEntryPermanently(
        selected.id,
        user?.uid ?? null,
        user?.email ?? 'gate-admin@gvs2027.local'
      );
      setSelected({
        ...selected,
        entryApproved: true,
        approvedByEmail: user?.email ?? 'gate-admin@gvs2027.local',
      });
      setActionSuccess(
        `Entry permanently approved and locked for ${selected.fullName} (Code ${selected.uniqueCode}). No one can change it.`
      );
    } catch {
      setActionError('Could not lock entry approval. Please try again.');
    } finally {
      setLocking(false);
    }
  }

  return (
    <main className="max-w-2xl mx-auto safe-px pt-8 sm:pt-16 pb-20 space-y-6">
      <div>
        <button
          type="button"
          onClick={onExitAdmin}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E6E73] hover:text-[#1D1D1F] transition-colors mb-3 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
        <p className="text-xs font-medium text-[#6E6E73]">
          {EVENT_DETAILS.emailTitle} · {EVENT_DETAILS.dateShort}
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-4xl font-bold tracking-[-0.03em] text-[#1D1D1F]">
          Admin Entry Portal
        </h1>
      </div>

      <section className="clay-card rounded-[24px] sm:rounded-[28px] p-5 sm:p-9 space-y-6">
        <form onSubmit={handleLookup} className="space-y-4">
          <label
            htmlFor="adminCodeInput"
            className="block text-sm font-semibold text-[#1D1D1F]"
          >
            Enter 4-Digit Code
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#6E6E73] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                id="adminCodeInput"
                type="text"
                inputMode="numeric"
                maxLength={4}
                autoFocus
                value={codeInput}
                onChange={(e) => {
                  setCodeInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                  setLookupError('');
                }}
                placeholder="0000"
                className="w-full pl-11 pr-4 py-4 rounded-xl bg-[#F5F5F7] border border-transparent font-mono tabular-nums text-2xl tracking-[0.32em] font-semibold text-[#1D1D1F] placeholder:text-[#86868B] focus:outline-none focus:bg-white focus:border-[#1D1D1F] transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={lookupLoading}
              className="clay-btn w-full sm:w-auto px-7 py-4 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              {lookupLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Fetching…</span>
                </>
              ) : (
                <span>Fetch Details</span>
              )}
            </button>
          </div>
        </form>

        {lookupError && (
          <div className="rounded-xl bg-[#F5F5F7] border border-black/[0.08] px-4 py-3 text-sm font-medium text-[#515154]">
            {lookupError}
          </div>
        )}

        {selected && (
          <div className="pt-6 border-t border-black/[0.08] space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div>
                <p className="text-xs font-mono tabular-nums text-[#6E6E73]">
                  {selected.invoiceNumber} · Code {selected.uniqueCode}
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#1D1D1F]">
                  {selected.fullName}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <p
                  className={`text-xs font-semibold ${
                    selected.paymentStatus === 'paid' ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {selected.paymentStatus === 'paid'
                    ? 'Paid · ₹1'
                    : 'Payment Pending'}
                </p>
                {selected.paymentStatus === 'paid' && (
                  <button
                    type="button"
                    onClick={() => setShowGmailModal(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-black/[0.12] text-xs font-semibold text-[#1D1D1F] hover:bg-[#F5F5F7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Send via Gmail</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-[#F5F5F7] rounded-2xl p-5">
              <div>
                <p className="text-xs text-[#6E6E73]">Email</p>
                <p className="mt-1 font-medium text-[#1D1D1F] break-all">{selected.email}</p>
              </div>
              <div>
                <p className="text-xs text-[#6E6E73]">Mobile</p>
                <p className="mt-1 font-medium text-[#1D1D1F] tabular-nums">
                  +91 {selected.phone}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6E6E73]">Emergency Contact</p>
                <p className="mt-1 font-medium text-[#1D1D1F] tabular-nums">
                  {selected.emergencyContactName} (+91 {selected.emergencyContactPhone})
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6E6E73]">Transaction Ref / UTR</p>
                <p className="mt-1 font-mono tabular-nums text-[#1D1D1F]">
                  {selected.utrReference || 'Not submitted yet'}
                </p>
              </div>
            </div>

            {selected.paymentStatus === 'pending' && !selected.entryApproved && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 space-y-3">
                <p className="text-xs font-semibold text-amber-900">
                  Confirm ₹1 received before approving entry
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={adminUtr}
                    onChange={(e) => setAdminUtr(e.target.value)}
                    placeholder="Verified UTR or Receipt Ref"
                    className="flex-1 px-4 py-2.5 rounded-xl bg-white border border-amber-300 text-base sm:text-sm font-mono text-[#1D1D1F] focus:outline-none focus:border-[#1D1D1F]"
                  />
                  <button
                    type="button"
                    disabled={confirmingPayment}
                    onClick={() => void handleConfirmPayment()}
                    className="px-5 py-2.5 rounded-full bg-[#1D1D1F] text-white text-xs font-semibold hover:bg-black/85 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    {confirmingPayment ? 'Confirming…' : 'Confirm Payment'}
                  </button>
                </div>
              </div>
            )}

            <div
              className={`rounded-2xl border p-5 ${
                selected.entryApproved
                  ? 'border-emerald-200 bg-emerald-50/60'
                  : 'border-black/[0.1] bg-white'
              }`}
            >
              <label
                className={`flex items-start gap-3.5 ${
                  selected.entryApproved || selected.paymentStatus !== 'paid'
                    ? 'cursor-not-allowed'
                    : 'cursor-pointer'
                }`}
              >
                <input
                  type="checkbox"
                  checked={selected.entryApproved || approvalChecked}
                  disabled={
                    selected.entryApproved || selected.paymentStatus !== 'paid' || locking
                  }
                  onChange={(e) => {
                    if (selected.entryApproved) return;
                    setApprovalChecked(e.target.checked);
                    setActionError('');
                  }}
                  className="mt-0.5 w-5 h-5 accent-[#1D1D1F] rounded cursor-pointer disabled:cursor-not-allowed"
                />
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#1D1D1F]">
                      {selected.entryApproved
                        ? 'Entry Approved — Permanently Locked'
                        : 'Entry Approved'}
                    </span>
                    {selected.entryApproved && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <Lock className="w-3.5 h-3.5" />
                        <span>Locked</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#6E6E73] mt-1 leading-relaxed">
                    {selected.entryApproved
                      ? `Approved${
                          selected.approvedAt ? ` on ${formatTimestamp(selected.approvedAt)}` : ''
                        }. No one — including admins — can change or undo this approval.`
                      : 'Check this box to approve entry. Once locked, no one including admins can change it.'}
                  </p>
                </div>
              </label>

              {!selected.entryApproved && selected.paymentStatus === 'paid' && (
                <div className="mt-4 pl-8">
                  <button
                    type="button"
                    disabled={!approvalChecked || locking}
                    onClick={() => void handleLockEntryApproval()}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#1D1D1F] text-white text-xs font-semibold hover:bg-black/85 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {locking ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Locking…</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>Approve & Lock Permanently</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            {actionError && <p className="text-xs text-red-600">{actionError}</p>}
            {actionSuccess && (
              <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{actionSuccess}</span>
              </div>
            )}
          </div>
        )}
      </section>

      {showGmailModal && selected && (
        <GmailSendModal
          record={selected}
          user={user}
          onClose={() => setShowGmailModal(false)}
          onSent={async (senderEmail) => {
            if (!selected.entryApproved && selected.paymentStatus === 'paid') {
              await updateEmailDispatchStatus(selected.id, 'sent');
            }
            setSelected({ ...selected, emailDispatchStatus: 'sent' });
            setActionSuccess(
              `Pass confirmation sent to ${selected.email}${senderEmail ? ` via Gmail (${senderEmail})` : ' via Gmail'}.`
            );
          }}
        />
      )}
    </main>
  );
}
