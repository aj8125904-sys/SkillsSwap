import {
  AlertTriangle,
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  List,
  Star,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import {
  calculateCancellationRefund,
  formatShortDateTime,
  getMemberById,
} from '../engine/skillswap';
import type { AppState, Booking, BookingStatus } from '../engine/types';
import { Avatar } from './Avatar';

interface MySessionsViewProps {
  state: AppState;
  nowMs: number;
  onCancelBooking: (bookingId: string) => void;
  onRateBooking: (bookingId: string, stars: number, comment: string) => void;
  onGoToMarketplace: () => void;
}

function formatTimeDelta(ms: number): string {
  const absMins = Math.round(Math.abs(ms) / 60_000);
  if (absMins < 60) {
    return ms >= 0 ? `Starts in ${absMins}m` : `Started ${absMins}m ago`;
  }
  const hrs = Math.floor(absMins / 60);
  const mins = absMins % 60;
  if (hrs < 24) {
    return ms >= 0
      ? `Starts in ${hrs}h${mins > 0 ? ` ${mins}m` : ''}`
      : `Started ${hrs}h${mins > 0 ? ` ${mins}m` : ''} ago`;
  }
  const days = Math.floor(hrs / 24);
  const remHrs = hrs % 24;
  return ms >= 0
    ? `Starts in ${days}d${remHrs > 0 ? ` ${remHrs}h` : ''}`
    : `Started ${days}d ago`;
}

export function MySessionsView({
  state,
  nowMs,
  onCancelBooking,
  onRateBooking,
  onGoToMarketplace,
}: MySessionsViewProps) {
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [statusFilter, setStatusFilter] = useState<'All' | BookingStatus>('All');
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [ratingDrafts, setRatingDrafts] = useState<Record<string, { stars: number; comment: string }>>({});

  const member = getMemberById(state, state.activeMemberId) ?? state.members[0];

  const learnerSessions = state.bookings
    .filter((b) => b.learnerId === state.activeMemberId)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  const filteredSessions = learnerSessions.filter((b) =>
    statusFilter === 'All' ? true : b.status === statusFilter
  );

  // Build 7-day calendar window (today + next 6 days) including both Learning and Teaching Booked/Completed sessions
  const startOfToday = new Date(nowMs);
  startOfToday.setHours(0, 0, 0, 0);
  const calendarDays = Array.from({ length: 7 }, (_, i) => {
    const dayStart = new Date(startOfToday.getTime() + i * 24 * 60 * 60 * 1000);
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
    const sessionsOnDay = state.bookings
      .filter((b) => {
        if (b.status === 'Cancelled') return false;
        if (b.learnerId !== state.activeMemberId && b.mentorId !== state.activeMemberId) {
          return false;
        }
        const t = Date.parse(b.startTime);
        return t >= dayStart.getTime() && t < dayEnd.getTime();
      })
      .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime));

    return {
      key: dayStart.toISOString().slice(0, 10),
      label: dayStart.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
      isToday: i === 0,
      sessions: sessionsOnDay,
    };
  });

  const getDraft = (bookingId: string) =>
    ratingDrafts[bookingId] ?? { stars: 5, comment: '' };

  const setDraft = (bookingId: string, patch: Partial<{ stars: number; comment: string }>) => {
    setRatingDrafts((prev) => ({
      ...prev,
      [bookingId]: { ...getDraft(bookingId), ...patch },
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header & View Mode Switcher */}
      <section className="rounded-2xl bg-white/95 dark:bg-[#0F265B]/88 border border-[#0B1F4B]/14 dark:border-[#3457A0]/60 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#54688E] dark:text-[#9EB2D6]">
            Learner Schedule · {member.name}
          </p>
          <h1 className="font-display-heading text-4xl text-[#0B1F4B] dark:text-[#F3F1E2] mt-0.5">
            My Sessions
          </h1>
          <p className="text-sm text-[#42567C] dark:text-[#B6C7E6] mt-1">
            Cancel booked sessions under the 2-hour rule (100% refund 2+ hrs before start, 50% rounded down within 2 hrs) or rate completed sessions once.
          </p>
        </div>

        {/* Interactive View Switcher: List vs 7-Day Calendar (Optional Enhancement #2) */}
        <div
          role="group"
          aria-label="Session view mode"
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EFECE0] dark:bg-[#091A42] border border-[#0B1F4B]/14 dark:border-[#2E4F94]/60 shrink-0 self-start md:self-auto"
        >
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              viewMode === 'list'
                ? 'bg-[#0B1F4B] text-[#F3F1E2] dark:bg-[#B5F062] dark:text-[#0B1F4B]'
                : 'text-[#42567C] dark:text-[#B4C6E7] hover:text-[#0B1F4B] dark:hover:text-[#F3F1E2]'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>List View</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              viewMode === 'calendar'
                ? 'bg-[#0B1F4B] text-[#F3F1E2] dark:bg-[#B5F062] dark:text-[#0B1F4B]'
                : 'text-[#42567C] dark:text-[#B4C6E7] hover:text-[#0B1F4B] dark:hover:text-[#F3F1E2]'
            }`}
          >
            <CalendarIcon className="w-3.5 h-3.5" />
            <span>7-Day Calendar</span>
          </button>
        </div>
      </section>

      {viewMode === 'calendar' ? (
        <section
          aria-label="7-Day upcoming schedule calendar"
          data-testid="sessions-calendar-view"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3"
        >
          {calendarDays.map((day) => (
            <div
              key={day.key}
              className={`rounded-2xl p-4 border flex flex-col gap-3 min-h-[200px] ${
                day.isToday
                  ? 'bg-white dark:bg-[#132E6B] border-[#0B1F4B] dark:border-[#B5F062]/80'
                  : 'bg-white/90 dark:bg-[#0F265B]/82 border-[#0B1F4B]/14 dark:border-[#2E4F94]/55'
              }`}
            >
              <div className="pb-2 border-b border-[#0B1F4B]/10 dark:border-[#2C4D94]/50">
                <p className="text-xs font-bold text-[#0B1F4B] dark:text-[#F3F1E2]">
                  {day.label}
                </p>
                {day.isToday && (
                  <p className="text-[11px] font-semibold text-[#4D7C0F] dark:text-[#B5F062]">
                    Today
                  </p>
                )}
              </div>

              {day.sessions.length === 0 ? (
                <p className="text-xs text-[#6B7E9F] dark:text-[#7E96C2] italic">
                  No sessions
                </p>
              ) : (
                <div className="space-y-2.5">
                  {day.sessions.map((b) => {
                    const isTeaching = b.mentorId === state.activeMemberId;
                    const other = getMemberById(state, isTeaching ? b.learnerId : b.mentorId);
                    const timeStr = new Date(b.startTime).toLocaleTimeString('en-US', {
                      hour: 'numeric',
                      minute: '2-digit',
                    });
                    return (
                      <div
                        key={b.id}
                        className="rounded-xl p-2.5 bg-[#FAF9F3] dark:bg-[#091A42] border border-[#0B1F4B]/12 dark:border-[#3457A0]/55 space-y-1"
                      >
                        <p className="text-[11px] font-mono font-semibold text-[#4D7C0F] dark:text-[#B5F062]">
                          {timeStr} · {isTeaching ? 'Teaching' : 'Learning'}
                        </p>
                        <p className="text-xs font-bold text-[#0B1F4B] dark:text-[#F3F1E2] leading-snug">
                          {b.offerTitle}
                        </p>
                        <p className="text-[11px] text-[#54688E] dark:text-[#9EB2D6]">
                          with {other?.name} · {b.status}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </section>
      ) : (
        <div className="space-y-4">
          {/* Status Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Filter sessions by status"
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#0F265B] border border-[#0B1F4B]/14 dark:border-[#3457A0]/55"
            >
              {(['All', 'Booked', 'Completed', 'Cancelled'] as const).map((st) => {
                const count =
                  st === 'All'
                    ? learnerSessions.length
                    : learnerSessions.filter((b) => b.status === st).length;
                const active = statusFilter === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#0B1F4B] text-[#F3F1E2] dark:bg-[#B5F062] dark:text-[#0B1F4B]'
                        : 'text-[#42567C] dark:text-[#B4C6E7] hover:text-[#0B1F4B] dark:hover:text-[#F3F1E2]'
                    }`}
                  >
                    {st} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sessions List */}
          {filteredSessions.length === 0 ? (
            <div className="rounded-2xl bg-white/95 dark:bg-[#0F265B]/88 border border-[#0B1F4B]/14 dark:border-[#3457A0]/55 p-10 text-center space-y-3">
              <p className="font-display-heading text-3xl text-[#0B1F4B] dark:text-[#F3F1E2]">
                No sessions in this view
              </p>
              <p className="text-sm text-[#54688E] dark:text-[#9EB2D6]">
                Browse the Skill Marketplace to book an open peer session with your time credits.
              </p>
              <button
                type="button"
                onClick={onGoToMarketplace}
                className="mt-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-[#0B1F4B] text-[#F3F1E2] dark:bg-[#B5F062] dark:text-[#0B1F4B]"
              >
                Explore Marketplace
              </button>
            </div>
          ) : (
            <div className="space-y-4" data-testid="my-sessions-list">
              {filteredSessions.map((booking: Booking) => {
                const mentor = getMemberById(state, booking.mentorId);
                const refundPreview = calculateCancellationRefund(booking, nowMs);
                const isConfirmingCancel = confirmCancelId === booking.id;
                const draft = getDraft(booking.id);

                return (
                  <article
                    key={booking.id}
                    data-testid={`session-card-${booking.id}`}
                    className="rounded-2xl bg-white/95 dark:bg-[#0F265B]/88 border border-[#0B1F4B]/14 dark:border-[#3457A0]/55 p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                          <span className="font-mono font-bold text-[#0B1F4B] dark:text-[#B5F062]">
                            {booking.id}
                          </span>
                          <span aria-hidden="true" className="text-[#8B9BB8]">·</span>
                          <span className="text-[#54688E] dark:text-[#9EB2D6]">
                            {booking.category} · {booking.level}
                          </span>
                          <span aria-hidden="true" className="text-[#8B9BB8]">·</span>
                          <span
                            className={`inline-flex items-center gap-1 font-semibold ${
                              booking.status === 'Booked'
                                ? 'text-sky-700 dark:text-sky-300'
                                : booking.status === 'Completed'
                                ? 'text-emerald-700 dark:text-[#B5F062]'
                                : 'text-rose-700 dark:text-rose-300'
                            }`}
                          >
                            {booking.status === 'Booked' && <Clock className="w-3.5 h-3.5" />}
                            {booking.status === 'Completed' && <CheckCircle2 className="w-3.5 h-3.5" />}
                            {booking.status === 'Cancelled' && <XCircle className="w-3.5 h-3.5" />}
                            <span>{booking.status}</span>
                          </span>
                        </div>

                        <h2 className="text-lg sm:text-xl font-bold text-[#0B1F4B] dark:text-[#F3F1E2]">
                          {booking.offerTitle}
                        </h2>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#42567C] dark:text-[#B6C7E6]">
                          <span className="inline-flex items-center gap-2">
                            {mentor && <Avatar src={mentor.avatarUrl} name={mentor.name} size="xs" />}
                            <span>Mentor: {mentor?.name}</span>
                          </span>
                          <span className="font-mono text-xs sm:text-sm tabular-nums">
                            {formatShortDateTime(booking.startTime)} ({booking.durationMinutes} min)
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-2 shrink-0">
                        <p className="font-mono text-lg font-bold text-[#0B1F4B] dark:text-[#F3F1E2] tabular-nums">
                          {booking.creditCost} {booking.creditCost === 1 ? 'credit' : 'credits'}
                        </p>

                        {booking.status === 'Booked' && (
                          <p className="text-xs text-[#54688E] dark:text-[#9EB2D6] text-right">
                            {formatTimeDelta(refundPreview.msUntilStart)} ·{' '}
                            {refundPreview.refundRule === 'full'
                              ? `Full refund (${refundPreview.refundAmount} cr)`
                              : `50% refund (${refundPreview.refundAmount} cr)`}
                          </p>
                        )}

                        {booking.status === 'Cancelled' && (
                          <p className="text-xs font-mono text-sky-700 dark:text-sky-300 tabular-nums">
                            Refunded +{booking.refundAmount ?? 0} cr (
                            {booking.refundRule === 'full' ? 'full refund' : '50% rounded down'})
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Action Area by Status */}
                    {booking.status === 'Booked' && (
                      <div className="pt-4 border-t border-[#0B1F4B]/10 dark:border-[#2C4D94]/50">
                        {isConfirmingCancel ? (
                          <div className="rounded-xl p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-500/45 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-start gap-2.5 text-xs sm:text-sm text-amber-950 dark:text-amber-100">
                              <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
                              <div>
                                <p className="font-semibold">
                                  Confirm cancellation for {booking.id}
                                </p>
                                <p className="mt-0.5 text-xs opacity-90">
                                  {refundPreview.refundRule === 'full'
                                    ? `More than 2 hours before start: you will receive a full refund of +${refundPreview.refundAmount} credits and the slot will reopen.`
                                    : `Less than 2 hours before start: 50% refund rounded down = +${refundPreview.refundAmount} credit${refundPreview.refundAmount === 1 ? '' : 's'}, and the slot will reopen.`}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => setConfirmCancelId(null)}
                                className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-amber-700/30 dark:border-amber-300/40 text-amber-950 dark:text-amber-100 whitespace-nowrap"
                              >
                                Keep Booking
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onCancelBooking(booking.id);
                                  setConfirmCancelId(null);
                                }}
                                className="px-3.5 py-2 rounded-lg text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 whitespace-nowrap"
                              >
                                Confirm Cancel (+{refundPreview.refundAmount} cr)
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <span className="text-xs text-[#54688E] dark:text-[#9EB2D6]">
                              {refundPreview.refundRule === 'full'
                                ? 'Eligible for 100% full refund if cancelled now.'
                                : 'Within 2-hour window: cancelling now refunds 50% rounded down.'}
                            </span>
                            <button
                              type="button"
                              onClick={() => setConfirmCancelId(booking.id)}
                              className="px-4 py-2 rounded-xl text-xs font-semibold border border-rose-500/50 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors whitespace-nowrap"
                            >
                              Cancel Session
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Completed Session: Cancellation Blocked Notice + Single Rating Flow */}
                    {booking.status === 'Completed' && (
                      <div className="pt-4 border-t border-[#0B1F4B]/10 dark:border-[#2C4D94]/50 space-y-3">
                        {booking.rating ? (
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2 text-sm">
                              <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-600 dark:text-[#B5F062]">
                                <Star className="w-4 h-4 fill-current" />
                                {booking.rating.stars}/5
                              </span>
                              <span className="text-[#42567C] dark:text-[#C5D5F0]">
                                {booking.rating.comment || 'Rating submitted (one rating per completed session).'}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => onCancelBooking(booking.id)}
                              className="text-xs font-medium text-[#54688E] dark:text-[#9EB2D6] hover:underline"
                            >
                              Cancel (Completed — Locked)
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                            <div className="flex flex-wrap items-center gap-3">
                              <span className="text-xs font-semibold text-[#0B1F4B] dark:text-[#F3F1E2]">
                                Rate this session (1–5):
                              </span>
                              <div className="inline-flex items-center gap-1" role="group" aria-label={`Star rating for ${booking.id}`}>
                                {[1, 2, 3, 4, 5].map((starVal) => {
                                  const selected = starVal <= draft.stars;
                                  return (
                                    <button
                                      key={starVal}
                                      type="button"
                                      aria-label={`Rate ${starVal} ${starVal === 1 ? 'star' : 'stars'} for ${booking.id}`}
                                      aria-pressed={draft.stars === starVal}
                                      onClick={() => setDraft(booking.id, { stars: starVal })}
                                      className="p-1 rounded-md hover:scale-110 transition-transform"
                                    >
                                      <Star
                                        className={`w-5 h-5 ${
                                          selected
                                            ? 'text-amber-500 dark:text-[#B5F062] fill-current'
                                            : 'text-[#A0AECB] dark:text-[#3A5894]'
                                        }`}
                                      />
                                    </button>
                                  );
                                })}
                                <span className="ml-1 font-mono text-xs font-bold text-[#0B1F4B] dark:text-[#F3F1E2]">
                                  {draft.stars}/5
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 lg:max-w-md">
                              <label htmlFor={`review-note-${booking.id}`} className="sr-only">
                                Optional review note
                              </label>
                              <input
                                id={`review-note-${booking.id}`}
                                type="text"
                                value={draft.comment}
                                onChange={(e) => setDraft(booking.id, { comment: e.target.value })}
                                placeholder="Short feedback (optional)..."
                                className="flex-1 px-3 py-2 rounded-xl bg-[#FAF9F3] dark:bg-[#0B1F4B] border border-[#0B1F4B]/18 dark:border-[#3457A0]/65 text-xs text-[#0B1F4B] dark:text-[#F3F1E2] focus:outline-none focus:border-[#0B1F4B] dark:focus:border-[#B5F062]"
                              />
                              <button
                                type="button"
                                onClick={() => onRateBooking(booking.id, draft.stars, draft.comment)}
                                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#0B1F4B] text-[#F3F1E2] dark:bg-[#B5F062] dark:text-[#0B1F4B] hover:opacity-92 whitespace-nowrap"
                              >
                                Submit Rating
                              </button>
                              <button
                                type="button"
                                onClick={() => onCancelBooking(booking.id)}
                                title="Completed sessions cannot be cancelled"
                                className="px-3 py-2 rounded-xl text-xs font-semibold border border-[#0B1F4B]/18 dark:border-[#3457A0]/65 text-[#54688E] dark:text-[#9EB2D6] hover:text-rose-600 dark:hover:text-rose-300 whitespace-nowrap"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
