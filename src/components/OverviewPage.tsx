import { useState } from 'react';
import { ArrowRight, Calendar, Clock, MapPin, Shirt } from 'lucide-react';
import { DRESS_IMAGE_PATH, EVENT_DETAILS, HERO_IMAGE_PATH, type AppPage } from '../types';

interface OverviewPageProps {
  onNavigate: (page: AppPage) => void;
}

export function OverviewPage({ onNavigate }: OverviewPageProps) {
  const [heroError, setHeroError] = useState(false);
  const [dressError, setDressError] = useState(false);

  return (
    <main className="max-w-6xl mx-auto safe-px pt-7 sm:pt-14 [@media(max-height:500px)]:pt-6 pb-16 sm:pb-20 space-y-10 sm:space-y-20">
      {/* Hero Title Block */}
      <section className="text-center max-w-4xl mx-auto">
        <p className="text-xs sm:text-sm font-medium tracking-normal text-[#6E6E73]">
          {EVENT_DETAILS.emailTitle} · {EVENT_DETAILS.dateShort} · {EVENT_DETAILS.venue}
        </p>

        <h1 className="mt-3 sm:mt-4 font-heading text-[clamp(2rem,5vw,4rem)] font-semibold tracking-[0.02em] leading-[1.08] text-[#1D1D1F] text-balance">
          {EVENT_DETAILS.heading}
        </h1>

        <p className="mt-3 sm:mt-4 text-sm sm:text-lg text-[#515154] max-w-2xl mx-auto leading-relaxed">
          Reserve your official farewell pass for one evening at {EVENT_DETAILS.venue}. Receive a
          ₹1 invoice, confirmation email, and unique 4-digit gate entry code.
        </p>
      </section>

      {/* Primary Venue Visual with Glassmorphism Price & Claymorphism Register Button on Image */}
      <section className="clay-card rounded-[26px] sm:rounded-[32px] p-2 sm:p-3">
        <div className="relative rounded-[20px] sm:rounded-[24px] overflow-hidden bg-[#1D1D1F] h-[58dvh] min-h-[380px] max-h-[640px] [@media(orientation:landscape)_and_(max-height:520px)]:h-[78dvh] [@media(orientation:landscape)_and_(max-height:520px)]:min-h-[260px]">
          {!heroError ? (
            <img
              src={HERO_IMAGE_PATH}
              alt="The Vijay Villas, Rewa exterior facade with entrance fountain"
              referrerPolicy="no-referrer"
              onError={() => setHeroError(true)}
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#1D1D1F] via-[#2C2C2E] to-[#3A3122] flex items-center justify-center text-white/80 text-sm">
              {EVENT_DETAILS.venue}
            </div>
          )}

          {/* Measured contrast scrim */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

          {/* Floating Glassmorphism Dock with Price & Claymorphism Register Button */}
          <div className="absolute bottom-3 inset-x-3 sm:bottom-7 sm:inset-x-7">
            <div className="glass-overlay rounded-[20px] sm:rounded-[24px] p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between landscape:flex-row landscape:items-center landscape:justify-between gap-3.5 sm:gap-5 text-white">
              <div className="space-y-0.5 sm:space-y-1 min-w-0">
                <p className="text-[11px] sm:text-xs font-medium text-white/85">Official Venue</p>
                <p className="font-display text-lg sm:text-3xl font-bold tracking-[-0.025em] leading-tight">
                  The Vijay Villas, Rewa
                </p>
                <p className="text-[11px] sm:text-sm text-white/85">
                  {EVENT_DETAILS.dateDisplay} · {EVENT_DETAILS.timeDisplay}
                </p>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6 shrink-0">
                <div className="sm:text-right">
                  <p className="text-[11px] sm:text-xs font-medium text-white/80">Entry Pass</p>
                  <p className="font-mono tabular-nums text-2xl sm:text-4xl font-bold tracking-tight leading-none mt-0.5 sm:mt-1">
                    ₹{EVENT_DETAILS.passAmountInr.toLocaleString('en-IN')}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="clay-btn-light inline-flex items-center gap-1.5 sm:gap-2 px-5 sm:px-7 py-3 sm:py-3.5 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span>Register</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Glassmorphism Event Details Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        <div className="glass-card rounded-[20px] sm:rounded-[24px] p-4 sm:p-6">
          <div className="flex items-center gap-2 text-xs font-medium text-[#6E6E73]">
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span>Date</span>
          </div>
          <p className="mt-2 font-display text-base sm:text-lg font-semibold text-[#1D1D1F] tabular-nums leading-snug">
            {EVENT_DETAILS.dateDisplay}
          </p>
          <p className="text-[11px] sm:text-xs text-[#6E6E73] mt-0.5 tabular-nums">{EVENT_DETAILS.dateShort}</p>
        </div>

        <div className="glass-card rounded-[20px] sm:rounded-[24px] p-4 sm:p-6">
          <div className="flex items-center gap-2 text-xs font-medium text-[#6E6E73]">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>Time</span>
          </div>
          <p className="mt-2 font-display text-base sm:text-lg font-semibold text-[#1D1D1F] tabular-nums leading-snug">
            {EVENT_DETAILS.timeDisplay}
          </p>
          <p className="text-[11px] sm:text-xs text-[#6E6E73] mt-0.5">Gates open 5:30 PM</p>
        </div>

        <div className="glass-card rounded-[20px] sm:rounded-[24px] p-4 sm:p-6">
          <div className="flex items-center gap-2 text-xs font-medium text-[#6E6E73]">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span>Venue</span>
          </div>
          <p className="mt-2 font-display text-base sm:text-lg font-semibold text-[#1D1D1F] leading-snug">
            {EVENT_DETAILS.venue}
          </p>
          <p className="text-[11px] sm:text-xs text-[#6E6E73] mt-0.5">Single-gate code entry</p>
        </div>

        <div className="glass-card rounded-[20px] sm:rounded-[24px] p-4 sm:p-6">
          <div className="flex items-center gap-2 text-xs font-medium text-[#6E6E73]">
            <Shirt className="w-3.5 h-3.5 shrink-0" />
            <span>Dress Code</span>
          </div>
          <p className="mt-2 font-display text-base sm:text-lg font-semibold text-[#1D1D1F] leading-snug">
            {EVENT_DETAILS.dressCode}
          </p>
          <p className="text-[11px] sm:text-xs text-[#6E6E73] mt-0.5">Mandatory formal wear</p>
        </div>
      </section>

      {/* Venue Suite & Registration Steps */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-12 items-stretch">
        <div className="md:col-span-6 clay-card rounded-[24px] sm:rounded-[28px] p-2 sm:p-2.5">
          <div className="rounded-[18px] sm:rounded-[20px] overflow-hidden aspect-[4/3] h-full">
            {!dressError ? (
              <img
                src={DRESS_IMAGE_PATH}
                alt="The Vijay Villas, Rewa interior suite"
                referrerPolicy="no-referrer"
                onError={() => setDressError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#F5F5F7] to-[#E5E5EA] flex items-center justify-center text-[#6E6E73] text-sm">
                {EVENT_DETAILS.venue}
              </div>
            )}
          </div>
        </div>

        <div className="md:col-span-6 glass-card rounded-[24px] sm:rounded-[28px] p-5 sm:p-9 flex flex-col justify-center space-y-5 sm:space-y-6">
          <div>
            <p className="text-xs font-medium text-[#6E6E73]">Registration Steps</p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#1D1D1F] text-balance">
              Simple check-in, direct pass booking.
            </h2>
          </div>

          <div className="divide-y divide-black/[0.08] border-t border-black/[0.08]">
            <div className="py-4 flex items-baseline gap-4">
              <span className="font-mono text-xs font-medium text-[#6E6E73] tabular-nums shrink-0">
                01
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[#1D1D1F]">Enter official credentials</h3>
                <p className="text-sm text-[#6E6E73] mt-0.5">
                  Full name, email, mobile number, and emergency contact details.
                </p>
              </div>
            </div>
            <div className="py-4 flex items-baseline gap-4">
              <span className="font-mono text-xs font-medium text-[#6E6E73] tabular-nums shrink-0">
                02
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[#1D1D1F]">
                  Pay ₹1 via Gateway or QR
                </h3>
                <p className="text-sm text-[#6E6E73] mt-0.5">
                  Official invoice confirms ₹1.00 payable for your entry pass.
                </p>
              </div>
            </div>
            <div className="py-4 flex items-baseline gap-4">
              <span className="font-mono text-xs font-medium text-[#6E6E73] tabular-nums shrink-0">
                03
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[#1D1D1F]">
                  Receive email & 4-digit entry code
                </h3>
                <p className="text-sm text-[#6E6E73] mt-0.5">
                  Issued under {EVENT_DETAILS.emailTitle}. Once approved at the gate, your pass
                  locks permanently.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="clay-btn inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Start Registration</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
