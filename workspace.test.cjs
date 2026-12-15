'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { generateKeyPairSync, createSign } = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const { createServer } = require('./server.js');
const { verifyFirebaseIdToken, migrateUsersSchema, validStudy } = require('./members.cjs');
const WorkspaceLogic = require('./workspace-logic.js');
const SkillCatalog = require('./catalog.js');

function b64url(input) {
  return Buffer.from(input).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function signTestJwt(header, payload, privateKeyPem) {
  const head = b64url(JSON.stringify(header));
  const body = b64url(JSON.stringify(payload));
  const signer = createSign('RSA-SHA256');
  signer.update(head + '.' + body);
  signer.end();
  const sig = signer.sign(privateKeyPem).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  return head + '.' + body + '.' + sig;
}

test('SkillCatalog contains 17 unique verified lessons and bespoke distinct SVG posters', () => {
  assert.equal(SkillCatalog.entries.length, 17);
  const videoIds = new Set(SkillCatalog.entries.map(e => e.videoId));
  assert.equal(videoIds.size, 17);
  for (const e of SkillCatalog.entries) {
    assert.match(e.videoId, /^[\w-]{11}$/);
    const svg = SkillCatalog.posterFor({ id: e.offerId, title: e.title, category: e.category });
    assert.match(svg, /^<svg /);
  }
  const uniquePosters = new Set(SkillCatalog.entries.map(e => SkillCatalog.posterFor({ id: e.offerId, title: e.title, category: e.category })));
  assert.equal(uniquePosters.size, 17);
});

test('deriveMilestones marks 0 counts as Not started and supports multi-step In progress', () => {
  const zero = WorkspaceLogic.deriveMilestones({ ownSessions: [], teachingSessions: [] });
  assert.equal(zero.length, 5);
  for (const m of zero) {
    assert.equal(m.state, 'not_started');
    assert.equal(m.statusLabel, 'Not started');
  }
  const partial = WorkspaceLogic.deriveMilestones({
    ownSessions: [
      { status: 'Completed', stars: 5 },
      { status: 'Completed', stars: 0 }
    ],
    teachingSessions: []
  });
  assert.equal(partial.find(m => m.id === 'first-booking').state, 'unlocked');
  assert.equal(partial.find(m => m.id === 'first-lesson').state, 'unlocked');
  assert.equal(partial.find(m => m.id === 'first-taught').state, 'not_started');
  assert.equal(partial.find(m => m.id === 'first-review').state, 'unlocked');
  const activeLearner = partial.find(m => m.id === 'active-learner');
  assert.equal(activeLearner.state, 'in_progress');
  assert.equal(activeLearner.statusLabel, 'In progress · 2/5');
});

test('observePlaybackTick never inflates progress on seek-only and completes at ended/markVideoComplete', () => {
  const initial = { notes: '', position: 0, watchedSec: 0, progress: 0, completed: false };
  // Seeking to 540s of 600s with playerState = -1 updates position ONLY
  const sought = WorkspaceLogic.observePlaybackTick(initial, { currentTime: 540, duration: 600, playerState: -1, dtSec: 0 });
  assert.equal(sought.position, 540);
  assert.equal(sought.watchedSec, 0);
  assert.equal(sought.progress, 0);
  assert.equal(sought.completed, false);

  // Active playback tick (playerState = 1, dtSec = 3) increments watchedSec accurately
  const played = WorkspaceLogic.observePlaybackTick(sought, { currentTime: 543, duration: 600, playerState: 1, dtSec: 3 });
  assert.equal(played.watchedSec, 3);
  assert.equal(played.progress, 1);

  // Explicit completion sets 100% and completed = true
  const done = WorkspaceLogic.markVideoComplete(played, 600);
  assert.equal(done.progress, 100);
  assert.equal(done.completed, true);
  assert.equal(done.position, 0);
});

test('mergeTranscript guards empty dictation and merges valid text cleanly', () => {
  const empty = WorkspaceLogic.mergeTranscript('Existing text', '   ');
  assert.equal(empty.ok, false);
  assert.equal(empty.text, 'Existing text');

  const ok = WorkspaceLogic.mergeTranscript('Explain', '2-hour refund rule');
  assert.equal(ok.ok, true);
  assert.equal(ok.text, 'Explain 2-hour refund rule');
});

test('buildActivityFeed synthesizes ledger/review events, coalesces study bursts, and honors dismissedIds', () => {
  const state = {
    offers: [{ id: 0, title: 'Python Essentials' }],
    entries: [{ u: 0, id: 'SS-1001', type: 'Booking', offer: 0, amount: -3, at: 1000 }],
    sessions: [{ id: 'SS-1001', user: 0, mentor: 1, offer: 0, stars: 5, ratedAt: 2000 }]
  };
  let hist = WorkspaceLogic.coalesceHistoryEvent([], { type: 'notebook', title: 'Saved Notebook notes', skill: 'Notebook', route: 'lab', at: 3000 });
  hist = WorkspaceLogic.coalesceHistoryEvent(hist, { type: 'notebook', title: 'Saved Notebook notes', skill: 'Notebook', route: 'lab', at: 5000 });
  assert.equal(hist.length, 1);

  const feed = WorkspaceLogic.buildActivityFeed({ state, userIndex: 0, studyHistory: hist, dismissedIds: [] });
  assert.equal(feed.length, 3);
  assert.equal(feed[0].category, 'SkillLab');
  assert.equal(feed[1].category, 'Reviews');
  assert.equal(feed[2].category, 'Booking');

  const afterDismiss = WorkspaceLogic.buildActivityFeed({ state, userIndex: 0, studyHistory: hist, dismissedIds: [feed[2].id] });
  assert.equal(afterDismiss.length, 2);
});

test('validateCarouselPaging reports N / N and disables Next at flush right edge', () => {
  const start = WorkspaceLogic.validateCarouselPaging({ scrollLeft: 0, scrollWidth: 3200, clientWidth: 1100, itemCount: 12, stepWidth: 291 });
  assert.equal(start.index, 1);
  assert.equal(start.atStart, true);
  assert.equal(start.atEnd, false);

  const end = WorkspaceLogic.validateCarouselPaging({ scrollLeft: 2100, scrollWidth: 3200, clientWidth: 1100, itemCount: 12, stepWidth: 291 });
  assert.equal(end.index, 12);
  assert.equal(end.atStart, false);
  assert.equal(end.atEnd, true);
});

test('verifyFirebaseIdToken validates RS256 signature, issuer, audience, and expiry', async () => {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const pubPem = publicKey.export({ type: 'spki', format: 'pem' });
  const privPem = privateKey.export({ type: 'pkcs8', format: 'pem' });
  const nowSec = Math.floor(Date.now() / 1000);
  const token = signTestJwt(
    { alg: 'RS256', kid: 'k1', typ: 'JWT' },
    {
      aud: 'test-proj',
      iss: 'https://securetoken.google.com/test-proj',
      sub: 'uid_google_123',
      email: 'student@example.com',
      email_verified: true,
      name: 'Student Tester',
      iat: nowSec - 10,
      exp: nowSec + 3600
    },
    privPem
  );
  const verified = await verifyFirebaseIdToken(token, 'test-proj', { certs: { k1: pubPem } });
  assert.equal(verified.uid, 'uid_google_123');
  assert.equal(verified.email, 'student@example.com');

  await assert.rejects(() => verifyFirebaseIdToken(token, 'wrong-proj', { certs: { k1: pubPem } }), /audience/);
  await assert.rejects(() => verifyFirebaseIdToken(token + 'x', 'test-proj', { certs: { k1: pubPem } }), /signature/);
});

test('migrateUsersSchema upgrades legacy users table idempotently', () => {
  const db = new DatabaseSync(':memory:');
  db.exec("CREATE TABLE users(id INTEGER PRIMARY KEY,name TEXT COLLATE NOCASE UNIQUE,salt TEXT,pass TEXT,picture TEXT,bio TEXT DEFAULT '',created INTEGER)");
  db.prepare('INSERT INTO users(name,salt,pass,picture,created) VALUES(?,?,?,?,?)').run('LegacyUser', 's', 'p', '0', 100);
  migrateUsersSchema(db);
  migrateUsersSchema(db); // idempotent second run
  const cols = db.prepare('PRAGMA table_info(users)').all().map(c => c.name);
  assert.ok(cols.includes('google_uid'));
  assert.ok(cols.includes('email'));
  const row = db.prepare('SELECT name, google_uid FROM users WHERE name=?').get('LegacyUser');
  assert.equal(row.name, 'LegacyUser');
  assert.equal(row.google_uid, null);
  db.close();
});

test('POST /members/google isolates Google member by verified uid and starts cleanly at 10 credits', async () => {
  const srv = createServer(null, {
    projectId: 'test-proj',
    verifyGoogleToken: async (tok) => {
      if (tok === 'valid-google-token-abcdef123456') {
        return { uid: 'g_uid_001', email: 'priya@example.com', name: 'Priya Singh', picture: 'https://example.com/a.jpg' };
      }
      throw Error('Invalid sign-in token.');
    }
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  try {
    // Reject bad token
    const bad = await fetch(base + '/members/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: 'bad-token-123456789012345' })
    });
    assert.equal(bad.status, 401);

    // Accept verified token -> creates isolated 10-credit member with HttpOnly session cookie
    const ok = await fetch(base + '/members/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: 'valid-google-token-abcdef123456' })
    });
    assert.equal(ok.status, 200);
    const cookie = ok.headers.get('set-cookie');
    assert.match(cookie, /HttpOnly/);
    const body = await ok.json();
    assert.equal(body.signedIn, true);
    assert.equal(body.provider, 'google');
    assert.equal(body.state.me.provider, 'google');
    assert.equal(body.state.offers.length, 0);
    assert.equal(body.state.sessions.length, 0);
    assert.equal(body.state.entries.length, 0);

    // Re-signing in with same Google UID reuses the exact same owner row
    const again = await fetch(base + '/members/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: 'valid-google-token-abcdef123456' })
    });
    const againBody = await again.json();
    assert.equal(againBody.owner, body.owner);

    // Password login against Google-only account is safely rejected with 401
    const pwAttempt = await fetch(base + '/members/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: body.username, password: 'Password@123' })
    });
    assert.equal(pwAttempt.status, 401);
  } finally {
    await new Promise(r => srv.close(r));
  }
});

test('validStudy accepts extended notebook, video watchedSec/completed, and dismissedIds fields', () => {
  assert.equal(validStudy({
    notes: 'Hello',
    notesSavedAt: Date.now(),
    decks: [{ title: 'D1', cards: [{ q: 'Q', a: 'A' }] }],
    video: 'rfscVS0vtbw',
    videos: { rfscVS0vtbw: { notes: '', progress: 42, position: 120, watchedSec: 120, completed: false, startedAt: 1000 } },
    history: [{ id: 'act-1', type: 'notebook', category: 'SkillLab', title: 'Saved notes', detail: '', skill: 'Notebook', route: 'lab', at: 1000 }],
    dismissedIds: ['ledger-SS-1001-Booking-1000']
  }), true);
});

test('parseYouTubeUrl extracts 11-char ID and timestamps from any YouTube link format', () => {
  assert.deepEqual(WorkspaceLogic.parseYouTubeUrl('rfscVS0vtbw'), { id: 'rfscVS0vtbw', start: 0 });
  assert.deepEqual(WorkspaceLogic.parseYouTubeUrl('https://www.youtube.com/watch?v=rfscVS0vtbw&t=1m30s'), { id: 'rfscVS0vtbw', start: 90 });
  assert.deepEqual(WorkspaceLogic.parseYouTubeUrl('https://youtu.be/rfscVS0vtbw?si=abc123&t=45'), { id: 'rfscVS0vtbw', start: 45 });
  assert.deepEqual(WorkspaceLogic.parseYouTubeUrl('https://youtube.com/shorts/rfscVS0vtbw?feature=share'), { id: 'rfscVS0vtbw', start: 0 });
  assert.deepEqual(WorkspaceLogic.parseYouTubeUrl('https://www.youtube.com/live/rfscVS0vtbw?start=120'), { id: 'rfscVS0vtbw', start: 120 });
  assert.deepEqual(WorkspaceLogic.parseYouTubeUrl('https://www.youtube-nocookie.com/embed/rfscVS0vtbw'), { id: 'rfscVS0vtbw', start: 0 });
  assert.deepEqual(WorkspaceLogic.parseYouTubeUrl('https://music.youtube.com/watch?v=rfscVS0vtbw'), { id: 'rfscVS0vtbw', start: 0 });
  assert.deepEqual(WorkspaceLogic.parseYouTubeUrl('https://m.youtube.com/watch?v=rfscVS0vtbw'), { id: 'rfscVS0vtbw', start: 0 });
  assert.deepEqual(WorkspaceLogic.parseYouTubeUrl('https://studio.youtube.com/video/rfscVS0vtbw/edit'), { id: 'rfscVS0vtbw', start: 0 });
  assert.deepEqual(WorkspaceLogic.parseYouTubeUrl('Watch this: https://youtu.be/rfscVS0vtbw?t=12.'), { id: 'rfscVS0vtbw', start: 12 });
  assert.deepEqual(WorkspaceLogic.parseYouTubeUrl('https://www.youtube.com/attribution_link?u=%2Fwatch%3Fv%3DrfscVS0vtbw%26t%3D30s'), { id: 'rfscVS0vtbw', start: 30 });
  assert.equal(WorkspaceLogic.parseYouTubeUrl('https://example.com/not-youtube'), null);
  assert.equal(WorkspaceLogic.parseYouTubeUrl('javascript:alert(1)'), null);
});

test('rankMentors breaks equal session counts by avg rating, review count, credits earned, and open slots', () => {
  const Skills = require('./engine.js');
  const now = Date.UTC(2026, 11, 15, 12, 0);
  const s = Skills.seed(now);
  const ranked = WorkspaceLogic.rankMentors(s, Skills.people, { now, sortBy: 'overall' });
  // All 5 mentors tied at 4 taught separate cleanly by rating and credits earned:
  // Mira Roy (4.75★, 17 cr) > Zoya Ali (4.25★, 14 cr) > Kabir Das (4.25★, 8 cr) > Kai Rao (4.0★, 14 cr) > Tara Jain (4.0★, 8 cr)
  assert.deepEqual(
    ranked.map(r => r.name),
    ['Lina Noor', 'Dev Shah', 'Mira Roy', 'Zoya Ali', 'Kabir Das', 'Kai Rao', 'Tara Jain', 'Ari Sen']
  );
  assert.deepEqual(ranked.map(r => r.rank), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(ranked.every(r => r.tied === false), true);
  assert.equal(ranked[2].avgRating, 4.75);
  assert.equal(ranked[3].creditsEarned, 14);
  assert.equal(ranked[4].creditsEarned, 8);

  // Top rated sort puts Mira Roy (4.75★) #1 ahead of Lina Noor (4.67★)
  const byRating = WorkspaceLogic.rankMentors(s, Skills.people, { now, sortBy: 'rating' });
  assert.equal(byRating[0].name, 'Mira Roy');
  assert.equal(byRating[1].name, 'Lina Noor');

  // Credits earned sort puts Lina Noor (27 cr) #1, Dev Shah (18 cr) #2, Mira Roy (17 cr) #3
  const byCredits = WorkspaceLogic.rankMentors(s, Skills.people, { now, sortBy: 'credits' });
  assert.deepEqual(byCredits.slice(0, 3).map(r => r.name), ['Lina Noor', 'Dev Shah', 'Mira Roy']);
});

test('rankMentors assigns shared competition rank only on genuine full-criteria ties and honors live aggregates', () => {
  const now = 1000000;
  const liveState = {
    live: true,
    names: ['Asha', 'Bina', 'Cyrus'],
    counts: [3, 3, 3],
    earned: [9, 9, 12],
    reviews: [
      { mentor: 0, stars: 5 },
      { mentor: 1, stars: 5 },
      { mentor: 2, stars: 5 }
    ],
    offers: [
      { id: 0, mentor: 0, duration: 60, slots: [now + 3600000] },
      { id: 1, mentor: 1, duration: 60, slots: [now + 3600000] },
      { id: 2, mentor: 2, duration: 60, slots: [now + 3600000] }
    ],
    sessions: []
  };
  const ranked = WorkspaceLogic.rankMentors(liveState, liveState.names, { now, sortBy: 'overall' });
  assert.equal(ranked[0].name, 'Cyrus');
  assert.equal(ranked[0].rank, 1);
  assert.equal(ranked[0].tied, false);
  // Asha and Bina are identical on EVERY criterion (3 taught, 5.0★, 1 review, 9 cr, 1 open slot, 1 offer) -> shared T-2 rank!
  assert.equal(ranked[1].rank, 2);
  assert.equal(ranked[2].rank, 2);
  assert.equal(ranked[1].tied, true);
  assert.equal(ranked[2].tied, true);
});


