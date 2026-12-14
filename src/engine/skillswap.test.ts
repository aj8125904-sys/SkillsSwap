import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeedState } from './seed';
import {
  bookSession,
  cancelSession,
  completeSession,
  createOffer,
  exportLedgerToCsv,
  filterAndSortOffers,
  getMemberBalance,
  getMentorLeaderboard,
  getOfferAverageRating,
  getOpenSlots,
  getRecommendedOffers,
  getWalletSummary,
  rateSession,
} from './skillswap';

const FIXED_NOW = Date.parse('2026-12-14T12:00:00.000Z');

test('seed data starts with at least 12 offers and every member wallet reconciles', () => {
  const state = createSeedState(FIXED_NOW);
  assert.ok(state.offers.length >= 12, 'Must have at least 12 skill offers');

  for (const member of state.members) {
    const summary = getWalletSummary(state, member.id);
    assert.equal(summary.startingCredits, 10);
    assert.equal(summary.isReconciled, true);
    assert.equal(summary.balance, summary.startingCredits + summary.ledgerSum);
  }

  // Aarav starts with 10, Diya has 4, Kabir has 12, Sana has 7, Rohan has 3
  assert.equal(getMemberBalance(state, 'm-aarav'), 10);
  assert.equal(getMemberBalance(state, 'm-diya'), 4);
  assert.equal(getMemberBalance(state, 'm-kabir'), 12);
  assert.equal(getMemberBalance(state, 'm-sana'), 7);
  assert.equal(getMemberBalance(state, 'm-rohan'), 3);

  // Sana's offer off-4 is fully booked on initial seed
  const sanaOffer = state.offers.find((o) => o.id === 'off-4')!;
  assert.equal(getOpenSlots(sanaOffer, FIXED_NOW).length, 0);
});

test('Scenario 1: Book a 3-credit session with 10 credits updates balance to 7 and records ledger', () => {
  const state = createSeedState(FIXED_NOW);
  const res = bookSession(state, 'm-aarav', 'off-2', 'slot-2b', FIXED_NOW);
  assert.equal(res.ok, true);
  if (!res.ok) return;

  assert.equal(getMemberBalance(res.state, 'm-aarav'), 7);
  assert.match(res.data.id, /^BK-\d+$/);

  // Mentor (Diya) must NOT receive credits yet on booking
  assert.equal(getMemberBalance(res.state, 'm-diya'), 4);

  const summary = getWalletSummary(res.state, 'm-aarav');
  assert.equal(summary.isReconciled, true);
  assert.equal(summary.entryCount, 1);
});

test('Scenario 2: Book a 5-credit session with 4 credits is blocked', () => {
  const state = createSeedState(FIXED_NOW);
  // Diya has 4 credits, off-12 costs 5 credits (Rohan's offer)
  const res = bookSession(state, 'm-diya', 'off-12', 'slot-12a', FIXED_NOW);
  assert.equal(res.ok, false);
  if (res.ok) return;
  assert.equal(res.code, 'INSUFFICIENT_CREDITS');
});

test('Scenario 3: Booking your own offer is blocked', () => {
  const state = createSeedState(FIXED_NOW);
  const res = bookSession(state, 'm-aarav', 'off-1', 'slot-1b', FIXED_NOW);
  assert.equal(res.ok, false);
  if (res.ok) return;
  assert.equal(res.code, 'OWN_OFFER');
});

test('Scenario 4: Booking an already-taken slot or past slot is blocked', () => {
  const state = createSeedState(FIXED_NOW);
  // slot-3a is already booked by Diya (BK-1002)
  const takenRes = bookSession(state, 'm-aarav', 'off-3', 'slot-3a', FIXED_NOW);
  assert.equal(takenRes.ok, false);
  if (!takenRes.ok) assert.equal(takenRes.code, 'SLOT_TAKEN');

  // slot-5a is 3 hours in the past
  const pastRes = bookSession(state, 'm-aarav', 'off-5', 'slot-5a', FIXED_NOW);
  assert.equal(pastRes.ok, false);
  if (!pastRes.ok) assert.equal(pastRes.code, 'SLOT_IN_PAST');
});

test('Scenario 5 & 6: Booking 3 active sessions blocks 4th, and overlapping times are blocked', () => {
  let state = createSeedState(FIXED_NOW);

  // Book #1 for Aarav: off-10 (cost 1) at in6h
  const r1 = bookSession(state, 'm-aarav', 'off-10', 'slot-10a', FIXED_NOW);
  assert.equal(r1.ok, true);
  if (!r1.ok) return;
  state = r1.state;

  // Scenario 6: Try booking off-14 at exact same time (in6h) -> overlap block!
  const overlapRes = bookSession(state, 'm-aarav', 'off-14', 'slot-14a', FIXED_NOW);
  assert.equal(overlapRes.ok, false);
  if (!overlapRes.ok) assert.equal(overlapRes.code, 'TIME_OVERLAP');

  // Book #2 for Aarav: off-13 (cost 1) at in5h
  const r2 = bookSession(state, 'm-aarav', 'off-13', 'slot-13a', FIXED_NOW);
  assert.equal(r2.ok, true);
  if (!r2.ok) return;
  state = r2.state;

  // Book #3 for Aarav: off-11 (cost 2) at in48h
  const r3 = bookSession(state, 'm-aarav', 'off-11', 'slot-11a', FIXED_NOW);
  assert.equal(r3.ok, true);
  if (!r3.ok) return;
  state = r3.state;

  // Scenario 5: Try booking #4 -> blocked by 3-active-booking limit!
  const r4 = bookSession(state, 'm-aarav', 'off-14', 'slot-14c', FIXED_NOW);
  assert.equal(r4.ok, false);
  if (!r4.ok) assert.equal(r4.code, 'BOOKING_LIMIT_REACHED');
});

test('Scenario 7 & 8: 2-hour cancellation rule (full refund >=2h, 50% rounded down <2h) and slot reopens', () => {
  let state = createSeedState(FIXED_NOW);

  // Scenario 7: Diya cancels BK-1002 (cost 3, starts in 6h >= 2h) -> full refund of 3 credits
  const fullRes = cancelSession(state, 'm-diya', 'BK-1002', FIXED_NOW);
  assert.equal(fullRes.ok, true);
  if (!fullRes.ok) return;
  assert.equal(fullRes.data.refundAmount, 3);
  assert.equal(fullRes.data.refundRule, 'full');
  assert.equal(getMemberBalance(fullRes.state, 'm-diya'), 7); // 4 + 3 = 7
  const reopenedSlot = fullRes.state.offers
    .find((o) => o.id === 'off-3')!
    .slots.find((s) => s.id === 'slot-3a')!;
  assert.equal(reopenedSlot.bookedByBookingId, null);

  state = fullRes.state;

  // Scenario 8: Rohan cancels BK-1006 (cost 3, starts in 55m < 2h) -> 50% rounded down = 1 credit
  const halfRes = cancelSession(state, 'm-rohan', 'BK-1006', FIXED_NOW);
  assert.equal(halfRes.ok, true);
  if (!halfRes.ok) return;
  assert.equal(halfRes.data.refundAmount, 1);
  assert.equal(halfRes.data.refundRule, 'half_rounded_down');
  assert.equal(getMemberBalance(halfRes.state, 'm-rohan'), 4); // 3 + 1 = 4

  // Sana's offer off-4 is no longer Fully Booked!
  const sanaOffer = halfRes.state.offers.find((o) => o.id === 'off-4')!;
  assert.equal(getOpenSlots(sanaOffer, FIXED_NOW).length, 1);

  // Mentor cannot complete a cancelled session
  const completeCancelled = completeSession(halfRes.state, 'm-sana', 'BK-1006', FIXED_NOW + 3_600_000);
  assert.equal(completeCancelled.ok, false);
  if (!completeCancelled.ok) assert.equal(completeCancelled.code, 'CANNOT_COMPLETE_CANCELLED');
});

test('Scenario 9, 10, 11, 12: Completion before/after start, cancelling completed, and single rating', () => {
  let state = createSeedState(FIXED_NOW);

  // Scenario 9: Rohan tries to cancel already-Completed BK-1003 -> blocked
  const cancelCompleted = cancelSession(state, 'm-rohan', 'BK-1003', FIXED_NOW);
  assert.equal(cancelCompleted.ok, false);
  if (!cancelCompleted.ok) assert.equal(cancelCompleted.code, 'CANNOT_CANCEL_COMPLETED');

  // Scenario 10: Aarav tries to complete future BK-1005 (+5h) before start time -> blocked
  const earlyComplete = completeSession(state, 'm-aarav', 'BK-1005', FIXED_NOW);
  assert.equal(earlyComplete.ok, false);
  if (!earlyComplete.ok) assert.equal(earlyComplete.code, 'BEFORE_START_TIME');

  // Scenario 11: Aarav completes BK-1001 (started 45m ago) -> allowed, wallet 10 -> 13
  const validComplete = completeSession(state, 'm-aarav', 'BK-1001', FIXED_NOW);
  assert.equal(validComplete.ok, true);
  if (!validComplete.ok) return;
  state = validComplete.state;
  assert.equal(getMemberBalance(state, 'm-aarav'), 13);

  // Scenario 12: Diya rates completed BK-1001 once -> average updates; second rating blocked
  const offerBefore = state.offers.find((o) => o.id === 'off-1')!;
  const countBefore = offerBefore.ratings.length;
  const firstRate = rateSession(state, 'm-diya', 'BK-1001', 2, 'Good pacing', FIXED_NOW);
  assert.equal(firstRate.ok, true);
  if (!firstRate.ok) return;
  state = firstRate.state;

  const offerAfter = state.offers.find((o) => o.id === 'off-1')!;
  assert.equal(offerAfter.ratings.length, countBefore + 1);
  assert.equal(getOfferAverageRating(offerAfter), firstRate.data.newAverage);

  const secondRate = rateSession(state, 'm-diya', 'BK-1001', 5, 'Trying again', FIXED_NOW);
  assert.equal(secondRate.ok, false);
  if (!secondRate.ok) assert.equal(secondRate.code, 'ALREADY_RATED');
});

test('Scenario 13: Create offer rejects invalid entries and accepts valid future slots', () => {
  const state = createSeedState(FIXED_NOW);

  // Reject no time slots
  const noSlots = createOffer(
    state,
    'm-aarav',
    {
      title: 'Docker Essentials',
      description: 'Containers and compose basics',
      category: 'Programming',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 2,
      slotStartTimes: [],
    },
    FIXED_NOW
  );
  assert.equal(noSlots.ok, false);
  if (!noSlots.ok) assert.equal(noSlots.code, 'NO_TIME_SLOTS');

  // Accept valid offer
  const valid = createOffer(
    state,
    'm-aarav',
    {
      title: 'Docker Essentials',
      description: 'Containers and compose basics',
      category: 'Programming',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 2,
      slotStartTimes: [new Date(FIXED_NOW + 4 * 3600_000).toISOString()],
    },
    FIXED_NOW
  );
  assert.equal(valid.ok, true);
  if (!valid.ok) return;
  assert.equal(valid.state.offers.length, state.offers.length + 1);
});

test('Marketplace filtering/sorting, recommendations, leaderboard, and CSV export', () => {
  const state = createSeedState(FIXED_NOW);

  const filtered = filterAndSortOffers(
    state,
    { search: 'diya', category: 'Design', level: 'All', sortBy: 'cost_asc' },
    FIXED_NOW
  );
  assert.equal(filtered.length, 3);
  assert.ok(filtered[0].creditCost <= filtered[1].creditCost);

  const recs = getRecommendedOffers(state, 'm-diya', FIXED_NOW);
  assert.ok(recs.length > 0);
  // Diya booked Programming & Music, so recommendations prioritize those categories
  assert.ok(['Programming', 'Music'].includes(recs[0].offer.category));

  const leaderboard = getMentorLeaderboard(state);
  assert.equal(leaderboard[0].member.id, 'm-kabir');
  assert.equal(leaderboard[0].completedSessions, 1);

  const csv = exportLedgerToCsv(state, 'm-diya');
  assert.ok(csv.includes('Date,Type,Booking ID,Session,Counterparty,Credits,Running Balance,Note'));
  assert.ok(csv.includes('BK-1001'));
});

test('Roll Number defaults to 2601010037 and SkillSwap peer milestones unlock cleanly', async () => {
  const { computeMemberProgress } = await import('./badges');
  let state = createSeedState(FIXED_NOW);
  assert.equal(state.rollNumber, '2601010037');

  // Kabir has 1 completed teaching session -> Peer Mentor & Honest Ledger unlocked
  const kabirProg = computeMemberProgress(state, 'm-kabir');
  assert.equal(kabirProg.totalBadges, 4);
  assert.equal(kabirProg.badges.find((b) => b.id === 'peer-mentor')?.unlocked, true);
  assert.equal(kabirProg.badges.find((b) => b.id === 'honest-ledger')?.unlocked, true);

  // Rohan rates completed BK-1003 -> unlocks Trusted Reviewer & First Swap
  const rated = rateSession(state, 'm-rohan', 'BK-1003', 5, 'Super clear!', FIXED_NOW);
  assert.equal(rated.ok, true);
  if (!rated.ok) return;
  state = rated.state;

  const rohanProg = computeMemberProgress(state, 'm-rohan');
  assert.equal(rohanProg.badges.find((b) => b.id === 'first-swap')?.unlocked, true);
  assert.equal(rohanProg.badges.find((b) => b.id === 'trusted-reviewer')?.unlocked, true);
});

