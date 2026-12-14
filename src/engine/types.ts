export type SkillCategory =
  | 'Programming'
  | 'Design'
  | 'Music'
  | 'Languages'
  | 'Math & Science'
  | 'Career & Writing';

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type SessionDuration = 30 | 60;

export type BookingStatus = 'Booked' | 'Completed' | 'Cancelled';

export type LedgerEntryType = 'booking' | 'refund' | 'earning';

export type RefundRule = 'full' | 'half_rounded_down';

export interface Member {
  id: string;
  name: string;
  role: string;
  bio: string;
  avatarUrl: string;
  startingCredits: number;
}

export interface TimeSlot {
  id: string;
  startTime: string; // ISO-8601 UTC timestamp
  durationMinutes: SessionDuration;
  bookedByBookingId: string | null;
}

export interface SkillOffer {
  id: string;
  mentorId: string;
  title: string;
  description: string;
  category: SkillCategory;
  level: SkillLevel;
  durationMinutes: SessionDuration;
  creditCost: number; // integer 1..5
  ratings: number[]; // all submitted 1..5 ratings
  slots: TimeSlot[];
  createdAt: string;
}

export interface SessionRating {
  stars: number; // 1..5
  comment: string;
  createdAt: string;
}

export interface Booking {
  id: string; // e.g., BK-1001
  offerId: string;
  offerTitle: string;
  category: SkillCategory;
  level: SkillLevel;
  slotId: string;
  learnerId: string;
  mentorId: string;
  startTime: string;
  durationMinutes: SessionDuration;
  creditCost: number;
  status: BookingStatus;
  createdAt: string;
  cancelledAt?: string;
  refundAmount?: number;
  refundRule?: RefundRule;
  completedAt?: string;
  rating: SessionRating | null;
}

export interface LedgerEntry {
  id: string;
  memberId: string;
  type: LedgerEntryType;
  amount: number; // negative for booking, non-negative for refund/earning
  bookingId: string;
  offerTitle: string;
  counterpartyName: string;
  note: string;
  timestamp: string;
}

export interface MemberAiProgress {
  tutorQuestionsCount: number;
  quizPassedIds: string[];
}

export interface AppState {
  version: number;
  activeMemberId: string;
  rollNumber: string;
  theme: 'dark' | 'light';
  nextBookingSeq: number;
  nextOfferSeq: number;
  nextLedgerSeq: number;
  members: Member[];
  offers: SkillOffer[];
  bookings: Booking[];
  ledger: LedgerEntry[];
  aiProgressByMember?: Record<string, MemberAiProgress>;
}

export type BookingBlockCode =
  | 'OFFER_NOT_FOUND'
  | 'SLOT_NOT_FOUND'
  | 'OWN_OFFER'
  | 'SLOT_TAKEN'
  | 'SLOT_IN_PAST'
  | 'BOOKING_LIMIT_REACHED'
  | 'TIME_OVERLAP'
  | 'INSUFFICIENT_CREDITS';

export type EngineResult<T> =
  | { ok: true; state: AppState; data: T }
  | { ok: false; code: string; message: string };

export interface MarketplaceFilter {
  search: string;
  category: SkillCategory | 'All';
  level: SkillLevel | 'All';
  sortBy: 'featured' | 'cost_asc' | 'cost_desc' | 'rating_desc' | 'slots_desc';
}

export interface CreateOfferInput {
  title: string;
  description: string;
  category: SkillCategory;
  level: SkillLevel;
  durationMinutes: SessionDuration;
  creditCost: number;
  slotStartTimes: string[]; // ISO strings
}

export interface MentorLeaderboardRow {
  member: Member;
  completedSessions: number;
  creditsEarned: number;
  averageRating: number | null;
  totalRatings: number;
  activeOffers: number;
}
