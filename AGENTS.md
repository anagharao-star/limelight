# Limelight · FOX One — guide for Cursor agents

This repo is **Anagha Rao's motion/design prototypes** for the **Limelight** promo unit on the FOX One TV Home screen—the large area between top nav and **My Watchlist**. It is a **static site** (HTML, CSS, vanilla JS). There is **no build step**.

**Live site:** https://anagharao-star.github.io/limelight/  
**Do not change how prototypes look or behave** unless the user explicitly asks. Prefer editing `assets/js/data.js`, assets under `assets/content/`, or copy in the review hub—not layout/CSS/behavior—when the task is content-only (posters, shows, copy).

---

## What each page is

| Path | Role |
|------|------|
| `index.html` | Review **hub**: lists prototypes from `PROTOS` in `data.js`, embeds previews in iframes (`?embed=1`). |
| `prototypes/a-showcase.html` | **A · Showcase** — single promo card in the page (`LimelightCard`). |
| `prototypes/b-full-bleed.html` | **B · Full Bleed** — edge-to-edge art, morph to poster + trailer (`FullBleed`). |
| `prototypes/c-cutout.html` | **C · Cutout** — thinner card, cast breakout, expand to player (`Cutout`). |

All three share the same **1920 × 1080** canvas, TV shell (nav + rails), and D-pad focus model. A bottom **review bar** (mouse/touch remote + pickers) is **review chrome**, not shipped UI.

---

## File map

```
index.html                          Hub (standalone styles; loads data.js for PROTOS)
prototypes/
  a-showcase.html                   A entry + TV.init + LimelightCard wiring
  b-full-bleed.html                 B entry + FullBleed wiring
  c-cutout.html                     C entry + Cutout wiring
assets/
  css/tv.css                        Canvas scale, nav, rails, focus, review bar
  css/card.css                      Pattern A card
  css/bleed.css                     Pattern B full bleed
  css/cutout.css                    Pattern C cutout + player expand
  js/tv.js                          Scale, shell, focus engine, overlays, review bar
  js/data.js                        PROTOS, SHOWS, SHELVES, CUT_ORDER — single source of truth
  js/card.js                        LimelightCard renderer (A)
  js/bleed.js                       FullBleed renderer + autoplay (B)
  js/cutout.js                      Cutout renderer + glow + expand (C)
  img/                              FOX ONE logo, comp reference, fox mark, player scrim
  content/<slug>/                   Web-sized assets per title (what SHOWS paths point at)
Content/<Show name>/                Original supplied art (source of truth for designers; not linked from JS)
.nojekyll                           GitHub Pages: allow paths that Jekyll would ignore
```

**Script load order on prototypes:** `data.js` → `tv.js` → `{card|bleed|cutout}.js` → inline `TV.init(...)`.

Paths in `SHOWS` are **relative to the site root** (e.g. `assets/content/doc/poster.jpg`). Prototype pages live under `prototypes/`, but `tv.js` sets `TV.root` to `../` when loaded from there so URLs resolve correctly.

---

## Run locally and deploy

**Local:**

```bash
python3 -m http.server 8000
```

Open http://localhost:8000 (hub) or http://localhost:8000/prototypes/a-showcase.html (single prototype).

Use a **local HTTP server**—not `file://`—so video preload and relative roots behave like production.

**Deploy:** GitHub Pages → **Deploy from branch** → `main` → **`/` (root)**. Push to `main` updates the live site. No CI or compile.

---

## Data model (`assets/js/data.js`)

### `PROTOS`

Registry for the hub and prev/next in the review bar: `id`, `file`, `name`, `pattern`, `blurb`, `path`, `strengths`, `risks`.

### `SHOWS` (per-title contract)

Each key (e.g. `doc`, `accused`, `murder`, `bestmed`, `baywatch`) is one title.

| Field | Purpose |
|-------|---------|
| `title`, `treat`, `eyebrow`, `meta`, `rating`, `synopsis` | Shell/metadata (much copy is **placeholder**). |
| `img.hero` | 1920×1080 key art for card/bleed background. |
| `img.tile` | 640×360 for rails / picker tiles. |
| `img.logo` | Transparent title lockup (~800×192). |
| `img.clip` | H.264 trailer segment (~12s max) for autoplay. |
| `img.poster` | 2:3 poster (cover crop); B morph target. |
| `img.bleed` | Optional alternate 1920×1080 master for B (e.g. Accused overlay register). |
| `img.overlay` | Character cutout on full canvas for B z-order (fade under faces). |
| `bg`, `pos` | Dominant color under images; default hero position. |
| `card.*` | **Pattern A/B** promo copy: `quip[]`, `callout`, `meta[]`, `tagline`, `accent`, `tint`, `shade`, `focal`, optional `keysize`. |
| `cut.*` | **Pattern C** only: registered cutout, glow colors, breakout geometry (`ink`, `inkX`, `cutX`, `cutY`, `out`, `s`, `glow`, `base`, `base2`, `glowOp`), optional `cut` path. |

Comments at the top of `data.js` document cutout registration (full 1920×1080 canvas, RMSE alignment with hero).

### `SHELVES`

Rail rows below the unit. Each item is `[displayName, SHOWS key | CSS gradient]`. Real shows use a `SHOWS` key; missing art uses `linear-gradient(...)`.

### `CUT_ORDER`

Order of titles when flipping shows in **C** (review bar / keyboard `1`–`5` map to first picker only—see below).

---

## How each prototype works

### Shared: `tv.js`

- **Scale:** `.viewport` / `.stage` fit 1920×1080 to the window.
- **Focus:** Elements use `data-f="unique-id"` and optional `data-group="zone"`. Routes in `TV.init({ routes })`; else geometric nearest-neighbor. Class `focused`, not native `:focus` for arrows (Tab still syncs on buttons where wired).
- **Shell:** `TV.shell()` injects nav + `SHELVES` rails unless disabled.
- **Review:** `F` focus map, `S` safe area, `C` comp overlay, `N` notes from `<template id="notes">`.
- **Keys `1`–`9`:** Jump options on **first** `cfg.pick` picker only (title carousel on all three).
- **A only:** `P` cycles parallax variant (also in review bar).

Default focus path: **Nav Home** → ▼ → **Add to My Stuff** → ▼ → **My Watchlist** (`primary: 'cta-add'`, `@cta` routes).

### A · Showcase (`card.js`)

- Renders one **Limelight promo card** from `SHOWS[key].card` + `img.hero`.
- Layers: glow, video under key art, tints, top-left shade, logo scrim, quip, CTAs.
- **Autoplay:** ~2.5s on **Add to My Stuff** with focus on card CTAs; key art dissolves to preloaded `clip` (video stays opacity 1; art fades off).
- **Re-skin:** `LimelightCard.set(SHOWS[key])`. Slate order in page: `ORDER = ['murder','doc','accused','bestmed','baywatch']` (same five everywhere except `CUT_ORDER` order in C).
- Extra review pickers: Parallax, Platform (STV/Roku glass), Stroke, Review overlays.

### B · Full Bleed (`bleed.js`)

- Full-width media stack: art/clip, top/bottom fades to `#121212`, left wash, optional **overlay** above washes (character-safe), UI column aligned to watchlist margin.
- **Autoplay:** ~3s on either CTA; **morph** poster replaces logo block, then **roll** art→clip.
- Uses `img.bleed || img.hero`; `overlay` + derived `halo.png` when present.

### C · Cutout (`cutout.js`)

- Thinner card; **same transform** on plate + optional `cut.png` (breakout above card top).
- **Glow** via box-shadow halos (`glow` / `base` from `cut`).
- **Corner fall** (angled gradient, not a circle) for logo legibility—no tint on the photograph.
- **Autoplay:** 3s idle on CTAs; card expands to fullscreen player (`player-scrim.png` UI).
- **Baywatch:** no `cut.cut` path—plain key art only (WIP cutout noted in data).

---

## Common tasks (step-by-step)

### Swap a poster (e.g. Doc on B)

1. Replace file: `assets/content/doc/poster.jpg` (keep **2:3**, cover crop; do not stretch).
2. If dimensions change, only replace the file—`SHOWS.doc.img.poster` already points there.
3. For B overlay alignment, poster-sized cutouts differ from full-bleed overlay—see comments for Accused/B overlay vs poster-height crops.

### Swap key art / hero

1. Update `assets/content/<slug>/hero.jpg` (and usually `tile.jpg` from same master).
2. Adjust `bg`, `pos`, and `card.focal` / `card.keysize` so faces are not clipped and copy stays readable.
3. For **C**, update or regenerate `cut.png` on the **same 1920×1080** register; update `cut.*` ink/out/s if breakout changes.

### Add a new show

1. Create `assets/content/<slug>/` with at minimum: `hero.jpg`, `tile.jpg`, `logo.png`, `clip.mp4`, `poster.jpg`; for C add registered `cut.png`; for B add `overlay.png` (+ `bleed.jpg`, `halo.png`) when needed.
2. Add object to `window.SHOWS` in `data.js` (copy an existing entry, change paths and `card` / `cut`).
3. Add slug to:
   - `ORDER` arrays in `a-showcase.html` and `b-full-bleed.html` inline scripts,
   - `CUT_ORDER` in `data.js` for C,
   - Optional: `SHELVES` rows and hub copy in `PROTOS` if it is a new pattern (rare).
4. Do **not** rename slug folder without updating every path in `SHOWS`.

### Add a rail card only

Edit `SHELVES` in `data.js`: new `['Title', 'showkey']` or gradient string.

---

## Code conventions

- **Vanilla IIFE modules** on `window` (`TV`, `LimelightCard`, `FullBleed`, `Cutout`). No bundler, no framework.
- **Per-show differences belong in `data.js`**, not in CSS, when possible. Renderers map `SHOWS` fields to CSS custom properties (`--key`, `--focal`, `--tint`, etc.).
- **TV.root** prefixes asset URLs from prototype pages.
- **Version query strings** on CSS/JS (`?v=…`) are cache busting—bump when asked to invalidate caches.
- **Embeds:** `?embed=1` hides review bar and keyboard handling (used by hub iframes).
- **Placeholder editorial** is marked in `data.js` and prototype notes; do not treat synopses/callouts/sports tiles as final product copy.
- **Naming:** Say **Limelight** or **the unit**—never **"Limelight Unit"** in user-facing copy or docs you add.

---

## Design rules (Anagha — firm)

Apply to any visual or motion change across **A, B, and C**:

1. **Cutouts:** Clean hard edges only—no glow, halo, feather, blur, or shadow on the cutout figure. Never crop across face or neck.
2. **Top-left readability:** Every card keeps a **soft top-left corner gradient** (shade/fall), strong enough for text—not a circular vignette.
3. **Restraint:** No milk/white frost, duotone, rim light, or gimmicky stacked effects. Clean beats stacked effects.
4. **Consistency:** Layout and geometry stay aligned across A, B, and C (margins, button row, lockup scale relationships—see spec sections in each prototype's `N` notes).
5. **Icon CTAs:** **(i) More Info**, **Series Details**, and **Event Details** are **icon-only squares** (production pattern; `TV.icon('info')` exists for future use).
6. **CTAs hug their text** (padding tight to label; no over-wide pills).
7. **Wording:** Never say **"Limelight Unit"**.

Pattern-specific nuance is documented in each HTML `<template id="notes">` (press `N` in a prototype)—treat those as authoritative for motion timing and layer stacks.

---

## Controls (quick reference)

| Key | Action |
|-----|--------|
| Arrows | D-pad |
| Enter / Space | OK |
| Esc / Backspace | Back |
| `1`–`5` | Cycle title (first picker) |
| `F` / `S` / `C` / `N` | Focus map / safe / comp / notes |
| `P` | A only: parallax variant |

---

## Known issues

Documented gaps only—**do not “fix” these** unless the user asks.

1. **Hub copy vs. behavior:** `index.html` “Notes on this build” still says backgrounds are generated gradients and that nothing plays video. In reality, units use **real key art** from `assets/content/`, and **A/B/C autoplay `clip.mp4`** after focus dwell on CTAs. `README.md` also says “Nothing here plays video” in the Content section—outdated relative to A/B/C autoplay.
2. **Baywatch (C):** No `cut.cut` asset wired; card is key art only until new art and paths are swapped (see comments on `SHOWS.baywatch.cut`).
3. **Placeholder content:** Synopses, ratings, seasons, `callout` strings, and most sports/trending rail tiles are not final editorial.
4. **Accused cutout tradeoff:** Only one figure breaks out; shared transform means the man in glasses meets the card top edge—documented in C notes.
5. **Original masters:** Large `.mov` files under `Content/` are gitignored; only `assets/content/*/clip.mp4` is served. Regenerating clips requires local processing from `Content/`.
6. **Automated smoke tests:** Headless loads may log **aborted** video requests during `networkidle` (preload teardown); files return **HTTP 200** when fetched directly— not missing paths.
7. **No in-repo Claude instructions:** `.claude/` is gitignored; there was no `CLAUDE.md` to migrate—`README.md` and inline comments in `data.js` / JS headers are the prior authoring context.

---

## Related reading

- `README.md` — Human-oriented overview, routing explanation, design tokens, adding a **new prototype** (copy `a-showcase.html` pattern).
- Prototype **Notes** (`N` key) — Routing tables, motion specs, open questions.

When unsure, read the renderer header (`card.js`, `bleed.js`, `cutout.js`) and the show block in `data.js` for the title you are changing before editing CSS or HTML structure.