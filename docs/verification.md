# Verification

Run node --test *.test.* in this directory's parent. 46 tests covered the ledger, insufficient balance, invalid slots, concurrent reservations, both refund windows and rounding, mentor-only completion, one rating, rescheduling, demo persistence, accounts, tutor input handling and mocked responses.

Chrome checks included creation, sign-out and login, booking Python Essentials, reload, full refund to 10, tutor guide, deck creation, review, notes, and sandboxed JavaScript output. All ten pages fit a 390px viewport in the tested state. The 360px static entry test disabled WebGL and checked the Mathematics filter, palette persistence and booking persistence. A local cold navigation transferred approximately 1.94 MB in this run. This is not a production benchmark.

Axe reported no violations on the landing page across four themes and on eight app routes in the default palette after fixes. Automated checks do not establish full accessibility. Playback of other lessons, provider credentials, mobile hardware, private-window public URL, every modal state and all possible device combinations remain unverified.

Scoring walkthrough. Marketplace 15, wallet 15, booking 20, sessions 15, mentor 10, responsive design 10, deployment 5 and demonstration 10 are the brief’s weights, not a predicted score. Follow README for booking. Try the first available slot within two hours for a partial refund and a later one for a full refund. Switch to Mira Roy for the in-progress teaching example and Tara Jain for rating. Inspect the wallet after each action. Reset the fictional schedule for a fresh demonstration.

## December 15 regression

The 42 automated tests include ownership and archive checks, stale actions, duplicate reviews, review validation, reservation integrity and per-member wallet reconciliation. New offers use stable IDs. Removing one hides it without destroying historical transactions. Starter offers remain available for judging.

Chrome at 390px verified automatic movement, absence of manual scene controls, a changing clock, combined filters, offer creation and removal, mentor completion, a five-star review after refresh, note-to-card conversion, a scored quiz and saving the tutor balance answer. Axe found no reported violations in the final scan of home, marketplace, mentor, dashboard, lab, stream and tutor, excluding third-party frames. The separate 360px browser-storage test used disabled WebGL. The dashboard uses actual completed sessions, with unique learned offers and summed teaching minutes. The clock shows the visitor's timezone and uses the same clock source as booking validation.

The Python lesson played for nine seconds and saved the five-second checkpoint. A long lesson shows 0% until one percent is watched. Other embeds and a complete lesson were not tested.

Optional reproduction with Chrome installed. From the project directory install Playwright and axe-core with npm install --no-save --package-lock=false playwright axe-core and run node docs/browser-qa.cjs. This starts an isolated in-memory server and creates two screenshots. The normal application and node tests do not need these dependencies.

## Account, motion and video update

Desktop Chrome at 1280 × 800 moved through home at scroll offsets 0 → 800 → 1600 → 800 → 0. The marketplace island changes position automatically. The towers rotate in projected depth. No scene slider, playback button or layer toggle remains. The operating system reduced-motion preference and the appearance menu override movement.

In a fresh browser, creation with a preset avatar led to the password form. A device image selected on sign-in persisted across refresh. Unit tests check missing accounts, duplicate names and rejected password attempts. Profile data is local to the browser.

Chrome opened the pasted short YouTube link for JavaScript essentials with a 30-second timestamp. The player reported about 33 seconds before seeking, 44 seconds after the forward jump and 36 seconds after going back, including playback during the checks. The on-screen timer followed the player. The saved position was 34 seconds at the sample, inside the two-second storage interval. The progress percentage retains the furthest point reached. Playback availability depends on the video owner and YouTube.

## Member regression

With Playwright installed for testing and Chrome available, run `node docs/member-browser.cjs` and `node docs/browser-qa.cjs` from the project root. Each uses an isolated in-memory server. The member run covered separate desktop and mobile-width contexts, signup, sign-in, bio, publishing, cross-window booking, notes after reload, cancellation and sign-out. The public demo run covered motion, clock, filters, publish and archive, completion, rating after refresh, notes, quiz, tutor and mobile route widths. These two runs were repeated after the member backend changes. Earlier accessibility and transfer measurements above were taken before those changes.
