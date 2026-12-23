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
    <main className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 sm:pt-14 pb-20 space-y-16 sm:space-y-24">
      {/* Hero Title Block */}
      <section className="text-center max-w-4xl mx-auto">
        <p className="text-xs sm:text-sm font-medium tracking-normal text-[#6E6E73]">
          {EVENT_DETAILS.emailTitle} · {EVENT_DETAILS.dateShort} · {EVENT_DETAILS.venue}
        </p>

        <h1 className="mt-4 font-heading text-[clamp(2.25rem,4.8vw,4rem)] font-semibold tracking-[0.02em] leading-[1.1] text-[#1D1D1F] text-balance">
          {EVENT_DETAILS.heading}
        </h1>

        <p className="mt-4 text-base sm:text-lg text-[#515154] max-w-2xl mx-auto leading-relaxed">
          Reserve your official farewell pass for one evening at {EVENT_DETAILS.venue}. Receive a
          ₹1,299 invoice, confirmation email, and unique 4-digit gate entry code.
        </p>
      </section>

      {/* Primary Venue Visual with Glassmorphism Price & Claymorphism Register Button on Image */}
      <section className="clay-card rounded-[32px] p-2.5 sm:p-3">
        <div className="relative rounded-[24px] overflow-hidden bg-[#1D1D1F] h-[440px] sm:h-[560px] lg:h-[640px]">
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
          <div className="absolute bottom-4 inset-x-4 sm:bottom-7 sm:inset-x-7">
            <div className="glass-overlay rounded-[24px] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5 text-white">
              <div className="space-y-1">
                <p className="text-xs font-medium text-white/85">Official Venue</p>
                <p className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em]">
                  The Vijay Villas, Rewa
                </p>
                <p className="text-xs sm:text-sm text-white/85">
                  {EVENT_DETAILS.dateDisplay} · {EVENT_DETAILS.timeDisplay}
                </p>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-5 sm:gap-6 shrink-0">
                <div className="sm:text-right">
                  <p className="text-xs font-medium text-white/80">Entry Pass</p>
                  <p className="font-mono tabular-nums text-3xl sm:text-4xl font-bold tracking-tight leading-none mt-1">
                    ₹{EVENT_DETAILS.passAmountInr.toLocaleString('en-IN')}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="clay-btn-light inline-flex items-center gap-2 px-6 sm:px-7 py-3.5 rounded-full text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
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
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <div className="glass-card rounded-[24px] p-6">
          <div className="flex items-center gap-2 text-xs font-medium text-[#6E6E73]">
            <Calendar className="w-3.5 h-3.5" />
            <span>Date</span>
          </div>
          <p className="mt-2.5 font-display text-lg font-semibold text-[#1D1D1F] tabular-nums">
            {EVENT_DETAILS.dateDisplay}
          </p>
          <p className="text-xs text-[#6E6E73] mt-0.5 tabular-nums">{EVENT_DETAILS.dateShort}</p>
        </div>

        <div className="glass-card rounded-[24px] p-6">
          <div className="flex items-center gap-2 text-xs font-medium text-[#6E6E73]">
            <Clock className="w-3.5 h-3.5" />
            <span>Time</span>
          </div>
          <p className="mt-2.5 font-display text-lg font-semibold text-[#1D1D1F] tabular-nums">
            {EVENT_DETAILS.timeDisplay}
          </p>
          <p className="text-xs text-[#6E6E73] mt-0.5">Gates open 5:30 PM</p>
        </div>

        <div className="glass-card rounded-[24px] p-6">
          <div className="flex items-center gap-2 text-xs font-medium text-[#6E6E73]">
            <MapPin className="w-3.5 h-3.5" />
            <span>Venue</span>
          </div>
          <p className="mt-2.5 font-display text-lg font-semibold text-[#1D1D1F]">
            {EVENT_DETAILS.venue}
          </p>
          <p className="text-xs text-[#6E6E73] mt-0.5">Single-gate code entry</p>
        </div>

        <div className="glass-card rounded-[24px] p-6">
          <div className="flex items-center gap-2 text-xs font-medium text-[#6E6E73]">
            <Shirt className="w-3.5 h-3.5" />
            <span>Dress Code</span>
          </div>
          <p className="mt-2.5 font-display text-lg font-semibold text-[#1D1D1F]">
            {EVENT_DETAILS.dressCode}
          </p>
          <p className="text-xs text-[#6E6E73] mt-0.5">Mandatory formal wear</p>
        </div>
      </section>

      {/* Venue Suite & Registration Steps */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-6 clay-card rounded-[28px] p-2.5">
          <div className="rounded-[20px] overflow-hidden aspect-[4/3] h-full">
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

        <div className="lg:col-span-6 glass-card rounded-[28px] p-7 sm:p-9 flex flex-col justify-center space-y-6">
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
                  Pay ₹1,299 via Gateway or QR
                </h3>
                <p className="text-sm text-[#6E6E73] mt-0.5">
                  Official invoice confirms ₹1,299.00 payable for your entry pass.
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
