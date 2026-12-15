# SkillSwap product audit · 15 December 2026

## What users can do now

| Area | Current behaviour | Remaining gap |
|---|---|---|
| Public evaluation | Eight switchable fictional members and 16 seeded offers. Demo feedback is labelled. Demo resets stay separate. | A public URL still needs deployment and a private-window check. |
| Accounts | Separate Node registration and sign-in, avatar or uploaded photo, bio, seven-day session and sign-out. | No recovery, identity verification, account export or deletion flow. Static accounts cannot migrate automatically. |
| Exchange | Signed-in users publish, save, filter, book, reschedule, cancel and complete sessions. Server transactions resolve competing bookings. Member changes refresh about every four seconds in active tabs. | No built-in meeting room, attendance verification, waitlist, dispute resolution or off-site reminders. Completion is mentor-confirmed. |
| Credits | Ten opening credits, immediate debit, pending balance, refunds, mentor payout and CSV ledger. | No anti-farming controls across multiple identities. Credits have no cash value. |
| Reviews | One rating per completed booking by its learner. Optional written feedback, dates, vote breakdown and computed averages. No seeded member ratings. | No report queue, moderation, edit history or mentor response. A completed record alone does not prove attendance. |
| Dashboard | Activity, teaching time, learned skills, schedule and mentor rankings use exchange records. | Teaching duration is scheduled time for completed sessions. |
| SkillLab | Cards, review intervals, quiz, notebook, drawing and JavaScript practice. Member saves are versioned. | No automatic merge of simultaneous edits. Large drawings or long notes can exceed the request limit. |
| SkillStream | YouTube links, player time, jumps, progress and notes. | Embedding depends on YouTube. Progress tracks the furthest point or manual completion, not mastery. |
| NEXUS AI | Local rules guide and an optional server-side model integration. | No live provider key verified. Firebase backup is optional for the demo and has not been tested against a live project. |

## Before opening to a wider community

1. Deploy a single HTTPS Node instance on persistent storage. Test backup restoration, cookie handling, rate limits and sign-out on a second device. Plain static hosting cannot run the SQLite exchange.
2. Add recovery and deletion, community reporting, blocking and moderation, especially before introducing messaging or meeting links. Set a data retention policy and keep private notes out of logs.
3. Test time zones, failed connections during booking, concurrent edits, data limits, real mobile devices and screen readers. Repeat accessibility checks for signed-in pages.
4. Before scaling beyond a small group, replace whole-exchange snapshots with indexed records, paginate the marketplace and reviews, add monitoring and run load tests.

## How AI helped

I used Codex to turn booking rules into tests and walk through the app as two different people. A useful lesson was that seeing an updated balance on one screen only tells part of the story. I also needed to check what the mentor saw, whether another learner could still book that seat and what survived a restart. I used the same approach for reviews by checking who could submit feedback and when. The original landscape backgrounds used OpenAI image generation. The optional tutor is a separate runtime feature.
