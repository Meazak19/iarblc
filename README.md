# IArbLC — Inbavijayan Arbitration Law Chambers

A storytelling website for the premier exclusive arbitration chambers of the Indian Subcontinent, built to match the uploaded logo's palette (deep navy `#162441` + ivory) with a candlelit gold accent.

**Stack:** HTML · CSS · vanilla JS · Bootstrap 4 · GSAP (ScrollTrigger, SplitText) · **Lenis** smooth scroll · Google Fonts · all assets self-hosted, no runtime CDN.

---

## Run it

```bash
cd iarblc
python3 -m http.server 8080
# open http://localhost:8080
```

> Serve it over HTTP — the WebFont files and the GSAP/Lenis bundles are same-origin assets, and `file://` can block them in some browsers.

---

## The story structure

| Chapter | Section | Signature interaction |
|---|---|---|
| **Prologue** | Hero | 170vh **sticky card**: the court image pins, then shrinks & rounds its corners as the paper chapter slides up beneath it. Word-masked title reveal on load. |
| **I — The Chambers** | About + manifesto | SplitText line reveals. **Pinned manifesto**: the statement text illuminates word-by-word, scrub-driven, as the section holds. Layered collage (two frames at different parallax depths + rotating wax stamp). |
| **II — The Practice** | 5 arenas | **Pinned horizontal scroll.** Cards enter with a cinematic scale + opacity bloom, images counter-parallax inside their frames, ghost numeral "II" drifts behind. Live progress hairline + `01 / 05` counter. |
| **Interlude** | Belt marquee | Two offset marquee rows whose speed reacts to **scroll velocity** via `quickTo` (idle drift resumes automatically). |
| **III — The Journey** | 3 acts | Scroll-drawn gold timeline; a **crossfading sticky visual** swaps the act image (clip-path wipe) as each act activates; nodes pulse. |
| **— Instruments** | 5 offerings | Rows with hover-slide; a **floating image preview** follows the cursor, easing behind, clamped to the viewport. |
| **IV — The World Stage** | 4 sector groups / 21 sectors | **Pinned narrative** — groups cross-fade in place, list items stagger in with per-index delays, globe rotates with scroll, **seat arcs draw themselves** (stroke-dashoffset), tick indicators advance. |
| **V — The People** | Counsel | Cards reveal + subtle 3D tilt, magnetic email link. |
| **VI — Enquiries** | Finale | Line-masked invitation, breathing rings (scrubbed counter-rotation), magnetic email, phone CTAs, and a **giant outlined `IArbLC` wordmark** rising in the footer. |

### Global layers
- **Preloader** — percentage counter, then two navy bands split apart to reveal the hero.
- **Fullscreen menu** — chapter index on the left, **hover-swapping image preview** on the right.
- **Custom cursor** — dot + eased ring, grows on links, reads "View" over imagery (`mix-blend-mode: difference`).
- **Chapter rail** — right-edge index with active state, hover tooltips, and light/dark context switching.
- **Header** — hides on scroll-down, returns on scroll-up; gold scroll-progress hairline.
- **Film grain**, skip link, focus styles, `prefers-reduced-motion` + no-JS fallbacks.

---

## Smooth scroll architecture (jitter-free by design)

Lenis drives the page; GSAP's ticker drives Lenis — the canonical no-conflict pairing:

```js
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add(t => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);
```

- One RAF loop (GSAP's), never two competing loops.
- Anchor links route through `lenis.scrollTo()` with a custom ease; Lenis pauses while the fullscreen menu is open.
- All pins use `anticipatePin` and refreshes are throttled; a capped `ResizeObserver` catches late layout shifts.
- Touch devices skip Lenis entirely (`syncTouch: false`) so native momentum feels right.

**Verified:** 1512 / 1280 / 1024 / 768 / 390 / 320 px — no horizontal overflow at any width (`scrollWidth === clientWidth` everywhere), 104 ScrollTriggers, 2 pins, zero console errors.

---

## Design system

```
--navy        #162441   logo background
--navy-deep   #0E1930   night panels
--cream       #F5F0E6   paper sections
--paper       #FBF8F1
--gold        #C6A46B   candlelight accent
--gold-soft   #DCC292
--ink         #182642
```

**Typography**
- `EB Garamond` — editorial serif, headlines & body (legal, classical)
- `Marcellus` — Roman display for ghost numerals, stat figures, the footer wordmark
- `Jost` — geometric sans for labels, nav, buttons (wide-tracked uppercase)

**Imagery** — generated to one art direction: chiaroscuro navy + amber, no people, editorial. In `assets/img/`.

---

## File map

```
iarblc/
├── index.html
├── css/
│   ├── fonts.css        # local @font-face declarations
│   └── style.css        # design system + every section + responsive passes
├── js/
│   └── main.js          # the whole GSAP/Lenis engine (numbered modules)
└── assets/
    ├── fonts/           # EB Garamond, Marcellus, Jost (.woff2)
    ├── img/             # logo cutouts + all photography
    └── vendor/          # gsap, ScrollTrigger, SplitText, lenis,
                         # bootstrap 4.6, jquery 3.7
```

`main.js` is organised into 23 labelled modules (Lenis → splits → preloader → cursor → header → menu → rail → hero → reveals → manifesto → collage → stats → horizontal practice → belts → journey → people → instruments → world → finale → footer → boot), so any single behaviour can be adjusted in isolation.

---

## Notes

- **Content** — every word is from the supplied PDF. Sector lists are grouped into four narrative panels (21 sectors, all represented) for pacing.
- **Contact** — all emails and numbers from the brief are live `mailto:` / `tel:` links.
- **Logo** — your upload, cut to transparent white + navy versions used in header, preloader, menu watermark and footer.
- **Bootstrap 4** — grid and utilities only; the visual system is hand-written CSS on top.


---

## Simplified build (Dec 2026)

Scroll animations, pinned panels, smooth-scroll, custom cursor, preloader and the chapter rail were removed. Layout is one simple top-to-bottom flow, tuned mobile-first (`css/simple.css` loaded after `style.css`; `js/main.js` only toggles the menu). Logo lockup: `assets/img/logo-lockup.png`.
