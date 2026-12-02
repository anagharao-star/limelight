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

/* Titles used by the prototypes. Art is a palette, not an image. */
window.SHOWS = {
  mok: {
    title: 'Memory of a Killer', treat: 't-impact',
    eyebrow: 'Streaming now',
    meta: ['Thriller', 'Season 1'], rating: 'TV-14',
    synopsis: 'A hitman with a double life starts losing his memory, and the two worlds he kept apart begin to collide.',
    art: { c0: '#050a0b', c1: '#23808b', c2: '#b36b17', c3: '#10283a', x1: '74%', y1: '30%', x2: '20%', y2: '98%', bx: '78%' }
  },
  nine: {
    title: '9-1-1', treat: 't-impact',
    eyebrow: 'New episode',
    meta: ['Drama', 'Season 9'], rating: 'TV-14',
    synopsis: 'First responders race through the city’s worst hours, and the calls that follow them home.',
    art: { c0: '#0b0505', c1: '#c4301f', c2: '#e88a1f', c3: '#1a1f38', x1: '70%', y1: '38%', x2: '12%', y2: '100%', bx: '70%' }
  },
  hk: {
    title: 'Hell’s Kitchen', treat: 't-serif',
    eyebrow: 'New season',
    meta: ['Competition', 'Season 24'], rating: 'TV-PG',
    synopsis: 'Two teams, one burning kitchen, and a chef who sends every wrong plate straight back.',
    art: { c0: '#0c0704', c1: '#e8601f', c2: '#7d1b0e', c3: '#2d1a10', x1: '76%', y1: '40%', x2: '24%', y2: '96%', bx: '82%' }
  },
  tms: {
    title: 'The Masked Singer', treat: 't-light',
    eyebrow: 'Watch the finale',
    meta: ['Competition', 'Season 14'], rating: 'TV-PG',
    synopsis: 'Costumed celebrities perform, and a panel tries to work out who is underneath.',
    art: { c0: '#090514', c1: '#7f43f5', c2: '#e83b9d', c3: '#1b3c8f', x1: '66%', y1: '28%', x2: '10%', y2: '92%', bx: '66%' }
  },
  ex: {
    title: 'Extracted', treat: 't-impact',
    eyebrow: 'Binge the season',
    meta: ['Survival', 'Season 2'], rating: 'TV-14',
    synopsis: 'Teams are dropped into the wild and have to make it out before the clock runs down.',
    art: { c0: '#040e08', c1: '#3f9453', c2: '#cfa63d', c3: '#0d2b2e', x1: '72%', y1: '36%', x2: '18%', y2: '100%', bx: '74%' }
  },
  fg: {
    title: 'Family Guy', treat: 't-light',
    eyebrow: 'New episode',
    meta: ['Animation', 'Season 24'], rating: 'TV-14',
    synopsis: 'The Griffins are back in Quahog, and every small plan goes sideways.',
    art: { c0: '#050810', c1: '#2f7be0', c2: '#f2b53b', c3: '#12305f', x1: '78%', y1: '32%', x2: '14%', y2: '98%', bx: '72%' }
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
  more: [
    { title: 'Lions at Packers', note: 'Q2 · 3:10', art: { c0: '#06090d', c1: '#2a77c9', c2: '#6b8a2a', c3: '#101c33', x1: '60%', y1: '30%', x2: '14%', y2: '100%', bx: '60%' } },
    { title: 'Ohio State at Michigan', note: 'Starts 4:00 PM', art: { c0: '#0c0606', c1: '#b3212b', c2: '#d79d2a', c3: '#1a1a2e', x1: '40%', y1: '30%', x2: '86%', y2: '100%', bx: '40%' } },
    { title: 'FOX News Live', note: 'On now', art: { c0: '#06080e', c1: '#2d5bd0', c2: '#c4332a', c3: '#10204a', x1: '56%', y1: '34%', x2: '12%', y2: '96%', bx: '56%' } },
    { title: 'Nascar Race Day', note: 'Starts 2:30 PM', art: { c0: '#0b0805', c1: '#e0a21c', c2: '#a8321a', c3: '#241a0c', x1: '70%', y1: '30%', x2: '16%', y2: '100%', bx: '70%' } },
    { title: 'Big Noon Kickoff', note: 'Replay · 1h 52m', art: { c0: '#060a10', c1: '#2a63b8', c2: '#d9b24a', c3: '#101c36', x1: '62%', y1: '34%', x2: '12%', y2: '98%', bx: '62%' }, replay: true }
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
