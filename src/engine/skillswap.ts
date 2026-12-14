import {
  MAX_ACTIVE_BOOKINGS,
  SKILL_CATEGORIES,
  STARTING_CREDITS,
  TWO_HOURS_MS,
} from './seed';
import type {
  AppState,
  Booking,
  CreateOfferInput,
  EngineResult,
  LedgerEntry,
  MarketplaceFilter,
  Member,
  MentorLeaderboardRow,
  RefundRule,
  SkillOffer,
  TimeSlot,
} from './types';

// ---------- Pure Read / Query Helpers ----------

export function getMemberById(state: AppState, memberId: string): Member | undefined {
  return state.members.find((m) => m.id === memberId);
}

export function getMemberLedger(state: AppState, memberId: string): LedgerEntry[] {
  return state.ledger
    .filter((entry) => entry.memberId === memberId)
    .sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
}

/**
 * Single source of truth for wallet balance:
 * balance === startingCredits + sum(ledger entries for member).
 */
export function getMemberBalance(state: AppState, memberId: string): number {
  const member = getMemberById(state, memberId);
  const start = member ? member.startingCredits : STARTING_CREDITS;
  const ledgerSum = state.ledger
    .filter((e) => e.memberId === memberId)
    .reduce((acc, e) => acc + e.amount, 0);
  return start + ledgerSum;
}

export function getWalletSummary(state: AppState, memberId: string) {
  const member = getMemberById(state, memberId);
  const startingCredits = member ? member.startingCredits : STARTING_CREDITS;
  const entries = getMemberLedger(state, memberId);
  let totalSpent = 0;
  let totalRefunded = 0;
  let totalEarned = 0;
  let ledgerSum = 0;

  for (const entry of entries) {
    ledgerSum += entry.amount;
    if (entry.type === 'booking') totalSpent += Math.abs(entry.amount);
    if (entry.type === 'refund') totalRefunded += entry.amount;
    if (entry.type === 'earning') totalEarned += entry.amount;
  }

  const balance = startingCredits + ledgerSum;

  return {
    startingCredits,
    ledgerSum,
    balance,
    totalSpent,
    totalRefunded,
    totalEarned,
    entryCount: entries.length,
    isReconciled: balance === startingCredits + ledgerSum,
  };
}

export function getSlotEndMs(slot: Pick<TimeSlot, 'startTime' | 'durationMinutes'>): number {
  return Date.parse(slot.startTime) + slot.durationMinutes * 60_000;
}

export function getBookingEndMs(booking: Pick<Booking, 'startTime' | 'durationMinutes'>): number {
  return Date.parse(booking.startTime) + booking.durationMinutes * 60_000;
}

export function getOpenSlots(offer: SkillOffer, nowMs: number = Date.now()): TimeSlot[] {
  return offer.slots
    .filter((slot) => slot.bookedByBookingId === null && Date.parse(slot.startTime) > nowMs)
    .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime));
}

export function getOfferAverageRating(offer: SkillOffer): number | null {
  if (offer.ratings.length === 0) return null;
  const sum = offer.ratings.reduce((acc, r) => acc + r, 0);
  return Math.round((sum / offer.ratings.length) * 10) / 10;
}

export function getActiveBookingsForLearner(state: AppState, learnerId: string): Booking[] {
  return state.bookings.filter((b) => b.learnerId === learnerId && b.status === 'Booked');
}

export function formatShortDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function calculateCancellationRefund(
  booking: Pick<Booking, 'startTime' | 'creditCost'>,
  nowMs: number = Date.now()
): { refundAmount: number; refundRule: RefundRule; msUntilStart: number } {
  const msUntilStart = Date.parse(booking.startTime) - nowMs;
  if (msUntilStart >= TWO_HOURS_MS) {
    return {
      refundAmount: booking.creditCost,
      refundRule: 'full',
      msUntilStart,
    };
  }
  return {
    refundAmount: Math.floor(booking.creditCost * 0.5),
    refundRule: 'half_rounded_down',
    msUntilStart,
  };
}

// ---------- Core Validation & State Transitions ----------

export function validateBooking(
  state: AppState,
  learnerId: string,
  offerId: string,
  slotId: string,
  nowMs: number = Date.now()
): { ok: true; offer: SkillOffer; slot: TimeSlot } | { ok: false; code: string; message: string } {
  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, code: 'OFFER_NOT_FOUND', message: 'Selected skill offer could not be found.' };
  }

  // Block 1: Cannot book own offer
  if (offer.mentorId === learnerId) {
    return {
      ok: false,
      code: 'OWN_OFFER',
      message: 'You cannot book your own skill offer. Switch to another demo member to book this session.',
    };
  }

  const slot = offer.slots.find((s) => s.id === slotId);
  if (!slot) {
    return { ok: false, code: 'SLOT_NOT_FOUND', message: 'Please choose a valid time slot.' };
  }

  // Block 2a: Slot already taken
  if (slot.bookedByBookingId !== null) {
    return {
      ok: false,
      code: 'SLOT_TAKEN',
      message: 'Slot unavailable: this time slot has already been booked by another learner.',
    };
  }

  // Block 2b: Slot in the past
  const slotStartMs = Date.parse(slot.startTime);
  if (Number.isNaN(slotStartMs) || slotStartMs <= nowMs) {
    return {
      ok: false,
      code: 'SLOT_IN_PAST',
      message: 'Slot unavailable: this time slot is in the past and can no longer be booked.',
    };
  }

  // Block 3: Learner already holds 3 active bookings
  const activeBookings = getActiveBookingsForLearner(state, learnerId);
  if (activeBookings.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      code: 'BOOKING_LIMIT_REACHED',
      message: `Booking limit reached: you already have ${MAX_ACTIVE_BOOKINGS} active bookings. Complete or cancel one before booking another.`,
    };
  }

  // Block 4: Overlapping time with another active learner booking
  const slotEndMs = getSlotEndMs(slot);
  const overlapping = activeBookings.find((b) => {
    const bStart = Date.parse(b.startTime);
    const bEnd = getBookingEndMs(b);
    return slotStartMs < bEnd && bStart < slotEndMs;
  });
  if (overlapping) {
    return {
      ok: false,
      code: 'TIME_OVERLAP',
      message: `Time conflict: this slot overlaps with your booked session "${overlapping.offerTitle}" (${formatShortDateTime(overlapping.startTime)}).`,
    };
  }

  // Block 5: Insufficient credits
  const balance = getMemberBalance(state, learnerId);
  if (balance < offer.creditCost) {
    return {
      ok: false,
      code: 'INSUFFICIENT_CREDITS',
      message: `Not enough credits: this session costs ${offer.creditCost} credits, but your wallet balance is ${balance} credits.`,
    };
  }

  return { ok: true, offer, slot };
}

export function bookSession(
  state: AppState,
  learnerId: string,
  offerId: string,
  slotId: string,
  nowMs: number = Date.now()
): EngineResult<Booking> {
  const check = validateBooking(state, learnerId, offerId, slotId, nowMs);
  if (!check.ok) {
    return check;
  }

  const { offer, slot } = check;
  const mentor = getMemberById(state, offer.mentorId);
  const bookingId = `BK-${state.nextBookingSeq}`;
  const ledgerId = `LED-${state.nextLedgerSeq}`;
  const nowIso = new Date(nowMs).toISOString();

  const newBooking: Booking = {
    id: bookingId,
    offerId: offer.id,
    offerTitle: offer.title,
    category: offer.category,
    level: offer.level,
    slotId: slot.id,
    learnerId,
    mentorId: offer.mentorId,
    startTime: slot.startTime,
    durationMinutes: slot.durationMinutes,
    creditCost: offer.creditCost,
    status: 'Booked',
    createdAt: nowIso,
    rating: null,
  };

  const newLedgerEntry: LedgerEntry = {
    id: ledgerId,
    memberId: learnerId,
    type: 'booking',
    amount: -offer.creditCost,
    bookingId,
    offerTitle: offer.title,
    counterpartyName: mentor ? mentor.name : 'Mentor',
    note: `Session booked with ${mentor ? mentor.name : 'Mentor'}`,
    timestamp: nowIso,
  };

  const updatedOffers = state.offers.map((o) =>
    o.id !== offer.id
      ? o
      : {
          ...o,
          slots: o.slots.map((s) =>
            s.id === slot.id ? { ...s, bookedByBookingId: bookingId } : s
          ),
        }
  );

  const nextState: AppState = {
    ...state,
    nextBookingSeq: state.nextBookingSeq + 1,
    nextLedgerSeq: state.nextLedgerSeq + 1,
    offers: updatedOffers,
    bookings: [newBooking, ...state.bookings],
    ledger: [...state.ledger, newLedgerEntry],
  };

  return { ok: true, state: nextState, data: newBooking };
}

export function cancelSession(
  state: AppState,
  learnerId: string,
  bookingId: string,
  nowMs: number = Date.now()
): EngineResult<{ booking: Booking; refundAmount: number; refundRule: RefundRule }> {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, code: 'BOOKING_NOT_FOUND', message: 'Booking not found.' };
  }
  if (booking.learnerId !== learnerId) {
    return {
      ok: false,
      code: 'NOT_OWNER',
      message: 'Only the learner who booked this session can cancel it.',
    };
  }
  if (booking.status === 'Completed') {
    return {
      ok: false,
      code: 'CANNOT_CANCEL_COMPLETED',
      message: 'Not allowed: a completed session cannot be cancelled.',
    };
  }
  if (booking.status === 'Cancelled') {
    return {
      ok: false,
      code: 'ALREADY_CANCELLED',
      message: 'This session has already been cancelled.',
    };
  }

  const { refundAmount, refundRule } = calculateCancellationRefund(booking, nowMs);
  const mentor = getMemberById(state, booking.mentorId);
  const nowIso = new Date(nowMs).toISOString();
  const ledgerId = `LED-${state.nextLedgerSeq}`;

  const updatedBooking: Booking = {
    ...booking,
    status: 'Cancelled',
    cancelledAt: nowIso,
    refundAmount,
    refundRule,
  };

  const refundNote =
    refundRule === 'full'
      ? `Full refund (cancelled 2+ hrs before start)`
      : `50% refund rounded down (cancelled <2 hrs before start)`;

  const refundEntry: LedgerEntry = {
    id: ledgerId,
    memberId: learnerId,
    type: 'refund',
    amount: refundAmount,
    bookingId: booking.id,
    offerTitle: booking.offerTitle,
    counterpartyName: mentor ? mentor.name : 'Mentor',
    note: refundNote,
    timestamp: nowIso,
  };

  // Free the slot on the offer so another learner can book it
  const updatedOffers = state.offers.map((o) =>
    o.id !== booking.offerId
      ? o
      : {
          ...o,
          slots: o.slots.map((s) =>
            s.id === booking.slotId ? { ...s, bookedByBookingId: null } : s
          ),
        }
  );

  const nextState: AppState = {
    ...state,
    nextLedgerSeq: state.nextLedgerSeq + 1,
    offers: updatedOffers,
    bookings: state.bookings.map((b) => (b.id === booking.id ? updatedBooking : b)),
    ledger: [...state.ledger, refundEntry],
  };

  return {
    ok: true,
    state: nextState,
    data: { booking: updatedBooking, refundAmount, refundRule },
  };
}

export function completeSession(
  state: AppState,
  mentorId: string,
  bookingId: string,
  nowMs: number = Date.now()
): EngineResult<Booking> {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, code: 'BOOKING_NOT_FOUND', message: 'Booking not found.' };
  }
  if (booking.mentorId !== mentorId) {
    return {
      ok: false,
      code: 'NOT_MENTOR',
      message: 'Only the mentor offering this skill can mark the session as completed.',
    };
  }
  if (booking.status === 'Cancelled') {
    return {
      ok: false,
      code: 'CANNOT_COMPLETE_CANCELLED',
      message: 'Not allowed: a cancelled session cannot be marked as completed.',
    };
  }
  if (booking.status === 'Completed') {
    return {
      ok: false,
      code: 'ALREADY_COMPLETED',
      message: 'This session has already been marked as completed.',
    };
  }

  const startMs = Date.parse(booking.startTime);
  if (nowMs < startMs) {
    return {
      ok: false,
      code: 'BEFORE_START_TIME',
      message: `Not allowed: you can mark this session completed only after its start time (${formatShortDateTime(booking.startTime)}).`,
    };
  }

  const learner = getMemberById(state, booking.learnerId);
  const nowIso = new Date(nowMs).toISOString();
  const ledgerId = `LED-${state.nextLedgerSeq}`;

  const updatedBooking: Booking = {
    ...booking,
    status: 'Completed',
    completedAt: nowIso,
  };

  const earningEntry: LedgerEntry = {
    id: ledgerId,
    memberId: mentorId,
    type: 'earning',
    amount: booking.creditCost,
    bookingId: booking.id,
    offerTitle: booking.offerTitle,
    counterpartyName: learner ? learner.name : 'Learner',
    note: `Session completed for ${learner ? learner.name : 'Learner'}`,
    timestamp: nowIso,
  };

  const nextState: AppState = {
    ...state,
    nextLedgerSeq: state.nextLedgerSeq + 1,
    bookings: state.bookings.map((b) => (b.id === booking.id ? updatedBooking : b)),
    ledger: [...state.ledger, earningEntry],
  };

  return { ok: true, state: nextState, data: updatedBooking };
}

export function rateSession(
  state: AppState,
  learnerId: string,
  bookingId: string,
  stars: number,
  comment: string = '',
  nowMs: number = Date.now()
): EngineResult<{ booking: Booking; newAverage: number }> {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, code: 'BOOKING_NOT_FOUND', message: 'Booking not found.' };
  }
  if (booking.learnerId !== learnerId) {
    return {
      ok: false,
      code: 'NOT_LEARNER',
      message: 'Only the learner who attended this session can leave a rating.',
    };
  }
  if (booking.status !== 'Completed') {
    return {
      ok: false,
      code: 'NOT_COMPLETED',
      message: 'You can only rate a session after the mentor marks it Completed.',
    };
  }
  if (booking.rating !== null) {
    return {
      ok: false,
      code: 'ALREADY_RATED',
      message: 'Rating blocked: you have already rated this completed session once.',
    };
  }
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return {
      ok: false,
      code: 'INVALID_RATING',
      message: 'Please choose a rating between 1 and 5 stars.',
    };
  }

  const nowIso = new Date(nowMs).toISOString();
  const updatedBooking: Booking = {
    ...booking,
    rating: {
      stars,
      comment: comment.trim(),
      createdAt: nowIso,
    },
  };

  let newAverage = stars;
  const updatedOffers = state.offers.map((o) => {
    if (o.id !== booking.offerId) return o;
    const nextRatings = [...o.ratings, stars];
    newAverage =
      Math.round((nextRatings.reduce((sum, r) => sum + r, 0) / nextRatings.length) * 10) / 10;
    return { ...o, ratings: nextRatings };
  });

  const nextState: AppState = {
    ...state,
    offers: updatedOffers,
    bookings: state.bookings.map((b) => (b.id === booking.id ? updatedBooking : b)),
  };

  return { ok: true, state: nextState, data: { booking: updatedBooking, newAverage } };
}

export function createOffer(
  state: AppState,
  mentorId: string,
  input: CreateOfferInput,
  nowMs: number = Date.now()
): EngineResult<SkillOffer> {
  const title = input.title.trim();
  const description = input.description.trim();

  if (title.length < 3) {
    return {
      ok: false,
      code: 'INVALID_TITLE',
      message: 'Please provide a skill title of at least 3 characters.',
    };
  }
  if (!SKILL_CATEGORIES.includes(input.category)) {
    return { ok: false, code: 'INVALID_CATEGORY', message: 'Please choose a valid skill category.' };
  }
  if (!['Beginner', 'Intermediate', 'Advanced'].includes(input.level)) {
    return { ok: false, code: 'INVALID_LEVEL', message: 'Please select Beginner, Intermediate, or Advanced.' };
  }
  if (input.durationMinutes !== 30 && input.durationMinutes !== 60) {
    return { ok: false, code: 'INVALID_DURATION', message: 'Duration must be either 30 or 60 minutes.' };
  }
  if (!Number.isInteger(input.creditCost) || input.creditCost < 1 || input.creditCost > 5) {
    return {
      ok: false,
      code: 'INVALID_COST',
      message: 'Credit cost must be a whole number between 1 and 5 credits.',
    };
  }
  if (!input.slotStartTimes || input.slotStartTimes.length === 0) {
    return {
      ok: false,
      code: 'NO_TIME_SLOTS',
      message: 'Please add at least one future time slot before publishing your offer.',
    };
  }

  const parsedTimes: number[] = [];
  for (const iso of input.slotStartTimes) {
    const ms = Date.parse(iso);
    if (Number.isNaN(ms)) {
      return {
        ok: false,
        code: 'INVALID_SLOT_DATE',
        message: 'One or more time slots have an invalid date or time.',
      };
    }
    if (ms <= nowMs) {
      return {
        ok: false,
        code: 'SLOT_IN_PAST',
        message: 'All time slots must be scheduled in the future.',
      };
    }
    parsedTimes.push(ms);
  }

  // Check for overlapping slots within the offer itself
  const sortedTimes = [...parsedTimes].sort((a, b) => a - b);
  const durationMs = input.durationMinutes * 60_000;
  for (let i = 1; i < sortedTimes.length; i++) {
    if (sortedTimes[i] < sortedTimes[i - 1] + durationMs) {
      return {
        ok: false,
        code: 'OVERLAPPING_OFFER_SLOTS',
        message: 'Two time slots in this offer overlap. Please space slots at least one session apart.',
      };
    }
  }

  const offerId = `off-${state.nextOfferSeq}`;
  const slots: TimeSlot[] = sortedTimes.map((ms, idx) => ({
    id: `slot-${state.nextOfferSeq}-${idx + 1}`,
    startTime: new Date(ms).toISOString(),
    durationMinutes: input.durationMinutes,
    bookedByBookingId: null,
  }));

  const newOffer: SkillOffer = {
    id: offerId,
    mentorId,
    title,
    description:
      description ||
      `Peer-led ${input.level.toLowerCase()} ${input.category.toLowerCase()} workshop (${input.durationMinutes} min).`,
    category: input.category,
    level: input.level,
    durationMinutes: input.durationMinutes,
    creditCost: input.creditCost,
    ratings: [],
    slots,
    createdAt: new Date(nowMs).toISOString(),
  };

  const nextState: AppState = {
    ...state,
    nextOfferSeq: state.nextOfferSeq + 1,
    offers: [newOffer, ...state.offers],
  };

  return { ok: true, state: nextState, data: newOffer };
}

// ---------- Marketplace Search, Filter, Sort & Optional Features ----------

export function filterAndSortOffers(
  state: AppState,
  filter: MarketplaceFilter,
  nowMs: number = Date.now()
): SkillOffer[] {
  const q = filter.search.trim().toLowerCase();

  const filtered = state.offers.filter((offer) => {
    if (filter.category !== 'All' && offer.category !== filter.category) return false;
    if (filter.level !== 'All' && offer.level !== filter.level) return false;
    if (q) {
      const mentor = getMemberById(state, offer.mentorId);
      const mentorName = mentor ? mentor.name.toLowerCase() : '';
      const matchesTitle = offer.title.toLowerCase().includes(q);
      const matchesMentor = mentorName.includes(q);
      const matchesCategory = offer.category.toLowerCase().includes(q);
      if (!matchesTitle && !matchesMentor && !matchesCategory) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (filter.sortBy === 'cost_asc') {
      return a.creditCost - b.creditCost || (getOfferAverageRating(b) ?? 0) - (getOfferAverageRating(a) ?? 0);
    }
    if (filter.sortBy === 'cost_desc') {
      return b.creditCost - a.creditCost || (getOfferAverageRating(b) ?? 0) - (getOfferAverageRating(a) ?? 0);
    }
    if (filter.sortBy === 'rating_desc') {
      return (getOfferAverageRating(b) ?? -1) - (getOfferAverageRating(a) ?? -1) || a.creditCost - b.creditCost;
    }
    if (filter.sortBy === 'slots_desc') {
      return getOpenSlots(b, nowMs).length - getOpenSlots(a, nowMs).length;
    }
    // featured: open offers first, then highest rating
    const aOpen = getOpenSlots(a, nowMs).length > 0 ? 1 : 0;
    const bOpen = getOpenSlots(b, nowMs).length > 0 ? 1 : 0;
    if (bOpen !== aOpen) return bOpen - aOpen;
    return (getOfferAverageRating(b) ?? 0) - (getOfferAverageRating(a) ?? 0);
  });
}

export function getRecommendedOffers(
  state: AppState,
  memberId: string,
  nowMs: number = Date.now()
): Array<{ offer: SkillOffer; reason: string }> {
  const memberBookings = state.bookings.filter((b) => b.learnerId === memberId);
  const bookedOfferIds = new Set(memberBookings.map((b) => b.offerId));
  const categoryCounts = new Map<string, number>();

  for (const b of memberBookings) {
    categoryCounts.set(b.category, (categoryCounts.get(b.category) ?? 0) + 1);
  }

  const candidateOffers = state.offers.filter(
    (o) => o.mentorId !== memberId && getOpenSlots(o, nowMs).length > 0
  );

  if (categoryCounts.size > 0) {
    const matched = candidateOffers
      .filter((o) => categoryCounts.has(o.category) && !bookedOfferIds.has(o.id))
      .sort((a, b) => {
        const countDiff = (categoryCounts.get(b.category) ?? 0) - (categoryCounts.get(a.category) ?? 0);
        if (countDiff !== 0) return countDiff;
        return (getOfferAverageRating(b) ?? 0) - (getOfferAverageRating(a) ?? 0);
      });

    if (matched.length > 0) {
      return matched.slice(0, 3).map((offer) => ({
        offer,
        reason: `Because you booked ${offer.category}`,
      }));
    }
  }

  // Fallback when member hasn't booked yet or already booked everything in their categories
  return candidateOffers
    .filter((o) => !bookedOfferIds.has(o.id))
    .sort((a, b) => (getOfferAverageRating(b) ?? 0) - (getOfferAverageRating(a) ?? 0))
    .slice(0, 3)
    .map((offer) => ({
      offer,
      reason: 'Top-rated open session',
    }));
}

export function getMentorLeaderboard(state: AppState): MentorLeaderboardRow[] {
  return state.members
    .map((member) => {
      const completedTaught = state.bookings.filter(
        (b) => b.mentorId === member.id && b.status === 'Completed'
      );
      const creditsEarned = state.ledger
        .filter((e) => e.memberId === member.id && e.type === 'earning')
        .reduce((sum, e) => sum + e.amount, 0);
      const memberOffers = state.offers.filter((o) => o.mentorId === member.id);
      const allRatings = memberOffers.flatMap((o) => o.ratings);
      const averageRating =
        allRatings.length > 0
          ? Math.round((allRatings.reduce((s, r) => s + r, 0) / allRatings.length) * 10) / 10
          : null;

      return {
        member,
        completedSessions: completedTaught.length,
        creditsEarned,
        averageRating,
        totalRatings: allRatings.length,
        activeOffers: memberOffers.length,
      };
    })
    .sort((a, b) => {
      if (b.completedSessions !== a.completedSessions) {
        return b.completedSessions - a.completedSessions;
      }
      if ((b.averageRating ?? 0) !== (a.averageRating ?? 0)) {
        return (b.averageRating ?? 0) - (a.averageRating ?? 0);
      }
      return b.creditsEarned - a.creditsEarned;
    });
}

function escapeCsvCell(value: string | number): string {
  const s = String(value);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportLedgerToCsv(state: AppState, memberId: string): string {
  const member = getMemberById(state, memberId);
  const start = member ? member.startingCredits : STARTING_CREDITS;
  const entries = getMemberLedger(state, memberId);

  const rows: string[] = [
    ['Date', 'Type', 'Booking ID', 'Session', 'Counterparty', 'Credits', 'Running Balance', 'Note']
      .map(escapeCsvCell)
      .join(','),
    ['Initial Grant', 'starting_credits', '-', 'New Member Allocation', 'SkillSwap', `+${start}`, start, 'Starting balance']
      .map(escapeCsvCell)
      .join(','),
  ];

  let running = start;
  for (const entry of entries) {
    running += entry.amount;
    const signed = entry.amount > 0 ? `+${entry.amount}` : String(entry.amount);
    rows.push(
      [
        new Date(entry.timestamp).toISOString(),
        entry.type,
        entry.bookingId,
        entry.offerTitle,
        entry.counterpartyName,
        signed,
        running,
        entry.note,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  return rows.join('\n');
}
