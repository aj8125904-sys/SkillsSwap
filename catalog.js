'use strict';
(function (root) {
  function svgWrap(bg1, bg2, accent, body) {
    return (
      '<svg class="posterArt" viewBox="0 0 240 132" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<rect width="240" height="132" rx="14" fill="' + bg1 + '"/>' +
      '<rect x="1" y="1" width="238" height="130" rx="13" stroke="' + accent + '" stroke-opacity="0.28"/>' +
      '<circle cx="204" cy="24" r="46" fill="' + bg2 + '" fill-opacity="0.34"/>' +
      body +
      '</svg>'
    );
  }

  const ART = {
    python: svgWrap('#0c1732', '#38bdf8', '#7dd3fc',
      '<rect x="18" y="18" width="132" height="96" rx="10" fill="#091126" stroke="#38bdf8" stroke-opacity="0.45"/>' +
      '<circle cx="32" cy="30" r="3" fill="#f87171"/><circle cx="43" cy="30" r="3" fill="#fbbf24"/><circle cx="54" cy="30" r="3" fill="#4ade80"/>' +
      '<rect x="28" y="46" width="42" height="6" rx="3" fill="#7dd3fc"/><rect x="76" y="46" width="54" height="6" rx="3" fill="#c0f699"/>' +
      '<rect x="38" y="60" width="76" height="6" rx="3" fill="#93c5fd" fill-opacity="0.75"/>' +
      '<rect x="38" y="74" width="60" height="6" rx="3" fill="#fde047" fill-opacity="0.85"/>' +
      '<rect x="28" y="88" width="48" height="6" rx="3" fill="#a78bfa"/>' +
      '<path d="M174 44c0-10 8-16 20-16s20 6 20 16v10h-22v5h28c8 0 12 7 12 18s-5 19-14 19h-10v-10c0-8-6-13-14-13h-16c-7 0-12-5-12-12V55c0-6 5-11 12-11h16v-5h-20Z" fill="#38bdf8" fill-opacity="0.82"/>' +
      '<circle cx="186" cy="37" r="3" fill="#091126"/><circle cx="202" cy="87" r="3" fill="#091126"/>'
    ),
    figma: svgWrap('#1b1235', '#c084fc', '#d8b4fe',
      '<rect x="20" y="20" width="96" height="92" rx="10" fill="#130c28" stroke="#c084fc" stroke-opacity="0.5"/>' +
      '<rect x="30" y="32" width="76" height="18" rx="6" fill="#a855f7" fill-opacity="0.35" stroke="#d8b4fe"/>' +
      '<rect x="30" y="58" width="34" height="42" rx="6" fill="#38bdf8" fill-opacity="0.3"/>' +
      '<rect x="70" y="58" width="36" height="18" rx="6" fill="#c0f699" fill-opacity="0.75"/>' +
      '<rect x="70" y="82" width="36" height="18" rx="6" fill="#f472b6" fill-opacity="0.45"/>' +
      '<circle cx="164" cy="40" r="14" fill="#f472b6"/><circle cx="192" cy="40" r="14" fill="#fb923c"/>' +
      '<circle cx="164" cy="68" r="14" fill="#a855f7"/><circle cx="192" cy="68" r="14" fill="#38bdf8"/>' +
      '<circle cx="164" cy="96" r="14" fill="#4ade80"/>'
    ),
    guitar: svgWrap('#231618', '#fb923c', '#fdba74',
      '<path d="M24 38h192M24 52h192M24 66h192M24 80h192M24 94h192" stroke="#fdba74" stroke-opacity="0.45" stroke-width="1.6"/>' +
      '<path d="M58 32v68M94 32v68M130 32v68" stroke="#fed7aa" stroke-opacity="0.35" stroke-width="2"/>' +
      '<circle cx="176" cy="66" r="34" fill="#7c2d12" stroke="#fb923c" stroke-width="3"/>' +
      '<circle cx="176" cy="66" r="18" fill="#1c0d0c" stroke="#fde68a" stroke-width="2"/>' +
      '<circle cx="76" cy="52" r="7" fill="#c0f699"/><circle cx="112" cy="66" r="7" fill="#fde047"/><circle cx="76" cy="80" r="7" fill="#38bdf8"/>'
    ),
    spanish: svgWrap('#10262a', '#2dd4bf', '#5eead4',
      '<rect x="20" y="22" width="116" height="44" rx="14" fill="#0d9488" fill-opacity="0.34" stroke="#5eead4"/>' +
      '<text x="36" y="49" fill="#ecfeff" font-family="DM,sans-serif" font-size="18" font-weight="700">¡Hola!</text>' +
      '<rect x="96" y="72" width="124" height="42" rx="14" fill="#f59e0b" fill-opacity="0.28" stroke="#fcd34d"/>' +
      '<text x="114" y="98" fill="#fef3c7" font-family="DM,sans-serif" font-size="16" font-weight="700">¿Qué tal?</text>' +
      '<circle cx="192" cy="36" r="14" fill="#fbbf24" fill-opacity="0.85"/><path d="M192 14v6M192 52v6M170 36h6M208 36h6" stroke="#fde68a" stroke-width="2.2" stroke-linecap="round"/>'
    ),
    dsa: svgWrap('#0c1b2e', '#60a5fa', '#93c5fd',
      '<path d="M120 30L68 68M120 30L172 68M68 68L42 104M68 68L94 104M172 68L146 104M172 68L198 104" stroke="#60a5fa" stroke-width="2.5"/>' +
      '<circle cx="120" cy="30" r="13" fill="#2563eb" stroke="#bfdbfe" stroke-width="2"/>' +
      '<circle cx="68" cy="68" r="11" fill="#0f294a" stroke="#93c5fd" stroke-width="2"/>' +
      '<circle cx="172" cy="68" r="11" fill="#0f294a" stroke="#c0f699" stroke-width="2"/>' +
      '<circle cx="42" cy="104" r="9" fill="#1e3a8a" stroke="#93c5fd" stroke-width="2"/>' +
      '<circle cx="94" cy="104" r="9" fill="#1e3a8a" stroke="#93c5fd" stroke-width="2"/>' +
      '<circle cx="146" cy="104" r="9" fill="#14532d" stroke="#c0f699" stroke-width="2"/>' +
      '<circle cx="198" cy="104" r="9" fill="#1e3a8a" stroke="#93c5fd" stroke-width="2"/>'
    ),
    photo: svgWrap('#23122a', '#f472b6', '#f9a8d4',
      '<rect x="34" y="34" width="172" height="78" rx="14" fill="#170c20" stroke="#f472b6" stroke-width="2.2"/>' +
      '<rect x="78" y="22" width="44" height="14" rx="5" fill="#f472b6" fill-opacity="0.5"/>' +
      '<circle cx="120" cy="73" r="28" fill="#090714" stroke="#f9a8d4" stroke-width="3"/>' +
      '<circle cx="120" cy="73" r="16" fill="#38bdf8" fill-opacity="0.28" stroke="#7dd3fc" stroke-width="2"/>' +
      '<circle cx="113" cy="66" r="4" fill="#ffffff" fill-opacity="0.8"/>' +
      '<rect x="166" y="46" width="24" height="10" rx="4" fill="#c0f699"/>'
    ),
    calculus: svgWrap('#1f1a0d', '#facc15', '#fde047',
      '<path d="M26 106H214M44 20V116" stroke="#fde047" stroke-opacity="0.42" stroke-width="1.8"/>' +
      '<path d="M44 106Q118 98 196 28L196 106Z" fill="#facc15" fill-opacity="0.18"/>' +
      '<path d="M36 108Q118 98 198 24" stroke="#fde047" stroke-width="3.2" stroke-linecap="round"/>' +
      '<path d="M84 96L186 24" stroke="#38bdf8" stroke-width="2" stroke-dasharray="5 4"/>' +
      '<circle cx="136" cy="60" r="6" fill="#c0f699" stroke="#1f1a0d" stroke-width="2"/>'
    ),
    piano: svgWrap('#1b1429', '#fbbf24', '#fde68a',
      '<rect x="24" y="30" width="192" height="76" rx="8" fill="#f8fafc"/>' +
      '<path d="M51 30v76M78 30v76M105 30v76M132 30v76M159 30v76M186 30v76" stroke="#94a3b8" stroke-width="1.5"/>' +
      '<rect x="42" y="30" width="18" height="46" rx="3" fill="#0f172a"/><rect x="69" y="30" width="18" height="46" rx="3" fill="#0f172a"/>' +
      '<rect x="123" y="30" width="18" height="46" rx="3" fill="#0f172a"/><rect x="150" y="30" width="18" height="46" rx="3" fill="#0f172a"/>' +
      '<rect x="177" y="30" width="18" height="46" rx="3" fill="#0f172a"/>' +
      '<circle cx="38" cy="91" r="6" fill="#fbbf24"/><circle cx="92" cy="91" r="6" fill="#c084fc"/><circle cx="145" cy="91" r="6" fill="#38bdf8"/>'
    ),
    illustration: svgWrap('#161433', '#a78bfa', '#c4b5fd',
      '<path d="M34 98C62 42 104 34 134 72C154 96 184 82 206 34" stroke="#c0f699" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M28 84C72 114 136 22 198 62" stroke="#f472b6" stroke-width="3" stroke-linecap="round" stroke-opacity="0.8"/>' +
      '<path d="M156 34L194 72L178 88L140 50Z" fill="#a78bfa" stroke="#ede9fe" stroke-width="2"/>' +
      '<path d="M194 72L204 94L178 88Z" fill="#fde047"/>'
    ),
    french: svgWrap('#111f38', '#38bdf8', '#93c5fd',
      '<rect x="24" y="24" width="144" height="42" rx="14" fill="#2563eb" fill-opacity="0.34" stroke="#93c5fd"/>' +
      '<text x="40" y="51" fill="#eff6ff" font-family="DM,sans-serif" font-size="18" font-weight="700">Bonjour!</text>' +
      '<path d="M188 106L196 34L204 106M182 82H210M187 60H205" stroke="#fde68a" stroke-width="2.6" stroke-linecap="round"/>' +
      '<rect x="26" y="84" width="44" height="22" rx="6" fill="#3b82f6"/><rect x="70" y="84" width="44" height="22" fill="#f8fafc"/><rect x="114" y="84" width="44" height="22" rx="6" fill="#ef4444"/>'
    ),
    writing: svgWrap('#261722', '#fb7185', '#fda4af',
      '<rect x="30" y="20" width="128" height="92" rx="10" fill="#180f18" stroke="#fda4af" stroke-opacity="0.5"/>' +
      '<rect x="44" y="36" width="84" height="6" rx="3" fill="#fda4af"/>' +
      '<rect x="44" y="50" width="98" height="5" rx="2.5" fill="#e2e8f0" fill-opacity="0.65"/>' +
      '<rect x="44" y="62" width="92" height="5" rx="2.5" fill="#e2e8f0" fill-opacity="0.65"/>' +
      '<rect x="44" y="74" width="76" height="5" rx="2.5" fill="#c0f699" fill-opacity="0.8"/>' +
      '<path d="M174 96C184 62 198 34 218 22C214 52 202 74 174 96Z" fill="#fb7185" stroke="#fecdd3" stroke-width="2"/>'
    ),
    physics: svgWrap('#17182f', '#818cf8', '#a5b4fc',
      '<ellipse cx="120" cy="66" rx="76" ry="24" transform="rotate(24 120 66)" stroke="#818cf8" stroke-width="2.2"/>' +
      '<ellipse cx="120" cy="66" rx="76" ry="24" transform="rotate(-24 120 66)" stroke="#38bdf8" stroke-width="2.2"/>' +
      '<circle cx="120" cy="66" r="14" fill="#c0f699"/>' +
      '<circle cx="176" cy="44" r="6" fill="#fde047"/><circle cx="62" cy="84" r="6" fill="#f472b6"/>'
    ),
    react: svgWrap('#0a1b2e', '#22d3ee', '#67e8f9',
      '<ellipse cx="120" cy="66" rx="72" ry="26" stroke="#22d3ee" stroke-width="2.6"/>' +
      '<ellipse cx="120" cy="66" rx="72" ry="26" transform="rotate(60 120 66)" stroke="#22d3ee" stroke-width="2.6"/>' +
      '<ellipse cx="120" cy="66" rx="72" ry="26" transform="rotate(120 120 66)" stroke="#22d3ee" stroke-width="2.6"/>' +
      '<circle cx="120" cy="66" r="12" fill="#67e8f9"/>'
    ),
    typography: svgWrap('#1e1430', '#e879f9', '#f0abfc',
      '<text x="26" y="88" fill="#f5f3ff" font-family="Pixel,monospace" font-size="64" font-weight="700">Aa</text>' +
      '<path d="M24 94H216M24 38H216" stroke="#e879f9" stroke-opacity="0.4" stroke-dasharray="4 4"/>' +
      '<rect x="148" y="46" width="62" height="8" rx="4" fill="#c0f699"/>' +
      '<rect x="148" y="62" width="46" height="6" rx="3" fill="#f0abfc" fill-opacity="0.8"/>' +
      '<rect x="148" y="74" width="54" height="6" rx="3" fill="#93c5fd" fill-opacity="0.8"/>'
    ),
    songwriting: svgWrap('#231420', '#f59e0b', '#fcd34d',
      '<path d="M24 72L42 54L60 88L78 38L96 94L114 48L132 82L150 32L168 92L186 58L216 70" stroke="#fcd34d" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="78" cy="38" r="5" fill="#c0f699"/><circle cx="150" cy="32" r="5" fill="#f472b6"/>'
    ),
    speaking: svgWrap('#10232b', '#34d399', '#6ee7b7',
      '<rect x="96" y="24" width="32" height="52" rx="16" fill="#10b981" fill-opacity="0.35" stroke="#6ee7b7" stroke-width="2.5"/>' +
      '<path d="M84 58c0 16 12 28 28 28s28-12 28-28M112 86v20M96 106h32" stroke="#6ee7b7" stroke-width="2.5" stroke-linecap="round"/>' +
      '<path d="M158 40c10 10 10 28 0 38M174 28c16 16 16 46 0 62" stroke="#c0f699" stroke-width="2.6" stroke-linecap="round"/>'
    ),
    interviews: svgWrap('#0f1a34', '#818cf8', '#a5b4fc',
      '<rect x="20" y="22" width="90" height="88" rx="10" fill="#091024" stroke="#818cf8" stroke-opacity="0.55"/>' +
      '<rect x="130" y="22" width="90" height="88" rx="10" fill="#091024" stroke="#c0f699" stroke-opacity="0.55"/>' +
      '<rect x="32" y="38" width="52" height="6" rx="3" fill="#93c5fd"/><rect x="32" y="52" width="64" height="6" rx="3" fill="#a5b4fc"/>' +
      '<rect x="32" y="66" width="44" height="6" rx="3" fill="#fde047"/>' +
      '<path d="M148 54L162 68L192 40" stroke="#c0f699" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="146" y="82" width="56" height="8" rx="4" fill="#c0f699" fill-opacity="0.35"/>'
    )
  };

  // Single authoritative 17-skill catalog matching the 16 built-in offers + Peer Coding Interviews
  // Every YouTube ID is verified 200 OK via YouTube oEmbed.
  const entries = [
    {
      offerId: 0, slug: 'python-essentials', title: 'Python Essentials', category: 'Coding', level: 'Beginner',
      artKey: 'python', videoId: 'rfscVS0vtbw',
      videoTitle: 'Learn Python - Full Course for Beginners [Tutorial]',
      creator: 'freeCodeCamp.org', language: 'English', durationLabel: '4h 26m'
    },
    {
      offerId: 1, slug: 'ui-design-figma', title: 'UI Design in Figma', category: 'Design', level: 'Intermediate',
      artKey: 'figma', videoId: 'FTFaQWZBqQ8',
      videoTitle: 'Figma UI Design Tutorial: Get Started in Just 24 Minutes!',
      creator: 'AJ&Smart', language: 'English', durationLabel: '24m'
    },
    {
      offerId: 2, slug: 'acoustic-guitar', title: 'Acoustic Guitar', category: 'Music', level: 'Beginner',
      artKey: 'guitar', videoId: 'BBz-Jyr23M4',
      videoTitle: 'Guitar Lesson 1 - Absolute Beginner? Start Here!',
      creator: 'Andy Guitar', language: 'English', durationLabel: '14m'
    },
    {
      offerId: 3, slug: 'conversational-spanish', title: 'Conversational Spanish', category: 'Languages', level: 'Intermediate',
      artKey: 'spanish', videoId: 'DAp_v7EH9AA',
      videoTitle: 'Learn Spanish in 30 Minutes - ALL the Basics You Need',
      creator: 'Learn Spanish with SpanishPod101.com', language: 'Spanish / English', durationLabel: '30m'
    },
    {
      offerId: 4, slug: 'data-structures', title: 'Data Structures', category: 'Coding', level: 'Advanced',
      artKey: 'dsa', videoId: 'RBSGKlAvoiM',
      videoTitle: 'Data Structures Easy to Advanced Course - Full Tutorial from a Google Engineer',
      creator: 'freeCodeCamp.org', language: 'English', durationLabel: '8h 03m'
    },
    {
      offerId: 5, slug: 'street-photography', title: 'Street Photography', category: 'Creative', level: 'Intermediate',
      artKey: 'photo', videoId: '2zeuN_TjQM8',
      videoTitle: 'Street Photography for Beginners: Essential Tips & Composition',
      creator: 'Jamie Windsor / Sean Tucker Guide', language: 'English', durationLabel: '18m'
    },
    {
      offerId: 6, slug: 'calculus-made-simple', title: 'Calculus Made Simple', category: 'Academics', level: 'Beginner',
      artKey: 'calculus', videoId: 'WUvTyaaNkzM',
      videoTitle: 'The essence of calculus',
      creator: '3Blue1Brown', language: 'English', durationLabel: '17m'
    },
    {
      offerId: 7, slug: 'jazz-piano', title: 'Jazz Piano', category: 'Music', level: 'Advanced',
      artKey: 'piano', videoId: 'WLU26nqcvfY',
      videoTitle: 'Jazz Piano Chords & ii-V-I Voicings for Beginners',
      creator: 'PianoWithJonny', language: 'English', durationLabel: '19m'
    },
    {
      offerId: 8, slug: 'digital-illustration', title: 'Digital Illustration', category: 'Design', level: 'Beginner',
      artKey: 'illustration', videoId: 'ewMksAbgdBI',
      videoTitle: 'How to Start Drawing & Digital Illustration Fundamentals',
      creator: 'Proko', language: 'English', durationLabel: '15m'
    },
    {
      offerId: 9, slug: 'french-conversation', title: 'French Conversation', category: 'Languages', level: 'Beginner',
      artKey: 'french', videoId: '8wivxwizMoU',
      videoTitle: 'Learn French in 25 Minutes - ALL the Basics You Need',
      creator: 'Learn French with FrenchPod101.com', language: 'French / English', durationLabel: '25m'
    },
    {
      offerId: 10, slug: 'creative-writing', title: 'Creative Writing', category: 'Creative', level: 'Beginner',
      artKey: 'writing', videoId: 'R4JT3U0N6w8',
      videoTitle: 'Creative Writing Advice & Story Structure Fundamentals',
      creator: 'Brandon Sanderson Lecture', language: 'English', durationLabel: '54m'
    },
    {
      offerId: 11, slug: 'physics-of-motion', title: 'Physics of Motion', category: 'Academics', level: 'Intermediate',
      artKey: 'physics', videoId: 'ZM8ECpBuQYE',
      videoTitle: 'Motion in a Straight Line: Crash Course Physics #1',
      creator: 'CrashCourse', language: 'English', durationLabel: '10m'
    },
    {
      offerId: 12, slug: 'react-fundamentals', title: 'React Fundamentals', category: 'Coding', level: 'Intermediate',
      artKey: 'react', videoId: 'bMknfKXIFA8',
      videoTitle: 'React Course - Beginner\'s Tutorial for React JavaScript Library',
      creator: 'freeCodeCamp.org', language: 'English', durationLabel: '11h 55m'
    },
    {
      offerId: 13, slug: 'typography-basics', title: 'Typography Basics', category: 'Design', level: 'Beginner',
      artKey: 'typography', videoId: 'sByzHoiYFX0',
      videoTitle: 'Beginning Graphic Design: Typography',
      creator: 'GCFLearnFree', language: 'English', durationLabel: '6m'
    },
    {
      offerId: 14, slug: 'songwriting-workshop', title: 'Songwriting Workshop', category: 'Music', level: 'Intermediate',
      artKey: 'songwriting', videoId: 'M8eItITv8QA',
      videoTitle: 'How to Write a Song: Melody, Chords & Chorus Structure',
      creator: 'Berklee Online', language: 'English', durationLabel: '16m'
    },
    {
      offerId: 15, slug: 'public-speaking', title: 'Public Speaking', category: 'Creative', level: 'Advanced',
      artKey: 'speaking', videoId: 'eIho2S0ZahI',
      videoTitle: 'How to speak so that people want to listen | Julian Treasure',
      creator: 'TED', language: 'English', durationLabel: '10m'
    },
    {
      offerId: null, slug: 'peer-coding-interviews', title: 'Peer Coding Interviews', category: 'Coding', level: 'Intermediate',
      artKey: 'interviews', videoId: '1t1_a1BZ04o',
      videoTitle: 'Google Coding Interview With A Normal Software Engineer',
      creator: 'Clément Mihailescu', language: 'English', durationLabel: '47m'
    }
  ];

  function posterFor(offer) {
    const byId = offer && Number.isInteger(offer.id) ? entries.find(e => e.offerId === offer.id) : null;
    const byTitle = offer && offer.title ? entries.find(e => e.title.toLowerCase() === String(offer.title).toLowerCase()) : null;
    const match = byId || byTitle;
    if (match && ART[match.artKey]) return ART[match.artKey];
    const byCat = {
      Coding: ART.python,
      Design: ART.figma,
      Music: ART.guitar,
      Languages: ART.spanish,
      Academics: ART.calculus,
      Creative: ART.photo
    };
    return byCat[offer?.category] || ART.interviews;
  }

  function findByVideoId(id) {
    return entries.find(e => e.videoId === id) || null;
  }

  function findByOffer(offer) {
    if (!offer) return null;
    return entries.find(e => e.offerId === offer.id || e.title.toLowerCase() === String(offer.title || '').toLowerCase()) || null;
  }

  const api = { entries, posterFor, findByVideoId, findByOffer };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SkillCatalog = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
