import type { AppState, Member, SkillCategory, SkillOffer, Booking, LedgerEntry } from './types';

export const STARTING_CREDITS = 10;
export const MAX_ACTIVE_BOOKINGS = 3;
export const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
export const STATE_VERSION = 1;

export const SKILL_CATEGORIES: SkillCategory[] = [
  'Programming',
  'Design',
  'Music',
  'Languages',
  'Math & Science',
  'Career & Writing',
];

export const CREST_IMAGE = '/src/assets/images/skillswap_crest_emblem_1797238349237.jpg';

export const DEMO_MEMBERS: Member[] = [
  {
    id: 'm-aarav',
    name: 'Aarav Mehta',
    role: 'CS Senior · Algorithms & Full-Stack',
    bio: 'Builds clean Python & TypeScript architectures and coaches peers for coding interviews.',
    avatarUrl: '/src/assets/images/avatar_aarav_mentor_1797238348991.jpg',
    startingCredits: STARTING_CREDITS,
  },
  {
    id: 'm-diya',
    name: 'Diya Nair',
    role: 'Product Design · Figma & Motion',
    bio: 'Designs accessible design systems, prototypes, and visual narratives for student startups.',
    avatarUrl: '/src/assets/images/avatar_diya_designer_1797238350965.jpg',
    startingCredits: STARTING_CREDITS,
  },
  {
    id: 'm-kabir',
    name: 'Kabir Verma',
    role: 'Music & Audio · Guitar & Ableton',
    bio: 'Performs acoustic fingerstyle and teaches beat production, harmony, and mixing.',
    avatarUrl: '/src/assets/images/avatar_kabir_musician_1797238350821.jpg',
    startingCredits: STARTING_CREDITS,
  },
  {
    id: 'm-sana',
    name: 'Sana Qureshi',
    role: 'Languages & Comms · Japanese & Spanish',
    bio: 'Polyglot peer coach helping learners master real-world conversation and pitch decks.',
    avatarUrl: '/src/assets/images/avatar_sana_polyglot_1797238352339.jpg',
    startingCredits: STARTING_CREDITS,
  },
  {
    id: 'm-rohan',
    name: 'Rohan Das',
    role: 'Applied Math · Linear Algebra & ML',
    bio: 'Breaks down eigenvalues, probability, and calculus proofs into visual intuition.',
    avatarUrl: '/src/assets/images/avatar_rohan_mathematician_1797238353376.jpg',
    startingCredits: STARTING_CREDITS,
  },
];

function offsetIso(baseMs: number, offsetMinutes: number): string {
  // Round to nearest minute cleanly so slot displays look tidy
  const roundedBase = Math.floor(baseMs / 60_000) * 60_000;
  return new Date(roundedBase + offsetMinutes * 60_000).toISOString();
}

export const DEFAULT_ROLL_NUMBER = '2601010037';

export function createSeedState(nowMs: number = Date.now(), rollNumber = DEFAULT_ROLL_NUMBER): AppState {
  // Shared exact timestamps over the next 7 days so overlap testing is straightforward
  const past45m = offsetIso(nowMs, -45);
  const past3h = offsetIso(nowMs, -180);
  const past1d = offsetIso(nowMs, -24 * 60);

  const in55m = offsetIso(nowMs, 55); // < 2 hours: tests 50% rounded down refund
  const in75m = offsetIso(nowMs, 75); // < 2 hours
  const in5h = offsetIso(nowMs, 5 * 60); // >= 2 hours: tests 100% full refund
  const in6h = offsetIso(nowMs, 6 * 60); // >= 2 hours
  const in24h = offsetIso(nowMs, 24 * 60); // Day +1 (shared across offers for overlap tests)
  const in26h = offsetIso(nowMs, 26 * 60);
  const in48h = offsetIso(nowMs, 48 * 60); // Day +2
  const in50h = offsetIso(nowMs, 50 * 60);
  const in72h = offsetIso(nowMs, 72 * 60); // Day +3
  const in96h = offsetIso(nowMs, 96 * 60); // Day +4
  const in120h = offsetIso(nowMs, 120 * 60); // Day +5
  const in144h = offsetIso(nowMs, 144 * 60); // Day +6

  const offers: SkillOffer[] = [
    {
      id: 'off-1',
      mentorId: 'm-aarav',
      title: 'Python & Data Structures Clinic',
      description: 'Master recursion, trees, graphs, and sliding-window patterns with live walkthroughs.',
      category: 'Programming',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 3,
      ratings: [5, 5, 4, 5],
      createdAt: past1d,
      slots: [
        { id: 'slot-1a', startTime: past45m, durationMinutes: 60, bookedByBookingId: 'BK-1001' },
        { id: 'slot-1b', startTime: in24h, durationMinutes: 60, bookedByBookingId: null },
        { id: 'slot-1c', startTime: in48h, durationMinutes: 60, bookedByBookingId: null },
        { id: 'slot-1d', startTime: in96h, durationMinutes: 60, bookedByBookingId: null },
      ],
    },
    {
      id: 'off-2',
      mentorId: 'm-diya',
      title: 'Figma Design Systems & Auto-Layout',
      description: 'Build scalable component libraries, design tokens, and responsive prototypes from scratch.',
      category: 'Design',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 3,
      ratings: [5, 5, 5],
      createdAt: past1d,
      slots: [
        { id: 'slot-2a', startTime: in55m, durationMinutes: 60, bookedByBookingId: null },
        { id: 'slot-2b', startTime: in5h, durationMinutes: 60, bookedByBookingId: null },
        { id: 'slot-2c', startTime: in24h, durationMinutes: 60, bookedByBookingId: null },
        { id: 'slot-2d', startTime: in72h, durationMinutes: 60, bookedByBookingId: null },
      ],
    },
    {
      id: 'off-3',
      mentorId: 'm-kabir',
      title: 'Acoustic Guitar Fingerstyle Foundations',
      description: 'Learn thumb independence, clean chord voicings, and rhythmic arpeggios step by step.',
      category: 'Music',
      level: 'Beginner',
      durationMinutes: 60,
      creditCost: 3,
      ratings: [5, 4, 5],
      createdAt: past1d,
      slots: [
        { id: 'slot-3a', startTime: in6h, durationMinutes: 60, bookedByBookingId: 'BK-1002' },
        { id: 'slot-3b', startTime: in24h, durationMinutes: 60, bookedByBookingId: null },
        { id: 'slot-3c', startTime: in50h, durationMinutes: 60, bookedByBookingId: null },
      ],
    },
    {
      id: 'off-4',
      mentorId: 'm-sana',
      title: 'Conversational Japanese Basics',
      description: 'Everyday greetings, hiragana pronunciation drills, and practical travel dialogues.',
      category: 'Languages',
      level: 'Beginner',
      durationMinutes: 60,
      creditCost: 3,
      ratings: [5, 5, 4, 5, 5],
      createdAt: past1d,
      // All slots booked -> shows "Fully Booked" on landing! Cancelling BK-1006 reopens slot-4a!
      slots: [
        { id: 'slot-4a', startTime: in55m, durationMinutes: 60, bookedByBookingId: 'BK-1006' },
      ],
    },
    {
      id: 'off-5',
      mentorId: 'm-rohan',
      title: 'Linear Algebra Visual Intuition',
      description: 'Understand matrices, eigenvectors, SVD, and orthogonality visually without dry memorization.',
      category: 'Math & Science',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 3,
      ratings: [5, 4, 5, 4],
      createdAt: past1d,
      slots: [
        { id: 'slot-5a', startTime: past3h, durationMinutes: 60, bookedByBookingId: null }, // Past unbooked slot for testing past-slot block
        { id: 'slot-5b', startTime: in75m, durationMinutes: 60, bookedByBookingId: null },
        { id: 'slot-5c', startTime: in24h, durationMinutes: 60, bookedByBookingId: null },
        { id: 'slot-5d', startTime: in96h, durationMinutes: 60, bookedByBookingId: null },
      ],
    },
    {
      id: 'off-6',
      mentorId: 'm-aarav',
      title: 'React & TypeScript Architecture Lab',
      description: 'State modeling, custom hooks, strict TypeScript patterns, and clean component boundaries.',
      category: 'Programming',
      level: 'Advanced',
      durationMinutes: 60,
      creditCost: 2,
      ratings: [5, 4, 5],
      createdAt: past1d,
      slots: [
        { id: 'slot-6a', startTime: in5h, durationMinutes: 60, bookedByBookingId: 'BK-1005' },
        { id: 'slot-6b', startTime: in26h, durationMinutes: 60, bookedByBookingId: null },
        { id: 'slot-6c', startTime: in72h, durationMinutes: 60, bookedByBookingId: null },
      ],
    },
    {
      id: 'off-7',
      mentorId: 'm-diya',
      title: 'UI Portfolio & Case Study Deep Dive',
      description: 'Intensive 1-on-1 critique of your UX case studies, storytelling arc, and typography hierarchy.',
      category: 'Design',
      level: 'Advanced',
      durationMinutes: 60,
      creditCost: 5, // 5-credit offer for testing insufficient credits with 4 credits!
      ratings: [5, 5, 5, 4],
      createdAt: past1d,
      slots: [
        { id: 'slot-7a', startTime: in26h, durationMinutes: 60, bookedByBookingId: null },
        { id: 'slot-7b', startTime: in50h, durationMinutes: 60, bookedByBookingId: null },
        { id: 'slot-7c', startTime: in120h, durationMinutes: 60, bookedByBookingId: null },
      ],
    },
    {
      id: 'off-8',
      mentorId: 'm-kabir',
      title: 'Music Theory & Chord Progressions',
      description: 'Quick 30-minute breakdown of scales, modes, secondary dominants, and ear training.',
      category: 'Music',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 2,
      ratings: [5, 4],
      createdAt: past1d,
      slots: [
        { id: 'slot-8a', startTime: past1d, durationMinutes: 30, bookedByBookingId: 'BK-1003' },
        { id: 'slot-8b', startTime: in5h, durationMinutes: 30, bookedByBookingId: null },
        { id: 'slot-8c', startTime: in48h, durationMinutes: 30, bookedByBookingId: null },
      ],
    },
    {
      id: 'off-9',
      mentorId: 'm-kabir',
      title: 'Beatmaking & Mixing in Ableton Live',
      description: 'Drum groove programming, sidechain compression, and clean low-end mixing techniques.',
      category: 'Music',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 3,
      ratings: [4, 5, 4],
      createdAt: past1d,
      slots: [
        { id: 'slot-9a', startTime: in24h, durationMinutes: 60, bookedByBookingId: 'BK-1004' },
        { id: 'slot-9b', startTime: in72h, durationMinutes: 60, bookedByBookingId: null },
        { id: 'slot-9c', startTime: in120h, durationMinutes: 60, bookedByBookingId: null },
      ],
    },
    {
      id: 'off-10',
      mentorId: 'm-sana',
      title: 'Technical Resume & Pitch Polish',
      description: 'Sharpen your bullet points, quantify engineering impact, and rehearse your 60-second intro.',
      category: 'Career & Writing',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 1,
      ratings: [5, 5, 4],
      createdAt: past1d,
      slots: [
        { id: 'slot-10a', startTime: in6h, durationMinutes: 30, bookedByBookingId: null },
        { id: 'slot-10b', startTime: in26h, durationMinutes: 30, bookedByBookingId: null },
        { id: 'slot-10c', startTime: in96h, durationMinutes: 30, bookedByBookingId: null },
      ],
    },
    {
      id: 'off-11',
      mentorId: 'm-sana',
      title: 'Spanish Fluency Sprint',
      description: 'Interactive 30-minute spoken practice focusing on natural phrasing and listening speed.',
      category: 'Languages',
      level: 'Intermediate',
      durationMinutes: 30,
      creditCost: 2,
      ratings: [4, 5, 5],
      createdAt: past1d,
      slots: [
        { id: 'slot-11a', startTime: in48h, durationMinutes: 30, bookedByBookingId: null },
        { id: 'slot-11b', startTime: in72h, durationMinutes: 30, bookedByBookingId: null },
        { id: 'slot-11c', startTime: in144h, durationMinutes: 30, bookedByBookingId: null },
      ],
    },
    {
      id: 'off-12',
      mentorId: 'm-rohan',
      title: 'Probability & Statistics for ML',
      description: 'Bayes theorem, distributions, maximum likelihood, and hypothesis testing made intuitive.',
      category: 'Math & Science',
      level: 'Advanced',
      durationMinutes: 60,
      creditCost: 5, // Second 5-credit offer for testing insufficient credit blocks
      ratings: [5, 5, 4, 5],
      createdAt: past1d,
      slots: [
        { id: 'slot-12a', startTime: in24h, durationMinutes: 60, bookedByBookingId: null },
        { id: 'slot-12b', startTime: in50h, durationMinutes: 60, bookedByBookingId: null },
        { id: 'slot-12c', startTime: in144h, durationMinutes: 60, bookedByBookingId: null },
      ],
    },
    {
      id: 'off-13',
      mentorId: 'm-diya',
      title: 'Color Theory & Editorial Typography',
      description: 'Craft high-contrast palettes, type scales, and grid systems that elevate any interface.',
      category: 'Design',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 1,
      ratings: [4, 5],
      createdAt: past1d,
      slots: [
        { id: 'slot-13a', startTime: in5h, durationMinutes: 30, bookedByBookingId: null },
        { id: 'slot-13b', startTime: in48h, durationMinutes: 30, bookedByBookingId: null },
        { id: 'slot-13c', startTime: in120h, durationMinutes: 30, bookedByBookingId: null },
      ],
    },
    {
      id: 'off-14',
      mentorId: 'm-rohan',
      title: 'SQL Queries & Database Modeling',
      description: 'Joins, window functions, indexing basics, and clean relational schema normalization.',
      category: 'Programming',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 2,
      ratings: [5, 4, 4],
      createdAt: past1d,
      slots: [
        { id: 'slot-14a', startTime: in6h, durationMinutes: 30, bookedByBookingId: null },
        { id: 'slot-14b', startTime: in26h, durationMinutes: 30, bookedByBookingId: null },
        { id: 'slot-14c', startTime: in96h, durationMinutes: 30, bookedByBookingId: null },
      ],
    },
  ];

  const bookings: Booking[] = [
    {
      id: 'BK-1001',
      offerId: 'off-1',
      offerTitle: 'Python & Data Structures Clinic',
      category: 'Programming',
      level: 'Intermediate',
      slotId: 'slot-1a',
      learnerId: 'm-diya',
      mentorId: 'm-aarav',
      startTime: past45m,
      durationMinutes: 60,
      creditCost: 3,
      status: 'Booked', // Started 45m ago -> Aarav can immediately mark Completed on Mentor Desk!
      createdAt: past1d,
      rating: null,
    },
    {
      id: 'BK-1002',
      offerId: 'off-3',
      offerTitle: 'Acoustic Guitar Fingerstyle Foundations',
      category: 'Music',
      level: 'Beginner',
      slotId: 'slot-3a',
      learnerId: 'm-diya',
      mentorId: 'm-kabir',
      startTime: in6h,
      durationMinutes: 60,
      creditCost: 3,
      status: 'Booked', // Future (+6h) -> Diya has 4 credits left; Kabir cannot complete yet!
      createdAt: past3h,
      rating: null,
    },
    {
      id: 'BK-1003',
      offerId: 'off-8',
      offerTitle: 'Music Theory & Chord Progressions',
      category: 'Music',
      level: 'Beginner',
      slotId: 'slot-8a',
      learnerId: 'm-rohan',
      mentorId: 'm-kabir',
      startTime: past1d,
      durationMinutes: 30,
      creditCost: 2,
      status: 'Completed', // Completed -> Rohan can rate once, and cannot cancel!
      createdAt: offsetIso(nowMs, -30 * 60),
      completedAt: offsetIso(nowMs, -23 * 60),
      rating: null,
    },
    {
      id: 'BK-1004',
      offerId: 'off-9',
      offerTitle: 'Beatmaking & Mixing in Ableton Live',
      category: 'Music',
      level: 'Intermediate',
      slotId: 'slot-9a',
      learnerId: 'm-sana',
      mentorId: 'm-kabir',
      startTime: in24h,
      durationMinutes: 60,
      creditCost: 3,
      status: 'Booked',
      createdAt: past3h,
      rating: null,
    },
    {
      id: 'BK-1005',
      offerId: 'off-6',
      offerTitle: 'React & TypeScript Architecture Lab',
      category: 'Programming',
      level: 'Advanced',
      slotId: 'slot-6a',
      learnerId: 'm-rohan',
      mentorId: 'm-aarav',
      startTime: in5h,
      durationMinutes: 60,
      creditCost: 2,
      status: 'Booked', // Future (+5h) -> Aarav cannot complete yet; Rohan gets 100% refund if cancelled
      createdAt: past3h,
      rating: null,
    },
    {
      id: 'BK-1006',
      offerId: 'off-4',
      offerTitle: 'Conversational Japanese Basics',
      category: 'Languages',
      level: 'Beginner',
      slotId: 'slot-4a',
      learnerId: 'm-rohan',
      mentorId: 'm-sana',
      startTime: in55m,
      durationMinutes: 60,
      creditCost: 3,
      status: 'Booked', // < 2h away -> cancelling gives 50% rounded down (+1 cr) & reopens Sana's Fully Booked offer!
      createdAt: past3h,
      rating: null,
    },
  ];

  // Reconciled Ledger: Every member's balance === 10 + sum(ledger amounts)
  // Aarav: 10 (no bookings yet; BK-1001 not completed yet so no earning yet!)
  // Diya: 10 - 3 - 3 = 4
  // Kabir: 10 + 2 (BK-1003 completed earning) = 12
  // Sana: 10 - 3 = 7
  // Rohan: 10 - 2 - 2 - 3 = 3
  const ledger: LedgerEntry[] = [
    {
      id: 'LED-1001',
      memberId: 'm-rohan',
      type: 'booking',
      amount: -2,
      bookingId: 'BK-1003',
      offerTitle: 'Music Theory & Chord Progressions',
      counterpartyName: 'Kabir Verma',
      note: 'Session booked with Kabir Verma',
      timestamp: offsetIso(nowMs, -30 * 60),
    },
    {
      id: 'LED-1002',
      memberId: 'm-kabir',
      type: 'earning',
      amount: 2,
      bookingId: 'BK-1003',
      offerTitle: 'Music Theory & Chord Progressions',
      counterpartyName: 'Rohan Das',
      note: 'Session completed for Rohan Das',
      timestamp: offsetIso(nowMs, -23 * 60),
    },
    {
      id: 'LED-1003',
      memberId: 'm-diya',
      type: 'booking',
      amount: -3,
      bookingId: 'BK-1001',
      offerTitle: 'Python & Data Structures Clinic',
      counterpartyName: 'Aarav Mehta',
      note: 'Session booked with Aarav Mehta',
      timestamp: past1d,
    },
    {
      id: 'LED-1004',
      memberId: 'm-diya',
      type: 'booking',
      amount: -3,
      bookingId: 'BK-1002',
      offerTitle: 'Acoustic Guitar Fingerstyle Foundations',
      counterpartyName: 'Kabir Verma',
      note: 'Session booked with Kabir Verma',
      timestamp: past3h,
    },
    {
      id: 'LED-1005',
      memberId: 'm-sana',
      type: 'booking',
      amount: -3,
      bookingId: 'BK-1004',
      offerTitle: 'Beatmaking & Mixing in Ableton Live',
      counterpartyName: 'Kabir Verma',
      note: 'Session booked with Kabir Verma',
      timestamp: past3h,
    },
    {
      id: 'LED-1006',
      memberId: 'm-rohan',
      type: 'booking',
      amount: -2,
      bookingId: 'BK-1005',
      offerTitle: 'React & TypeScript Architecture Lab',
      counterpartyName: 'Aarav Mehta',
      note: 'Session booked with Aarav Mehta',
      timestamp: past3h,
    },
    {
      id: 'LED-1007',
      memberId: 'm-rohan',
      type: 'booking',
      amount: -3,
      bookingId: 'BK-1006',
      offerTitle: 'Conversational Japanese Basics',
      counterpartyName: 'Sana Qureshi',
      note: 'Session booked with Sana Qureshi',
      timestamp: past3h,
    },
  ];

  return {
    version: STATE_VERSION,
    activeMemberId: 'm-aarav',
    rollNumber,
    theme: 'dark',
    nextBookingSeq: 1007,
    nextOfferSeq: 15,
    nextLedgerSeq: 1008,
    members: DEMO_MEMBERS,
    offers,
    bookings,
    ledger,
  };
}
