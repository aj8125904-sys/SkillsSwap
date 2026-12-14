# SkillSwap Firestore Security Specification (Phase 0 TDD)

## 1. Core Data Invariants
1. **PII Isolation**: Private user documents (`/users/{uid}`) containing email addresses are strictly readable and writable only by `request.auth.uid == uid` (`allow list: if false`). Public directory data lives separately in `/publicProfiles/{uid}` without email or contact PII.
2. **No Self-Booking**: A booking document cannot be created where `learnerId == mentorId`.
3. **Referential Integrity**: A booking can only be created for an existing `/offers/{offerId}` document.
4. **Immutable Audit Trail**: Ledger entries (`/ledger/{entryId}`) are strictly append-only (`update` and `delete` denied) and scoped strictly to `memberId == request.auth.uid`.
5. **Terminal State Locking**: Once a booking reaches `Cancelled`, no further mutations are permitted. Once a booking reaches `Completed` and `rating != null`, no further mutations are permitted.
6. **Single Rating Enforcement**: Only the learner of a `Completed` booking with `existing().rating == null` may set `rating` once.
7. **Temporal Integrity**: All `createdAt`, `updatedAt`, and `timestamp` fields are strictly validated against server `request.time`.

## 2. The "Dirty Dozen" Attack Payloads (Must All Return PERMISSION_DENIED)
1. **PII Blanket Read**: User B attempts `get(/users/userA)` -> DENIED (owner-only).
2. **PII Collection Scrape**: User A attempts `list(/users)` -> DENIED (`allow list: if false`).
3. **Shadow Field Injection**: User A creates `/users/userA` with extra ghost field `isAdmin: true` -> DENIED (`keys().hasOnly(...)`).
4. **Starting Credit Tampering**: User A creates `/users/userA` with `startingCredits: 9999` or updates `startingCredits` -> DENIED (`startingCredits == 10` & immutable).
5. **Unverified Email Spoof**: Unverified account (`email_verified: false`) attempts creating an offer -> DENIED (`isVerifiedUser()`).
6. **Self-Booking Exploit**: User A creates `/bookings/BK-999` with `learnerId == userA && mentorId == userA` -> DENIED.
7. **Orphan Booking**: User A creates booking referencing non-existent `offerId: "fake-offer"` -> DENIED (`exists(...)`).
8. **Ledger Forgery for Another Member**: User A creates `/ledger/LED-999` with `memberId: "userB"` -> DENIED.
9. **Ledger Tampering / Deletion**: User A updates or deletes an existing `/ledger/LED-1` entry -> DENIED (`allow update, delete: if false`).
10. **State Shortcutting**: Mentor tries to mark a `Cancelled` booking as `Completed` -> DENIED (`existing().status == 'Booked'`).
11. **Double Rating Exploit**: Learner updates `rating` on a booking where `existing().rating != null` -> DENIED.
12. **Resource / ID Poisoning**: Attacker writes a 500-character document ID or oversized 10KB string into `title` -> DENIED (`isValidId` + `.size()` checks).
