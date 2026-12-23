import { useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { ArrowRight, Loader2 } from 'lucide-react';
import {
  ADMIN_TRIGGER_NAME,
  EVENT_DETAILS,
  VALIDATION,
  type RegistrationFormInput,
  type RegistrationRecord,
} from '../types';
import {
  createRegistrationWithUniqueCode,
  getOrCreateGuestOwnerId,
  savePassCodeLocally,
} from '../lib/registrations';

interface RegistrationPageProps {
  user: User | null;
  authReady: boolean;
  onSignInGoogle: () => Promise<User | null>;
  onRegistrationCreated: (record: RegistrationRecord) => void;
  onOpenAdminPortal: () => void;
}

export function RegistrationPage({
  user,
  onRegistrationCreated,
  onOpenAdminPortal,
}: RegistrationPageProps) {
  const [form, setForm] = useState<RegistrationFormInput>({
    fullName: '',
    email: user?.email ?? '',
    phone: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof RegistrationFormInput, string>>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isAdminTrigger =
    form.fullName.trim().toLowerCase() === ADMIN_TRIGGER_NAME.toLowerCase();

  function updateField<K extends keyof RegistrationFormInput>(
    key: K,
    value: RegistrationFormInput[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
    setSubmitError('');

    if (key === 'fullName' && typeof value === 'string') {
      if (value.trim().toLowerCase() === ADMIN_TRIGGER_NAME.toLowerCase()) {
        onOpenAdminPortal();
      }
    }
  }

  function validate(): boolean {
    const next: Partial<Record<keyof RegistrationFormInput, string>> = {};
    const name = form.fullName.trim();
    const email = form.email.trim();
    const phone = form.phone.replace(/\D/g, '');
    const eName = form.emergencyContactName.trim();
    const ePhone = form.emergencyContactPhone.replace(/\D/g, '');

    if (name.length < VALIDATION.fullNameMin || name.length > VALIDATION.fullNameMax) {
      next.fullName = 'Enter your full official name (2–80 characters).';
    }
    if (!VALIDATION.emailRegex.test(email) || email.length > VALIDATION.emailMax) {
      next.email = 'Enter a valid email address for pass delivery.';
    }
    if (!VALIDATION.phoneRegex.test(phone)) {
      next.phone = 'Enter a valid 10-digit Indian mobile number.';
    }
    if (eName.length < VALIDATION.fullNameMin || eName.length > VALIDATION.fullNameMax) {
      next.emergencyContactName = 'Enter an emergency contact name.';
    }
    if (!VALIDATION.phoneRegex.test(ePhone)) {
      next.emergencyContactPhone = 'Enter a valid 10-digit emergency mobile number.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError('');

    if (isAdminTrigger) {
      onOpenAdminPortal();
      return;
    }

    if (!validate()) return;

    const ownerUid = user?.uid || getOrCreateGuestOwnerId();

    setSubmitting(true);
    try {
      const record = await createRegistrationWithUniqueCode(ownerUid, {
        ...form,
        email: form.email.trim(),
      });
      savePassCodeLocally(record.uniqueCode);
      onRegistrationCreated(record);
    } catch (error) {
      setSubmitError(
        error instanceof Error && error.message.length < 160
          ? error.message
          : 'Could not save your registration right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="max-w-4xl mx-auto safe-px pt-7 sm:pt-14 pb-16 sm:pb-20">
      <div className="text-center max-w-2xl mx-auto mb-7 sm:mb-10">
        <p className="text-xs font-medium text-[#6E6E73]">
          {EVENT_DETAILS.emailTitle} · {EVENT_DETAILS.dateShort} · {EVENT_DETAILS.venue}
        </p>
        <h1 className="mt-2.5 sm:mt-3 font-heading text-[clamp(1.85rem,4.5vw,3.4rem)] font-semibold tracking-[0.02em] leading-[1.1] text-[#1D1D1F] text-balance">
          {EVENT_DETAILS.heading}
        </h1>
        <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-[#515154]">
          Enter your official details to generate your ₹1 invoice.
        </p>
      </div>

      <div className="clay-card rounded-[24px] sm:rounded-[28px] p-5 sm:p-10">
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Full Official Name */}
            <div className="sm:col-span-2">
              <label
                htmlFor="fullName"
                className="block text-xs font-semibold text-[#1D1D1F] mb-2"
              >
                Full Official Name
              </label>
              <input
                id="fullName"
                type="text"
                autoComplete="name"
                value={form.fullName}
                onChange={(e) => updateField('fullName', e.target.value)}
                placeholder="Enter your full name as on records"
                className={`w-full px-4 py-3 rounded-xl bg-[#F5F5F7] border text-base sm:text-sm text-[#1D1D1F] placeholder:text-[#86868B] focus:outline-none focus:bg-white focus:border-[#1D1D1F] transition-colors ${
                  errors.fullName ? 'border-red-600' : 'border-transparent'
                }`}
              />
              {errors.fullName && (
                <p className="mt-1.5 text-xs text-red-600">{errors.fullName}</p>
              )}
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-xs font-semibold text-[#1D1D1F] mb-2">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="you@example.com"
                className={`w-full px-4 py-3 rounded-xl bg-[#F5F5F7] border text-base sm:text-sm text-[#1D1D1F] placeholder:text-[#86868B] focus:outline-none focus:bg-white focus:border-[#1D1D1F] transition-colors ${
                  errors.email ? 'border-red-600' : 'border-transparent'
                }`}
              />
              {errors.email && <p className="mt-1.5 text-xs text-red-600">{errors.email}</p>}
            </div>

            {/* Phone */}
            <div>
              <label htmlFor="phone" className="block text-xs font-semibold text-[#1D1D1F] mb-2">
                Mobile Number
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-[#6E6E73] tabular-nums">
                  +91
                </span>
                <input
                  id="phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={10}
                  value={form.phone}
                  onChange={(e) =>
                    updateField('phone', e.target.value.replace(/\D/g, '').slice(0, 10))
                  }
                  placeholder="9876543210"
                  className={`w-full pl-12 pr-4 py-3 rounded-xl bg-[#F5F5F7] border text-base sm:text-sm text-[#1D1D1F] tabular-nums placeholder:text-[#86868B] focus:outline-none focus:bg-white focus:border-[#1D1D1F] transition-colors ${
                    errors.phone ? 'border-red-600' : 'border-transparent'
                  }`}
                />
              </div>
              {errors.phone && <p className="mt-1.5 text-xs text-red-600">{errors.phone}</p>}
            </div>

            {/* Emergency Contact Name */}
            <div>
              <label
                htmlFor="emergencyContactName"
                className="block text-xs font-semibold text-[#1D1D1F] mb-2"
              >
                Emergency Contact Name
              </label>
              <input
                id="emergencyContactName"
                type="text"
                value={form.emergencyContactName}
                onChange={(e) => updateField('emergencyContactName', e.target.value)}
                placeholder="Parent or guardian name"
                className={`w-full px-4 py-3 rounded-xl bg-[#F5F5F7] border text-base sm:text-sm text-[#1D1D1F] placeholder:text-[#86868B] focus:outline-none focus:bg-white focus:border-[#1D1D1F] transition-colors ${
                  errors.emergencyContactName ? 'border-red-600' : 'border-transparent'
                }`}
              />
              {errors.emergencyContactName && (
                <p className="mt-1.5 text-xs text-red-600">{errors.emergencyContactName}</p>
              )}
            </div>

            {/* Emergency Contact Phone */}
            <div>
              <label
                htmlFor="emergencyContactPhone"
                className="block text-xs font-semibold text-[#1D1D1F] mb-2"
              >
                Emergency Contact Number
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-[#6E6E73] tabular-nums">
                  +91
                </span>
                <input
                  id="emergencyContactPhone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={form.emergencyContactPhone}
                  onChange={(e) =>
                    updateField(
                      'emergencyContactPhone',
                      e.target.value.replace(/\D/g, '').slice(0, 10)
                    )
                  }
                  placeholder="9876543210"
                  className={`w-full pl-12 pr-4 py-3 rounded-xl bg-[#F5F5F7] border text-base sm:text-sm text-[#1D1D1F] tabular-nums placeholder:text-[#86868B] focus:outline-none focus:bg-white focus:border-[#1D1D1F] transition-colors ${
                    errors.emergencyContactPhone ? 'border-red-600' : 'border-transparent'
                  }`}
                />
              </div>
              {errors.emergencyContactPhone && (
                <p className="mt-1.5 text-xs text-red-600">{errors.emergencyContactPhone}</p>
              )}
            </div>
          </div>

          {submitError && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {submitError}
            </div>
          )}

          <div className="pt-6 border-t border-black/[0.06] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="text-sm text-[#515154]">
              <span className="font-semibold text-[#1D1D1F] font-mono tabular-nums">₹1.00</span>
              <span className="mx-2 text-[#86868B]">·</span>
              <span>Entry Pass</span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="clay-btn w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating Invoice…</span>
                </>
              ) : (
                <>
                  <span>Continue to Invoice</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
