import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { DEFAULT_ROLL_NUMBER, STARTING_CREDITS } from '../engine/seed';
import {
  bookSession,
  cancelSession,
  completeSession,
  createOffer,
  rateSession,
} from '../engine/skillswap';
import { computeMemberProgress } from '../engine/badges';
import type {
  AppState,
  Booking,
  CreateOfferInput,
  LedgerEntry,
  Member,
  MemberAiProgress,
  SkillOffer,
} from '../engine/types';
import { db, handleFirestoreError, OperationType } from './client';

export interface CloudUserSeedOptions {
  displayName?: string;
  rollNumber?: string;
  avatarUrl?: string;
  theme?: 'dark' | 'light';
}

export interface LiveWorkspaceSnapshot {
  state: AppState;
  isLoading: boolean;
}

function toIsoString(val: unknown): string {
  if (typeof val === 'string') return val;
  if (val && typeof (val as Timestamp).toDate === 'function') {
    return (val as Timestamp).toDate().toISOString();
  }
  return new Date().toISOString();
}

export async function ensureUserDocuments(
  user: User,
  options: CloudUserSeedOptions = {}
): Promise<void> {
  const uid = user.uid;
  const userRef = doc(db, 'users', uid);
  const publicRef = doc(db, 'publicProfiles', uid);
  const safeName = (options.displayName || user.displayName || 'SkillSwap Member').trim().slice(0, 80);
  const safeRoll = (options.rollNumber || DEFAULT_ROLL_NUMBER).trim().slice(0, 32);
  const safeAvatar = (
    options.avatarUrl ||
    user.photoURL ||
    '/src/assets/images/avatar_aarav_mentor_1797238348991.jpg'
  ).slice(0, 32000);
  const safeEmail = (user.email || `${uid}@skillswap.local`).slice(0, 160);
  const safeTheme = options.theme === 'light' ? 'light' : 'dark';

  try {
    const [privSnap, pubSnap] = await Promise.all([getDoc(userRef), getDoc(publicRef)]);
    const batch = writeBatch(db);
    let dirty = false;

    if (!privSnap.exists()) {
      batch.set(userRef, {
        uid,
        email: safeEmail,
        name: safeName,
        rollNumber: safeRoll,
        theme: safeTheme,
        avatarUrl: safeAvatar,
        startingCredits: STARTING_CREDITS,
        xp: 0,
        streak: 1,
        badges: [],
        quizPassedIds: [],
        tutorQuestionsCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      dirty = true;
    }

    if (!pubSnap.exists()) {
      batch.set(publicRef, {
        uid,
        name: safeName,
        role: 'Peer Mentor & Learner',
        bio: 'Exchanging real skills with verified time credits on SkillSwap.',
        avatarUrl: safeAvatar,
        completedSessions: 0,
        creditsEarned: 0,
        xp: 0,
        streak: 1,
        badges: [],
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      dirty = true;
    }

    if (dirty) {
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }
}

export function subscribeToCloudWorkspace(
  user: User,
  onState: (state: AppState) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const uid = user.uid;

  let privateProfile: {
    name: string;
    rollNumber: string;
    theme: 'dark' | 'light';
    avatarUrl: string;
    startingCredits: number;
    quizPassedIds: string[];
    tutorQuestionsCount: number;
  } | null = null;
  let publicMembers: Member[] = [];
  let offers: SkillOffer[] = [];
  let learnerBookings: Booking[] = [];
  let mentorBookings: Booking[] = [];
  let ledger: LedgerEntry[] = [];

  const emit = () => {
    const memberMap = new Map<string, Member>();
    for (const m of publicMembers) {
      memberMap.set(m.id, m);
    }
    if (!memberMap.has(uid)) {
      memberMap.set(uid, {
        id: uid,
        name: privateProfile?.name || user.displayName || 'SkillSwap Member',
        role: 'Peer Mentor & Learner',
        bio: 'Verified real-time SkillSwap member.',
        avatarUrl:
          privateProfile?.avatarUrl ||
          user.photoURL ||
          '/src/assets/images/avatar_aarav_mentor_1797238348991.jpg',
        startingCredits: STARTING_CREDITS,
      });
    }

    // Merge learner and mentor bookings uniquely by ID
    const bookingMap = new Map<string, Booking>();
    for (const b of learnerBookings) bookingMap.set(b.id, b);
    for (const b of mentorBookings) bookingMap.set(b.id, b);

    const aiProgressByMember: Record<string, MemberAiProgress> = {
      [uid]: {
        tutorQuestionsCount: privateProfile?.tutorQuestionsCount ?? 0,
        quizPassedIds: privateProfile?.quizPassedIds ?? [],
      },
    };

    const mergedState: AppState = {
      version: 1,
      activeMemberId: uid,
      rollNumber: privateProfile?.rollNumber || DEFAULT_ROLL_NUMBER,
      theme: privateProfile?.theme || 'dark',
      nextBookingSeq: Date.now() % 100000,
      nextOfferSeq: Date.now() % 100000,
      nextLedgerSeq: Date.now() % 100000,
      members: Array.from(memberMap.values()),
      offers,
      bookings: Array.from(bookingMap.values()),
      ledger,
      aiProgressByMember,
    };

    onState(mergedState);
  };

  const unsubs: Unsubscribe[] = [];

  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          privateProfile = {
            name: String(d.name || user.displayName || 'SkillSwap Member'),
            rollNumber: String(d.rollNumber || DEFAULT_ROLL_NUMBER),
            theme: d.theme === 'light' ? 'light' : 'dark',
            avatarUrl: String(d.avatarUrl || user.photoURL || ''),
            startingCredits: Number(d.startingCredits || STARTING_CREDITS),
            quizPassedIds: Array.isArray(d.quizPassedIds) ? d.quizPassedIds : [],
            tutorQuestionsCount: Number(d.tutorQuestionsCount || 0),
          };
          emit();
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.GET, `users/${uid}`);
        } catch (wrapped) {
          onError(wrapped as Error);
        }
      }
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'publicProfiles'), where('isPublic', '==', true), limit(50)),
      (snap) => {
        publicMembers = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.uid || d.id),
            name: String(data.name || 'Peer Member'),
            role: String(data.role || 'Peer Mentor'),
            bio: String(data.bio || ''),
            avatarUrl: String(data.avatarUrl || ''),
            startingCredits: STARTING_CREDITS,
          };
        });
        emit();
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'publicProfiles');
        } catch (wrapped) {
          onError(wrapped as Error);
        }
      }
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'offers'), where('isActive', '==', true), limit(50)),
      (snap) => {
        offers = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id || d.id),
            mentorId: String(data.mentorId),
            title: String(data.title),
            description: String(data.description || ''),
            category: data.category,
            level: data.level,
            durationMinutes: data.durationMinutes === 30 ? 30 : 60,
            creditCost: Number(data.creditCost),
            ratings: Array.isArray(data.ratings) ? data.ratings : [],
            slots: Array.isArray(data.slots) ? data.slots : [],
            createdAt: toIsoString(data.createdAt),
          } as SkillOffer;
        });
        emit();
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'offers');
        } catch (wrapped) {
          onError(wrapped as Error);
        }
      }
    )
  );

  const mapBookingDoc = (d: { id: string; data: () => Record<string, unknown> }): Booking => {
    const data = d.data();
    return {
      id: String(data.id || d.id),
      offerId: String(data.offerId),
      offerTitle: String(data.offerTitle),
      category: data.category as Booking['category'],
      level: data.level as Booking['level'],
      slotId: String(data.slotId),
      learnerId: String(data.learnerId),
      mentorId: String(data.mentorId),
      startTime: String(data.startTime),
      durationMinutes: data.durationMinutes === 30 ? 30 : 60,
      creditCost: Number(data.creditCost),
      status: data.status as Booking['status'],
      createdAt: toIsoString(data.createdAt),
      cancelledAt: typeof data.cancelledAt === 'string' ? data.cancelledAt : undefined,
      refundAmount: typeof data.refundAmount === 'number' ? data.refundAmount : undefined,
      refundRule: data.refundRule as Booking['refundRule'] | undefined,
      completedAt: typeof data.completedAt === 'string' ? data.completedAt : undefined,
      rating: (data.rating as Booking['rating']) ?? null,
    };
  };

  unsubs.push(
    onSnapshot(
      query(collection(db, 'bookings'), where('learnerId', '==', uid), limit(50)),
      (snap) => {
        learnerBookings = snap.docs.map(mapBookingDoc);
        emit();
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'bookings(learner)');
        } catch (wrapped) {
          onError(wrapped as Error);
        }
      }
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'bookings'), where('mentorId', '==', uid), limit(50)),
      (snap) => {
        mentorBookings = snap.docs.map(mapBookingDoc);
        emit();
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'bookings(mentor)');
        } catch (wrapped) {
          onError(wrapped as Error);
        }
      }
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'ledger'), where('memberId', '==', uid), limit(100)),
      (snap) => {
        ledger = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id || d.id),
            memberId: String(data.memberId),
            type: data.type,
            amount: Number(data.amount),
            bookingId: String(data.bookingId),
            offerTitle: String(data.offerTitle),
            counterpartyName: String(data.counterpartyName),
            note: String(data.note || ''),
            timestamp: toIsoString(data.timestamp),
          } as LedgerEntry;
        });
        emit();
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'ledger');
        } catch (wrapped) {
          onError(wrapped as Error);
        }
      }
    )
  );

  return () => {
    for (const u of unsubs) u();
  };
}

export async function cloudCreateOffer(
  state: AppState,
  uid: string,
  input: CreateOfferInput,
  nowMs: number
): Promise<{ ok: true; offer: SkillOffer } | { ok: false; message: string }> {
  const res = createOffer(state, uid, input, nowMs);
  if (!res.ok) return { ok: false, message: res.message };

  const offerId = `off-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const mentor = state.members.find((m) => m.id === uid);
  const newOffer: SkillOffer = { ...res.data, id: offerId };

  try {
    await setDoc(doc(db, 'offers', offerId), {
      id: offerId,
      mentorId: uid,
      mentorName: (mentor?.name || 'SkillSwap Mentor').slice(0, 80),
      mentorAvatar: (mentor?.avatarUrl || '').slice(0, 32000),
      title: newOffer.title,
      description: newOffer.description,
      category: newOffer.category,
      level: newOffer.level,
      durationMinutes: newOffer.durationMinutes,
      creditCost: newOffer.creditCost,
      ratings: [],
      slots: newOffer.slots,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { ok: true, offer: newOffer };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `offers/${offerId}`);
  }
}

export async function cloudBookSession(
  state: AppState,
  uid: string,
  offerId: string,
  slotId: string,
  nowMs: number
): Promise<{ ok: true; booking: Booking } | { ok: false; message: string }> {
  const res = bookSession(state, uid, offerId, slotId, nowMs);
  if (!res.ok) return { ok: false, message: res.message };

  const bookingId = `BK-${Math.floor(1000 + Math.random() * 9000)}-${Date.now().toString(36).slice(-3).toUpperCase()}`;
  const ledgerId = `LED-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;

  const offer = state.offers.find((o) => o.id === offerId)!;
  const learner = state.members.find((m) => m.id === uid);
  const mentor = state.members.find((m) => m.id === offer.mentorId);

  const updatedSlots = offer.slots.map((s) =>
    s.id === slotId ? { ...s, bookedByBookingId: bookingId } : s
  );

  const booking: Booking = { ...res.data, id: bookingId };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'bookings', bookingId), {
      id: bookingId,
      offerId: booking.offerId,
      offerTitle: booking.offerTitle,
      category: booking.category,
      level: booking.level,
      slotId: booking.slotId,
      learnerId: uid,
      learnerName: (learner?.name || 'Learner').slice(0, 80),
      mentorId: booking.mentorId,
      mentorName: (mentor?.name || 'Mentor').slice(0, 80),
      startTime: booking.startTime,
      durationMinutes: booking.durationMinutes,
      creditCost: booking.creditCost,
      status: 'Booked',
      rating: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'offers', offerId), {
      slots: updatedSlots,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'ledger', ledgerId), {
      id: ledgerId,
      memberId: uid,
      type: 'booking',
      amount: -booking.creditCost,
      bookingId,
      offerTitle: booking.offerTitle,
      counterpartyName: (mentor?.name || 'Mentor').slice(0, 80),
      note: `Session booked with ${mentor?.name || 'Mentor'}`,
      timestamp: serverTimestamp(),
    });
    await batch.commit();
    return { ok: true, booking };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `bookings/${bookingId}`);
  }
}

export async function cloudCancelSession(
  state: AppState,
  uid: string,
  bookingId: string,
  nowMs: number
): Promise<
  | { ok: true; refundAmount: number; refundRule: 'full' | 'half_rounded_down' }
  | { ok: false; message: string }
> {
  const res = cancelSession(state, uid, bookingId, nowMs);
  if (!res.ok) return { ok: false, message: res.message };

  const booking = state.bookings.find((b) => b.id === bookingId)!;
  const offer = state.offers.find((o) => o.id === booking.offerId);
  const mentor = state.members.find((m) => m.id === booking.mentorId);
  const ledgerId = `LED-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'bookings', bookingId), {
      status: 'Cancelled',
      cancelledAt: new Date(nowMs).toISOString(),
      refundAmount: res.data.refundAmount,
      refundRule: res.data.refundRule,
      updatedAt: serverTimestamp(),
    });
    if (offer) {
      batch.update(doc(db, 'offers', offer.id), {
        slots: offer.slots.map((s) =>
          s.id === booking.slotId ? { ...s, bookedByBookingId: null } : s
        ),
        updatedAt: serverTimestamp(),
      });
    }
    batch.set(doc(db, 'ledger', ledgerId), {
      id: ledgerId,
      memberId: uid,
      type: 'refund',
      amount: res.data.refundAmount,
      bookingId,
      offerTitle: booking.offerTitle,
      counterpartyName: (mentor?.name || 'Mentor').slice(0, 80),
      note:
        res.data.refundRule === 'full'
          ? 'Full refund (cancelled 2+ hours before start)'
          : '50% refund rounded down (cancelled <2 hours before start)',
      timestamp: serverTimestamp(),
    });
    await batch.commit();
    return { ok: true, refundAmount: res.data.refundAmount, refundRule: res.data.refundRule };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `bookings/${bookingId}`);
  }
}

export async function cloudCompleteSession(
  state: AppState,
  uid: string,
  bookingId: string,
  nowMs: number
): Promise<{ ok: true; creditCost: number } | { ok: false; message: string }> {
  const res = completeSession(state, uid, bookingId, nowMs);
  if (!res.ok) return { ok: false, message: res.message };

  const booking = state.bookings.find((b) => b.id === bookingId)!;
  const learner = state.members.find((m) => m.id === booking.learnerId);
  const ledgerId = `LED-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
  const nextProgress = computeMemberProgress(res.state, uid);
  const completedSessions = res.state.bookings.filter(
    (b) => b.mentorId === uid && b.status === 'Completed'
  ).length;
  const creditsEarned = res.state.ledger
    .filter((l) => l.memberId === uid && l.type === 'earning')
    .reduce((acc, l) => acc + l.amount, 0);

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'bookings', bookingId), {
      status: 'Completed',
      completedAt: new Date(nowMs).toISOString(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'ledger', ledgerId), {
      id: ledgerId,
      memberId: uid,
      type: 'earning',
      amount: booking.creditCost,
      bookingId,
      offerTitle: booking.offerTitle,
      counterpartyName: (learner?.name || 'Learner').slice(0, 80),
      note: `Session completed for ${learner?.name || 'Learner'}`,
      timestamp: serverTimestamp(),
    });
    batch.update(doc(db, 'publicProfiles', uid), {
      completedSessions,
      creditsEarned,
      xp: nextProgress.xp,
      streak: 1,
      badges: nextProgress.badges.filter((b) => b.unlocked).map((b) => b.id),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return { ok: true, creditCost: booking.creditCost };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `bookings/${bookingId}`);
  }
}

export async function cloudRateSession(
  state: AppState,
  uid: string,
  bookingId: string,
  stars: number,
  comment: string,
  nowMs: number
): Promise<{ ok: true; newAverage: number } | { ok: false; message: string }> {
  const res = rateSession(state, uid, bookingId, stars, comment, nowMs);
  if (!res.ok) return { ok: false, message: res.message };

  const booking = state.bookings.find((b) => b.id === bookingId)!;
  const offer = state.offers.find((o) => o.id === booking.offerId)!;
  const cleanComment = comment.trim().slice(0, 240);

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'bookings', bookingId), {
      rating: {
        stars,
        comment: cleanComment,
        createdAt: new Date(nowMs).toISOString(),
      },
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'offers', offer.id), {
      ratings: [...offer.ratings, stars],
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return { ok: true, newAverage: res.data.newAverage };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `bookings/${bookingId}`);
  }
}

export async function cloudUpdatePreferences(
  uid: string,
  patch: {
    rollNumber?: string;
    theme?: 'dark' | 'light';
    tutorQuestionsCount?: number;
    quizPassedIds?: string[];
    xp?: number;
    streak?: number;
    badges?: string[];
  }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}
