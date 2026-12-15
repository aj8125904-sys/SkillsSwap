'use strict';
(function (root) {
  function deriveMilestones({ ownSessions = [], teachingSessions = [], reviewsGiven = 0 } = {}) {
    const bookedCount = ownSessions.length;
    const completedLearner = ownSessions.filter(b => b.status === 'Completed').length;
    const completedTaught = teachingSessions.filter(b => b.status === 'Completed').length;
    const ratedCount = Number.isFinite(reviewsGiven) && reviewsGiven > 0
      ? reviewsGiven
      : ownSessions.filter(b => Number(b.stars) > 0).length;

    const statusFor = (count, target) => {
      if (count <= 0) return { state: 'not_started', label: 'Not started' };
      if (count >= target) return { state: 'unlocked', label: target === 1 ? 'Unlocked · ' + count : 'Unlocked · ' + count + '/' + target };
      return { state: 'in_progress', label: 'In progress · ' + count + '/' + target };
    };

    const defs = [
      { id: 'first-booking', title: 'First booking', count: bookedCount, target: 1, hint: 'Book your first open slot in Marketplace.' },
      { id: 'first-lesson', title: 'First lesson', count: completedLearner, target: 1, hint: 'Complete a booked peer session.' },
      { id: 'first-taught', title: 'First class taught', count: completedTaught, target: 1, hint: 'Teach a peer and mark it Completed after start.' },
      { id: 'first-review', title: 'First review', count: ratedCount, target: 1, hint: 'Rate a completed session from 1 to 5 stars.' },
      { id: 'active-learner', title: 'Active learner · 5 lessons', count: completedLearner, target: 5, hint: 'Complete 5 peer lessons to unlock.' }
    ];

    return defs.map(d => {
      const st = statusFor(d.count, d.target);
      return { ...d, state: st.state, statusLabel: st.label };
    });
  }

  function sanitizeDetail(text, max = 140) {
    return String(text || '').replace(/\s+/g, ' ').trim().slice(0, max);
  }

  function coalesceHistoryEvent(history, event, windowMs = 60000) {
    const list = Array.isArray(history) ? history.slice() : [];
    const now = Number(event.at) || Date.now();
    const clean = {
      id: String(event.id || ('act-' + now.toString(36) + '-' + Math.random().toString(36).slice(2, 6))).slice(0, 64),
      type: String(event.type || 'study').slice(0, 30),
      category: String(event.category || event.type || 'study').slice(0, 24),
      title: sanitizeDetail(event.title, 150),
      detail: sanitizeDetail(event.detail, 200),
      skill: sanitizeDetail(event.skill || '', 80),
      route: String(event.route || '').slice(0, 40),
      at: now
    };
    if (!clean.title) return list;

    const top = list[0];
    if (
      top &&
      top.type === clean.type &&
      top.title === clean.title &&
      top.skill === clean.skill &&
      Math.abs(now - Number(top.at || 0)) <= windowMs
    ) {
      list[0] = { ...top, detail: clean.detail || top.detail, at: now };
      return list;
    }
    list.unshift(clean);
    return list.slice(0, 120);
  }

  function buildActivityFeed({ state, userIndex, studyHistory = [], dismissedIds = [], filter = 'All', offerLookup }) {
    const dismissed = new Set(Array.isArray(dismissedIds) ? dismissedIds : []);
    const getOffer = offerLookup || (id => (state?.offers || []).find(o => o.id === id) || { title: 'Skill session' });
    const items = [];

    if (state && Array.isArray(state.entries)) {
      for (let i = 0; i < state.entries.length; i++) {
        const e = state.entries[i];
        const entryOwner = e.u ?? e.user;
        if (entryOwner !== userIndex) continue;
        const id = 'ledger-' + e.id + '-' + e.type + '-' + e.at;
        const title = getOffer(e.offer).title;
        const cat = e.type === 'Booking' ? 'Booking' : 'Wallet';
        items.push({
          id,
          source: 'ledger',
          category: cat,
          type: e.type,
          title: e.type + ' · ' + title,
          detail: (e.amount > 0 ? '+' : '') + e.amount + ' credit' + (Math.abs(e.amount) === 1 ? '' : 's') + ' · ' + e.id,
          skill: title,
          route: e.type === 'Booking' ? 'sessions' : 'wallet',
          at: Number(e.at) || 0
        });
      }
    }

    if (state && Array.isArray(state.sessions)) {
      for (const b of state.sessions) {
        if (b.user === userIndex && b.stars) {
          const title = getOffer(b.offer).title;
          items.push({
            id: 'review-' + b.id,
            source: 'review',
            category: 'Reviews',
            type: 'Review',
            title: 'Rated ' + b.stars + '★ · ' + title,
            detail: b.id + ' · Rating recorded on offer',
            skill: title,
            route: 'sessions',
            at: Number(b.ratedAt || b.start) || 0
          });
        }
      }
    }

    const catMap = {
      video: 'SkillStream',
      deck: 'SkillLab',
      flashcard: 'SkillLab',
      quiz: 'SkillLab',
      notebook: 'SkillLab',
      code: 'SkillLab',
      whiteboard: 'SkillLab',
      tutor: 'NEXUS AI',
      booking: 'Booking',
      session: 'Booking',
      offer: 'Mentor Desk',
      review: 'Reviews',
      wallet: 'Wallet',
      auth: 'Account'
    };

    for (const h of Array.isArray(studyHistory) ? studyHistory : []) {
      if (!h || !h.id) continue;
      // Skip legacy duplicate booking/session/review rows already synthesized from ledger
      if (['booking', 'session', 'review'].includes(h.type) && !h.route) continue;
      items.push({
        id: h.id,
        source: 'study',
        category: h.category && ['Booking', 'Wallet', 'Mentor Desk', 'Reviews', 'SkillStream', 'SkillLab', 'NEXUS AI', 'Account'].includes(h.category)
          ? h.category
          : (catMap[h.type] || 'Study'),
        type: h.type || 'study',
        title: h.title || 'Study activity',
        detail: h.detail || '',
        skill: h.skill || '',
        route: h.route || (h.type === 'video' ? 'stream' : h.type === 'tutor' ? 'tutor' : ['deck', 'flashcard', 'quiz', 'notebook', 'code', 'whiteboard'].includes(h.type) ? 'lab' : 'dashboard'),
        at: Number(h.at) || 0
      });
    }

    const visible = items
      .filter(it => !dismissed.has(it.id))
      .sort((a, b) => b.at - a.at);

    if (!filter || filter === 'All') return visible;
    return visible.filter(it => it.category === filter);
  }

  function observePlaybackTick(videoState, { currentTime, duration, playerState, dtSec = 0 }) {
    const next = {
      notes: String(videoState?.notes || ''),
      position: Math.max(0, Math.floor(Number(videoState?.position) || 0)),
      watchedSec: Math.max(0, Number(videoState?.watchedSec) || 0),
      progress: Math.max(0, Math.min(100, Number(videoState?.progress) || 0)),
      completed: Boolean(videoState?.completed),
      startedAt: videoState?.startedAt || Date.now()
    };
    const dur = Number(duration) || 0;
    const t = Math.max(0, Math.min(dur || Infinity, Number(currentTime) || 0));

    // Only credit watched time during active playback (playerState === 1) or ended (0)
    // Seeking alone updates position but NEVER inflates watchedSec or progress!
    if (playerState === 1 && dtSec > 0 && dtSec <= 5) {
      next.watchedSec = Math.min(dur || Infinity, next.watchedSec + dtSec);
    }
    if (playerState === 0 && dur > 0) {
      next.position = 0;
      next.watchedSec = Math.max(next.watchedSec, dur);
      next.completed = true;
      next.progress = 100;
      return next;
    }

    next.position = Math.floor(t);
    if (dur > 0 && !next.completed) {
      next.progress = Math.min(99, Math.round((next.watchedSec / dur) * 100));
    }
    return next;
  }

  function markVideoComplete(videoState, duration = 0) {
    return {
      notes: String(videoState?.notes || ''),
      position: 0,
      watchedSec: Math.max(Number(videoState?.watchedSec) || 0, Number(duration) || 0),
      progress: 100,
      completed: true,
      startedAt: videoState?.startedAt || Date.now()
    };
  }

  function mergeTranscript(baseText, capturedText) {
    const captured = String(capturedText || '').trim();
    const base = String(baseText || '').trim();
    if (!captured) return { ok: false, text: base, captured: '' };
    return { ok: true, text: base ? base + ' ' + captured : captured, captured };
  }

  function validateCarouselPaging({ scrollLeft, scrollWidth, clientWidth, itemCount, stepWidth }) {
    const total = Math.max(1, Number(itemCount) || 1);
    const maxScroll = Math.max(0, (Number(scrollWidth) || 0) - (Number(clientWidth) || 0));
    const cur = Math.max(0, Math.min(maxScroll, Number(scrollLeft) || 0));
    const atStart = cur <= 2;
    const atEnd = maxScroll <= 2 || (maxScroll - cur) <= 4;
    let index = 1;
    if (atEnd) index = total;
    else if (stepWidth > 0) index = Math.min(total, 1 + Math.round(cur / stepWidth));
    return { index, total, atStart, atEnd, maxScroll };
  }

  function parseYouTubeUrl(raw) {
    const str = String(raw || '').trim();
    if (!str) return null;
    if (/^[\w-]{11}$/.test(str)) return { id: str, start: 0 };

    const extractTime = params => {
      const t = String(params.get('t') || params.get('start') || '').trim();
      if (!t) return 0;
      const parts = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/i);
      if (!parts) return 0;
      return Math.min(86400, (+parts[1] || 0) * 3600 + (+parts[2] || 0) * 60 + (+parts[3] || 0));
    };

    const match = str.match(/https?:\/\/[^\s"'<>]+/i);
    let candidate = (match ? match[0] : str).replace(/[),.;!?]+$/, '');
    if (!/^https?:\/\//i.test(candidate)) candidate = 'https://' + candidate;

    let url;
    try {
      url = new URL(candidate);
    } catch {
      return null;
    }
    if (!['https:', 'http:'].includes(url.protocol)) return null;

    let host = url.hostname.toLowerCase().replace(/^(www|m|music|mobile|studio)\./, '');
    let start = extractTime(url.searchParams);

    // Handle YouTube attribution_link?u=/watch%3Fv%3D...
    if (host === 'youtube.com' && url.pathname === '/attribution_link' && url.searchParams.get('u')) {
      try {
        const inner = new URL(url.searchParams.get('u'), 'https://www.youtube.com');
        url = inner;
        start = start || extractTime(inner.searchParams);
      } catch {}
    }

    let id = null;
    if (host === 'youtu.be') {
      id = url.pathname.split('/').filter(Boolean)[0] || null;
    } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      id =
        url.searchParams.get('v') ||
        url.pathname.match(/^\/(?:embed|shorts|live|watch|video|v|e)\/([^/?#]+)/)?.[1] ||
        null;
    }

    if (id && /^[\w-]{11}$/.test(id)) return { id, start };
    return null;
  }

  function rankMentors(state, names = [], { now = Date.now(), sortBy = 'overall' } = {}) {
    const memberNames = Array.isArray(names) && names.length ? names : (Array.isArray(state?.names) ? state.names : []);
    const offers = Array.isArray(state?.offers) ? state.offers : [];
    const sessions = Array.isArray(state?.sessions) ? state.sessions : [];
    const reviewPool = Array.isArray(state?.reviews) ? state.reviews : sessions;
    const overlap = (a, d, b, f) => a < b + f * 60000 && b < a + d * 60000;

    const isOccupied = (o, start) =>
      sessions.some(
        b =>
          b.status !== 'Cancelled' &&
          (b.mentor === o.mentor || b.user === o.mentor) &&
          overlap(b.start, b.duration, start, o.duration)
      );

    const rows = memberNames.map((name, i) => {
      const taught = Number.isFinite(state?.counts?.[i])
        ? state.counts[i]
        : sessions.filter(b => b.mentor === i && b.status === 'Completed').length;

      const creditsEarned = Number.isFinite(state?.earned?.[i])
        ? state.earned[i]
        : sessions
            .filter(b => b.mentor === i && b.status === 'Completed')
            .reduce((sum, b) => sum + (Number(b.cost) || 0), 0);

      const votes = reviewPool.filter(b => b.mentor === i && Number(b.stars) > 0);
      const reviewCount = votes.length;
      const avgRating = reviewCount
        ? votes.reduce((sum, b) => sum + Number(b.stars), 0) / reviewCount
        : 0;
      const roundedRating = Math.round(avgRating * 10000) / 10000;

      const myOffers = offers.filter(o => !o.archived && o.mentor === i);
      const activeOffers = myOffers.length;
      const openSlots = myOffers.reduce((count, o) => {
        const slots = Array.isArray(o.slots) ? o.slots : [];
        return count + slots.filter(t => t > now && !isOccupied(o, t)).length;
      }, 0);

      return {
        i,
        name: String(name || ''),
        taught,
        avgRating: roundedRating,
        reviewCount,
        creditsEarned,
        activeOffers,
        openSlots
      };
    });

    const comparators = {
      overall: (a, b) =>
        b.taught - a.taught ||
        b.avgRating - a.avgRating ||
        b.reviewCount - a.reviewCount ||
        b.creditsEarned - a.creditsEarned ||
        b.openSlots - a.openSlots ||
        b.activeOffers - a.activeOffers ||
        a.name.localeCompare(b.name),
      rating: (a, b) =>
        b.avgRating - a.avgRating ||
        b.reviewCount - a.reviewCount ||
        b.taught - a.taught ||
        b.creditsEarned - a.creditsEarned ||
        b.openSlots - a.openSlots ||
        a.name.localeCompare(b.name),
      credits: (a, b) =>
        b.creditsEarned - a.creditsEarned ||
        b.taught - a.taught ||
        b.avgRating - a.avgRating ||
        b.reviewCount - a.reviewCount ||
        b.openSlots - a.openSlots ||
        a.name.localeCompare(b.name),
      slots: (a, b) =>
        b.openSlots - a.openSlots ||
        b.activeOffers - a.activeOffers ||
        b.avgRating - a.avgRating ||
        b.taught - a.taught ||
        b.creditsEarned - a.creditsEarned ||
        a.name.localeCompare(b.name)
    };

    const cmp = comparators[sortBy] || comparators.overall;
    rows.sort(cmp);

    const perfKey = r =>
      [r.taught, Math.round(r.avgRating * 100), r.reviewCount, r.creditsEarned, r.openSlots, r.activeOffers].join('|');

    for (let idx = 0; idx < rows.length; idx++) {
      if (idx > 0 && perfKey(rows[idx]) === perfKey(rows[idx - 1])) {
        rows[idx].rank = rows[idx - 1].rank;
        rows[idx].tied = true;
        rows[idx - 1].tied = true;
      } else {
        rows[idx].rank = idx + 1;
        rows[idx].tied = false;
      }
    }

    return rows;
  }

  const api = {
    deriveMilestones,
    coalesceHistoryEvent,
    buildActivityFeed,
    observePlaybackTick,
    markVideoComplete,
    mergeTranscript,
    validateCarouselPaging,
    parseYouTubeUrl,
    rankMentors
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WorkspaceLogic = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
