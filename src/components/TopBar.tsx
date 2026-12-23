import { EVENT_DETAILS, type AppPage } from '../types';

interface TopBarProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  hasActiveRegistration: boolean;
}

export function TopBar({ currentPage, onNavigate, hasActiveRegistration }: TopBarProps) {
  const navItems: { label: string; page: AppPage }[] = [
    { label: 'Overview', page: 'overview' },
    { label: 'Register', page: 'register' },
    { label: 'My Pass', page: 'mypass' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-white/65 backdrop-blur-2xl border-b border-white/70 shadow-[0_6px_24px_-12px_rgba(29,29,31,0.08)]">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onNavigate('overview')}
          className="font-display text-base font-bold tracking-[-0.02em] text-[#1D1D1F] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D1D1F]"
        >
          {EVENT_DETAILS.brandMark}
        </button>

        <nav
          aria-label="Primary"
          className="flex items-center gap-6 sm:gap-8 text-sm font-medium text-[#6E6E73]"
        >
          {navItems.map((item) => {
            const active =
              currentPage === item.page ||
              (item.page === 'register' && currentPage === 'invoice');
            return (
              <button
                key={item.page}
                type="button"
                onClick={() => onNavigate(item.page)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D1D1F] ${
                  active ? 'text-[#1D1D1F]' : 'hover:text-[#1D1D1F]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-[1px] h-[1.5px] bg-[#1D1D1F]" />
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => onNavigate(hasActiveRegistration ? 'invoice' : 'register')}
          className="clay-btn px-4 py-2 text-xs font-semibold rounded-full whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D1D1F]"
        >
          {hasActiveRegistration ? 'View Invoice' : 'Register ₹1,299'}
        </button>
      </div>
    </header>
  );
}
