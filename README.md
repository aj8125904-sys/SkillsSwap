# SkillSwap | The Knowledge Universe

Roll number **2601010037**. Fictional student exchange. Marketplace remains public and works without an account. The Node server provides a separate signed-in exchange. Static accounts are browser-local; the AI Tutor gives instant SkillSwap guidance without a key and uses the configured API key for open-ended AI answers. The live and offline versions use separate data.

## Test the signed-in exchange

Run `node server.js` with Node 24 or newer. Open #account on the local site in a normal and a private window. Register two different usernames and sign in separately. Old browser-only logins stay local and require new registration on the server. Each new member starts with 10 credits. The member market starts empty. Publish an offer in Mentor Desk, book it from the other window and allow about four seconds for updates. After the scheduled start the mentor can mark it completed. The learner can then rate it once. Sign out to return to the switchable demo.

The server stores members in `DB_FILE.members.sqlite` next to the demo file. Protect both files and back them up together. Do not put either in a public directory. Cookies last seven days. The server uses salted scrypt passwords. Usernames, bios, offers and reviews are shared with members. Wallet entries, study work and saved offers belong to individual accounts. Only the two participants see a booking. Study writes check a version number. If a second device changed your notebook, copy any unsaved text before reloading. See docs/product-audit.md for release gaps.

## Explore the app

Use 3D View on the opening screen to switch from the valley to the draggable infinity sculpture. Explore Skills goes straight to the public demo. Enter the Universe opens the dashboard. Use the sun button for themes and motion preferences, or Ctrl/Cmd K for navigation. In SkillLab, a correct review doubles the next interval from one day up to sixty. Again schedules a retry in one minute. SkillStream supports timestamped YouTube links, a seek bar and ten-second jumps. Playback time follows the player while the completion percentage remembers the furthest point. The provider may block embedding. Create an account first, then sign in separately. Both forms offer eight avatars or a local JPG, PNG or WebP up to 5 MB, cropped to 160 × 160 pixels. In the public demo, study data is indexed by fictional member on this browser, separate from exchange resets. The study area is a shared demo, so do not enter private notes.

## Optional cloud services

Use a local .env beside server.js or Vercel environment variables. Restart or redeploy after changing them. OPENAI_API_KEY must stay server-side. OPENAI_MODEL defaults to gpt-4.1-mini. Without a key, the tutor uses a small rule guide. No live model request was tested.

To enable manual study backups, register a Firebase web app, enable anonymous Auth, create Firestore and publish firestore.rules to a dedicated demo project. Set FIREBASE_PROJECT_ID, FIREBASE_WEB_API_KEY and FIREBASE_APP_ID from its web configuration. The web config is public by design. Never add admin credentials. Dashboard → Back up stores a snapshot under the anonymous browser ID and demo member. Restore replaces the current study copy after confirmation. Clearing site data can lose the anonymous identity. Cloud backup is separate from local username login. The default YouTube Python lesson played in Chrome and saved a resume timestamp. Other videos depend on their embed permissions. Live Firebase remains unverified.

## Shared live version on your Mac

1. Extract the ZIP into a dedicated folder. Double-click **Start SkillSwap.command** or open Terminal in that folder and run `node server.js`. Node 24 or newer is recommended. There are no dependencies to install. For open-ended AI answers, copy `.env.example` to `.env` and set `OPENAI_API_KEY` locally; the key stays on the server.
2. Keep Terminal open. Visit http://127.0.0.1:4183/ in two browser windows. Look for **Live updates** under the search fields.
3. Select Ari Sen in one window and Mira Roy in the other. In Mira's window open Mentor Desk. In Ari's window search for Python Essentials, click Book and choose a time more than two hours away. Expect the balance to fall from 10 to 7 on a fresh schedule. Check that Mira sees the same ID without refreshing.
4. In My Sessions click Reschedule and choose a different time. The ID and payment stay the same. Both windows update. The old slot reopens. Rebooking is optional and closes two hours before the current time slot to prevent avoiding a late cancellation fee. The new time determines future refunds.
5. Use **Fits my schedule & credits** to find eligible sessions. Click a mentor's name to inspect their completed lessons, ratings and offers. In Mentor Desk use **Manage times → Add availability** to renew an existing listing. The next current or upcoming session appears in the marketplace.
6. Stop with Control-C. Restart the same server to resume. The default file is .skillswap-exchange.json in the parent of the app folder. Set DB_FILE to a separate writable location for independent copies. Only one process should write to that file. Do not publish it. Demo reset affects all demo visitors and leaves signed-in accounts unchanged.
7. The server serves only app assets and processes bookings one at a time. It saves before notifying browsers by server-sent events. Reconnection fetches the current revision. The server clock decides eligibility. The single-process design is for small fictional groups. Every public demo visitor can switch demo members and reset data. Never enter personal information.

## Details to demonstrate

- **Marketplace** combines the day and schedule filters. A matching time must satisfy both. The booking preview shows the outcome, finish time, balance and refund terms before confirmation.
- **My Sessions** shows booked seats, held credits and completed sessions. My Sessions and Mentor Desk both have a calendar. Download a booked event to request a 15-minute reminder in your calendar app. After changing a time, import the updated event. Remove cancelled events in your calendar app.
- **Mentor Desk** lets a teacher add a learning outcome and withdraw unreserved times with confirmation. The server checks again at confirmation. Booked times stay protected.
- **Wallet** shows the running balance after each transaction. Filtering by transaction type preserves the actual historical balance. CSV always exports the full ledger.
- **Design** keeps Pixelify Sans headings, DM Sans body text, four themes and the visible roll number. The castle follows a continuous orbit. Automatic movement and scroll reveals respect the device's reduced-motion setting.
- **Account and tutor** are optional extras. On static hosting, create a browser-local account with a salted PBKDF2 password hash; no email is collected and sign-in does not gate the Marketplace. With no API key, the tutor instantly explains SkillSwap's rules. Open-ended tutoring needs `OPENAI_API_KEY` on the server.

## Offline or static version

1. Extract Universe.zip and keep the files together. To test the public browser-only demo use the static server below.
2. For reliable storage on the Mac, open Terminal in the extracted folder and run `python3 -m http.server 4179 --bind 127.0.0.1`. Visit http://127.0.0.1:4179 in the browser. Stop with Ctrl+C. No npm install.
3. Top right mein initials par click karo. Pick Ari Sen. Tap the credit count for Wallet. On a phone the member name and credit label are shortened. Footer mein How it works aur Reset demo milenge. Reset only a throwaway demo because it replaces all members’ local changes.

## All eight pages of the brief

- **Pages 1-2.** Create a responsive student exchange where teaching earns time credits. Individual 3-hour challenge, AI allowed, fictional sample data, no sign-in. Visible roll number. At least 12 offers, mentor, category, level, 30/60 min, 1-5 credits, rating and availability. Search title or mentor, combine filters and sort. Fully booked and self-owned offers are blocked. Each member starts at 10. Ledger records dated session ID and signed amount for every change.
- **Page 3.** One learner per slot in the next seven days. Reject insufficient funds, taken or past time, three active bookings, overlaps and self-booking. Debit immediately and confirm a unique ID. My Sessions shows ID, skill, mentor, time, credits and status. Only Booked becomes Completed or Cancelled. Cancellation refunds all at least two hours early, otherwise floor(cost/2). Release future slot, log even a zero refund. One 1-5 rating by the learner after completion updates the average. Mentors create validated offers with at least one slot and see time-sorted bookings. Mentor completion only after start, never after cancellation, pays exactly once.
- **Pages 4-5.** Use the real clock. Handle errors, empty views and mobile navigation. Switch members to demonstrate both roles, inspect corrections in the ledger, then refresh and verify saved changes. See the checklist below.
- **Page 6.** All five optional features implemented. For you uses booked categories, Calendar shows the upcoming week including today and day seven, Wallet exports CSV, Top mentors counts completed sessions, and the theme toggle persists. Demo reset is confirmed.
- **Page 7.** Any stack, local storage accepted. Marks: marketplace 15, wallet 15, booking 20, sessions 15, mentor 10, responsive design 10, deployment 5, explanation 10. Total 100. Invalid actions matter more than visuals. Explain choices yourself.
- **Page 8.** Provide a public no-login URL, source ZIP or repository and a short feature/AI/issues note. Check in a private window and demonstrate the full workflow within the original 3-hour window. The localhost address is not a submission link. Publishing and submission remain separate.

## Build ko step by step samjho

1. **index.html** makes a shell with header, main, footer, dialog and status region. The page uses standard browser scripts so a build tool is unnecessary.
2. **engine.js** defines 8 fictional people and 16 offers in 6 categories. seed() creates dates relative to first use or reset. Historical exchanges exercise the same rules. Ari has no prior transactions and starts at 10. Other demo balances include history. IDs increase within the demo.
3. **State** contains offers, sessions, entries, retained credits and member preferences. An offer stores mentor, title, category, level, duration, cost and start times. A booking keeps the original mentor, learner, cost, duration and start. All dates are milliseconds, shown in browser local time.
4. **Read the marketplace** in app.js. results() combines the text, category and level conditions before sorting. available() removes past and occupied times. The modal explains blocked choices. Fully booked includes offers whose slots have expired.
5. **Make a booking** in engine.js. reason() checks current state again at confirmation. Intervals clash when A starts before B ends and B starts before A ends. Back-to-back is allowed. Booked sessions count until completed or cancelled. Overlapping taught sessions are blocked too.
6. **Move credits** through transact(). Balance = 10 + sum of signed ledger amounts. Booking moves cost into pending. Completion releases it to the mentor. Cancellation gives back the refund. The brief leaves the other half unspecified, so the remainder goes to a visible community reserve. Wallet totals + pending + reserve = 80. No mentor payment for a cancellation.
7. **Persist changes in offline mode** with update() in app.js. Re-read state, validate, change a copy and write the full JSON in one localStorage operation. Web Locks serialize writes where available. The storage event refreshes other tabs. Exchange state is not shared across devices. The optional account is stored only in this browser; demo members share the fictional exchange by switching. Personal or confidential entries are inappropriate.
8. **Build the interface** with style.css and sky.js. Original layered pixel landscape, automatic orbit and rotating towers, navy/lime theme, bundled Pixelify Sans and DM Sans type, and Lucide icons. Font and icon licenses are in assets. Astralis public landing page inspired the styling. All screens in this package focus on time-credit exchange.
9. **Booking tools** include saved offers, the upcoming calendar and individual event downloads in calendar.js. The member choice stays in each open tab. Open two tabs in the same browser and switch one to the mentor to see both sides update.
10. **Test** with `node --test *.test.*` using a modern Node version. The 46 automated cases cover core rules, account password hashing, tutor request validation and live delivery/restart persistence. Browser checks covered search, saved items, booking, full refund, refresh persistence, mobile width, the draggable scene and tutor fallback. The app uses the real device time.

## Demo checklist

Use a fresh demo for each group. Resetting wipes local changes for all demo members. Perform the time-sensitive checks soon after reset.

1. **Booking and persistence.** As Ari, search Mira, Coding, Beginner. Choose Lowest cost. Python Essentials appears. Book the first slot. Note the confirmation ID. Wallet goes 10 to 7. Reload and find the same ID in My Sessions.
2. **Refund.** Cancel the first Python slot within two hours. The 3-credit cost returns 1, so balance becomes 8. The slot reopens while still future. For a separate full-refund test, reset and book the second Python slot about five hours away. Cancel to restore 10. Exactly two hours still gives all 3.
3. **Blocked times.** Book Python first slot. Ari cannot reserve the same time in UI Design in Figma. Switch to Dev Shah and check that the original Python time is taken. Songwriting Basics starts Fully Booked. Public Speaking is Ari’s own offer. Past slots are hidden and rejected on submission.
4. **Funds.** Reset. Ari books first Python and second Spanish slots, leaving 4. A future Data Structures slot costs 5 and is blocked.
5. **Limit.** Reset. Book first Python, second Acoustic Guitar, third Calculus. A fourth Creative Writing booking is blocked despite the available credit.
6. **Mentor and rating.** Reset. Switch to Mira Roy, open Mentor Desk. Future sessions cannot be completed. Mark the already started Songwriting Basics booking complete. Mira earns 2. Switch to Tara Jain, open My Sessions and rate the completed session. Revisit the marketplace to see its average. A second rating and cancellation are unavailable.
7. **Offer validation.** As Ari choose Offer a skill. Remove the time field, fill title and submit to see the missing-slot error. Add a valid nonconflicting time tomorrow, publish and refresh. Another demo member can book it. Use the same method with a slot a few minutes ahead to demonstrate completion in real time.
8. **Extras.** Check saved skills across switches, For you, Calendar and calendar event download, Wallet CSV, theme, and leaderboard. Reload. After seven days, seed times expire naturally. Use Reset demo for new sample slots or create new offers.

## Public deployment checklist

For the beginner GitHub and Vercel walkthrough, use **GitHub-Vercel-Guide-Final-Hinglish.md** included alongside the ZIP. It explains GitHub Desktop, Vercel's static settings and the AI key setup.

For shared real-time updates use a Node host with persistent storage, one process, HTTPS, and support for unbuffered server-sent events. Use `node server.js` with HOST set to 0.0.0.0 on the host, its assigned PORT and DB_FILE on the persistent volume. The default Mac address stays local. The roll number is visible to anyone with a published link.

For the static edition with browser-only storage follow these steps.

1. Choose an institution-approved public static website host. Ask your instructor for an approved publishing location if needed.
2. Extract the ZIP. Place index.html, both CSS files, all browser scripts (including accounts.js and universe.js) and the entire assets folder together at the published web root. No build command is required. Keep tests and documentation in the source ZIP.
3. Use the host’s public HTTPS address. Open it in a private window on desktop and phone. Confirm no account gate, the correct roll number, fonts and icons, successful booking and refresh. Verify the deployed URL again after any edit.
4. Deliver the public URL, ZIP and SUBMISSION-NOTE.md. Keep notes on your actual test results. Do not submit localhost or a local file path.

Vercel deploys the static app plus `api/tutor.mjs`, so AI works after `OPENAI_API_KEY` is added in the Vercel project settings and redeployed. The browser-local exchange data remains separate per browser/device; the included disk-backed Node server is for a small shared demo and does not run as-is on Vercel's serverless file system. Use a host with persistent storage if shared bookings across devices are required.

## Database snapshot

[Member SQL export](database/members.sql) contains the empty SQLite tables and starting exchange. [Demo data](database/demo.json) contains 16 fictional offers and 17 demo bookings with fixed dates. Normal startup creates fresh dates for a new demo database. To reproduce the snapshot separately from any existing data, run these commands from the repository root with SQLite and Node 24 installed.

```sh
snapshot=$(mktemp -d) || exit 1
sqlite3 "$snapshot/exchange.json.members.sqlite" < database/members.sql
cp database/demo.json "$snapshot/exchange.json"
PORT=4191 DB_FILE="$snapshot/exchange.json" node server.js
```

Use http://127.0.0.1:4191/ and reset the demo if the dates have passed. Keep actual member files and API keys outside version control.
