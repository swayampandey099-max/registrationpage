import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from './lib/firebase';
import { clearCachedGmailToken, isCurrentlySigningInForGmail } from './lib/gmail';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopBar } from './components/TopBar';
import { OverviewPage } from './components/OverviewPage';
import { RegistrationPage } from './components/RegistrationPage';
import { InvoiceCheckoutPage } from './components/InvoiceCheckoutPage';
import { MyPassPage } from './components/MyPassPage';
import { AdminPortalPage } from './components/AdminPortalPage';
import {
  EVENT_DETAILS,
  type AppPage,
  type PublicAppConfig,
  type RegistrationRecord,
} from './types';

const DEFAULT_CONFIG: PublicAppConfig = {
  payment: {
    upiId: '',
    payeeName: EVENT_DETAILS.emailTitle,
    gatewayUrl: '',
    amount: EVENT_DETAILS.passAmountInr,
    taxDeduction: EVENT_DETAILS.taxDeductionInr,
  },
  emailConfigured: false,
};

export default function App() {
  const [page, setPage] = useState<AppPage>('overview');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [activeRecord, setActiveRecord] = useState<RegistrationRecord | null>(null);
  const [config, setConfig] = useState<PublicAppConfig>(DEFAULT_CONFIG);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (!currentUser && !isCurrentlySigningInForGmail()) {
        clearCachedGmailToken();
      }
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PublicAppConfig | null) => {
        if (active && data?.payment) {
          setConfig(data);
        }
      })
      .catch(() => {
        // Keep safe defaults
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSignInGoogle(): Promise<User | null> {
    const result = await signInWithPopup(auth, googleProvider);
    setUser(result.user);
    return result.user;
  }

  async function handleSignOut(): Promise<void> {
    await signOut(auth);
    clearCachedGmailToken();
    setUser(null);
    setActiveRecord(null);
  }

  function navigate(nextPage: AppPage) {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <ErrorBoundary>
      <div className="min-h-dvh flex flex-col bg-[#F5F5F7] text-[#1D1D1F]">
        <TopBar
          currentPage={page}
          onNavigate={navigate}
          hasActiveRegistration={Boolean(activeRecord)}
        />

        <div className="flex-1">
          {page === 'overview' && <OverviewPage onNavigate={navigate} />}

          {page === 'register' && (
            <RegistrationPage
              user={user}
              authReady={authReady}
              onSignInGoogle={handleSignInGoogle}
              onRegistrationCreated={(record) => {
                setActiveRecord(record);
                navigate('invoice');
              }}
              onOpenAdminPortal={() => navigate('admin')}
            />
          )}

          {page === 'invoice' && activeRecord && (
            <InvoiceCheckoutPage
              user={user}
              record={activeRecord}
              config={config}
              onRecordUpdated={(updated) => setActiveRecord(updated)}
              onStartNewRegistration={() => {
                setActiveRecord(null);
                navigate('register');
              }}
            />
          )}

          {page === 'invoice' && !activeRecord && (
            <RegistrationPage
              user={user}
              authReady={authReady}
              onSignInGoogle={handleSignInGoogle}
              onRegistrationCreated={(record) => {
                setActiveRecord(record);
                navigate('invoice');
              }}
              onOpenAdminPortal={() => navigate('admin')}
            />
          )}

          {page === 'mypass' && (
            <MyPassPage
              user={user}
              authReady={authReady}
              onSignInGoogle={handleSignInGoogle}
              onSelectRegistration={(record) => {
                setActiveRecord(record);
                navigate('invoice');
              }}
              onStartRegistration={() => navigate('register')}
            />
          )}

          {page === 'admin' && (
            <AdminPortalPage
              user={user}
              authReady={authReady}
              onSignInGoogle={handleSignInGoogle}
              onSignOut={handleSignOut}
              onExitAdmin={() => navigate('register')}
            />
          )}
        </div>

        <footer className="border-t border-black/[0.06] bg-[#F5F5F7]">
          <div className="max-w-6xl mx-auto safe-px pt-6 safe-pb flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#6E6E73] text-center sm:text-left">
            <p>
              {EVENT_DETAILS.emailTitle} · {EVENT_DETAILS.dateShort} · {EVENT_DETAILS.venue}
            </p>
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => navigate('overview')}
                className="hover:text-[#1D1D1F] transition-colors cursor-pointer"
              >
                Overview
              </button>
              <button
                type="button"
                onClick={() => navigate('register')}
                className="hover:text-[#1D1D1F] transition-colors cursor-pointer"
              >
                Register
              </button>
              <button
                type="button"
                onClick={() => navigate('mypass')}
                className="hover:text-[#1D1D1F] transition-colors cursor-pointer"
              >
                My Pass
              </button>
            </div>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}
