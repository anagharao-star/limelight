/* ------------------------------------------------------------------
   Shared content for the Limelight prototypes.
   Key art is real and supplied. Copy — synopses, ratings, seasons and
   the live game — is still PLACEHOLDER, not final editorial.
------------------------------------------------------------------- */

/* The prototype registry drives the review hub and prev/next in the review bar. */
window.PROTOS = [
  {
    id: 'a',
    file: 'a-showcase.html',
    name: 'A · Showcase',
    pattern: 'Single promo card',
    blurb: 'One title in a card that sits in the page rather than filling it. Geometry is fixed; every show brings its own art, quip, colours and availability line.',
    path: 'Nav ▼ Add to My Stuff ▼ My Watchlist',
    strengths: 'Reads as a unit, not a hero. Re-skins per show with no layout work.',
    risks: 'Only one title gets the space. Both CTAs are deferred actions.'
  },
  {
    id: 'b',
    file: 'b-full-bleed.html',
    name: 'B · Full Bleed',
    pattern: 'Edge-to-edge, no container',
    blurb: 'The same unit with the frame taken away: art runs the full width and dissolves into the rows either side. Rest on the card and the title and meta become the poster, and the picture becomes the trailer.',
    path: 'Nav ▼ Add to My Stuff ▼ My Watchlist',
    strengths: 'Nothing on screen reads as a container. The autoplay is a cinema moment rather than a preview.',
    risks: 'Legibility rests on the art. Nothing but a poster is on screen while the clip runs.'
  },
  {
    id: 'c',
    file: 'c-cutout.html',
    name: 'C · Cutout',
    pattern: 'Cutout card, characters out of frame',
    blurb: 'A card a little shorter than Showcase, lit from behind by a wide field of the show’s own colour, with the cast cut out and standing up through the top edge. Resting on it steps them back into their own trailer.',
    path: 'Nav ▼ Add to My Stuff ▼ My Watchlist',
    strengths: 'Depth and a show colour with no scrim and no fog. The breakout is the only thing that leaves the card, so the page still reads as a page.',
    risks: 'Needs a clean full-figure cutout per title, and the plate behind it is the same photograph.'
  }
];

/* Titles used by the prototypes.

   Art is the real supplied key art, resized for the web into assets/content/
   from the full-resolution originals in Content/. Per title:
     hero  1920×1080 — full-bleed backdrop and the Limelight card
     tile   640×360  — selector tiles and rail cards
     logo   800 wide — transparent title treatment, trimmed to its ink
     clip   1280×~630 H.264 — the trailer the Limelight autoplays, cut from
            the supplied masters in Content/ and capped at 12 s
     poster 440×660 — the supplied poster, normalised to 2:3 by a centred
            cover crop, never stretched. Full Bleed morphs into this.
     bleed  optional — a different 1920×1080 master for Full Bleed, where
            that prototype needs one the card does not.
     overlay optional — the characters cut out of that same master on the
            same canvas, so Full Bleed can put the top fade and the left
            wash under them and keep the shadows off their faces.

   bg   dominant tone, painted under the image so there is no flash on load.
   pos  background-position for the hero.

   `cut` is the whole per-show contract for prototype C, the same idea one
   layer up: the colour of the light behind the figures, how strong it is,
   and where the cutout stands.
     cutout   the characters trimmed to their own bounds rather than left
              on the full canvas, so C can stand them anywhere at any size
     ar       that file's own aspect, so the width follows the height
     glow     "r, g, b" the field behind the figures
     core     "r, g, b" a hotter centre stop, where the show has one
     glowOp   how strong that field is for this title
     gradeOp  how much of the same colour is graded back over the art
     x        where the cutout stands, % of the card width
     h        its height as a % of the card — informational: `out` is what
              actually sets it, since the bottom is flush with the card
     out      how far the tallest head rises above the card top, LR
     outM     the same on the phone
     face     the face line as a fraction of the cutout's own height — the
              point the autoplay push grows from
     tbd      placeholder art, flagged on canvas under ?debug=1

   `card` holds everything the Limelight promo card needs on top of that. It is
   the whole per-show contract for the component — swap this object and the card
   re-skins itself, with no CSS changes:
     quip     1–2 line headline, one array item per line
     meta     runtime, year, genre, rating — joined with bullets
     tagline  availability line, set in accent
     accent   tagline colour
     tint     "r, g, b" deep show colour for the two bottom corner gradients
     shade    "r, g, b" near-black tone for the top-left quip shade
     focal    background-position for the art inside the card
   Metadata, quips and synopses are still PLACEHOLDER copy, not final editorial. */
window.SHOWS = {
  doc: {
    title: 'Doc', treat: 't-impact',
    eyebrow: 'New season',
    meta: ['Medical drama', 'Season 3'], rating: 'TV-14',
    synopsis: 'A chief of medicine loses eight years of memory after a crash, and has to rebuild a life she cannot remember choosing.',
    img: { hero: 'assets/content/doc/hero.jpg', tile: 'assets/content/doc/tile.jpg', logo: 'assets/content/doc/logo.png', clip: 'assets/content/doc/clip.mp4', poster: 'assets/content/doc/poster.jpg',
          overlay: 'assets/content/doc/overlay.png' },
    bg: '#2b2724', pos: '50% 50%',
    card: {
      quip: ['Eight years are missing.', 'The instinct is not.'],
      meta: ['44m', '2025', 'Medical drama', 'TV-14'],
      tagline: 'Season 3 now streaming on FOX One',
      accent: '#3CFF8A',
      tint: '96, 52, 34', shade: '16, 10, 7',
      /* The card is wider than 16:9, so the art is cropped top and bottom.
         Held near the top of the frame to keep the cast's heads well clear of
         the card edge; the bottom of this one carries nothing. */
      focal: '50% 6%'
    },
    /* The brightest of the set: a golden backdrop with the most light in
       it, and the only cutout with room for the full 96 px of breakout. */
    cut: {
      cutout: 'assets/content/doc/cutout.png', ar: 588 / 1053,
      glow: '242, 166, 90', glowOp: .60, gradeOp: .40,
      x: 66, h: 115, out: 96, outM: 90, face: .28,
      focal: '50% 18%'
    }
  },
  accused: {
    title: 'Accused', treat: 't-impact',
    eyebrow: 'New season',
    meta: ['Anthology', 'Season 2'], rating: 'TV-14',
    synopsis: 'Every hour opens in the defendant’s chair. The crime, and whether they did it, comes out as the trial does.',
    img: { hero: 'assets/content/accused/hero.jpg', tile: 'assets/content/accused/tile.jpg', logo: 'assets/content/accused/logo.png', clip: 'assets/content/accused/clip.mp4', poster: 'assets/content/accused/poster.jpg',
          bleed: 'assets/content/accused/bleed.jpg', overlay: 'assets/content/accused/overlay.png' },
    bg: '#1b1008', pos: '63% 50%',
    card: {
      quip: ['Every hour opens', 'in the defendant’s chair.'],
      meta: ['42m', '2024', 'Anthology', 'TV-14'],
      tagline: 'Season 2 now streaming on FOX One',
      accent: '#FFB14E',
      tint: '200, 100, 42', shade: '26, 12, 4',
      focal: '50% 46%'
    },
    /* High contrast and deep shadows, with a hotter core in the middle of
       the field. All four stand as one group, so the cutout is the four
       of them together and `x` is the group's centre. */
    cut: {
      cutout: 'assets/content/accused/cutout.png', ar: 883 / 887,
      glow: '255, 138, 61', core: '255, 177, 78', glowOp: .55, gradeOp: .35,
      x: 71, h: 108, out: 56, outM: 50, face: .13,
      focal: '50% 46%'
    }
  },
  murder: {
    title: 'Murder in a Small Town', treat: 't-serif',
    eyebrow: 'Streaming now',
    meta: ['Mystery', 'Season 1'], rating: 'TV-14',
    synopsis: 'A detective trades the city for a quiet harbour town, and finds the quiet is doing a lot of work.',
    img: { hero: 'assets/content/murder-small-town/hero.jpg', tile: 'assets/content/murder-small-town/tile.jpg', logo: 'assets/content/murder-small-town/logo.png', clip: 'assets/content/murder-small-town/clip.mp4', poster: 'assets/content/murder-small-town/poster.jpg',
          bleed: 'assets/content/murder-small-town/bleed.jpg', overlay: 'assets/content/murder-small-town/overlay.png' },
    bg: '#2b3f45', pos: '62% 50%',
    card: {
      quip: ['Everyone knows everyone.', 'That’s the problem.'],
      meta: ['81m', '2022', 'Drama', 'TV-PG'],
      tagline: 'New season streaming on FOX One in 2027',
      accent: '#3CFF8A',
      tint: '14, 42, 26', shade: '3, 27, 15',
      focal: '50% 44%'
    },
    /* A cool moonlit backdrop with warm skin. The teal is in the field
       and in the grade over the plate — never on the cutout, which sits
       above both of them, so the faces stay the colour they were shot. */
    cut: {
      cutout: 'assets/content/murder-small-town/cutout.png', ar: 552 / 874,
      glow: '79, 179, 191', glowOp: .50, gradeOp: .35,
      x: 68, h: 112, out: 72, outM: 64, face: .07,
      focal: '50% 40%'
    }
  },
  bestmed: {
    title: 'Best Medicine', treat: 't-light',
    eyebrow: 'New season',
    meta: ['Comedy drama', 'Season 2'], rating: 'TV-PG',
    synopsis: 'A big-city doctor restarts his practice in a harbour town where everyone already knows his name, and his business.',
    img: { hero: 'assets/content/best-medicine/hero.jpg', tile: 'assets/content/best-medicine/tile.jpg', logo: 'assets/content/best-medicine/logo.png', clip: 'assets/content/best-medicine/clip.mp4', poster: 'assets/content/best-medicine/poster.jpg',
          overlay: 'assets/content/best-medicine/overlay.png' },
    bg: '#4d7d9c', pos: '64% 50%',
    card: {
      quip: ['A big-city doctor.', 'A town with opinions.'],
      meta: ['43m', '2025', 'Comedy drama', 'TV-PG'],
      tagline: 'Season 2 now streaming on FOX One',
      accent: '#7FD8FF',
      tint: '18, 58, 84', shade: '4, 16, 26',
      focal: '50% 16%'
    }
  },
  baywatch: {
    title: 'Baywatch', treat: 't-impact',
    eyebrow: 'Coming soon',
    meta: ['Drama', 'Season 1'], rating: 'TV-14',
    synopsis: 'The lifeguards of Los Angeles County are back on the sand, and the water is the least of their problems.',
    img: { hero: 'assets/content/baywatch/hero.jpg', tile: 'assets/content/baywatch/tile.jpg', logo: 'assets/content/baywatch/logo.png', clip: 'assets/content/baywatch/clip.mp4', poster: 'assets/content/baywatch/poster.jpg' },
    bg: '#b8241b', pos: '66% 50%',
    card: {
      quip: ['The sand is the easy part.'],
      meta: ['45m', '2026', 'Drama', 'TV-14'],
      tagline: 'Coming to FOX One in 2027',
      accent: '#FFD166',
      tint: '140, 24, 18', shade: '30, 5, 4',
      focal: '50% 40%'
    },
    /* PLACEHOLDER. New Baywatch art is coming and this is the only place
       it lands: swap the two paths on the line below — the plate and the
       cutout — and nothing else in C changes. Flagged on canvas under
       ?debug=1 so nobody reviews it as finished. */
    cut: {
      art: 'assets/content/baywatch/hero.jpg', cutout: 'assets/content/baywatch/cutout.png',
      ar: 1066 / 1200, tbd: true,
      glow: '255, 90, 60', core: '255, 209, 102', glowOp: .55, gradeOp: .35,
      x: 68, h: 110, out: 80, outM: 72, face: .08,
      focal: '50% 30%'
    }
  }
};

/* The slate prototype C runs. Best Medicine is not in it: there is no
   full-figure cutout for that title yet, and C is nothing without one. */
window.CUT_ORDER = ['murder', 'doc', 'accused', 'baywatch'];

/* Rails below the Limelight. A card's second value is either a SHOWS key, which
   draws the real tile art, or a gradient sampled from the comp for the titles we
   were not given art for. */
window.SHELVES = [
  {
    title: 'My Watchlist',
    items: [
      ['Doc', 'doc'],
      ['Accused', 'accused'],
      ['Murder in a Small Town', 'murder'],
      ['Best Medicine', 'bestmed'],
      ['Baywatch', 'baywatch'],
      ['Rescue: HI-Surf', 'linear-gradient(135deg,#43a2aa,#2d808a)'],
      ['Next Level Chef', 'linear-gradient(100deg,#0d0b3d 0%,#2a1a55 55%,#ffe7ff 100%)'],
      ['The Simpsons', 'linear-gradient(120deg,#dcd2ca 0%,#b9957a 45%,#a86f47 100%)']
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
