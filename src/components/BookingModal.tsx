import { AlertCircle, Calendar, CheckCircle2, Clock, Coins, Lock, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MAX_ACTIVE_BOOKINGS } from '../engine/seed';
import {
  formatShortDateTime,
  getActiveBookingsForLearner,
  getBookingEndMs,
  getMemberBalance,
  getMemberById,
  getOfferAverageRating,
  getSlotEndMs,
} from '../engine/skillswap';
import type { AppState, Booking, SkillOffer } from '../engine/types';
import { Avatar } from './Avatar';

interface BookingModalProps {
  state: AppState;
  offer: SkillOffer;
  nowMs: number;
  onClose: () => void;
  onBook: (offerId: string, slotId: string) => { ok: true; booking: Booking } | { ok: false; message: string };
  onGoToSessions: () => void;
}

export function BookingModal({
  state,
  offer,
  nowMs,
  onClose,
  onBook,
  onGoToSessions,
}: BookingModalProps) {
  const sortedSlots = [...offer.slots].sort(
    (a, b) => Date.parse(a.startTime) - Date.parse(b.startTime)
  );
  const firstOpen = sortedSlots.find(
    (s) => s.bookedByBookingId === null && Date.parse(s.startTime) > nowMs
  );

  const [selectedSlotId, setSelectedSlotId] = useState<string>(
    firstOpen?.id ?? sortedSlots[0]?.id ?? ''
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const mentor = getMemberById(state, offer.mentorId);
  const activeMember = getMemberById(state, state.activeMemberId);
  const balance = getMemberBalance(state, state.activeMemberId);
  const activeBookings = getActiveBookingsForLearner(state, state.activeMemberId);
  const avgRating = getOfferAverageRating(offer);
  const isOwnOffer = offer.mentorId === state.activeMemberId;

  const handleSubmit = () => {
    if (!selectedSlotId) {
      setErrorMsg('Please select a time slot first.');
      return;
    }
    const res = onBook(offer.id, selectedSlotId);
    if (res.ok) {
      setErrorMsg(null);
      setConfirmedBooking(res.booking);
    } else {
      setErrorMsg(res.message);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040C20]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#0F265B] border border-[#0B1F4B]/18 dark:border-[#3A5FA8]/65 shadow-2xl p-6 sm:p-7">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#0B1F4B]/10 dark:border-[#2C4C92]/55">
          <div>
            <p className="text-xs font-medium text-[#475B82] dark:text-[#9EB2D6]">
              {offer.category} · {offer.level} · {offer.durationMinutes} min
            </p>
            <h2
              id="booking-modal-title"
              className="font-display-heading text-3xl text-[#0B1F4B] dark:text-[#F3F1E2] mt-1 leading-tight"
            >
              {confirmedBooking ? 'Booking Confirmed' : offer.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="p-2 rounded-xl text-[#475B82] dark:text-[#9EB2D6] hover:bg-[#0B1F4B]/8 dark:hover:bg-[#193A7A] transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {confirmedBooking ? (
          <div className="pt-6 space-y-5" data-testid="booking-confirmation">
            <div className="rounded-xl p-4 bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-300/70 dark:border-emerald-500/40 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-[#B5F062] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-emerald-950 dark:text-[#F3F1E2]">
                  Session reserved and credits recorded in your ledger
                </p>
                <p className="text-xs text-emerald-800 dark:text-[#B8CAE8] mt-1">
                  Credits will transfer to {mentor?.name} only after the session starts and is marked completed.
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-y border-[#0B1F4B]/10 dark:border-[#2C4C92]/55 text-sm">
              <div>
                <dt className="text-xs text-[#54688E] dark:text-[#9EB2D6]">Booking ID</dt>
                <dd
                  data-testid="confirmed-booking-id"
                  className="font-mono font-bold text-base text-[#0B1F4B] dark:text-[#B5F062] tabular-nums mt-0.5"
                >
                  {confirmedBooking.id}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#54688E] dark:text-[#9EB2D6]">Scheduled Time</dt>
                <dd className="font-medium text-[#0B1F4B] dark:text-[#F3F1E2] mt-0.5">
                  {formatShortDateTime(confirmedBooking.startTime)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#54688E] dark:text-[#9EB2D6]">Credits Deducted</dt>
                <dd className="font-mono font-semibold text-rose-700 dark:text-rose-300 tabular-nums mt-0.5">
                  -{confirmedBooking.creditCost} credits
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#54688E] dark:text-[#9EB2D6]">Updated Wallet Balance</dt>
                <dd className="font-mono font-semibold text-[#0B1F4B] dark:text-[#F3F1E2] tabular-nums mt-0.5">
                  {balance} credits
                </dd>
              </div>
            </dl>

            <div className="flex flex-col sm:flex-row items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-sm font-semibold border border-[#0B1F4B]/20 dark:border-[#3B5FA8]/70 text-[#0B1F4B] dark:text-[#F3F1E2] hover:bg-[#0B1F4B]/5 dark:hover:bg-[#173574] transition-colors whitespace-nowrap"
              >
                Back to Marketplace
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToSessions();
                }}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-sm font-bold bg-[#0B1F4B] text-[#F3F1E2] dark:bg-[#B5F062] dark:text-[#0B1F4B] hover:opacity-92 transition-opacity whitespace-nowrap"
              >
                Open My Sessions
              </button>
            </div>
          </div>
        ) : (
          <div className="pt-5 space-y-5">
            {/* Mentor & Wallet Context */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {mentor && <Avatar src={mentor.avatarUrl} name={mentor.name} size="md" />}
                <div>
                  <p className="text-sm font-semibold text-[#0B1F4B] dark:text-[#F3F1E2]">
                    Mentor: {mentor?.name}
                  </p>
                  <p className="text-xs text-[#54688E] dark:text-[#9EB2D6]">
                    {avgRating !== null ? `★ ${avgRating.toFixed(1)} (${offer.ratings.length} ratings)` : 'New offer · No ratings yet'}
                  </p>
                </div>
              </div>
              <div className="text-right font-mono tabular-nums">
                <p className="text-lg font-bold text-[#0B1F4B] dark:text-[#B5F062]">
                  {offer.creditCost} {offer.creditCost === 1 ? 'credit' : 'credits'}
                </p>
                <p className="text-xs text-[#54688E] dark:text-[#9EB2D6]">
                  Wallet: {balance} cr · Active: {activeBookings.length}/{MAX_ACTIVE_BOOKINGS}
                </p>
              </div>
            </div>

            <p className="text-sm text-[#32466B] dark:text-[#C5D5F0] leading-relaxed">
              {offer.description}
            </p>

            {/* Validation Error Banner */}
            {errorMsg && (
              <div
                role="alert"
                data-testid="booking-error-alert"
                className="rounded-xl p-3.5 bg-rose-50 dark:bg-rose-950/55 border border-rose-300 dark:border-rose-500/50 flex items-start gap-2.5 text-sm text-rose-900 dark:text-rose-100"
              >
                <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-300 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Slot Picker */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-sm font-semibold text-[#0B1F4B] dark:text-[#F3F1E2]">
                  Choose a time slot (next 7 days)
                </h3>
                <span className="text-xs text-[#54688E] dark:text-[#9EB2D6]">
                  1 learner per slot
                </span>
              </div>

              <div className="space-y-2">
                {sortedSlots.map((slot) => {
                  const slotStartMs = Date.parse(slot.startTime);
                  const slotEndMs = getSlotEndMs(slot);
                  const isPast = slotStartMs <= nowMs;
                  const isTaken = slot.bookedByBookingId !== null;
                  const takenBooking = isTaken
                    ? state.bookings.find((b) => b.id === slot.bookedByBookingId)
                    : undefined;
                  const takenBy = takenBooking
                    ? getMemberById(state, takenBooking.learnerId)?.name
                    : undefined;
                  const overlaps = activeBookings.find((b) => {
                    const bStart = Date.parse(b.startTime);
                    const bEnd = getBookingEndMs(b);
                    return slotStartMs < bEnd && bStart < slotEndMs;
                  });
                  const isSelected = selectedSlotId === slot.id;

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => {
                        setSelectedSlotId(slot.id);
                        setErrorMsg(null);
                      }}
                      className={`w-full text-left px-4 py-3 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'border-[#0B1F4B] dark:border-[#B5F062] bg-[#0B1F4B]/5 dark:bg-[#193B80]'
                          : 'border-[#0B1F4B]/14 dark:border-[#2C4D94]/60 bg-[#FAF9F3] dark:bg-[#0B1F4B]/70 hover:border-[#0B1F4B]/35 dark:hover:border-[#5D87DB]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Calendar className="w-4 h-4 text-[#475B82] dark:text-[#9EB2D6] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0B1F4B] dark:text-[#F3F1E2] truncate">
                            {formatShortDateTime(slot.startTime)}
                          </p>
                          <p className="text-xs text-[#54688E] dark:text-[#9EB2D6]">
                            {slot.durationMinutes} min session
                            {overlaps && !isTaken && !isPast ? ` · Overlaps "${overlaps.offerTitle}"` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 text-xs font-semibold flex items-center gap-1.5">
                        {isTaken ? (
                          <span className="text-rose-700 dark:text-rose-300 flex items-center gap-1">
                            <Lock className="w-3.5 h-3.5" />
                            Taken{takenBy ? ` (${takenBy.split(' ')[0]})` : ''}
                          </span>
                        ) : isPast ? (
                          <span className="text-amber-700 dark:text-amber-300 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            Past slot
                          </span>
                        ) : (
                          <span className="text-emerald-700 dark:text-[#B5F062]">Available</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Footer Rules & CTA */}
            <div className="pt-3 border-t border-[#0B1F4B]/10 dark:border-[#2C4C92]/55 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-[#54688E] dark:text-[#9EB2D6] flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {isOwnOffer
                    ? 'You are the mentor for this offer (self-booking blocked).'
                    : `Booking as ${activeMember?.name} deducts ${offer.creditCost} cr immediately.`}
                </span>
              </p>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl text-sm font-semibold border border-[#0B1F4B]/20 dark:border-[#3B5FA8]/70 text-[#0B1F4B] dark:text-[#F3F1E2] hover:bg-[#0B1F4B]/5 dark:hover:bg-[#173574] whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold bg-[#0B1F4B] text-[#F3F1E2] dark:bg-[#B5F062] dark:text-[#0B1F4B] hover:opacity-92 transition-opacity whitespace-nowrap"
                >
                  Confirm Booking
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
