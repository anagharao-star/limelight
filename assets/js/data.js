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
            the supplied masters in Content/ and capped at 12 s. Optional:
            see `still`
     still  optional 1920×1080 — what autoplay dissolves to where there is
            no clip. Bear Grylls, the Milwaukee Mile and FOX News @ Night
            arrived as .mov masters of 66 to 108 MB, past what can be
            served and with no transcoder to hand, so those three land on
            a frame that does not move. The sequence is otherwise
            identical. Add a `clip` and it takes over with no other change
     poster 440×660 — the supplied poster, normalised to 2:3 by a centred
            cover crop, never stretched. Full Bleed morphs into this.
     bleed  optional — a different 1920×1080 master for Full Bleed, where
            that prototype needs one the card does not.
     overlay optional — the characters cut out of that same master on the
            same canvas, so Full Bleed can put the top fade and the left
            wash under them and keep the shadows off their faces.
     halo   optional — a feathered copy of that overlay's alpha, for the
            soft lift under a silhouette. Named rather than derived,
            because a hard-edged overlay must not have one: Baywatch's is
            a clean cut and gets no halo.
     bleedFocal optional — Full Bleed's own background-position, where that
            prototype has to frame a show differently from the card. Doc
            does: the top melt runs 272 px down from the nav and the art
            has to drop until the hairline is clear of it.

   bg   dominant tone, painted under the image so there is no flash on load.
   pos  background-position for the hero.

   `cut` is the whole per-show contract for prototype C. The cutout there
   is not a separate picture: it is the characters lifted out of that
   show's own key art, on the same 1920 x 1080 canvas and at the same
   scale, so laying one over the other is a no-op inside the card and the
   only new thing on screen is whatever the card was cropping off the top.
   Those supplied as tight crops were located in the key art by matching
   them against it and composited back onto the full canvas untouched.
   The four cut this round register at an RMSE of 4.8 to 10.8 — Baywatch
   8.4, Bear Grylls 10.8, the Milwaukee Mile 8.6, FOX News @ Night 4.8 —
   each checked on a gamma-lifted difference composite, which shows a
   misregistration as a doubled outline and shows none.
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
              of the fall lands on a figure and logs it. It is no longer
              a defect when it does: the fall is drawn a second time over
              the cutout, masked by the cutout's own alpha, so the figure
              takes exactly the shade the plate takes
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
     status   the availability line, set in accent. One per show: a single
              line for the whole slate was wrong for half of it
     progress optional 0–1 — a title part-way through draws a 161 x 5 bar
              inline on the right of its status, filled to here
     cta      { primary, secondary } — each { label, icon, act }. act is
              what the button does: 'add' toggles My Stuff, 'watch' starts
              something, 'info' is the 60 x 60 icon-only square. The D-pad
              routes by position (cta-1, cta-2), never by label, so the row
              can differ per show without the focus model changing
     accent   the status line's colour. FOX News @ Night is the one show
              where this is text and nothing else: see its own note
     ombre    three stops, dark to light, for Showcase's 2 px card stroke.
              They travel around the perimeter, and hold still as a 135°
              gradient under prefers-reduced-motion
     ombreOp  optional — how strong that stroke is for this title
     tint     "r, g, b" deep show colour for the two bottom corner gradients
     shade    "r, g, b" near-black tone for the top-left quip shade
     focal    background-position for the art inside the card
     keysize  how far past a cover fit the art is zoomed. The rule it is
              tuned to: the art may be as large as it likes, as long as no
              face is cut by a card edge and no face sits under the copy
   Metadata, quips and synopses are still PLACEHOLDER copy, not final editorial. */
window.SHOWS = {
  baywatch: {
    title: 'Baywatch', treat: 't-impact',
    eyebrow: 'Coming soon',
    meta: ['Drama', 'Season 1'], rating: 'TV-14',
    synopsis: 'The lifeguards of Los Angeles County are back on the sand, and the water is the least of their problems.',
    img: { hero: 'assets/content/baywatch/hero.jpg', tile: 'assets/content/baywatch/tile.jpg', logo: 'assets/content/baywatch/logo.png', clip: 'assets/content/baywatch/clip.mp4', poster: 'assets/content/baywatch/poster.jpg',
          bleedFocal: '70% 30%', bleedSize: '112%',
          /* Full Bleed runs the same new key art and puts the lifeguard back
             on top of it as a character overlay, so the long top melt can
             never cross his face. Cut from this very file and registered to
             it pixel for pixel, with no halo: the edge is hard and stays
             hard. */
          overlay: 'assets/content/baywatch/overlay.png' },
    bg: '#1a4a6e', pos: '85% 40%',
    card: {
      quip: ['The sand is the easy part…'],
      meta: ['45m', '2026', 'Drama', 'TV-14'],
      status: 'Premieres Thursday, Jan 8 · 9/8c',
      cta: { primary: { label: 'Add to My Stuff', icon: 'plus', act: 'add' },
             secondary: { icon: 'info', act: 'info', label: 'More info' } },
      accent: '#00FF0D',
      ombre: ['#8A7200', '#FFF106', '#FFE566'],
      tint: '28, 82, 138', shade: '10, 28, 48',
      focal: '64% 17%', keysize: '114%'
    },
    /* The new key art, and the lifeguard lifted out of it: located by
       matching the supplied cutout against the art at 694 wide, (566, 80).
       He is the first figure this title has had with a head in frame. */
    cut: {
      cut: 'assets/content/baywatch/cut.png', ink: 80, inkX: 913, cutX: 566, cutY: 1079,
      out: 90,
      glow: '255, 228, 72',   /* sunny yellow card glow */
      base: '8, 22, 40', base2: '12, 36, 58',
      glowOp: .72
    }
  },
  murder: {
    title: 'Murder in a Small Town', treat: 't-serif',
    eyebrow: 'Streaming now',
    meta: ['Mystery', 'Season 1'], rating: 'TV-14',
    synopsis: 'A detective trades the city for a quiet harbour town, and finds the quiet is doing a lot of work.',
    img: { hero: 'assets/content/murder-small-town/hero.jpg', tile: 'assets/content/murder-small-town/tile.jpg', logo: 'assets/content/murder-small-town/logo.png', clip: 'assets/content/murder-small-town/clip.mp4', poster: 'assets/content/murder-small-town/poster.jpg',
          bleed: 'assets/content/murder-small-town/bleed.jpg', overlay: 'assets/content/murder-small-town/overlay.png',
          halo: 'assets/content/murder-small-town/halo.png' },
    bg: '#2b3f45', pos: '62% 50%',
    card: {
      quip: ['Everyone knows everyone.', 'That’s the problem…'],
      meta: ['81m', '2022', 'Drama', 'TV-PG'],
      status: 'New episode Thursdays 9/8c',
      cta: { primary: { label: 'Watch Now', icon: 'play', act: 'watch' },
             secondary: { label: 'Add to My Stuff', icon: 'plus', act: 'add' } },
      accent: '#3CFF8A',
      ombre: ['#2FC76C', '#3CFF8A', '#80FFB3'],
      tint: '14, 42, 26', shade: '3, 27, 15',
      focal: '36% 36%', keysize: '118%'
    },
    cut: {
      cut: 'assets/content/murder-small-town/cut.png', ink: 142, inkX: 1365, cutX: 1200, cutY: 624,
      s: .87, out: 67,
      glow: '47, 211, 163',
      base: '6, 18, 14',
      glowOp: 1
    }
  },
  doc: {
    title: 'Doc', treat: 't-impact',
    eyebrow: 'New season',
    meta: ['Medical drama', 'Season 3'], rating: 'TV-14',
    synopsis: 'A chief of medicine loses eight years of memory after a crash, and has to rebuild a life she cannot remember choosing.',
    img: { hero: 'assets/content/doc/hero.jpg', tile: 'assets/content/doc/tile.jpg', logo: 'assets/content/doc/logo.png', clip: 'assets/content/doc/clip.mp4', poster: 'assets/content/doc/poster.jpg',
          overlay: 'assets/content/doc/overlay.png', halo: 'assets/content/doc/halo.png',
          /* Full Bleed only: the melt runs 272 px down from the nav, so the
             art drops until the forehead and hairline are clear of it. */
          bleedFocal: '50% 74%' },
    bg: '#2b2724', pos: '50% 50%',
    card: {
      quip: ['Eight years are missing.', 'The instinct is not…'],
      meta: ['44m', '2025', 'Medical drama', 'TV-14'],
      status: 'S1 E4 · 24m left',
      /* The only title part-way through: the status line carries a bar. */
      progress: .6,
      cta: { primary: { label: 'Continue S1 E4', icon: 'play', act: 'watch' },
             secondary: { label: 'Add to My Stuff', icon: 'plus', act: 'add' } },
      accent: '#FF6A1F',
      ombre: ['#CC4B0A', '#FF6A1F', '#FFA06E'],
      tint: '96, 52, 34', shade: '16, 10, 7',
      focal: '50% 32%', keysize: '100%'
    },
    cut: {
      cut: 'assets/content/doc/cut.png', ink: 19, inkX: 1371, cutX: 850, cutY: 963,
      out: 63,
      glow: '255, 106, 31',   /* #FF6A1F */
      base: '38, 21, 52',
      glowOp: 1
    }
  },
  bear: {
    title: 'Running Wild with Bear Grylls', treat: 't-impact',
    eyebrow: 'New season',
    meta: ['Adventure', 'Season 2'], rating: 'TV-PG',
    synopsis: 'One drop zone, one guest and forty-eight hours of weather that does not care who they are.',
    img: { hero: 'assets/content/bear/hero.jpg', tile: 'assets/content/bear/tile.jpg', logo: 'assets/content/bear/logo.png', clip: 'assets/content/bear/clip.mp4', poster: 'assets/content/bear/poster.jpg',
          bleedFocal: '72% 50%', bleedSize: '108%',
          overlay: 'assets/content/bear/cut.png' },
    bg: '#5b7183', pos: '58% 42%',
    card: {
      quip: ['One drop zone.', 'No way back…'],
      meta: ['44m', '2026', 'Adventure', 'TV-PG'],
      status: 'Season 2 premieres Jan 8 · 9/8c',
      cta: { primary: { label: 'Watch S1 E1', icon: 'play', act: 'watch' },
             secondary: { label: 'Add to My Stuff', icon: 'plus', act: 'add' } },
      accent: '#8FCB4F',
      ombre: ['#6B993B', '#8FCB4F', '#B5E085'],
      tint: '38, 62, 74', shade: '8, 14, 18',
      focal: '72% 34%', keysize: '105%'
    },
    /* Cutout located against the key art at 698 wide, (630, 186). */
    cut: {
      cut: 'assets/content/bear/cut.png', ink: 186, inkX: 979, cutX: 630, cutY: 1078,
      s: .89, out: 69,
      glow: '143, 203, 79',   /* #8FCB4F */
      base: '10, 18, 13', base2: '20, 34, 22',
      glowOp: 1
    }
  },
  bestmed: {
    title: 'Best Medicine', treat: 't-light',
    eyebrow: 'New season',
    meta: ['Comedy drama', 'Season 2'], rating: 'TV-PG',
    synopsis: 'A big-city doctor restarts his practice in a harbour town where everyone already knows his name, and his business.',
    img: { hero: 'assets/content/best-medicine/hero.jpg', tile: 'assets/content/best-medicine/tile.jpg', logo: 'assets/content/best-medicine/logo.png', clip: 'assets/content/best-medicine/clip.mp4', poster: 'assets/content/best-medicine/poster.jpg',
          overlay: 'assets/content/best-medicine/overlay.png',
          halo: 'assets/content/best-medicine/halo.png' },
    bg: '#4d7d9c', pos: '64% 50%',
    card: {
      quip: ['A big-city doctor.', 'A town with opinions…'],
      meta: ['43m', '2025', 'Comedy drama', 'TV-PG'],
      status: 'New episode · S2 E5 out now',
      cta: { primary: { label: 'Watch Now', icon: 'play', act: 'watch' },
             secondary: { label: 'Add to My Stuff', icon: 'plus', act: 'add' } },
      accent: '#7FD8FF',
      ombre: ['#4BA8D6', '#7FD8FF', '#B8ECFF'],
      tint: '18, 58, 84', shade: '4, 16, 26',
      focal: '36% 20%', keysize: '112%'
    },
    cut: {
      cut: 'assets/content/best-medicine/cut.png', ink: 78, inkX: 1063, cutX: 895, cutY: 806,
      out: 76,
      glow: '46, 155, 255',
      base: '6, 14, 22',
      glowOp: 1
    }
  },
  sports: {
    title: 'Milwaukee Mile 250', treat: 't-impact',
    eyebrow: 'Live',
    meta: ['Racing', 'NTT IndyCar Series'], rating: 'TV-G',
    synopsis: 'Two hundred and fifty miles on the oldest oval in motorsport, live on FOX.',
    img: { hero: 'assets/content/sports/hero.jpg', tile: 'assets/content/sports/tile.jpg', logo: 'assets/content/sports/logo.png', clip: 'assets/content/sports/clip.mp4', poster: 'assets/content/sports/poster.jpg',
          bleedFocal: '62% 42%', bleedSize: '106%',
          overlay: 'assets/content/sports/cut.png' },
    bg: '#6c5a46', pos: '50% 45%',
    card: {
      quip: ['Two hundred and fifty miles.', 'One mile at a time…'],
      meta: ['NTT IndyCar Series', '2026', 'Racing', 'TV-G'],
      status: 'Green flag in 2h 15m · FOX',
      cta: { primary: { label: 'Add to My Stuff', icon: 'plus', act: 'add' },
             secondary: { icon: 'info', act: 'info', label: 'Event details' } },
      accent: '#FFD166',
      ombre: ['#D9A438', '#FFD166', '#FFE6A3'],
      tint: '120, 80, 30', shade: '18, 12, 6',
      focal: '66% 28%', keysize: '108%'
    },
    /* Cutout located against the key art at 1194 wide, (374, 90). The
       centre driver's crown is the ink line, so the stated breakout is the
       one all three clear and no head is ever cut by the card edge. */
    cut: {
      cut: 'assets/content/sports/cut.png', ink: 90, inkX: 971, cutX: 374, cutY: 1079,
      out: 87,
      glow: '255, 209, 102',
      base: '26, 18, 8', base2: '44, 30, 12',
      glowOp: 1
    }
  },
  news: {
    title: 'FOX News @ Night', treat: 't-impact',
    eyebrow: 'Tonight',
    meta: ['News', 'FOX News'], rating: 'TV-PG',
    synopsis: 'The day told straight, every night at eight.',
    img: { hero: 'assets/content/news/hero.jpg', tile: 'assets/content/news/tile.jpg', logo: 'assets/content/news/logo.png', clip: 'assets/content/news/clip.mp4', poster: 'assets/content/news/poster.jpg' },
    bg: '#2a3442', pos: '50% 40%',
    card: {
      quip: ['The day, told straight.', 'Every night at eight…'],
      meta: ['FOX News', '2026', 'News', 'TV-PG'],
      status: 'Tonight 8:00p PT · FOX News · TV-PG',
      cta: { primary: { label: 'Add to My Stuff', icon: 'plus', act: 'add' },
             secondary: { icon: 'info', act: 'info', label: 'More info' } },
      /* Accent TEXT only. Everything that paints a surface — tint, shade,
         glow, base, the stroke — is the same neutral cool slate Best
         Medicine uses, so News never gets a cyan wash or a cyan glow. */
      accent: '#00FFFB',
      ombre: ['#51707F', '#7FA3B5', '#A9C6D4'], ombreOp: .65,
      tint: '18, 58, 84', shade: '4, 16, 26',
      focal: '48% 34%', keysize: '110%'
    },
    /* Cutout located against the key art at 595 wide, (730, 198). */
    cut: {
      cut: 'assets/content/news/cut.png', ink: 198, inkX: 1027, cutX: 730, cutY: 1079,
      s: .90, out: 60,
      glow: '46, 155, 255',
      base: '6, 14, 22',
      glowOp: 1
    }
  }
};

/* The slate prototype C runs, in order. */
window.CUT_ORDER = ['baywatch', 'murder', 'doc', 'bear', 'bestmed', 'sports', 'news'];

/* One full row above the Limelight unit — scroll up from the card to see it. */
window.SHELVES_TOP = {
  title: 'Continue Watching',
  items: [
    ['Doc · S1 E4', 'doc'],
    ['Murder in a Small Town', 'murder'],
    ['Best Medicine · S2 E5', 'bestmed'],
    ['Running Wild · S1 E1', 'bear'],
    ['Milwaukee Mile 250', 'sports'],
    ['FOX News @ Night', 'news'],
    ['Accused', 'linear-gradient(120deg,#1e1a18 0%,#5a4a40 100%)'],
    ['The Cleaning Lady', 'linear-gradient(120deg,#243540 0%,#5a7a8c 100%)']
  ]
};

/* Rails below the Limelight. A card's second value is either a SHOWS key, which
   draws the real tile art, or a gradient sampled from the comp for the titles we
   were not given art for. */
window.SHELVES = [
  {
    title: 'My Watchlist',
    items: [
      ['Baywatch', 'baywatch'],
      ['Murder in a Small Town', 'murder'],
      ['Doc', 'doc'],
      ['Running Wild with Bear Grylls', 'bear'],
      ['Best Medicine', 'bestmed'],
      ['Milwaukee Mile 250', 'sports'],
      ['FOX News @ Night', 'news'],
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
