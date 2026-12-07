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
    blurb: 'A card thinner than Showcase, lit from behind by a wide field of the show’s own colour, with the cast standing up out of its top edge — the key art’s own pixels, in register, so the only new thing on screen is what the card was cropping off. Resting on it opens the card into the trailer.',
    path: 'Nav ▼ Add to My Stuff ▼ My Watchlist',
    strengths: 'Depth with no scrim and no fog, and the breakout is the only thing that leaves the card. The expand is one move: the card becomes the screen and the picture grows with it.',
    risks: 'Needs a cutout taken from the key art itself. A figure sitting low in the frame has to be zoomed over the card edge.'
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

   `cut` is the whole per-show contract for prototype C. The cutout there
   is not a separate picture: it is the characters lifted out of that
   show's own key art, on the same 1920 x 1080 canvas and at the same
   scale, so laying one over the other is a no-op inside the card and the
   only new thing on screen is whatever the card was cropping off the top.
   The three supplied as tight crops were located in the key art by
   matching them against it — all five land within an RMSE of about 3 of
   the art underneath, which is JPEG noise — and composited back onto the
   full canvas untouched.
     cut      that registered 1920 x 1080 cutout; absent for a title with
              no cutout, which is then plain key art and nothing else
     ink      the ink line the breakout is measured from, on that canvas.
              Where a show has several characters it is the LOWEST head,
              so the stated breakout is the one every one of them clears
     inkX     the middle of the figures across that canvas; it is also
              where the light behind the card is brightest
     cutX     the leftmost column, and cutY the lowest row, the
     cutY     cutout's ink reaches on that canvas — the corner of it
              nearest the card's corner fall. Nothing is ever drawn on a
              cutout, so cutout.js uses these two to work out how much
              of the fall lands on a figure, and says so if it is ever
              enough to see
     out      how far that line should rise above the card's top edge
     s        the plate's scale at rest; defaults to a plain cover fit of
              the card, and is only raised where a show's figure starts
              too low in the frame to clear the card edge at cover
     glow     "r, g, b" — the show's one glow colour, a single clean hue
              behind the card and nowhere else
     base     "r, g, b" — the deep tone the corner fall is mixed in at
              its darkest point, the card's bottom-left corner
     base2    the tone it warms to as it fades out across the card.
              Optional; a show that leaves it out gets one flat colour
     glowOp   how strong that light is for this title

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
      quip: ['Eight years are missing.', 'The instinct is not…'],
      callout: 'New season coming soon',
      meta: ['44m', '2025', 'Medical drama', 'TV-14'],
      tagline: 'Season 3 now streaming on FOX One',
      accent: '#3CFF8A',
      tint: '96, 52, 34', shade: '16, 10, 7',
      /* The card is wider than 16:9, so the art is cropped top and bottom.
         Held near the top of the frame to keep the cast's heads well clear of
         the card edge; the bottom of this one carries nothing. */
      focal: '42% 26%', keysize: '104%'
    },
    /* The brightest of the set. The supplied cutout is the face cluster,
       cut from this key art, so it goes back exactly where it came from:
       1044 wide at (850, 19) on the 1920 canvas.

       Sunset orange behind the card, and the only base that is not a
       near-black: a deep purple, so the card sits warmly inside its own
       light instead of being a black hole in the middle of it. */
    cut: {
      cut: 'assets/content/doc/cut.png', ink: 19, inkX: 1371, cutX: 850, cutY: 963,
      out: 63,
      glow: '255, 122, 61',   /* #FF7A3D */
      base: '38, 21, 52',     /* between #1E1029 and #2A1638 */
      glowOp: 1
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
      quip: ['Every hour opens', 'in the defendant’s chair…'],
      callout: 'New season coming soon',
      meta: ['42m', '2024', 'Anthology', 'TV-14'],
      tagline: 'Season 2 now streaming on FOX One',
      accent: '#FFB14E',
      tint: '200, 100, 42', shade: '26, 12, 4',
      /* Reverted to the original framing. */
      focal: '50% 46%'
    },
    /* The production key art, used as the card's picture as it came.
       One figure is lifted out of it: the second woman, supplied as her
       own cutout and located in the art by matching her against it —
       157 wide at (1076, 248), RMSE 7.4 over her whole silhouette. She
       is drawn at the art's own transform, so inside the card she is
       the art and nothing is doubled; above it she is the only thing
       there.

       Her hair rises 20 px over the card. The man in glasses stands 48
       px higher in the frame than she does, so with one shared
       transform — which is what makes the cutout register — there is no
       line that is both below her hair and above his: either nobody
       comes out of the card, or he meets its top edge. He meets it, with
       27 px of hair above his forehead, and the breakout is kept small
       for exactly that reason. */
    cut: {
      cut: 'assets/content/accused/cut.png', ink: 248, inkX: 1155, cutX: 1077, cutY: 863,
      s: .90, out: 20,
      glow: '255, 162, 74',   /* #FFA24A */
      base: '58, 22, 6', base2: '92, 36, 10',    /* #3A1606 -> #5C240A */
      glowOp: 1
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
      quip: ['Everyone knows everyone.', 'That’s the problem…'],
      callout: 'New season coming soon',
      meta: ['81m', '2022', 'Drama', 'TV-PG'],
      tagline: 'New season streaming on FOX One in 2027',
      accent: '#3CFF8A',
      tint: '14, 42, 26', shade: '3, 27, 15',
      focal: '36% 36%', keysize: '118%'
    },
    /* The man alone — the woman beside him never leaves the card. Cut
       from this key art at 332 wide and put back at (1200, 142), with a
       3 % zoom past cover so his head clears the top by 67. Sea green
       behind the card, off the water. */
    cut: {
      cut: 'assets/content/murder-small-town/cut.png', ink: 142, inkX: 1365, cutX: 1200, cutY: 624,
      s: .87, out: 67,
      glow: '47, 211, 163',   /* #2FD3A3 */
      base: '6, 18, 14',
      glowOp: 1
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
      quip: ['A big-city doctor.', 'A town with opinions…'],
      callout: 'New season coming soon',
      meta: ['43m', '2025', 'Comedy drama', 'TV-PG'],
      tagline: 'Season 2 now streaming on FOX One',
      accent: '#7FD8FF',
      tint: '18, 58, 84', shade: '4, 16, 26',
      focal: '36% 20%', keysize: '112%'
    },
    /* The full-canvas cut of this key art, already in register with it.
       Ocean blue behind the card and nothing else — this is the plate
       that used to read as fog, and the only colour on it now is light
       outside the card. The corner fade is what holds the white wordmark
       against that white sky. */
    cut: {
      cut: 'assets/content/best-medicine/cut.png', ink: 78, inkX: 1063, cutX: 895, cutY: 806,
      out: 76,
      glow: '46, 155, 255',   /* #2E9BFF */
      base: '6, 14, 22',
      glowOp: 1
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
      quip: ['The sand is the easy part…'],
      callout: 'New season coming soon',
      meta: ['45m', '2026', 'Drama', 'TV-14'],
      tagline: 'Coming to FOX One in 2027',
      accent: '#FFD166',
      tint: '140, 24, 18', shade: '30, 5, 4',
      /* Not reframed: this is the one show the crop cannot help. Left as
         it was, and flagged as needing new art rather than a new crop. */
      focal: '50% 40%'
    },
    /* PLACEHOLDER. New Baywatch art is coming and this is the only place
       it lands: swap the two paths on the line below — the plate and the
       cutout — and nothing else in C changes. Flagged on canvas under
       ?debug=1 so nobody reviews it as finished. */
    /* No cutout: the one supplied is a work in progress, so this card is
       plain key art with the same treatment as the rest. Framed from the
       top of the art so her head is in the card. Warm yellow light over
       a dark maroon base — the red plate carries the red itself. */
    cut: {
      ink: 0, inkX: 1200, out: 0,
      glow: '255, 201, 60',   /* #FFC93C */
      base: '58, 10, 18', base2: '78, 15, 26',   /* #3A0A12 -> #4E0F1A */
      glowOp: 1
    }
  }
};

/* The slate prototype C runs, in order. */
window.CUT_ORDER = ['murder', 'doc', 'accused', 'bestmed', 'baywatch'];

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
