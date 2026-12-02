/* ------------------------------------------------------------------
   Shared content for the Limelight prototypes.
   Everything here is PLACEHOLDER copy and generated art, not final
   editorial. Swap in real metadata / key art when it is available.
------------------------------------------------------------------- */

/* The prototype registry drives the review hub and prev/next in the review bar. */
window.PROTOS = [
  {
    id: 'a',
    file: 'a-showcase.html',
    name: 'A · Showcase',
    pattern: 'Full-bleed carousel',
    blurb: 'One title at a time, edge-to-edge. Pagination is a focusable row, so left/right swaps titles without leaving the unit.',
    path: 'Nav ▼ Watch now ▼ Pagination ▼ My Watchlist',
    strengths: 'Most cinematic. Simple mental model.',
    risks: 'Autoplay can fight with a slow remote user.'
  },
  {
    id: 'b',
    file: 'b-spotlight-rail.html',
    name: 'B · Spotlight Rail',
    pattern: 'Hero + selector tiles',
    blurb: 'Focus a tile and the hero previews that title. Faster to scan six titles, with no autoplay needed.',
    path: 'Nav ▼ Watch now ▼ Tiles ▼ My Watchlist',
    strengths: 'Browse without committing. No timers.',
    risks: 'Less art on screen. Hero swaps on every focus.'
  },
  {
    id: 'c',
    file: 'c-live-now.html',
    name: 'C · Live Now',
    pattern: 'Live-first split layout',
    blurb: 'For live events: a large live tile with start-over, and a column of actions. Other live games sit underneath.',
    path: 'Nav ▼ Live tile ▶ Actions ▼ Also on ▼ My Watchlist',
    strengths: 'Puts live and sports first. 2D routing between tile and actions.',
    risks: 'Needs a live data feed and a fallback when nothing is live.'
  }
];

/* Titles used by the prototypes.

   Art is the real supplied key art, resized for the web into assets/content/
   from the full-resolution originals in Content/. Per title:
     hero  1920×1080 — full-bleed backdrop
     tile   640×360  — selector tiles and rail cards
     logo   800×192  — transparent title treatment

   bg   dominant tone, painted under the image so there is no flash on load.
   pos  background-position for the hero. Only Doc was composed with an empty
        left third; the rest are centre-weighted, so they are nudged right to
        keep faces clear of the left copy column and its scrim.
   Metadata and synopses are still PLACEHOLDER copy, not final editorial. */
window.SHOWS = {
  doc: {
    title: 'Doc', treat: 't-impact',
    eyebrow: 'New season',
    meta: ['Medical drama', 'Season 3'], rating: 'TV-14',
    synopsis: 'A chief of medicine loses eight years of memory after a crash, and has to rebuild a life she cannot remember choosing.',
    img: { hero: 'assets/content/doc/hero.jpg', tile: 'assets/content/doc/tile.jpg', logo: 'assets/content/doc/logo.png' },
    bg: '#2b2724', pos: '50% 50%'
  },
  accused: {
    title: 'Accused', treat: 't-impact',
    eyebrow: 'New season',
    meta: ['Anthology', 'Season 2'], rating: 'TV-14',
    synopsis: 'Every hour opens in the defendant’s chair. The crime, and whether they did it, comes out as the trial does.',
    img: { hero: 'assets/content/accused/hero.jpg', tile: 'assets/content/accused/tile.jpg', logo: 'assets/content/accused/logo.png' },
    bg: '#1b1008', pos: '63% 50%'
  },
  murder: {
    title: 'Murder in a Small Town', treat: 't-serif',
    eyebrow: 'Streaming now',
    meta: ['Mystery', 'Season 1'], rating: 'TV-14',
    synopsis: 'A detective trades the city for a quiet harbour town, and finds the quiet is doing a lot of work.',
    img: { hero: 'assets/content/murder-small-town/hero.jpg', tile: 'assets/content/murder-small-town/tile.jpg', logo: 'assets/content/murder-small-town/logo.png' },
    bg: '#2b3f45', pos: '62% 50%'
  },
  bestmed: {
    title: 'Best Medicine', treat: 't-light',
    eyebrow: 'New season',
    meta: ['Comedy drama', 'Season 2'], rating: 'TV-PG',
    synopsis: 'A big-city doctor restarts his practice in a harbour town where everyone already knows his name, and his business.',
    img: { hero: 'assets/content/best-medicine/hero.jpg', tile: 'assets/content/best-medicine/tile.jpg', logo: 'assets/content/best-medicine/logo.png' },
    bg: '#4d7d9c', pos: '64% 50%'
  },
  baywatch: {
    title: 'Baywatch', treat: 't-impact',
    eyebrow: 'Coming soon',
    meta: ['Drama', 'Season 1'], rating: 'TV-14',
    synopsis: 'The lifeguards of Los Angeles County are back on the sand, and the water is the least of their problems.',
    img: { hero: 'assets/content/baywatch/hero.jpg', tile: 'assets/content/baywatch/tile.jpg', logo: 'assets/content/baywatch/logo.png' },
    bg: '#b8241b', pos: '66% 50%'
  }
};

/* Live event used by prototype C. */
window.LIVE = {
  main: {
    title: 'Eagles at Cowboys', league: 'NFL on FOX', slot: 'Sunday Night Football',
    home: { code: 'DAL', score: 14 }, away: { code: 'PHI', score: 17 },
    clock: 'Q3 · 8:42', progress: 0.58,
    art: { c0: '#040a0c', c1: '#1d6d78', c2: '#0e3a2a', c3: '#274a8a', x1: '50%', y1: '26%', x2: '10%', y2: '100%', bx: '50%' }
  },
  /* The also-on row carries the five supplied titles, so the real key art is
     present in this concept too. None of them are live, so each states that
     explicitly rather than the renderer guessing from the note text. */
  more: [
    { show: 'accused',  note: 'New season', live: false },
    { show: 'murder',   note: 'Streaming now', live: false },
    { show: 'bestmed',  note: 'New season', live: false },
    { show: 'baywatch', note: 'Coming soon', live: false },
    { show: 'doc',      note: 'New episode Tuesday', live: false }
  ]
};

/* Rails below the Limelight. The first six gradients are sampled from the comp. */
window.SHELVES = [
  {
    title: 'My Watchlist',
    items: [
      ['Rescue: HI-Surf', 'linear-gradient(135deg,#43a2aa,#2d808a)'],
      ['Next Level Chef', 'linear-gradient(100deg,#0d0b3d 0%,#2a1a55 55%,#ffe7ff 100%)'],
      ['The Simpsons', 'linear-gradient(120deg,#dcd2ca 0%,#b9957a 45%,#a86f47 100%)'],
      ['Extracted', 'linear-gradient(110deg,#bf94fb 0%,#0b60ac 45%,#573405 100%)'],
      ['The Floor', 'linear-gradient(120deg,#1b5aa9 0%,#1b5aa9 55%,#c5a56d 100%)'],
      ['Kitchen Nightmares', 'linear-gradient(110deg,#97b5c2 0%,#565f63 55%,#a2c3c8 100%)'],
      ['Doc', 'linear-gradient(120deg,#6b2a3a 0%,#2b1220 100%)'],
      ['Animal Control', 'linear-gradient(120deg,#35553a 0%,#a99b5a 100%)']
    ]
  },
  {
    title: 'Trending on FOX One',
    items: [
      ['Special Forces', 'linear-gradient(120deg,#2b3a2a 0%,#71805a 100%)'],
      ['Gordon Ramsay’s Food Stars', 'linear-gradient(120deg,#8c2f1a 0%,#e6a24a 100%)'],
      ['Universal Basic Guys', 'linear-gradient(120deg,#2a4f7a 0%,#9ec2e0 100%)'],
      ['Bob’s Burgers', 'linear-gradient(120deg,#c04a3a 0%,#f1c15a 100%)'],
      ['Gotham Knights', 'linear-gradient(120deg,#1c1f33 0%,#4a4f7a 100%)'],
      ['Beat Shazam', 'linear-gradient(120deg,#5b2a7a 0%,#e05aa0 100%)'],
      ['Lego Masters', 'linear-gradient(120deg,#d1ae1f 0%,#c24420 100%)'],
      ['Name That Tune', 'linear-gradient(120deg,#1f5f7a 0%,#7ad1c0 100%)']
    ]
  },
  {
    title: 'Live and Upcoming Sports',
    items: [
      ['NFL on FOX', 'linear-gradient(120deg,#0e2a52 0%,#3a74c4 100%)'],
      ['College Football', 'linear-gradient(120deg,#5a1414 0%,#d86a3a 100%)'],
      ['MLB', 'linear-gradient(120deg,#142a5a 0%,#c42a3a 100%)'],
      ['NASCAR', 'linear-gradient(120deg,#222 0%,#e0a21c 100%)'],
      ['FIFA World Cup', 'linear-gradient(120deg,#0a3a2a 0%,#3ac47a 100%)'],
      ['UFC', 'linear-gradient(120deg,#1a1a1a 0%,#b32a2a 100%)'],
      ['Big Noon Kickoff', 'linear-gradient(120deg,#1c3a6a 0%,#e6c04a 100%)'],
      ['The Herd', 'linear-gradient(120deg,#2a2a3a 0%,#8a8aa0 100%)']
    ]
  }
];
