import { getMemberBalance } from './skillswap';
import type { AppState } from './types';

export type BadgeId =
  | 'first-swap'
  | 'peer-mentor'
  | 'trusted-reviewer'
  | 'honest-ledger';

export interface SkillSwapBadge {
  id: BadgeId;
  title: string;
  description: string;
  unlocked: boolean;
  progressText: string;
  actionTab: 'marketplace' | 'wallet' | 'sessions' | 'mentor';
  actionLabel: string;
}

export interface MemberProgressSummary {
  xp: number;
  level: number;
  levelTitle: string;
  xpIntoLevel: number;
  xpForNextLevel: number;
  unlockedCount: number;
  totalBadges: number;
  badges: SkillSwapBadge[];
}

const LEVEL_TITLES = [
  'New Member',
  'Active Learner',
  'Peer Mentor',
  'Trusted Guide',
  'Master Mentor',
];

export function computeMemberProgress(state: AppState, memberId: string): MemberProgressSummary {
  const learnerBookings = state.bookings.filter((b) => b.learnerId === memberId);
  const completedTaught = state.bookings.filter(
    (b) => b.mentorId === memberId && b.status === 'Completed'
  );
  const completedLearned = learnerBookings.filter((b) => b.status === 'Completed');
  const submittedRatings = learnerBookings.filter((b) => b.rating !== null);
  const memberLedger = state.ledger.filter((e) => e.memberId === memberId);
  const memberOffers = state.offers.filter((o) => o.mentorId === memberId);
  const currentBalance = getMemberBalance(state, memberId);

  const member = state.members.find((m) => m.id === memberId);
  const reconciled =
    member !== undefined &&
    currentBalance ===
      member.startingCredits + memberLedger.reduce((acc, e) => acc + e.amount, 0);

  const badges: SkillSwapBadge[] = [
    {
      id: 'first-swap',
      title: 'First Swap',
      description: 'Book at least 1 peer learning session in the Marketplace.',
      unlocked: learnerBookings.length >= 1,
      progressText: `${Math.min(learnerBookings.length, 1)} / 1 booked`,
      actionTab: 'marketplace',
      actionLabel: 'Browse Marketplace',
    },
    {
      id: 'peer-mentor',
      title: 'Peer Mentor',
      description: 'Complete at least 1 teaching session and earn time credits.',
      unlocked: completedTaught.length >= 1,
      progressText: `${Math.min(completedTaught.length, 1)} / 1 taught`,
      actionTab: 'mentor',
      actionLabel: 'Open Mentor Desk',
    },
    {
      id: 'trusted-reviewer',
      title: 'Trusted Reviewer',
      description: 'Submit an honest 1–5 star rating after completing a session.',
      unlocked: submittedRatings.length >= 1,
      progressText: `${Math.min(submittedRatings.length, 1)} / 1 review`,
      actionTab: 'sessions',
      actionLabel: 'View My Sessions',
    },
    {
      id: 'honest-ledger',
      title: 'Honest Ledger',
      description: 'Maintain a 100% reconciled wallet ledger with at least 1 recorded entry.',
      unlocked: reconciled && memberLedger.length >= 1,
      progressText: reconciled ? `${memberLedger.length} verified entries` : 'Check ledger',
      actionTab: 'wallet',
      actionLabel: 'Inspect Wallet',
    },
  ];

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  const xp =
    learnerBookings.length * 40 +
    completedLearned.length * 60 +
    completedTaught.length * 110 +
    submittedRatings.length * 35 +
    memberOffers.length * 25 +
    unlockedCount * 50;

  const xpPerLevel = 200;
  const level = Math.floor(xp / xpPerLevel) + 1;
  const xpIntoLevel = xp % xpPerLevel;
  const levelTitle = LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)];

  return {
    xp,
    level,
    levelTitle,
    xpIntoLevel,
    xpForNextLevel: xpPerLevel,
    unlockedCount,
    totalBadges: badges.length,
    badges,
  };
}
