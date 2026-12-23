# Limelight — agent guide

FOX One TV Home screen **motion-design prototypes** for the promo unit between the top nav and the *My Watchlist* rail. Built by Anagha Rao for design review. Plain HTML/CSS/JS, no bundler, no build step.

**Live site:** https://anagharao-star.github.io/limelight/

**Hard rule for agents:** Do not change prototype code, HTML, CSS, JS, or binary assets unless the user explicitly asks. This repo’s agent setup is documentation and Cursor rules only unless a task says otherwise.

---

## What you are looking at

| Piece | Role |
|--------|------|
| `index.html` | Review hub: lists the three prototypes (`PROTOS` from `assets/js/data.js`), embeds each in a scaled iframe (`?embed=1`). |
| `prototypes/a-showcase.html` | **A · Showcase** — framed promo card with parallax, travelling stroke, in-card trailer handoff. |
| `prototypes/b-full-bleed.html` | **B · Full Bleed** — edge-to-edge key art, optional character overlay, poster morph + trailer. |
| `prototypes/c-cutout.html` | **C · Cutout** — thinner card, registered cutout breakout, backlight glow, expand to full-screen player. |
| `assets/js/tv.js` | Shared **1920×1080** stage scaling, D-pad focus engine, review bar, overlays (safe area, comp compare, focus map, notes). |
| `assets/js/data.js` | **`SHOWS`** slate, **`SHELVES`** rails, **`PROTOS`** registry. Single source of truth for per-title data. |
| `assets/js/card.js` | Renders prototype **A** (`LimelightCard`). |
| `assets/js/bleed.js` | Renders prototype **B** (`FullBleed`). |
| `assets/js/cutout.js` | Renders prototype **C** (`Cutout`). |
| `assets/css/tv.css` | Shell: nav, shelves, focus, review chrome. |
| `assets/css/card.css` / `bleed.css` / `cutout.css` | Pattern-specific layout and motion. |
| `Content/` | **Original** FOX-supplied art (reference only for humans; site uses `assets/content/`). |
| `assets/content/<slug>/` | Web-sized derivatives the prototypes load (~2 MB per title vs ~131 MB from originals). |
| `.nojekyll` | Tells GitHub Pages not to run Jekyll. |

Canvas is always **1920×1080** living-room TV, scaled to fit the viewport (`tv.js` `fit()`). Interaction is **D-pad first** (keyboard arrows); the review bar adds an on-screen remote for mouse/touch.

---

## Run locally

From the repo root:

```bash
python3 -m http.server 8000
```

Open http://localhost:8000/ (hub) or a prototype directly, e.g. http://localhost:8000/prototypes/a-showcase.html.

Serving over `http://` is required for video preload/play (file:// will break clips).

### Deploy

GitHub Pages: **Settings → Pages → Deploy from branch → `main` / (root)**. Push to `main` updates the live site. Private repos need a paid GitHub plan for Pages.

---

## Architecture in brief

1. **Data-driven shows** — Each title is a key on `window.SHOWS` in `assets/js/data.js` (`doc`, `accused`, `murder`, `bestmed`, `baywatch`). Renderers read `img`, `card`, and (for C) `cut`; they do not hard-code show names.
2. **Shared shell** — `TV.init()` in each prototype HTML file calls `TV.shell()` (unless disabled) to paint FOX ONE nav + three shelf rows from `SHELVES`, then mounts the Limelight unit into `#unit`.
3. **Focus / routing** — Focusable nodes use `data-f="id"` and optional `data-group="zone"`. Routes are merged in `TV.init({ routes })`; explicit routes beat geometric nearest-neighbour (`tv.js`). Press **F** for a focus map.
4. **Review bar** — Outside the canvas when not embedded. **Title** picker re-skins the unit (`setShow` in each prototype). On **A**, extra pickers: Parallax, Platform, Stroke, Review overlays. Number keys **1–9** only advance the **first** picker (Title on all three prototypes).
5. **Carousel / title order** — A, B, and C each keep a local `ORDER` array (same five keys). C uses `CUT_ORDER` from `data.js`. Keys **1–5** map to Title picker indices when the review bar is visible—not separate hotkeys wired in JS beyond `TV.pick`.
6. **Autoplay / video** — Muted H.264 clips at `assets/content/<slug>/clip.mp4`. **A:** 2.5 s dwell on **Add to My Stuff** (`card.js`). **B & C:** 3 s idle on either CTA (`?idle=` ms overrides). Clips do not loop in B; A loops in-card; C expands card to player then plays once.
7. **Assets** — `TV.root` is derived from the `tv.js` script URL so paths work from `prototypes/*.html` (`../assets/...`). Rails use `SHOWS` keys or CSS gradients for placeholder tiles.

---

## Show data and assets

### Folder layout

| `SHOWS` key | `assets/content/` slug | `Content/` originals |
|-------------|------------------------|----------------------|
| `doc` | `doc/` | `Content/Doc/` |
| `accused` | `accused/` | `Content/Accused/` |
| `murder` | `murder-small-town/` | `Content/Murder in a small town/` |
| `bestmed` | `best-medicine/` | `Content/Best medicine/` |
| `baywatch` | `baywatch/` | `Content/Baywatch/` |

### Standard files per title (`SHOWS[].img`)

| File | Typical size / role |
|------|---------------------|
| `hero.jpg` | 1920×1080 — card / full-bleed plate |
| `tile.jpg` | 640×360 — shelf cards |
| `logo.png` | ~800×192 — transparent title lockup |
| `clip.mp4` | ~1280×630, ≤12 s H.264 — trailer |
| `poster.jpg` | 440×660, 2:3 cover — **B** morph target |
| `bleed.jpg` | optional — **B** master when different from hero (Accused, Murder) |
| `overlay.png` | optional — **B** character layer (same canvas as hero/bleed) |
| `halo.png` | optional — soft alpha companion for overlay feather in **B** (`bleed.js` swaps `overlay.png` → `halo.png`) |
| `cut.png` | optional — **C** registered 1920×1080 cutout |

Also set on the show object: `bg` (dominant load color), `pos` / `card.focal` / `card.keysize` (art framing), `card` (quip, meta, tagline, accent, tint, shade), `cut` (breakout, glow colours, `ink`/`out`/`s`, paths).

Full field documentation is in the header comment block of `assets/js/data.js`.

### Swap art (example: Doc poster on Full Bleed)

1. Replace or add the derivative under `assets/content/doc/poster.jpg` (2:3, centred cover crop, never stretch).
2. Optionally replace the source in `Content/Doc/` for archival consistency.
3. `SHOWS.doc.img.poster` already points at `assets/content/doc/poster.jpg` — no JS change if the filename is unchanged.
4. Hard-refresh the browser (cache-busting query strings on CSS/JS are manual `?v=` bumps in HTML).

### Swap hero / key art

Replace `hero.jpg` (and `tile.jpg` if the rail should match). Update `card.focal`, `card.keysize`, and C `cut` registration if composition changes—see comments in `data.js` and design notes (**N**) in each prototype.

### Add a new show card

1. Add originals under `Content/<Show name>/`.
2. Create `assets/content/<slug>/` with the standard derivative set; register **C** `cut.png` on the full 1920×1080 canvas if using prototype C.
3. Add a new entry to `window.SHOWS` in `assets/js/data.js` (copy an existing show, adjust keys and colours).
4. Append the show key to `ORDER` in `a-showcase.html`, `b-full-bleed.html`, and to `CUT_ORDER` in `data.js` / `c-cutout.html` if it should appear in C.
5. Optionally add `['Title', 'yourkey']` to `SHELVES[0].items` (My Watchlist) or other rails.
6. Reload and use the review bar **Title** picker or keys **1–5** if it is within the first five titles.

### Add a fourth prototype

See `README.md` → “Adding a prototype”: copy `a-showcase.html`, mount inside `<section class="limelight" data-section="hero">` (hero section **1004 px** tall), wire `data-f` / `TV.init`, add to `PROTOS` in `data.js`.

---

## Code conventions

- **IIFE modules** on `window`: `TV`, `LimelightCard`, `FullBleed`, `Cutout`, plus `SHOWS`, `SHELVES`, `PROTOS`.
- **Escaping** user-facing strings in JS template HTML via small `esc()` helpers.
- **CSS custom properties** set from show data (`--tint`, `--accent`, `--key`, plate transform props on C).
- **Focus** uses a `.focused` class; TV does not call DOM `focus()` for D-pad (Tab sync is special-cased on A’s card).
- **Embed mode:** `?embed=1` hides review bar and keyboard handler — used by hub iframes.
- **Version hints:** `?v=` on script/link tags in prototype HTML; bump when agents need to invalidate cache.
- **Placeholder copy** — synopses, ratings, sports tiles, and some callouts are not final editorial (`data.js` header).
- **Naming** — In docs and UI prefer “promo unit”, “Limelight”, “the unit”, or pattern names (Showcase / Full Bleed / Cutout). **Never say “Limelight Unit”.**

---

## Design rules (Anagha — firm)

Apply these whenever changing visuals or art direction:

1. **Cutouts** — Clean hard edges; no glow, halo, feather, blur, or shadow on the cutout silhouette. Never crop through a face or neck.
2. **Top-left readability** — Every card keeps a **soft top-left corner gradient** (tagline shade), strong enough for text legibility, **never a circular vignette**.
3. **Restraint** — No milk/white frost, duotone, rim light, or stacked gimmick effects. Clean beats layered tricks.
4. **Consistency** — Layout and geometry stay aligned across **A, B, and C** (shared shell, CTA row, lockup metrics; C is thinner but same language).
5. **Info CTAs** — **(i) More Info**, **Series Details**, and **Event Details** are **icon-only squares** (see `tv.css` `.btn.square` pattern when adding player/shelf actions).
6. **CTA sizing** — Buttons **hug their label**; no over-wide hit targets beyond the design padding.
7. **Wording** — Never say **“Limelight Unit”**.

Prototype **C** notes in HTML also forbid drawing effects on the cutout layer (backlight is behind the card, not on figures). **B** uses `overlay`/`halo` only for full-bleed character emphasis—not the same as forbidden cutout glow.

---

## Review controls (keyboard)

| Key | Action |
|-----|--------|
| Arrows | D-pad |
| Enter / Space | OK |
| Esc / Backspace | Back |
| `F` | Focus map |
| `S` | Title-safe 5% overlay |
| `C` | Reference comp @ 55% |
| `N` | Design notes panel |
| `1`–`5` | First review-bar picker (Title → nth show) |
| `P` | **A only:** parallax variant |

Query params: `?idle=` (B/C dwell ms), `?parallax=still`, `?platform=roku`, `?stroke=static`, `?debug=1` (C flags placeholders), `?perf=1` (C motion logging).

---

## Inherited human docs

There is no `CLAUDE.md` in this repo. The root **`README.md`** is the original author guide (routing model, layout tokens, adding prototypes). Keep `AGENTS.md` aligned with it; prefer `data.js` comments for per-field truth.

---

## Known issues

Documented for agents; **do not fix** unless explicitly tasked.

| Issue | Detail |
|--------|--------|
| Copy vs behaviour | `index.html` and `README.md` still say nothing plays video; **A/B/C play muted `clip.mp4`** after dwell/idle on the primary CTA. |
| Hub copy | Hub “Notes on this build” still describe placeholder gradients for hero art; the five main titles use **real** `assets/content` art. |
| Baywatch on C | No `cut.png`; card is key-art only with glow. `data.js` marks art as needing replacement. |
| Editorial | `card.callout` is often “New season coming soon” for shows already marked streaming in `tagline` (called out in A’s notes). |
| Phone canvas | Comments in `tv.js` / `tv.css` mention a **390×844** C phone variant and **M** key; not implemented in current HTML/CSS. |
| `Content/**/*.mov` | Gitignored; trailer masters must be transcoded to `assets/content/*/clip.mp4` locally. |
| Headless / automated loads | Video requests may show `net::ERR_ABORTED` when preload is cancelled; paths return **HTTP 200** when fetched to completion. |
| Accused C tradeoff | Small breakout (20px) vs man in glasses hitting card top—documented in C notes. |

Local verification (Dec 2025): hub + all three prototypes loaded with **no `console.error`**; no **4xx** asset responses when served from repo root.

---

## Quick task recipes

- **“Swap Doc’s B poster”** → `assets/content/doc/poster.jpg` (+ optional `Content/Doc/` source).
- **“Change which show loads first on B”** → `ORDER` array at bottom of `prototypes/b-full-bleed.html` (first key is initial mount).
- **“Add rail tile for a new show”** → `SHELVES` entry with `[label, showsKey]` in `data.js`.
- **“Tune cutout breakout”** → `SHOWS.<key>.cut` (`out`, `ink`, `s`, `glow`, `base`) and re-export registered `cut.png`.

When unsure, open **Notes (`N`)** in the relevant prototype — routing tables and measurements live there.