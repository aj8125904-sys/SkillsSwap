import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { BookingModal } from './components/BookingModal';
import { CloudAccountModal } from './components/CloudAccountModal';
import { LeaderboardView } from './components/LeaderboardView';
import { MarketplaceView } from './components/MarketplaceView';
import { MentorDeskView } from './components/MentorDeskView';
import { MySessionsView } from './components/MySessionsView';
import { TopNav, type NavTab } from './components/TopNav';
import { WalletView } from './components/WalletView';
import {
  bookSession,
  cancelSession,
  completeSession,
  createOffer,
  getMemberById,
  rateSession,
} from './engine/skillswap';
import {
  loadPersistedState,
  resetPersistedState,
  savePersistedState,
  STORAGE_KEY,
} from './engine/storage';
import type { AppState, CreateOfferInput, MarketplaceFilter, SkillOffer } from './engine/types';
import { auth, googleProvider } from './firebase/client';
import {
  cloudBookSession,
  cloudCancelSession,
  cloudCompleteSession,
  cloudCreateOffer,
  cloudRateSession,
  cloudUpdatePreferences,
  ensureUserDocuments,
  subscribeToCloudWorkspace,
} from './firebase/realtime';

interface BannerNotice {
  id: number;
  kind: 'success' | 'error';
  text: string;
}

export default function App() {
  const [localState, setLocalState] = useState<AppState>(() => loadPersistedState());
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [cloudState, setCloudState] = useState<AppState | null>(null);
  const [showCloudModal, setShowCloudModal] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<NavTab>('marketplace');
  const [bookingOfferId, setBookingOfferId] = useState<string | null>(null);
  const [notice, setNotice] = useState<BannerNotice | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [filter, setFilter] = useState<MarketplaceFilter>({
    search: '',
    category: 'All',
    level: 'All',
    sortBy: 'featured',
  });

  const pendingProfileRef = useRef<{ displayName: string; rollNumber: string; avatarUrl: string } | null>(
    null
  );

  const isCloudMode = Boolean(cloudUser && cloudState);
  const state = isCloudMode ? cloudState! : localState;

  // Persist local workspace changes and keep real-time cross-tab sync via storage events
  useEffect(() => {
    savePersistedState(localState);
  }, [localState]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        setLocalState(loadPersistedState());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Subscribe to Firebase Auth & Live Firestore Real-Time Workspace when signed in
  useEffect(() => {
    let unsubCloud: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (unsubCloud) {
        unsubCloud();
        unsubCloud = null;
      }
      setCloudUser(user);
      if (!user) {
        setCloudState(null);
        return;
      }

      try {
        const pending = pendingProfileRef.current;
        await ensureUserDocuments(user, {
          displayName: pending?.displayName,
          rollNumber: pending?.rollNumber || localState.rollNumber,
          avatarUrl: pending?.avatarUrl,
          theme: localState.theme,
        });
        pendingProfileRef.current = null;
        unsubCloud = subscribeToCloudWorkspace(
          user,
          (nextCloudState) => {
            setCloudState(nextCloudState);
          },
          (err) => {
            setNotice({ id: Date.now(), kind: 'error', text: err.message });
          }
        );
        setShowCloudModal(false);
      } catch (err) {
        setAuthError(
          err instanceof Error ? err.message : 'Unable to initialize your cloud profile.'
        );
      }
    });

    return () => {
      unsubAuth();
      if (unsubCloud) unsubCloud();
    };
  }, []);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  // Keep real clock fresh every 10s for real-time 2-hour rule & start-time checks
  useEffect(() => {
    const interval = window.setInterval(() => setNowMs(Date.now()), 10_000);
    return () => window.clearInterval(interval);
  }, []);

  const showNotice = (kind: 'success' | 'error', text: string) => {
    setNotice({ id: Date.now(), kind, text });
  };

  const handleGoogleSignIn = async (profile: {
    displayName: string;
    rollNumber: string;
    avatarUrl: string;
  }) => {
    setAuthError(null);
    setAuthLoading(true);
    pendingProfileRef.current = profile;
    if (profile.rollNumber) {
      setLocalState((prev) => ({ ...prev, rollNumber: profile.rollNumber }));
    }
    try {
      await signInWithPopup(auth, googleProvider);
      showNotice('success', 'Signed in with Google. Real-time Firestore cloud sync is active.');
    } catch (err) {
      pendingProfileRef.current = null;
      const msg =
        err instanceof Error ? err.message : 'Google sign-in was cancelled or blocked.';
      setAuthError(
        msg.includes('popup-closed-by-user')
          ? 'Sign-in popup was closed. Try again or continue in the instant workspace.'
          : msg
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOutCloud = async () => {
    try {
      await signOut(auth);
      setCloudState(null);
      setCloudUser(null);
      showNotice('success', 'Signed out of Google Cloud Sync. Returned to multi-member workspace.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Could not sign out.');
    }
  };

  const handleSwitchMember = (memberId: string) => {
    const target = getMemberById(localState, memberId);
    setLocalState((prev) => ({ ...prev, activeMemberId: memberId }));
    setBookingOfferId(null);
    if (target) {
      showNotice('success', `Switched active member to ${target.name}.`);
    }
  };

  const handleToggleTheme = () => {
    const nextTheme: 'dark' | 'light' = state.theme === 'dark' ? 'light' : 'dark';
    setLocalState((prev) => ({ ...prev, theme: nextTheme }));
    if (isCloudMode && cloudUser) {
      void cloudUpdatePreferences(cloudUser.uid, { theme: nextTheme });
    }
  };

  const handleUpdateRollNumber = (rollNumber: string) => {
    setLocalState((prev) => ({ ...prev, rollNumber }));
    if (isCloudMode && cloudUser) {
      void cloudUpdatePreferences(cloudUser.uid, { rollNumber });
    }
    showNotice('success', `Updated Roll Number to ${rollNumber}.`);
  };

  const handleResetDemo = () => {
    const fresh = resetPersistedState(localState.rollNumber, localState.theme);
    setLocalState(fresh);
    setBookingOfferId(null);
    setNowMs(Date.now());
    setFilter({ search: '', category: 'All', level: 'All', sortBy: 'featured' });
    showNotice('success', 'Demo data restored to starting state. All wallets reconciled.');
  };

  const handleBookSession = (offerId: string, slotId: string) => {
    const currentNow = Date.now();
    setNowMs(currentNow);
    const res = bookSession(state, state.activeMemberId, offerId, slotId, currentNow);
    if (!res.ok) {
      showNotice('error', res.message);
      return { ok: false as const, message: res.message };
    }
    if (isCloudMode && cloudUser) {
      void cloudBookSession(state, cloudUser.uid, offerId, slotId, currentNow)
        .then((cloudRes) => {
          if (!cloudRes.ok) {
            showNotice('error', cloudRes.message);
          } else {
            showNotice(
              'success',
              `Booking ${cloudRes.booking.id} synced live! Deducted ${cloudRes.booking.creditCost} credits.`
            );
          }
        })
        .catch((err) => {
          showNotice('error', err instanceof Error ? err.message : 'Cloud booking failed.');
        });
      return { ok: true as const, booking: res.data };
    }

    setLocalState(res.state);
    showNotice(
      'success',
      `Booking ${res.data.id} confirmed! Deducted ${res.data.creditCost} credits from your wallet.`
    );
    return { ok: true as const, booking: res.data };
  };

  const handleBlockedSelfBook = (offer: SkillOffer) => {
    showNotice(
      'error',
      `You cannot book your own skill offer ("${offer.title}"). Switch to another member to book this session.`
    );
  };

  const handleCancelBooking = (bookingId: string) => {
    const currentNow = Date.now();
    setNowMs(currentNow);
    const res = cancelSession(state, state.activeMemberId, bookingId, currentNow);
    if (!res.ok) {
      showNotice('error', res.message);
      return;
    }
    if (isCloudMode && cloudUser) {
      void cloudCancelSession(state, cloudUser.uid, bookingId, currentNow)
        .then((cloudRes) => {
          if (!cloudRes.ok) {
            showNotice('error', cloudRes.message);
          } else {
            const ruleLabel =
              cloudRes.refundRule === 'full'
                ? 'full refund (2+ hours before start)'
                : '50% refund rounded down (<2 hours before start)';
            showNotice(
              'success',
              `Session ${bookingId} cancelled live. Credited +${cloudRes.refundAmount} cr (${ruleLabel}) and reopened the slot.`
            );
          }
        })
        .catch((err) => {
          showNotice('error', err instanceof Error ? err.message : 'Cloud cancellation failed.');
        });
      return;
    }

    setLocalState(res.state);
    const ruleLabel =
      res.data.refundRule === 'full'
        ? 'full refund (2+ hours before start)'
        : '50% refund rounded down (<2 hours before start)';
    showNotice(
      'success',
      `Session ${bookingId} cancelled. Credited +${res.data.refundAmount} cr (${ruleLabel}) and reopened the slot.`
    );
  };

  const handleCompleteBooking = (bookingId: string) => {
    const currentNow = Date.now();
    setNowMs(currentNow);
    const res = completeSession(state, state.activeMemberId, bookingId, currentNow);
    if (!res.ok) {
      showNotice('error', res.message);
      return;
    }
    if (isCloudMode && cloudUser) {
      void cloudCompleteSession(state, cloudUser.uid, bookingId, currentNow)
        .then((cloudRes) => {
          if (!cloudRes.ok) {
            showNotice('error', cloudRes.message);
          } else {
            showNotice(
              'success',
              `Session ${bookingId} marked Completed! +${cloudRes.creditCost} credits added to your live ledger.`
            );
          }
        })
        .catch((err) => {
          showNotice('error', err instanceof Error ? err.message : 'Cloud completion failed.');
        });
      return;
    }

    setLocalState(res.state);
    showNotice(
      'success',
      `Session ${bookingId} marked Completed! +${res.data.creditCost} credits added to your wallet ledger.`
    );
  };

  const handleRateBooking = (bookingId: string, stars: number, comment: string) => {
    const currentNow = Date.now();
    setNowMs(currentNow);
    const res = rateSession(state, state.activeMemberId, bookingId, stars, comment, currentNow);
    if (!res.ok) {
      showNotice('error', res.message);
      return;
    }
    if (isCloudMode && cloudUser) {
      void cloudRateSession(state, cloudUser.uid, bookingId, stars, comment, currentNow)
        .then((cloudRes) => {
          if (!cloudRes.ok) {
            showNotice('error', cloudRes.message);
          } else {
            showNotice(
              'success',
              `Thanks for rating ${bookingId} (${stars}/5)! Offer average updated to ★ ${cloudRes.newAverage.toFixed(1)}.`
            );
          }
        })
        .catch((err) => {
          showNotice('error', err instanceof Error ? err.message : 'Cloud rating failed.');
        });
      return;
    }

    setLocalState(res.state);
    showNotice(
      'success',
      `Thanks for rating ${bookingId} (${stars}/5)! Offer average updated to ★ ${res.data.newAverage.toFixed(1)}.`
    );
  };

  const handleCreateOffer = (input: CreateOfferInput) => {
    const currentNow = Date.now();
    setNowMs(currentNow);
    const res = createOffer(state, state.activeMemberId, input, currentNow);
    if (!res.ok) {
      showNotice('error', res.message);
      return { ok: false as const, message: res.message };
    }
    if (isCloudMode && cloudUser) {
      void cloudCreateOffer(state, cloudUser.uid, input, currentNow)
        .then((cloudRes) => {
          if (!cloudRes.ok) {
            showNotice('error', cloudRes.message);
          } else {
            showNotice(
              'success',
              `Published "${cloudRes.offer.title}" (${cloudRes.offer.creditCost} cr) to the live Marketplace.`
            );
          }
        })
        .catch((err) => {
          showNotice('error', err instanceof Error ? err.message : 'Could not publish offer.');
        });
      return { ok: true as const };
    }

    setLocalState(res.state);
    showNotice(
      'success',
      `Published new offer "${res.data.title}" (${res.data.creditCost} cr) to the Marketplace.`
    );
    return { ok: true as const };
  };

  const activeBookingOffer = bookingOfferId
    ? state.offers.find((o) => o.id === bookingOfferId) ?? null
    : null;

  return (
    <div className="min-h-screen astralis-canvas flex flex-col">
      <TopNav
        state={state}
        activeTab={activeTab}
        isCloudMode={isCloudMode}
        onSelectTab={setActiveTab}
        onSwitchMember={handleSwitchMember}
        onSignOutCloud={() => void handleSignOutCloud()}
      />

      {/* Global Action Feedback Banner (Success / Error) */}
      {notice && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div
            key={notice.id}
            role={notice.kind === 'error' ? 'alert' : 'status'}
            data-testid="global-notice"
            className={`rounded-xl px-4 py-3 border flex items-start justify-between gap-3 text-sm ${
              notice.kind === 'error'
                ? 'bg-rose-50 dark:bg-rose-950/75 border-rose-300 dark:border-rose-500/60 text-rose-950 dark:text-rose-100'
                : 'bg-emerald-50 dark:bg-emerald-950/65 border-emerald-300 dark:border-emerald-500/50 text-emerald-950 dark:text-[#F3F1E2]'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {notice.kind === 'error' ? (
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-300 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-[#B5F062] shrink-0 mt-0.5" />
              )}
              <span className="font-medium">{notice.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Dismiss notification"
              className="p-0.5 rounded hover:opacity-75 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {activeTab === 'marketplace' && (
          <MarketplaceView
            state={state}
            nowMs={nowMs}
            isCloudMode={isCloudMode}
            filter={filter}
            onChangeFilter={setFilter}
            onSelectOfferToBook={(offer) => setBookingOfferId(offer.id)}
            onBlockedSelfBook={handleBlockedSelfBook}
            onUpdateRollNumber={handleUpdateRollNumber}
            onToggleTheme={handleToggleTheme}
            onResetDemo={handleResetDemo}
            onOpenCloudSignIn={() => {
              setAuthError(null);
              setShowCloudModal(true);
            }}
            onGoToMentorDesk={() => setActiveTab('mentor')}
          />
        )}

        {activeTab === 'wallet' && <WalletView state={state} onNotify={showNotice} />}

        {activeTab === 'sessions' && (
          <MySessionsView
            state={state}
            nowMs={nowMs}
            onCancelBooking={handleCancelBooking}
            onRateBooking={handleRateBooking}
            onGoToMarketplace={() => setActiveTab('marketplace')}
          />
        )}

        {activeTab === 'mentor' && (
          <MentorDeskView
            state={state}
            nowMs={nowMs}
            onCreateOffer={handleCreateOffer}
            onCompleteBooking={handleCompleteBooking}
          />
        )}

        {activeTab === 'leaderboard' && (
          <LeaderboardView
            state={state}
            onFilterMentorInMarketplace={(mentorName) => {
              setFilter({ search: mentorName, category: 'All', level: 'All', sortBy: 'featured' });
              setActiveTab('marketplace');
            }}
            onNavigateTab={setActiveTab}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#0B1F4B]/10 dark:border-[#2E4F94]/45 py-6 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#54688E] dark:text-[#9EB2D6]">
          <p className="font-medium">
            SkillSwap · Teach one hour. Learn one hour. Keep every credit honest.
          </p>
          <p className="font-mono">
            Roll No: {state.rollNumber} ·{' '}
            {isCloudMode ? 'Real-Time Firestore Cloud Sync' : 'Live Cross-Tab Workspace'}
          </p>
        </div>
      </footer>

      {/* Booking Modal */}
      {activeBookingOffer && (
        <BookingModal
          state={state}
          offer={activeBookingOffer}
          nowMs={nowMs}
          onClose={() => setBookingOfferId(null)}
          onBook={handleBookSession}
          onGoToSessions={() => setActiveTab('sessions')}
        />
      )}

      {/* Optional Non-Blocking Google Cloud Sign-In Modal */}
      {showCloudModal && (
        <CloudAccountModal
          rollNumber={state.rollNumber}
          authLoading={authLoading}
          authError={authError}
          onClose={() => setShowCloudModal(false)}
          onGoogleSignIn={(profile) => void handleGoogleSignIn(profile)}
        />
      )}
    </div>
  );
}
