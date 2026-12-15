# SkillSwap — Quality Assurance & Acceptance Report

**Roll no.:** `2601010037`  
**App URL (local dev):** `http://localhost:3000`  
**Verification Date:** 2026-12-15  
**Git History Note:** This workspace directory (`/app/applet`) does not contain a `.git` repository; no commit hash is fabricated. All changes were audited directly against the running workspace files and served assets.

---

## 1. Automated Verification Summary

| Suite / Check | Result | Details |
|---|---|---|
| `npm test` (`engine.test.js`, `accounts.test.js`, `live.test.js`, `members.test.cjs`, `tutor.test.cjs`, `workspace.test.cjs`) | **PASS (60 / 60)** | 0 failures; covers all 14 Problem Statement scenarios (credit ledger reconciliation, 5 booking blocks, 2-hour 100%/50% floor refund rule, mentor completion, single rating), SQLite schema migration, RS256 Google ID token verification, iframe-safe `Partitioned` CHIPS cookies + `Authorization: Bearer` auth, Gemini `/api/tutor` & `/api/transcribe` voice handlers, evidence-derived milestones, activity coalescing/privacy, video watched-vs-seek separation, Voice Mic transcript merging, carousel paging math, and universal YouTube URL + timestamp parsing across 11+ formats. |
| `compile_applet` (`npm run build`) | **PASS** | Clean syntax check across all client/server modules (`server.js`, `members.cjs`, `tutor-handler.cjs`, `catalog.js`, `workspace-logic.js`, `engine.js`, `accounts.js`, `live.js`, `calendar.js`, `sky.js`, `app.js`, `universe.js`, `assets/castle.js`, `assets/scenes.js`). |
| `lint_applet` (`npm run lint`) | **PASS** | 0 errors. |
| Live API Smoke (`POST /api/tutor` EN & HI, `POST /api/transcribe`, `GET /api/youtube/oembed`) | **PASS (HTTP 200)** | Live `gemini-3.5-flash-lite` answered in English and Hindi/Hinglish; live `gemini-3.5-transcribe` processed WAV audio (`200 OK`); `/api/youtube/oembed` returned real YouTube title & author. |
| Browser Console (`playwright-cli` headless Chromium) | **PASS (0 errors)** | 0 uncaught JS errors, 0 failed local network requests across all routes. (One expected YouTube embed sandbox warning `No available adapters` inside YouTube's third-party iframe on `#stream`.) |

---

## 2. Route-by-Route Verification Matrix

Status legend:
- **Verified (Automated + Browser)**: Tested live in headless Chromium (`playwright-cli`) and/or `node --test`.
- **Manual / Blocked (Environment)**: Requires physical hardware (microphone) or live external Google OAuth interactive consent popup not available in headless Chromium; server/state-machine paths were tested via automated unit/integration tests and live HTTP probes.

| Route | Key Checks | Status | Notes |
|---|---|---|---|
| `#home` | Smooth chapter choreography + top scroll-progress bar + slim right-side `.chapterNav` dot rail (zero overlap); open-scenic **03 Meadow Flashcards** leaving alpine hiker & mountains unobstructed with frosted lower interactive dock (`Prev / 1/6 / Flip / Next`, zero text overflow, `Open SkillLab Decks →` + `Try SkillLab Quiz`); structured 1-per-view **04 Learning Journey** carousel with `← 1/6 →` arrows (zero half-clipped cards); visually realistic **05 Learning Tools** 3-card trio (`NEXUS AI`, `SkillStream`, `SkillLab`) with miniature UI previews and aligned bottom CTA rows; 12 bespoke distinct SVG posters with live open slots. | **Verified (Automated + Browser)** | Verified visually at `1440×900` and `390×844` with 0px horizontal overflow and zero scrollbar seam lines. |
| `#market` | Public no-sign-in evaluation intact; 16 seeded peer offers; search, category/level filters, cost/rating/soonest sorting, `Fits my schedule & credits`, day filter, Fully Booked handling, self-booking block; default **`AS`** monogram DP for Ari Sen (and all demo peers) in header & cards; upgraded **3D Enchanted Floating Sky-Citadel** (`#marketScene`) auto-orbiting continuously with interactive pointer parallax. | **Verified (Automated + Browser)** | Verified `AS` monogram in header, 3D Sky-Citadel framing, live booking -> reload persistence -> cancel refund in Chromium. |
| `#dashboard` | Authenticated fresh member starts with `10 credits`, `0` upcoming/completed/teaching hours; live real-time `.studyPulse` (Flashcard reviews, SkillLab Quiz, Lessons tracked, Notebook words); honest empty 7-day chart; all 5 milestones strictly evidence-derived. | **Verified (Automated + Browser)** | Verified live in Chromium immediately after in-place sign-in and after full page reload. |
| `#sessions` & `#mentor` | Booking deducts credits immediately with unique booking ID; all 5 booking blocks enforced; 2-hour refund rule (`>=2h` 100%, `<2h` `Math.floor(cost/2)`); slot reopens on cancel; mentor completes only after start time; single 1–5 rating updates offer average; persists across reload. | **Verified (Automated + Browser)** | All 14 Problem Statement self-test scenarios verified via `engine.test.js`, `live.test.js`, `members.test.cjs`, and live Chromium booking/reload/cancel run. |
| `#wallet` | Reconciled ledger (`10 + sum(entries) === balance`), filter tabs, CSV export. | **Verified (Automated + Browser)** | Verified in `engine.test.js` & live browser flow. |
| `#stream` | 17 oEmbed-verified YouTube lessons from `SkillCatalog` + universal YouTube URL loader (`watch?v=`, `youtu.be/`, `shorts/`, `live/`, `embed/`, `music.youtube.com`, `m.youtube.com`, `studio.youtube.com`, `attribution_link`, share text, timestamps, bare 11-char ID) with live `/api/youtube/oembed` title lookup; explicit `Save notes` + `Clear notes` (with **Undo** toast). | **Verified (Automated + Browser)** | Verified live pasting `https://youtu.be/dQw4w9WgXcQ?si=skillswap&t=25` -> iframe `start=25` + real YouTube title resolved. |
| `#lab` | All 5 tabs (`Decks`, `Quiz`, `Notebook`, `Playground`, `Whiteboard`); Notebook explicit `Save notes` with live timestamp, `Clear notes` confirm modal canceling pending autosave + durable flush + **Undo** restoring full text. | **Verified (Automated + Browser)** | Verified all 5 tabs and save/clear/undo flow live in Chromium. |
| `#tutor` (NEXUS AI) | Live server-side Gemini (`gemini-3.5-flash-lite`) replies across SkillSwap rules and general subjects in English/Hindi/Hinglish with safe formatted code blocks (`.tutorCode`/`.tutorInline`); dual-mode Voice Mic (`MediaRecorder` -> `POST /api/transcribe` via `gemini-3.5-transcribe` with `SpeechRecognition` fallback); distinct `Read answer` / `Stop reading`. | **Verified (Live Gemini Text + Live Gemini Audio Endpoint) / Manual (Physical Mic)** | Live English & Hindi replies and live WAV `POST /api/transcribe` HTTP 200 verified against running server. Physical microphone capture requires a real mic device in user browser. |
| `#activity` | Private member timeline merging bookings/wallet/reviews + coalesced privacy-safe study events; category filter pills; `View →` deep links; per-row `×` dismiss + **Undo**; count-confirmed `Clear history` modal + **Undo**. | **Verified (Automated + Browser)** | Verified in `workspace.test.cjs` & Chromium. |
| `#account` & Auth Isolation | 2-tab auth (`Create account` \| `Sign in`), pixel avatar + device upload + `Initials (AS)` default option for Demo workspace, username & 8-char password rules, ONE `Continue with Google` button, separate `Try demo` card; iframe-compatible `Partitioned; Secure; SameSite=None` cookies + in-memory `Authorization: Bearer` auth + seamless in-place sign-in (`enterMemberWorkspace`); strict profile isolation; survives full page reload; Sign out restores Demo workspace cleanly. | **Verified (Password + Reload + Server RS256) / Manual (Live Google Popup)** | Full Create -> Sign In -> Dashboard Isolation -> Page Reload Persistence -> Sign Out verified live in Chromium. Live Google OAuth popup consent requires interactive Google credentials in a user browser. |

---

## 3. 3D Enchanted Floating Sky-Citadel (`#marketScene`) Inspection

- Sculpted octagonal Royal Keep, 4 cylindrical watchtowers with conical tiled roofs and gilded collars, flying buttresses, arched Cathedral Gatehouse & lantern-lit stone bridge, tapering craggy sky-island with cyan crystal veins & floating rock debris, 2 orbiting satellite shrine islets, cascading waterfalls, layered pine groves, drifting clouds, fireflies, and ringed planet cosmos.
- Procedural `CanvasTexture` PBR maps (carved ashlar stone + bump, scalloped slate shingles + bump, faceted cliff rock, emerald meadow) + procedural PMREM studio reflections on hardware GPUs.
- Interactive pointer parallax + smooth 360° continuous orbit + software-WebGL pacing (`setTimeout(..., 260)`) + full GPU resource disposal on route exit.

---

## 4. Responsive & Viewport Matrix

| Viewport | Routes Checked | Horizontal Overflow (`scrollWidth - innerWidth`) | Visual Result |
|---|---|---|---|
| Desktop `1440×900` | `#home`, `#market`, `#dashboard`, `#stream`, `#lab`, `#tutor`, `#activity`, `#account` | `0px` (all routes `<= 0`) | Clean hierarchy, crisp spacing, unobstructed hiker backdrop, balanced 3-card tool trio, crisp `AS` monogram. |
| Mobile `390×844` | `#home` (Hero + Meadow Flashcards), `#market`, `#stream`, `#account`, `#dashboard`, `#lab`, `#tutor`, `#activity` | `0px` (all 8 routes `<= 0`) | Hero title clears top nav; Meadow Flashcard dock wraps cleanly; single-column reflow across cards and forms. |

---

## 5. Key Files Updated

- `metadata.json`, `members.cjs`, `tutor-handler.cjs`, `server.js`, `workspace-logic.js`, `live.js`, `app.js`, `universe.js`, `universe.css`, `assets/castle.js`, `tutor.test.cjs`, `members.test.cjs`, `workspace.test.cjs`, `docs/qa-report.md`


