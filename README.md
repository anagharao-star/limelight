# Limelight · FOX One design review

Prototypes for the **Limelight** unit on the FOX One TV Home screen. It fills the open area between the top nav and the *My Watchlist* rail in the supplied comp.

Every prototype is built on a fixed **1920 × 1080** canvas and scaled to fit the browser window. They are driven by a **D-pad**, not a mouse.

## View it

Open `index.html` in a browser. Or serve the folder:

    python3 -m http.server 8000

then go to http://localhost:8000.

### Publish for review (GitHub Pages)

Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)`.
The site is plain HTML, CSS and JS. There is no build step. Pages on a private repo needs a paid GitHub plan; otherwise share the folder as a zip.

## Prototypes

| | Pattern | Focus path |
|---|---|---|
| **A · Showcase** | A single promo card sitting in the page | Nav ▼ Add to My Stuff ▼ My Watchlist |
| **B · Full Bleed** | Edge to edge, no container; title and meta morph into the poster as the trailer rolls | Nav ▼ Add to My Stuff ▼ My Watchlist |
| **C · Cutout** | A shorter card lit from behind, with the cast cut out and breaking its top edge | Nav ▼ Add to My Stuff ▼ My Watchlist |

Each prototype has a **Notes** panel (press `N`) with its routing table, behaviour, spec numbers and open questions.

## Controls

| Key | Remote |
|---|---|
| Arrow keys | D-pad |
| Enter / Space | OK |
| Esc / Backspace | Back |
| `F` | Focus map: draws where each D-pad key goes from the focused item |
| `S` | Title-safe area (5% overscan) |
| `C` | Overlay the original comp at 55% |
| `N` | Design notes |
| `1`–`5` | A, B and C: re-skin the unit with another title |
| `P` | Prototype A only: flip the parallax variant, full ↔ still |
| `M` | Prototype C only: flip the canvas, television ↔ phone |

The bar at the bottom of each prototype has an on-screen remote for mouse and touch.

## How routing works

`assets/js/tv.js` is a small focus engine modelled on how TV clients behave.

- Every focusable element has `data-f="unique-id"` and an optional `data-group="zone"`.
- A key press first looks for an **explicit route**: `routes['@group']`, then `routes['element-id']` (id wins). A route is an id, `null` (blocked) or a function returning an id.
- With no route, it falls back to **nearest-neighbour geometry** in that direction.
- Blocked moves play a short "bump" so the edge is obvious.
- Held keys are throttled to about 9 moves per second, like a remote.
- Back walks out: rails → primary action → Home tab → exit prompt.

Routes are declared in one place per prototype, in its `TV.init({ routes: {...} })` call.

## Layout

    index.html                     review hub
    prototypes/
      a-showcase.html
      b-full-bleed.html
      c-cutout.html
    assets/
      css/tv.css                   canvas, nav, buttons, rails, focus states
      css/card.css                 the Limelight promo card (prototype A)
      css/bleed.css                the full-bleed Limelight (prototype B)
      css/cutout.css               the cutout card, both canvases (prototype C)
      js/tv.js                     scaling, focus engine, review chrome
      js/card.js                   renders the promo card from one SHOWS entry
      js/bleed.js                  renders the full-bleed unit, and its autoplay
      js/cutout.js                 renders the cutout card, and its step-in
      js/data.js                   the title slate, focal points, rails
      img/foxone-logo.png          cut from the comp (white on transparent)
      img/reference-comp.png       the comp at 1920 × 1080, for the Compare overlay
      content/<slug>/              web-sized assets per title
                                   (hero, tile, logo, poster, clip, cutout)
    Content/                       the supplied originals, untouched

## Adding a prototype

1. Copy `prototypes/a-showcase.html`.
2. Put the unit's markup inside `<section class="limelight" data-section="hero">`. Keep it **1004 px tall** so the rail below peeks as in the comp.
3. Add `data-f` and `data-group` to anything focusable.
4. Call `TV.init({ start, primary, routes, onFocus, onSelect })`.
5. Add an entry to `PROTOS` in `assets/js/data.js`. It then appears in the hub and in the prev/next buttons.

## Design tokens taken from the comp

| | |
|---|---|
| Canvas | 1920 × 1080 |
| Background | `#121212` |
| Nav | tabs 60 px tall, 24 px type, selected pill `rgba(255,255,255,.2)`, 24 px gaps |
| Content margin | 160 px left (matches the My Watchlist title) |
| Rail cards | 252 × 142, 12 px radius, 286 px pitch, title at y 1012, cards at y 1068 |
| Focus | solid white fill with dark text on buttons and tabs; 4 px white ring on tiles; scale 1.06–1.08 |
| Min button height | 72 px |

## Content

Key art, title logos and tile crops are the real supplied assets. The originals live in `Content/`; `assets/content/` holds web-sized derivatives (hero 1920 × 1080, tile 640 × 360, logo 800 × 192 with alpha) so a prototype loads about 2 MB rather than 131 MB.

Still placeholder: synopses, ratings, seasons, and the live game in C — there is no sports key art in the supplied set, so that tile is a generated gradient. Nothing here plays video.

The type stack is the system font (San Francisco on Apple devices), which is what the comp uses. Other platforms fall back to a similar sans.
