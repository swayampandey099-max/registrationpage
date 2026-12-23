import { useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { ArrowRight, Loader2, Lock, Search } from 'lucide-react';
import { EVENT_DETAILS, VALIDATION, type RegistrationRecord } from '../types';
import {
  getLocalPassCodes,
  lookupRegistrationByCode,
  savePassCodeLocally,
} from '../lib/registrations';

interface MyPassPageProps {
  user: User | null;
  authReady: boolean;
  onSignInGoogle: () => Promise<User | null>;
  onSelectRegistration: (record: RegistrationRecord) => void;
  onStartRegistration: () => void;
}

export function MyPassPage({
  onSelectRegistration,
  onStartRegistration,
}: MyPassPageProps) {
  const [records, setRecords] = useState<RegistrationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [codeInput, setCodeInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  useEffect(() => {
    let active = true;
    const savedCodes = getLocalPassCodes();
    if (savedCodes.length === 0) {
      setLoading(false);
      return;
    }

    Promise.all(savedCodes.map((code) => lookupRegistrationByCode(code).catch(() => null)))
      .then((results) => {
        if (!active) return;
        setRecords(results.filter((r): r is RegistrationRecord => r !== null));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleFindByCode(e: FormEvent) {
    e.preventDefault();
    const cleaned = codeInput.replace(/\D/g, '').slice(0, 4);
    setSearchError('');

    if (!VALIDATION.codeRegex.test(cleaned)) {
      setSearchError('Enter a valid 4-digit code (1000–9999).');
      return;
    }

    setSearching(true);
    try {
      const found = await lookupRegistrationByCode(cleaned);
      if (!found) {
        setSearchError('Not available');
        return;
      }
      savePassCodeLocally(found.uniqueCode);
      setRecords((prev) => [found, ...prev.filter((r) => r.id !== found.id)]);
      setCodeInput('');
    } catch {
      setSearchError('Not available');
    } finally {
      setSearching(false);
    }
  }

  return (
    <main className="max-w-3xl mx-auto safe-px pt-7 sm:pt-14 pb-16 sm:pb-20 space-y-6 sm:space-y-8">
      <div>
        <p className="text-xs font-medium text-[#6E6E73]">
          {EVENT_DETAILS.emailTitle} · {EVENT_DETAILS.dateShort}
        </p>
        <h1 className="mt-2 font-display text-2xl sm:text-4xl font-bold tracking-[-0.03em] text-[#1D1D1F]">
          My Pass & Invoices
        </h1>
      </div>

      {/* Direct 4-digit code finder (no sign-in needed) */}
      <form
        onSubmit={handleFindByCode}
        className="glass-card rounded-[24px] p-5 sm:p-6 space-y-3"
      >
        <label htmlFor="myPassCode" className="block text-xs font-semibold text-[#1D1D1F]">
          Find Pass by 4-Digit Code
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6E6E73] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              id="myPassCode"
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={codeInput}
              onChange={(e) => {
                setCodeInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                setSearchError('');
              }}
              placeholder="0000"
              className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/75 border border-black/[0.06] font-mono tabular-nums text-lg tracking-[0.26em] font-semibold text-[#1D1D1F] placeholder:text-[#86868B] focus:outline-none focus:bg-white focus:border-[#1D1D1F] transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="clay-btn w-full sm:w-auto px-6 py-3 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {searching ? 'Checking…' : 'Find Pass'}
          </button>
        </div>
        {searchError && <p className="text-xs text-[#515154]">{searchError}</p>}
      </form>

      {loading ? (
        <div className="bg-white border border-black/[0.08] rounded-[28px] p-10 flex items-center justify-center gap-3 text-sm text-[#6E6E73]">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading saved passes…</span>
        </div>
      ) : records.length === 0 ? (
        <div className="bg-white border border-black/[0.08] rounded-[28px] p-10 text-center space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#1D1D1F]">
            No pass saved on this device
          </h2>
          <p className="text-sm text-[#6E6E73] max-w-md mx-auto">
            Register with your details or enter your 4-digit code above to open your pass and
            invoice.
          </p>
          <button
            type="button"
            onClick={onStartRegistration}
            className="mt-2 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1D1D1F] text-white text-sm font-semibold hover:bg-black/85 transition-colors cursor-pointer"
          >
            <span>Register Now</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {records.map((rec) => {
            const statusText = rec.entryApproved
              ? 'Entry Approved · Locked'
              : rec.paymentStatus === 'paid'
                ? 'Paid · Ready for Gate'
                : 'Payment Pending';
            return (
              <div
                key={rec.id}
                className="clay-card rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E6E73]">
                    <span className="font-mono tabular-nums">{rec.invoiceNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        rec.entryApproved
                          ? 'text-emerald-700 font-semibold inline-flex items-center gap-1'
                          : rec.paymentStatus === 'paid'
                            ? 'text-[#1D1D1F] font-semibold'
                            : 'text-amber-700 font-semibold'
                      }
                    >
                      {rec.entryApproved && <Lock className="w-3 h-3" />}
                      {statusText}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#1D1D1F]">{rec.fullName}</h3>
                  <p className="text-xs text-[#515154]">
                    {EVENT_DETAILS.venue} · {EVENT_DETAILS.dateShort}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-5 w-full sm:w-auto shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-black/[0.06]">
                  {rec.paymentStatus === 'paid' && (
                    <div className="sm:text-right">
                      <p className="text-[11px] font-medium text-[#6E6E73]">Entry Code</p>
                      <p className="font-mono tabular-nums text-2xl font-bold tracking-[0.16em] text-[#1D1D1F]">
                        {rec.uniqueCode}
                      </p>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => onSelectRegistration(rec)}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1D1D1F] text-white text-xs font-semibold hover:bg-black/85 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{rec.paymentStatus === 'paid' ? 'Open Pass' : 'Pay ₹1'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
