# Validation — 2026-09-29

- `node scripts/build.mjs`: passed. Produces comparison, Quiet Cinema, Studio and 404 pages.
- `node scripts/check.mjs`: passed. Validates project fields, unique IDs, local media, HTTPS source links, optional-content schema and generated local links/anchors.
- JavaScript syntax checks: passed.
- Rendered in installed Chrome using Playwright at 1440, 390 and 320 pixels: all three pages returned HTTP 200, had no horizontal overflow and loaded every in-page image after scrolling.
- Both designs: film dialogs open, Escape closes, keyboard focus returns to the originating control.
- Image-motion pause/resume and reduced-motion preference: passed.
- Video: clicking play creates the correct Vimeo embed; closing the dialog removes the iframe and stops its lifecycle. The automated browser received Vimeo's connection-security restriction. **Successful video streaming was not verified**. The original “Watch on Vimeo” link is always provided so visitors can open Vimeo directly.
- No browser JavaScript errors observed in the interaction checks.
- Content reviewed against the original archive, FIRST, Vimeo and AIDC sources. Image descriptions checked against downloaded media.

This validates the website and its local interactions, not third-party video availability in every visitor's browser, ownership transfer, or custom-domain DNS. No DNS records were changed.

## 2026-10-06 — Elena Canva version

- Build and content/link checks pass for 7 generated pages. All third-version font, logo, still and local navigation references exist. `git diff --check` passes.
- Compared the exported Canva PDF to local rendering: original logo and matching fonts, orange/blue palette, homepage composition, centered project information, 4 stills in original order, real contact details. Press uses readable labels for the same source links.
- Browser checked at actual CSS widths 1242, 1023, 390 and 320px (the embedded browser has a display zoom). The four new routes have no horizontal overflow at 320 or 1023px. Desktop and phone layouts visually inspected.
- Clicked Home → Works → film → Contact → Home; browser Back and page refresh work. Email and Instagram targets match the supplied design. Full-resolution stills load when scrolled into view.
- The two old generated designs, their CSS/JS and shared content remain byte-for-byte unchanged from the previous commit. Only the comparison entrance gains the third option.
- A separate code review found tablet CONTACT overflow and missing spacing between inline mobile introduction spans; both fixed and rechecked.
- Navigation remains ordinary HTML links. Native view transitions last 160–300ms; reduced-motion CSS disables animation. The preview logged native transition cancellations during viewport/navigation inspection; these did not interrupt navigation. No application-script exception was observed. Browsers without native page transitions fall back to normal navigation.
- No video player or form was added. No custom-domain/DNS changes. All versions retain noindex.

## 2026-10-07 — Edition 04 interaction refinement

Scope: `/motion/` only (`src/motion.*` and the generated `dist/motion/`). Every file outside `dist/motion/` was byte-compared with the previous build and is unchanged, so `/elena/`, `/quiet/`, `/studio/` and the comparison entrance are untouched. `npm run build` and `npm run check` pass.

Method: headless Chromium (Playwright) at about 60Hz with synthetic mouse, keyboard and touch input, per-frame sampling of positions, transforms and opacity, screen recordings and contact sheets. The previous build was kept running beside the new one for side-by-side measurements. Two independent review rounds (six lenses plus a skeptic that reproduced each finding, then a re-verification and a final check) found issues that were fixed before delivery.

- Works: the floating follower was the cause of the reported feel. It trailed the pointer by about 81ms × speed with a 28px offset, so above roughly 345px/s the cursor sat inside the picture; it covered the film title in about 94% of hover frames and pinned at the window edge. Four alternatives were prototyped and measured with one shared script; an enhanced permanent still was chosen. Now: title covered 0%, no image moves with the pointer, hover feedback reaches 90% in about 140ms and rests by about 230ms, the title never moves, clicks at any moment open the film.
- Grid / Desk: the transition had never played (a 1px border change cancelled it on its first frame). It now plays in both directions (largest per-frame step about 15px, done in about 0.4–0.47s), rapid toggles end in the last-chosen mode, and an arrangement survives switching back and forth without drifting.
- Page changes: the window after arrival in which clicks were swallowed went from about 320ms to about 220ms (median); the Works still now becomes the film cover as one picture, also when images revalidate slowly.
- Viewer: opens at its final size (it used to open as a thin strip), never shows an empty frame or a stale picture at full strength, closes on a tap outside without clicking the page beneath, and returns focus.
- Stickers: pickup, settle and animated put-back; a sticker released on the logo, navigation or text glides clear; keyboard moves, resizes and touch were checked at 320–1440px.
- Phones and tablets: no horizontal overflow at 300–1440px; touch targets at least 44px; native scrolling over photographs on the Desk; the Move handle drags.
- Keyboard, reduced motion and no-JS: visible focus throughout; reduced motion removes zoom, travel and page transitions while dragging still works; without JavaScript every page reads and links normally.

Not tested: real touch hardware, real trackpads and mice, 120Hz displays (motion is time-based and was simulated at 30/120Hz), Safari and Firefox (features without support fall back to instant changes), screen-reader speech (the accessibility tree was checked). The site was not republished; the live preview still shows the previous version.


## 2026-10-08 — Elena review

- `npm run build`, `npm run check`, JavaScript/module syntax checks and `git diff --check` pass. Review assertions cover both the 4-page public output and Edition 04 preview: copyright, separate title/status, four plain stills, Director between Stills and Press, raw press URL labels, retained contact controls and removal of retired interactive markup.
- Public output served locally and inspected in the Codex in-app Chromium browser. All four pages had no horizontal overflow at CSS widths 300, 390, 768 and 1280px. Desktop/home/Works/contact and mobile Works/bio/press layouts visually inspected.
- Followed Home → Works → film → Contact. Keyboard Enter on the Works project link opened the film page. Clicking a still left the page unchanged; no viewer or interactive still wrapper remains. Every film-page image, including the portrait, loaded after scrolling.
- Computed desktop Works title sizes: 79.36px and 39.68px for `(working title)`; Chinese text rgb(17,17,17). Contact intro/email/Instagram compute to 20px on desktop and 17px on narrow screens.
- Copy email invokes the existing clipboard-write path and displays `Copied` plus the live status `Email address copied.`. The browser session clipboard readback did not mirror the page write, so OS clipboard contents were not independently confirmed in this run. No application errors or warnings were observed.
- Independent source review found no blocking issues and checked the biography against the supplied screenshot. Original `dist/elena/`, `dist/quiet/`, `dist/studio/`, their sources, and the comparison entrance are unchanged relative to the pre-review build.
- Reduced-motion CSS and no-JavaScript progressive enhancement remain in source; this run did not separately emulate these modes or retest real touch devices, Safari, Firefox, or screen-reader speech. The author's review screenshot supplies the portrait and biography; this is not an external fact-check of biographical claims.

The GitHub Pages workflow publishes `site/` on a merge to `main`. Sites comparison hosting remains a separate deployment. Domain/DNS settings were not changed by this review.

- Live deployment check caught a returning-browser cache problem: new HTML was using cached old motion CSS. The build now adds a content-derived version to the motion CSS/JS URLs, in both preview and public output, so a changed asset has a fresh browser/CDN cache key. Local-reference validation resolves versioned URLs correctly.

## 2026-11-30 — Edition 04 round 1: page changes and layout

Method: headless Chromium (Playwright), the public `site/` build compared with the previous build. Page changes were recorded slowed 20× and scored by "flicker pixels" (pixels that are the same before and after but change in between).

- Links to the page already open (logo on Home, Works on Works, Contact on Contact, also with `#main` or `?utm_source=…` in the address) no longer play the page fade: flicker 3,600–13,400 px → 0 at 1440×900 and 390×844.
- Back to the bottom of the film page no longer throws the cover, logo and labels off screen: 169,000 → 4,500 px (desktop), 56,000 → 3,100 px (phone). The check for the arriving page runs from `<head>` so it is in place even when `motion.js` arrives late. Page changes between different pages are unchanged.
- Home fits without scrolling at 1280×700, 1440×760 and 1024×768; the whole logo shows on phones held sideways (568×320 to 844×390). Tablets 761–1120px: labels scale (CONTACT is 73px from the logo at 768px, was 18px) and keep their distance above the bars. Phones: the intro is three balanced lines and the founder's name no longer splits; WORKS and CONTACT are 42px apart at 320px (was 17px).
- Press links still show the raw URLs, now wrapping after slashes: mid-word breaks at 390px 4 → 0.
- Touch: tapped Works, Contact and the email no longer stay coloured; neighbouring tap areas no longer overlap (email/Copy and press links, 6px → 0).
- An independent review (34 widths × 12 heights × 4 pages, keyboard, reduced motion, back/forward cache) found no regressions; its three small findings are fixed above. `dist/elena`, `dist/quiet`, `dist/studio` are byte-identical to the previous build.

Not tested: Safari, Firefox, real phones.

## 2026-11-30 — Edition 04 round 2: lighter and faster

Method: headless Chromium, cold loads with the cache off; "phone" is 390×844 at 3× on slow 4G (150ms, 1.6Mbps) with the CPU slowed 4×. Compared with the round 1 build.

| Page | Desktop download | Phone: largest content shown |
| --- | --- | --- |
| Home | 256 → 107 KB | 0.95 → 0.80 s |
| Works | 262 → 137 KB | 2.17 → 1.50 s |
| Film | 1,060 → 477 KB | 2.82 → 2.01 s |
| Contact | 256 → 108 KB | 0.85 → 0.82 s |

- Fonts: Elena's fonts trimmed to the characters the pages use and saved as woff2 in `public/motion/fonts/` (with their OFL licences; none reserves its name). Edition 04 gets a built copy of `elena.css` without the original font rules (`motion/elena-base.css`), so each page loads only the trimmed files. `/elena/` still uses the originals.
- Director portrait as WebP (360 KB → 16 KB) and the navigation logo as a 420px WebP (28 KB → 8 KB). Full-page screenshots before and after differ only in a few hundred anti-aliased pixels at the logo's edge; text renders identically.
- The film page cover shows the blurred placeholder while it loads; the Works still fades in over 160ms instead of 320ms.
- Hovering the Works link also loads the Works still for this screen: hover then click on slow 4G shows the still after 44ms (was about 710ms).
- Retired sticker artwork and the original font files are no longer published in `site/`.
- Round 1 page-change checks repeated on this build with the same results; `npm run check` now also verifies the trimmed fonts, responsive image candidates and that Edition 04 does not load the original fonts.

Not tested: Safari, Firefox, real phones.

## 2026-11-30 — Edition 04 rounds 3 and 4: accessibility, details, search and sharing

Method: headless Chromium against the public `site/` build, compared with the round 2 build.

- Keyboard: on the home page the logo's focus ring is drawn above the orange and blue bars. The logo's own ring stays inside its page-change layer, so the navigation draws the ring at the logo's size; it matches the logo's box at 1440, 900, 700, 390 and 320px and uses the system highlight colour in Windows high contrast. The logo's position is identical to round 2 at 15 widths from 320 to 2560px. (An independent review caught that the first version of this fix did not take effect.) "Skip to content" now moves focus: to the introduction on Home and to the main content elsewhere, so the next Tab reaches the first content link.
- Screen readers: the logo is announced once ("LeLe Films — Home"); the Copy button's status message clears after 2.4s and is re-announced on a second press; Chinese text is marked `zh-Hans`; the browser tab title spells out "(working title)" while the page heading keeps "(wt)".
- Windows high contrast (forced colours): the orange and blue bars stay visible instead of vanishing and leaving notches in the logo.
- Details: the Works "View film →" arrow is centred on its label (it sat about 6px low); the film page's bottom links share a baseline; the logline no longer ends on a single word (0 of 113 widths from 320 to 1440px, was 84) and keeps "left-behind" together.
- Full-page screenshots: Home and Contact are pixel-identical to round 2; Works and the film page differ only at the arrow, the logline wrap and the bottom links. Page-change recordings repeat round 1's results.
- Search and sharing: each page has its own short description; link previews use a 1200 × 630 JPEG of the cover with its size declared; square icons (32, 180, 512px and `favicon.ico`) replace the 800 × 799 logo; structured data describes the company (home) and the film (film page, marked Work In Progress, with its working and Chinese titles) using only facts already on the site. The film page's description is its logline's first sentence (177 characters), so search results may shorten it. The "page not found" page uses the site's fonts and logo and links home. `npm run check` validates the descriptions, preview picture, structured data and the not-found page's links.

Not tested: Safari, Firefox, real phones, screen-reader speech (the accessibility tree was checked).

## 2026-11-30 — Automatic browser test, and the home logo during page changes

- `npm run test:browser` (`scripts/browser-test.mjs`) runs 9 checks in Chromium and is run by `.github/workflows/publish-site.yml` on every pull request and before every publish. On the current site all pass in about a minute; on the build from before rounds 1–4 it fails 7 of its first 8 checks, each naming a problem since fixed.
- The owner found a glitch the earlier checks missed: clicking the logo on Contact made the small header logo fly to the centre of Home while the bars faded in around it, so for a moment the bars pointed at a logo that had not arrived (and the reverse when leaving Home). An audit had noted this as minor polish; it was not fixed or tested until now. The home logo now fades with its bars, and the header logo still stays put between Works, the film page and Contact. All 22 page changes (every link between the four pages, desktop and phone) were recorded slowed 20× and inspected frame by frame. The browser test now checks this and fails on the previous build.
