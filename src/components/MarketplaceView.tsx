import {
  ArrowUpDown,
  Check,
  Clock,
  Cloud,
  Layers,
  Lock,
  Moon,
  Pencil,
  RotateCcw,
  Search,
  Star,
  Sun,
} from 'lucide-react';
import { useState } from 'react';
import { MAX_ACTIVE_BOOKINGS, SKILL_CATEGORIES } from '../engine/seed';
import {
  filterAndSortOffers,
  getActiveBookingsForLearner,
  getMemberBalance,
  getMemberById,
  getOfferAverageRating,
  getOpenSlots,
  getRecommendedOffers,
} from '../engine/skillswap';
import type { AppState, MarketplaceFilter, SkillCategory, SkillLevel, SkillOffer } from '../engine/types';
import { Avatar } from './Avatar';
import { CitadelCore3D } from './CitadelCore3D';

interface MarketplaceViewProps {
  state: AppState;
  nowMs: number;
  isCloudMode: boolean;
  filter: MarketplaceFilter;
  onChangeFilter: (next: MarketplaceFilter) => void;
  onSelectOfferToBook: (offer: SkillOffer) => void;
  onBlockedSelfBook: (offer: SkillOffer) => void;
  onUpdateRollNumber: (rollNumber: string) => void;
  onToggleTheme: () => void;
  onResetDemo: () => void;
  onOpenCloudSignIn: () => void;
  onGoToMentorDesk: () => void;
}

export function MarketplaceView({
  state,
  nowMs,
  isCloudMode,
  filter,
  onChangeFilter,
  onSelectOfferToBook,
  onBlockedSelfBook,
  onUpdateRollNumber,
  onToggleTheme,
  onResetDemo,
  onOpenCloudSignIn,
  onGoToMentorDesk,
}: MarketplaceViewProps) {
  const [editingRoll, setEditingRoll] = useState(false);
  const [rollDraft, setRollDraft] = useState(state.rollNumber);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [exploded3D, setExploded3D] = useState(false);

  const activeMember = getMemberById(state, state.activeMemberId) ?? state.members[0];
  const balance = getMemberBalance(state, state.activeMemberId);
  const activeBookingsCount = getActiveBookingsForLearner(state, state.activeMemberId).length;
  const completedTaughtCount = state.bookings.filter(
    (b) => b.mentorId === state.activeMemberId && b.status === 'Completed'
  ).length;
  const totalOpenOffers = state.offers.filter((o) => getOpenSlots(o, nowMs).length > 0).length;

  const filteredOffers = filterAndSortOffers(state, filter, nowMs);
  const recommendations = getRecommendedOffers(state, state.activeMemberId, nowMs);

  const saveRoll = () => {
    const cleaned = rollDraft.trim();
    if (cleaned) {
      onUpdateRollNumber(cleaned);
    } else {
      setRollDraft(state.rollNumber);
    }
    setEditingRoll(false);
  };

  return (
    <div className="space-y-8">
      {/* SkillSwap Landing Hero with Prominent Roll No 2601010037 + Interactive 3D Time-Credit Emblem */}
      <section className="rounded-2xl bg-white/95 dark:bg-[#0F265B]/90 border border-[#0B1F4B]/14 dark:border-[#3457A0]/60 p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            {/* Prominent Roll Number on Landing Page (Required by PDF Page 1) */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 text-xs font-mono text-[#3F5378] dark:text-[#B5F062]">
              <span className="font-semibold">Peer Time-Credit Exchange</span>
              <span aria-hidden="true" className="hidden sm:inline text-[#8B9BB8]">
                ·
              </span>
              {editingRoll ? (
                <span className="inline-flex items-center gap-1.5">
                  <label htmlFor="roll-number-input" className="sr-only">
                    Student Roll Number
                  </label>
                  <input
                    id="roll-number-input"
                    type="text"
                    value={rollDraft}
                    onChange={(e) => setRollDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') saveRoll();
                      if (e.key === 'Escape') {
                        setRollDraft(state.rollNumber);
                        setEditingRoll(false);
                      }
                    }}
                    className="px-2 py-0.5 rounded-md bg-[#F4F2E6] dark:bg-[#0B1F4B] border border-[#0B1F4B]/30 dark:border-[#B5F062]/70 text-[#0B1F4B] dark:text-[#F3F1E2] text-xs font-mono w-32 focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={saveRoll}
                    aria-label="Save roll number"
                    className="p-1 rounded bg-[#0B1F4B] text-[#F3F1E2] dark:bg-[#B5F062] dark:text-[#0B1F4B]"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5" data-testid="landing-roll-number">
                  <span className="font-bold text-[#0B1F4B] dark:text-[#F3F1E2]">
                    Roll No: {state.rollNumber}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setRollDraft(state.rollNumber);
                      setEditingRoll(true);
                    }}
                    aria-label="Edit roll number"
                    className="text-[#475B82] dark:text-[#9EB2D6] hover:text-[#0B1F4B] dark:hover:text-[#B5F062] p-0.5"
                    title="Edit displayed roll number"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                </span>
              )}
            </div>

            <h1 className="font-display-heading text-4xl sm:text-5xl lg:text-6xl text-[#0B1F4B] dark:text-[#F3F1E2] leading-[1.01]">
              Teach One Hour. Learn One Hour.
            </h1>

            <p className="text-sm sm:text-base text-[#364A70] dark:text-[#C5D5F0] leading-relaxed max-w-xl">
              Exchange real skills with peers using honest time credits. Every member starts with 10 credits, holds up to 3 active bookings, and sees every booking, 2-hour refund, and teaching earning reconciled in their ledger.
            </p>

            {/* Workspace Controls: Cloud Sign-In, Light/Dark Mode, Reset */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {!isCloudMode && (
                <button
                  type="button"
                  data-testid="open-cloud-signin-btn"
                  onClick={onOpenCloudSignIn}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#0B1F4B] text-[#F3F1E2] dark:bg-[#B5F062] dark:text-[#0B1F4B] hover:opacity-92 transition-opacity whitespace-nowrap"
                >
                  <Cloud className="w-3.5 h-3.5" />
                  <span>Cloud Sign-In (Live Sync)</span>
                </button>
              )}

              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={`Switch to ${state.theme === 'dark' ? 'light' : 'dark'} mode`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#0B1F4B]/18 dark:border-[#3A5FA8]/70 bg-[#FAF9F3] dark:bg-[#132E6B] text-[#0B1F4B] dark:text-[#F3F1E2] hover:border-[#0B1F4B]/40 dark:hover:border-[#B5F062]/70 transition-colors whitespace-nowrap"
              >
                {state.theme === 'dark' ? (
                  <>
                    <Sun className="w-4 h-4 text-[#B5F062]" />
                    <span>Light Mode</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4 text-[#0B1F4B]" />
                    <span>Dark Mode</span>
                  </>
                )}
              </button>

              {!isCloudMode &&
                (confirmingReset ? (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-rose-400/70 bg-rose-50 dark:bg-rose-950/60">
                    <span className="text-xs font-medium text-rose-900 dark:text-rose-100 whitespace-nowrap">
                      Restore starting data?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onResetDemo();
                        setConfirmingReset(false);
                      }}
                      className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 whitespace-nowrap"
                    >
                      Yes, Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingReset(false)}
                      className="px-2 py-1 rounded-lg text-xs font-semibold text-rose-800 dark:text-rose-200 hover:underline whitespace-nowrap"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmingReset(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#0B1F4B]/18 dark:border-[#3A5FA8]/70 bg-[#FAF9F3] dark:bg-[#132E6B] text-[#0B1F4B] dark:text-[#F3F1E2] hover:border-rose-400 dark:hover:border-rose-400 transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Demo</span>
                  </button>
                ))}
            </div>
          </div>

          {/* Right Column: Interactive 3D SkillSwap Time-Credit Hourglass */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#0B1F4B]/14 dark:border-[#3457A0]/60 bg-[#EAE7D9] dark:bg-[#091A42] overflow-hidden">
              <div className="flex items-center justify-between px-4 pt-3">
                <span className="text-[11px] font-mono font-semibold text-[#3F5378] dark:text-[#9EB2D6]">
                  Time-Credit Engine · 3D View
                </span>
                <button
                  type="button"
                  data-testid="toggle-3d-layers"
                  onClick={() => setExploded3D((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border border-[#0B1F4B]/18 dark:border-[#4A6FB8] bg-white dark:bg-[#112A63] text-[#0B1F4B] dark:text-[#F3F1E2] hover:border-[#0B1F4B] dark:hover:border-[#B5F062] transition-colors whitespace-nowrap"
                >
                  <Layers className="w-3 h-3 text-[#4D7C0F] dark:text-[#B5F062]" />
                  <span>{exploded3D ? 'Assemble Core' : 'Explode 3D Layers'}</span>
                </button>
              </div>
              <CitadelCore3D exploded={exploded3D} theme={state.theme} />
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column KPI Strip Below Hero */}
        <div className="mt-7 pt-6 border-t border-[#0B1F4B]/10 dark:border-[#2E4F94]/55 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-xs text-[#54688E] dark:text-[#9EB2D6]">
              {activeMember.name.split(' ')[0]}&rsquo;s Wallet Balance
            </p>
            <p
              data-testid="hero-wallet-balance"
              className="mt-1 font-mono text-2xl sm:text-3xl font-bold text-[#0B1F4B] dark:text-[#B5F062] tabular-nums"
            >
              {balance}{' '}
              <span className="text-sm font-medium text-[#54688E] dark:text-[#9EB2D6]">credits</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-[#54688E] dark:text-[#9EB2D6]">Active Bookings</p>
            <p className="mt-1 font-mono text-2xl sm:text-3xl font-bold text-[#0B1F4B] dark:text-[#F3F1E2] tabular-nums">
              {activeBookingsCount}{' '}
              <span className="text-sm font-medium text-[#54688E] dark:text-[#9EB2D6]">
                / {MAX_ACTIVE_BOOKINGS} max
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs text-[#54688E] dark:text-[#9EB2D6]">Sessions Taught</p>
            <p className="mt-1 font-mono text-2xl sm:text-3xl font-bold text-[#0B1F4B] dark:text-[#F3F1E2] tabular-nums">
              {completedTaughtCount}{' '}
              <span className="text-sm font-medium text-[#54688E] dark:text-[#9EB2D6]">
                completed
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs text-[#54688E] dark:text-[#9EB2D6]">Marketplace Availability</p>
            <p className="mt-1 font-mono text-2xl sm:text-3xl font-bold text-[#0B1F4B] dark:text-[#F3F1E2] tabular-nums">
              {totalOpenOffers}{' '}
              <span className="text-sm font-medium text-[#54688E] dark:text-[#9EB2D6]">
                of {state.offers.length} open
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* Personalized Recommendations Strip */}
      {recommendations.length > 0 && (
        <section aria-labelledby="recommended-heading" className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-4">
            <h2
              id="recommended-heading"
              className="font-display-heading text-2xl sm:text-3xl text-[#0B1F4B] dark:text-[#F3F1E2]"
            >
              Recommended for {activeMember.name.split(' ')[0]}
            </h2>
            <span className="text-xs text-[#54688E] dark:text-[#9EB2D6]">
              Tailored from your booking history
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recommendations.map(({ offer, reason }) => {
              const mentor = getMemberById(state, offer.mentorId);
              const openCount = getOpenSlots(offer, nowMs).length;
              const avg = getOfferAverageRating(offer);
              return (
                <div
                  key={offer.id}
                  className="rounded-2xl bg-white/90 dark:bg-[#112A63]/85 border border-[#0B1F4B]/14 dark:border-[#3457A0]/55 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-[#4D7C0F] dark:text-[#B5F062]">
                      {reason}
                    </p>
                    <h3 className="text-base font-bold text-[#0B1F4B] dark:text-[#F3F1E2] leading-snug">
                      {offer.title}
                    </h3>
                    <p className="text-xs text-[#54688E] dark:text-[#9EB2D6]">
                      {mentor?.name} · {offer.level} · {offer.durationMinutes} min ·{' '}
                      {avg !== null ? `★ ${avg.toFixed(1)}` : 'New'}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[#0B1F4B]/8 dark:border-[#2C4D94]/50">
                    <span className="font-mono text-sm font-bold text-[#0B1F4B] dark:text-[#F3F1E2] tabular-nums">
                      {offer.creditCost} cr · {openCount} open
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectOfferToBook(offer)}
                      className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-[#0B1F4B] text-[#F3F1E2] dark:bg-[#B5F062] dark:text-[#0B1F4B] hover:opacity-90 whitespace-nowrap"
                    >
                      Book Slot
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Search, Category Filter, Level Filter, and Sort Controls */}
      <section aria-label="Marketplace filters" className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <label htmlFor="marketplace-search" className="sr-only">
              Search skill offers by title or mentor
            </label>
            <Search className="w-4 h-4 text-[#54688E] dark:text-[#9EB2D6] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="marketplace-search"
              type="search"
              value={filter.search}
              onChange={(e) => onChangeFilter({ ...filter, search: e.target.value })}
              placeholder="Search by skill title or mentor name..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-[#10285C] border border-[#0B1F4B]/18 dark:border-[#3457A0]/65 text-sm text-[#0B1F4B] dark:text-[#F3F1E2] placeholder:text-[#6B7E9F] dark:placeholder:text-[#8CA3CC] focus:outline-none focus:border-[#0B1F4B] dark:focus:border-[#B5F062]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Category Filter */}
            <div className="flex items-center gap-2">
              <label
                htmlFor="category-filter"
                className="text-xs font-semibold text-[#475B82] dark:text-[#9EB2D6] whitespace-nowrap"
              >
                Category
              </label>
              <select
                id="category-filter"
                value={filter.category}
                onChange={(e) =>
                  onChangeFilter({ ...filter, category: e.target.value as SkillCategory | 'All' })
                }
                className="px-3 py-2 rounded-xl bg-white dark:bg-[#10285C] border border-[#0B1F4B]/18 dark:border-[#3457A0]/65 text-sm font-medium text-[#0B1F4B] dark:text-[#F3F1E2] focus:outline-none focus:border-[#0B1F4B] dark:focus:border-[#B5F062]"
              >
                <option value="All">All Categories</option>
                {SKILL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Level Filter */}
            <div className="flex items-center gap-2">
              <label
                htmlFor="level-filter"
                className="text-xs font-semibold text-[#475B82] dark:text-[#9EB2D6] whitespace-nowrap"
              >
                Level
              </label>
              <select
                id="level-filter"
                value={filter.level}
                onChange={(e) =>
                  onChangeFilter({ ...filter, level: e.target.value as SkillLevel | 'All' })
                }
                className="px-3 py-2 rounded-xl bg-white dark:bg-[#10285C] border border-[#0B1F4B]/18 dark:border-[#3457A0]/65 text-sm font-medium text-[#0B1F4B] dark:text-[#F3F1E2] focus:outline-none focus:border-[#0B1F4B] dark:focus:border-[#B5F062]"
              >
                <option value="All">All Levels</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            {/* Sort Selector */}
            <div className="flex items-center gap-2">
              <label
                htmlFor="sort-offers"
                className="text-xs font-semibold text-[#475B82] dark:text-[#9EB2D6] whitespace-nowrap inline-flex items-center gap-1"
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                Sort
              </label>
              <select
                id="sort-offers"
                value={filter.sortBy}
                onChange={(e) =>
                  onChangeFilter({
                    ...filter,
                    sortBy: e.target.value as MarketplaceFilter['sortBy'],
                  })
                }
                className="px-3 py-2 rounded-xl bg-white dark:bg-[#10285C] border border-[#0B1F4B]/18 dark:border-[#3457A0]/65 text-sm font-medium text-[#0B1F4B] dark:text-[#F3F1E2] focus:outline-none focus:border-[#0B1F4B] dark:focus:border-[#B5F062]"
              >
                <option value="featured">Featured (Open First)</option>
                <option value="cost_asc">Credits: Low to High</option>
                <option value="cost_desc">Credits: High to Low</option>
                <option value="rating_desc">Highest Rated</option>
                <option value="slots_desc">Most Open Slots</option>
              </select>
            </div>
          </div>
        </div>

        {/* Result Count & Clear Filters */}
        <div className="flex items-center justify-between text-xs text-[#54688E] dark:text-[#9EB2D6]">
          <p data-testid="marketplace-results-count">
            Showing{' '}
            <span className="font-mono font-semibold text-[#0B1F4B] dark:text-[#F3F1E2] tabular-nums">
              {filteredOffers.length}
            </span>{' '}
            of {state.offers.length} skill offers
          </p>
          {(filter.search ||
            filter.category !== 'All' ||
            filter.level !== 'All' ||
            filter.sortBy !== 'featured') && (
            <button
              type="button"
              onClick={() =>
                onChangeFilter({ search: '', category: 'All', level: 'All', sortBy: 'featured' })
              }
              className="font-semibold text-[#0B1F4B] dark:text-[#B5F062] hover:underline"
            >
              Clear all filters
            </button>
          )}
        </div>
      </section>

      {/* Skill Offers Grid */}
      {state.offers.length === 0 && isCloudMode ? (
        <div className="rounded-2xl bg-white/90 dark:bg-[#0F265B]/85 border border-[#0B1F4B]/14 dark:border-[#3457A0]/55 p-10 text-center space-y-3">
          <p className="font-display-heading text-3xl text-[#0B1F4B] dark:text-[#F3F1E2]">
            Your Live Cloud Marketplace Is Ready
          </p>
          <p className="text-sm text-[#54688E] dark:text-[#9EB2D6] max-w-md mx-auto">
            No live peer offers have been published to Firestore yet. Open Mentor Desk to list the first real-time skill offer for other signed-in learners.
          </p>
          <button
            type="button"
            onClick={onGoToMentorDesk}
            className="mt-2 px-4 py-2 rounded-xl text-sm font-bold bg-[#0B1F4B] text-[#F3F1E2] dark:bg-[#B5F062] dark:text-[#0B1F4B]"
          >
            Publish First Offer in Mentor Desk
          </button>
        </div>
      ) : filteredOffers.length === 0 ? (
        <div className="rounded-2xl bg-white/90 dark:bg-[#0F265B]/85 border border-[#0B1F4B]/14 dark:border-[#3457A0]/55 p-10 text-center space-y-3">
          <p className="font-display-heading text-3xl text-[#0B1F4B] dark:text-[#F3F1E2]">
            No matching skill offers found
          </p>
          <p className="text-sm text-[#54688E] dark:text-[#9EB2D6]">
            Try broadening your search query, or reset the category and level filters.
          </p>
          <button
            type="button"
            onClick={() =>
              onChangeFilter({ search: '', category: 'All', level: 'All', sortBy: 'featured' })
            }
            className="mt-2 px-4 py-2 rounded-xl text-sm font-bold bg-[#0B1F4B] text-[#F3F1E2] dark:bg-[#B5F062] dark:text-[#0B1F4B]"
          >
            Show All Offers
          </button>
        </div>
      ) : (
        <div
          data-testid="marketplace-offers-grid"
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
        >
          {filteredOffers.map((offer) => {
            const mentor = getMemberById(state, offer.mentorId);
            const openSlots = getOpenSlots(offer, nowMs);
            const isFullyBooked = openSlots.length === 0;
            const isOwnOffer = offer.mentorId === state.activeMemberId;
            const avgRating = getOfferAverageRating(offer);

            return (
              <article
                key={offer.id}
                data-testid={`offer-card-${offer.id}`}
                className="rounded-2xl bg-white/95 dark:bg-[#0F265B]/88 border border-[#0B1F4B]/14 dark:border-[#3457A0]/55 p-5 sm:p-6 flex flex-col justify-between gap-5 transition-colors hover:border-[#0B1F4B]/32 dark:hover:border-[#5D87DB]"
              >
                <div className="space-y-3">
                  {/* Quiet 1-line unboxed metadata kicker */}
                  <div className="flex items-center justify-between gap-2 text-xs text-[#54688E] dark:text-[#9EB2D6]">
                    <span className="truncate">
                      {offer.category} · {offer.level}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums shrink-0 text-[#0B1F4B] dark:text-[#F3F1E2] font-semibold">
                      <Star className="w-3.5 h-3.5 text-amber-500 dark:text-[#B5F062] fill-current" />
                      {avgRating !== null ? avgRating.toFixed(1) : 'New'}
                      {offer.ratings.length > 0 && (
                        <span className="text-[#54688E] dark:text-[#9EB2D6] font-normal">
                          ({offer.ratings.length})
                        </span>
                      )}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-[#0B1F4B] dark:text-[#F3F1E2] leading-snug">
                      {offer.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-[#42567C] dark:text-[#B6C7E6] line-clamp-2 leading-relaxed">
                      {offer.description}
                    </p>
                  </div>

                  {/* Mentor Row */}
                  <div className="flex items-center gap-2.5 pt-1">
                    {mentor && <Avatar src={mentor.avatarUrl} name={mentor.name} size="sm" />}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0B1F4B] dark:text-[#F3F1E2] truncate">
                        {mentor?.name}
                        {isOwnOffer && (
                          <span className="ml-1.5 text-xs font-medium text-[#4D7C0F] dark:text-[#B5F062]">
                            {' '}(You)
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-[#54688E] dark:text-[#9EB2D6] flex items-center gap-1.5">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>{offer.durationMinutes} min</span>
                        <span aria-hidden="true">·</span>
                        {isFullyBooked ? (
                          <span className="font-semibold text-rose-700 dark:text-rose-300">
                            Fully Booked
                          </span>
                        ) : (
                          <span className="font-medium text-emerald-700 dark:text-[#B5F062]">
                            {openSlots.length} {openSlots.length === 1 ? 'open slot' : 'open slots'}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Card Footer: Credit Cost + Single Primary Action */}
                <div className="pt-4 border-t border-[#0B1F4B]/10 dark:border-[#2C4D94]/50 flex items-center justify-between gap-3">
                  <div className="font-mono tabular-nums">
                    <span className="text-xl font-bold text-[#0B1F4B] dark:text-[#F3F1E2]">
                      {offer.creditCost}
                    </span>{' '}
                    <span className="text-xs text-[#54688E] dark:text-[#9EB2D6]">
                      {offer.creditCost === 1 ? 'credit' : 'credits'}
                    </span>
                  </div>

                  {isFullyBooked ? (
                    <button
                      type="button"
                      disabled
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#E5E3D8] dark:bg-[#193064] text-[#5B6C8F] dark:text-[#8CA3CC] cursor-not-allowed whitespace-nowrap"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Fully Booked</span>
                    </button>
                  ) : isOwnOffer ? (
                    <button
                      type="button"
                      onClick={() => onBlockedSelfBook(offer)}
                      className="px-4 py-2 rounded-xl text-xs font-semibold border border-[#0B1F4B]/22 dark:border-[#4A6FB8] text-[#0B1F4B] dark:text-[#F3F1E2] hover:bg-[#0B1F4B]/5 dark:hover:bg-[#173574] transition-colors whitespace-nowrap"
                    >
                      Your Offer
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectOfferToBook(offer)}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-[#0B1F4B] text-[#F3F1E2] dark:bg-[#B5F062] dark:text-[#0B1F4B] hover:opacity-92 transition-opacity whitespace-nowrap"
                    >
                      Book Session
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
