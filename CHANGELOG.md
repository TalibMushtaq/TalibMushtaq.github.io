# Changelog

## [2026-12-03] - Fix NO_FCP on Fast Loads: Mount After the Router Is Ready

**What changed:** `src/main.js` now creates the app with `createApp(App).use(router)`, then mounts inside `router.isReady().then(...)` instead of mounting immediately. The `App.vue` route transition still has no `appear`.

**Why:** Removing `appear` alone was not enough. Vue Router resolves the first route asynchronously, so `<router-view>` inserted the home view *after* mount; Vue treated that insertion as an enter transition and ran the 250ms `.fade-enter-from` opacity animation on the whole page. Text inside an opacity-animated wrapper is composited and Chrome does not report it as a contentful paint, so when the page loaded quickly (as PageSpeed Insights does from Google's network) Lighthouse found no FCP and reported `NO_FCP` again. Reproduced exactly by removing the Google Fonts request: the old build failed 8/8 fast runs, the new build passes 8/8 fast and 8/8 normal runs.

**Impact:** The first render contains the routed view, so the hero copy paints at full opacity with no wrapper fade; navigation between routes still fades. This also removes the blank flash between `mount()` and the router's first resolution.

**Follow-ups:** Keep `use(router)` before `router.isReady()` — installing the router is what starts the initial navigation, and calling `isReady()` first leaves the app unmounted (blank page).

## [2026-12-03] - Fix NO_FCP in PageSpeed Insights and Add Google-Readable Favicons

**What changed:** Removed the entrance animation from the hero copy in `src/views/Home.vue` (`h1`, `p`, `.actions`, `.socials`) and deleted the local `riseIn` keyframes, so the text is paintable the moment Vue mounts. Removed `appear` from the route `<transition>` in `src/App.vue`, and made the home route a static import in `src/router/index.js` (Projects and Contact stay lazy). Added `public/favicon-96x96.png` and a 16/32/48px `public/favicon.ico`, generated from `public/favicon.svg` with `rsvg-convert` and ImageMagick, and declared both in `index.html` alongside the existing SVG.

**Why:** PageSpeed Insights reported `NO_FCP` for every metric because Chrome's paint timing ignores text hidden behind an `opacity: 0` entrance (and, on Chrome 157, text still on a composited transform-animation layer). Lighthouse could finish its trace before the animation revealed the copy, so FCP, LCP and all dependent audits errored. Reproduced locally with Lighthouse 13.6 and Chrome 157: the old build failed intermittently, the new build passed 10/10 runs with FCP/LCP around 1.9s. Google Search only supports BMP/GIF/ICO/PNG/JPEG/PPM/TIFF favicons, so the SVG-only declaration left Search Console showing a stale property icon.

**Impact:** Home paints immediately at mount instead of after the copy stagger; the badge drop-in and route-change fades are unchanged. PageSpeed's mobile performance score is now calculated (0.95–0.98 locally) instead of erroring. Projects/Contact remain code-split. Google needs to recrawl the home page before the new favicon appears in Search, which can take days to weeks.

**Follow-ups:** To change the icon, regenerate `favicon-96x96.png` and `favicon.ico` from `favicon.svg` and bump the SVG `?v=`. Search Console's blank Overview pane is a Google-side loading issue, not a site error — test it in a private window or check Google's status dashboard if it persists.

## [2026-12-01] - Keep the Badge Inside the Mobile Panel

**What changed:** In `src/components/BadgeColumn.vue`, the `max-width: 900px` block now uses `padding-top: 0` instead of `var(--nav-height)`, sizes the badge layers at `30vh` (down from `32vh`), and clips the column with `overflow: hidden` so the entrance animation's transient 1.35x scale cannot spill out. Both `.rotate` and `.static` are still scaled 1.3x, so `30vh` renders as `39vh` inside the `40vh` panel.

**Why:** The owner reported the ring and 𝓣 bleeding past the red panel into the dark section at tablet width. Home has no nav bar at that breakpoint, so the reserved nav-height padding plus the scaled badge made the composition taller than the panel.

**Impact:** At 789x930 the bottom of the ring now clears the panel edge instead of being cut off; the phone layout at 390x844 and the desktop layout at 1280x800 are unchanged. Verified with headless Chromium screenshots before and after.

**Follow-ups:** If the badge size changes again, keep the rendered size (base x 1.3) below the `40vh` panel height.


## [2026-11-30] - Favicon: Bigger Glyph, PNG Touch Icon, Cache Busted

**What changed:** Cropped the nested viewBox in `public/favicon.svg` to the glyph's ink box (`98 96 316 270`) and scaled it to `44x37.6` inside the 64px tile, so the 𝓣 no longer sits in the 512 frame's padding. Added `public/apple-touch-icon.png` (180x180, opaque red, rendered from an SVG source with `rsvg-convert`) and pointed the `apple-touch-icon` link at it — iOS ignores SVG touch icons. The favicon link now carries `?v=2` so Chrome drops its cached copy of the old icon.

**Why:** The owner asked for the favicon to be fixed. At 16px the previous 62%-of-tile glyph read as a smudge, and the SVG touch icon never worked on iOS.

**Impact:** The tab icon shows the DejaVu 𝓣 at ~69% of the tile (up from 62%), matching the old icon's proportions; iOS home-screen bookmarks get a proper PNG. Verified the 64px and 16px renders and that the tile corners stay transparent.

**Follow-ups:** Bump `?v=` on the favicon link whenever the icon changes, since browsers cache favicons far longer than other assets.


## [2026-11-30] - One T Shape Everywhere

**What changed:** Replaced the live `<text>𝓣</text>` in `src/components/ScriptT.vue`, `public/favicon.svg` and `public/script-t-favicon.svg` with the DejaVu Math TeX Gyre outline for U+1D4E3, converted to a path with fontTools and baked at the same 512x512 / font-size 320 / baseline 350 geometry as the owner's snippet (ink lands at `98,96`–`414,366`). Comments now record where the outline came from and why it is a path.

**Why:** Chrome was picking Noto Sans Math for the font stack while other renderers picked DejaVu Math TeX Gyre, so the same page showed two different 𝓣 shapes (a looped bold T vs. a thinner slanted one). The owner wanted the DejaVu shape in Chrome and everywhere else.

**Impact:** Navbar, badge, favicon and the OG card all show the identical glyph with no font dependency, so no viewer can fall back to tofu or a different design. Geometry is unchanged, so the navbar `3.6rem` box and the badge's `170x170` placement did not need touching. Verified the new shape in headless Chrome on the home badge, the navbar and the favicon.

**Follow-ups:** The path is now the source of truth; to change the mark, re-run the fontTools `SVGPathPen` + `TransformPen` conversion rather than editing the text.


## [2026-11-30] - Drop the Country From the Share Card

**What changed:** Removed "from India" from the `og:description` and `twitter:description` in `index.html`; both now read "Full-stack developer. I build web apps with TypeScript, Node.js, React and Vue — Nodus, Xypheria and Jobby." The `Person` schema still carries `addressCountry: "IN"` and the search description still says "in India".

**Why:** The owner asked the share preview not to mention India.

**Impact:** Chat previews no longer state a location. Search copy and structured data are untouched.


## [2026-11-30] - Friendlier Share Card Copy

**What changed:** Rewrote the Open Graph and Twitter card copy in `index.html`: `og:title`/`twitter:title` are now "Hi, I'm Talib 👋" and both descriptions read "Full-stack developer from India. I build web apps with TypeScript, Node.js, React and Vue — Nodus, Xypheria and Jobby." The search-engine description and `<title>` keep the keyword-focused "Talib Mushtaq Dar — Full-stack developer" wording.

**Why:** The owner wants WhatsApp/Telegram/Slack previews to read like a personal intro rather than a directory listing.

**Impact:** Shared links show the greeting, a one-line intro and the existing red/ink OG image. Search results are unchanged, since crawlers still use `<title>` and the `description` meta. WhatsApp caches previews per chat for up to a week, so re-sharing the bare URL may show the old text until the cache expires.


## [2026-11-30] - Avatar Peek on Load

**What changed:** `BadgeColumn.vue` sets a one-shot `peeking` class 1.8s after mount (after the badge drop-in and copy stagger). While `front` is still active, the avatar runs `avatar-peek` for 2.4s: fades in from `scale(0.1)`, overshoots to `1.12`, settles at `1`, holds, then shrinks back under the 𝓣. `animationend` clears the class (matching the scoped keyframe name by prefix), any manual flip cancels it so it cannot replay on mouse leave, and `prefers-reduced-motion` skips it entirely. The timer is cleared on unmount.

**Why:** The owner wanted a cue after load that the profile photo is hidden under the monogram.

**Impact:** Every page load ends with the photo swelling out of the badge and retreating, without changing hover or tap behaviour. Hovering mid-peek hands over to the normal reveal; reduced-motion users see the static badge. Verified in headless Chromium: opacity peaks at 1 with the photo at full size, hover mid-peek shows the back face, leaving shows no replay, and reduced motion leaves the avatar at `scale(0.1)`, opacity 0.


## [2026-11-30] - Avatar Loads on Hover and on Tap

**What changed:** Self-hosted the avatar at `public/avatar.webp` (400x400, 13 KB, converted from the GitHub image) and pointed `BadgeColumn.vue` at it instead of `avatars.githubusercontent.com`; the `<img>` is eager, has `width`/`height` and `decoding="async"`. Fixed the shape: the old `max-width`/`max-height` pair squashed the photo into an ellipse once it loaded, so it now uses `width: min(30vh, 50vw)`, `aspect-ratio: 1`, `object-fit: cover` and a 50% radius. Hover now uses `pointerenter`/`pointerleave` and ignores non-mouse pointers, and a `click` handler flips the badge on devices where `(hover: hover)` is false.

**Why:** The owner reported the photo not appearing on hover and only the 𝓣 showing on mobile. Reproduced in headless Chromium: the flip class and opacity were correct, but the avatar request to GitHub's CDN never completed (`img.complete === false`), so the layer stayed blank. Mobile has no hover at all, so nothing ever triggered the swap.

**Impact:** The photo appears reliably (no third-party request) and stays circular at every viewport. Desktop hover and mobile tap both show it; tapping again returns to the ring and 𝓣. Tap no longer double-flips from synthesised mouse events.

**Follow-ups:** `public/avatar.webp` is now the source of truth for the photo; replace that file to update it. The existing GitHub avatar URL is no longer referenced anywhere.


## [2026-11-30] - Confirm Location and Keep Email Off the Site

**What changed:** Added `address.addressCountry: "IN"` to the `Person` schema and "in India" to the home description (both `index.html` and `DEFAULT_DESCRIPTION`). `jobTitle` stays "Full-Stack Developer" and no email is published; `site.email` remains empty so the contact list still has no mail row.

**Why:** The owner confirmed `linkedin.com/in/talib-dar` is the right profile, chose full-stack developer as the title, asked for country-only location, and declined to expose an inbox to scrapers.

**Impact:** Search results and link previews mention India, and structured data locates the person at country level without a street address or email. The contact page keeps GitHub, LinkedIn and X as the only channels.


## [2026-11-30] - SEO Pass, Red Favicon and an OG Card

**What changed:** Retinted the favicon tile from amber `#f5a524` to `#ff3b3b`. Rewrote the head in `index.html`: full name in the title, a 140-character description, keywords, author, robots and theme-color meta, canonical link, `rel="me"` links, Open Graph tags (`og:site_name`, `og:locale`, `og:image` 1200x630 with dimensions and alt) and a `summary_large_image` Twitter card. Added JSON-LD `Person` + `WebSite` with `alternateName` for Talib Mushtaq, Dar Talib and Talib Dar. `src/router/index.js` now rewrites title, description, canonical and the og/twitter duplicates on every navigation, with per-route copy. New `public/robots.txt`, `public/sitemap.xml`, `public/CNAME` and `public/og-image.png` (generated from an SVG with `rsvg-convert`). Markup fixes: the home `h1` reads "Hi, I'm Talib Mushtaq", `/projects` and `/contact` gain `sr-only` `h1`s, project names are `h2`s, the decorative Contact word is a `span`, and the badge/avatar labels use the full name. Added an `.sr-only` utility to `theme.css` and name aliases to `site.js`.

**Why:** The owner asked for an SEO pass and supplied the full name plus the variants used across profiles. Project and skill copy was taken from the GitHub API (19 public repos) and the linked `linkedin.com/in/talib-dar` profile.

**Impact:** Every route now exposes its own crawlable title/description/canonical in the DOM, `dartalib.tech` has a sitemap and robots file, link previews render a branded card instead of a blank box, and search engines can resolve the name variants to one `Person` entity. Verified with headless Chromium that `/projects` reports its own title, description, canonical and `og:url`, and that the favicon tile is `#ff3b3b`.

**Follow-ups:** Submit `https://dartalib.tech/sitemap.xml` in Google Search Console and Bing Webmaster Tools. LinkedIn lists the owner as an engineering student in Moodubidire, Karnataka — confirm whether `jobTitle` should stay "Full-Stack Developer" and whether a location or employer belongs in the schema. `site.email` is still empty, so no `mailto:` appears in the contact list or schema.


## [2026-11-30] - Draw the 𝓣 as Live Text

**What changed:** Replaced every outlined 𝓣 path with the owner's text-based 512x512 SVG: `src/components/ScriptT.vue` (navbar + home badge), `public/favicon.svg` (nested 512 viewBox inside the 64px tile) and `public/script-t-favicon.svg` (verbatim). The component keeps only `viewBox="0 0 512 512"` so callers set the size; `NavBar.vue` `.mark` is now `3.6rem` square to compensate for the frame's padding, and `BadgeColumn.vue` renders the mark in a `170x170` box at `(15, 23)` so the visible ink stays roughly 105 units wide inside the ring.

**Why:** The owner asked for the character rather than a traced outline, using their exact `Cambria Math, STIX Two Math, serif` stack and black fill.

**Impact:** The mark is a normal `<text>` node, so it depends on an installed math font: this machine falls back to DejaVu Math TeX Gyre / Noto Sans Math and renders correctly, while a system with none of those fonts shows a fallback serif or tofu. Ink metrics used for the sizes were measured by rendering with `rsvg-convert`; a different font shifts the glyph slightly but nothing clips.

**Follow-ups:** The favicon tile is still the old amber `#f5a524`; it can be switched to the red palette if the owner wants the tab icon to match. If the font dependency proves fragile, the previous outlined path is in git history at `c27a2bf`.


## [2026-11-30] - Restore Light Mode Under the Red Palette

**What changed:** Made the right-hand surface theme-aware again in `src/styles/theme.css`: the default `:root` is now light (`--surface: #f5f5f5`, `--on-surface: #1f1f1f`, `color-scheme: light`, `--text-secondary` a translucent ink) and `:root.dark` repaints it to `#1f1f1f`/`#f5f5f5`. `--accent-text` is `#d92b2b` in light mode for AA contrast on the light grey, and stays `--accent` in dark. `--panel`, `--on-panel`, `--accent` and `--on-accent` remain red/white in both themes.

**Why:** The previous commit dropped the `:root.dark` block, so the theme toggle did nothing and every visitor got the dark surface.

**Impact:** Light mode shows red block + light grey page + ink copy; the toggle now visibly swaps the right side, and the navbar/badge toggle again reports the mode correctly.


## [2026-11-30] - Red and Ink Palette

**What changed:** Repainted the tokens in `src/styles/theme.css`: `--panel` and `--accent` are now `#ff3b3b`, `--on-panel`/`--on-accent` are `#ffffff`, the right-hand `--surface` is `#1f1f1f` with `--on-surface`/`--text` at `#f5f5f5`, and `--accent-text` reuses the accent instead of a darker shade. `--text-secondary` and `--border-on-panel` were retinted to translucent white, and `color-scheme` is now `dark`.

**Why:** The owner supplied a fixed red/ink palette to replace the amber-on-cream one.

**Impact:** The left block, navbar and cursor dot are red with white type; the right side is dark ink with light grey copy. Because the palette is a single scheme, the `:root.dark` override is gone and the theme toggle no longer changes any colour.

**Follow-ups:** `src/composables/useTheme.js`, `src/components/ThemeToggle.vue` and its two mounts (`NavBar.vue`, `BadgeColumn.vue`) can be deleted if the owner wants the now-inert toggle removed.

## [2026-11-23] - Draw the Mark From 𝓣 and Fix Legacy Hash Links

**What changed:** Replaced the mark outline in `src/components/ScriptT.vue` and `public/favicon.svg` with U+1D4E3 (MATHEMATICAL BOLD SCRIPT CAPITAL T), outlined from Noto Sans Math and scaled per surface (105.7x84 inside the badge ring, 42.8x34 on the 64px favicon tile). The navbar's `aspect-ratio` follows the glyph's tight viewBox (`930 / 739`). Also moved the `#/…` to `/…` rewrite from `src/main.js` into `src/router/index.js`, before `createRouter` reads the initial location.

**Why:** The owner asked for the literal 𝓣 character rather than the previous hand-drawn script outline. The hash fix came from testing: `/#/projects` rewritten after router creation left the app on the home route while the address bar showed `/projects`, because module imports run before the rewrite.

**Impact:** Navbar, home badge and favicon all show the same 𝓣 outline with no font dependency. Old `#/contact` and `#/projects` links now land on the correct page. Favicon keeps the amber tile with ink glyph.

**Follow-ups:** `public/script-t-favicon.svg` is no longer the source of the mark; it can be deleted once the earlier artwork is not needed.

## [2026-11-22] - Clean URLs, Route Pages and a Working TLS Certificate

**What changed:** Switched `src/router/index.js` from `createWebHashHistory` to `createWebHistory` and rewrote legacy `#/…` links on load in `src/main.js`. Added `scripts/spa-fallback.mjs` (run by the `build` script) which copies the built `index.html` into `dist/projects/`, `dist/contact/` and `dist/404.html`. Re-provisioned Pages TLS: the custom domain was cleared and re-added through the API, which replaced a stuck certificate request with a fresh one (`state: new` → `approved`), then `https_enforced` was enabled.

**Why:** URLs were showing `dartalib.tech/#/`, and `https://dartalib.tech` failed because GitHub had never issued a certificate — DNS was already correct (four A/AAAA records plus a `www` CNAME), so the request itself was stale.

**Impact:** `https://dartalib.tech/` now serves with a valid Let's Encrypt certificate (expires 2027-02-20), `http://` 301s to `https://`, `www` 301s to the apex, and `/projects` and `/contact` return 200 from their own generated files instead of a 404-status fallback. Unknown deep links still render the SPA through `404.html`. Deploys additionally publish the two route directories.

**Follow-ups:** `scripts/spa-fallback.mjs` hardcodes the route list, so a new route must be added in both the router and that array. Certificate renewal is automatic while the domain stays configured.

## [2026-11-22] - Use the Script `T` in the Navbar Without the Circle

**What changed:** Added `src/components/ScriptT.vue` holding the supplied script glyph (source `public/script-t-favicon.svg`) as a single reusable `<svg>` with `fill="currentColor"`. `NavBar.vue` now renders `<ScriptT class="mark" />` in place of the bordered circular `T` span — the border, background and hover invert are gone, replaced by a plain `opacity` fade, with the mark sized by height (`2.1rem`) and its natural `881 / 710` aspect. `BadgeColumn.vue` consumes the same component for its monogram layer via nested `<svg x y width height>`.

**Why:** The owner wanted the script mark used everywhere and no circle around the navbar logo.

**Impact:** Navbar, home badge and favicon now show one identical mark, defined once. `.brand` keeps its accessible name via `aria-label="Home"`; the nested badge instance is `aria-hidden` so the outer SVG supplies the label once.

## [2026-11-22] - Use the Supplied Script `T` and Trim the Project List

**What changed:** Replaced the monogram path in `src/components/BadgeColumn.vue` and `public/favicon.svg` with the script `T` from `public/script-t-favicon.svg`, wrapped in `translate(...) scale(...)` groups so the 881x710 glyph is centred inside the badge ring (104 units wide) and the 64px favicon tile (42 units wide). Removed the Jobby, CareFlow, Blob Upload and Linkly entries from `projects` in `src/data/site.js`.

**Why:** The owner supplied the script glyph and asked for it to be used, and wanted four projects dropped from the portfolio.

**Impact:** Five project strips remain (Nodus, Xypheria, IndoorNav, Mūsim, ChatHubby) plus the GitHub card, and they stay evenly distributed by flex-grow. The badge and tab icon now show the same script `T`. The viewBox of the source file is larger than the previous glyph, so all scaling lives in the wrapper transforms rather than the path data.

**Follow-ups:** `public/script-t-favicon.svg` is kept as the source asset but is not referenced at runtime; the glyph is inlined so it inherits theme colours.

## [2026-11-22] - Make the Theme Toggle Repaint the Right-Hand Surface

**What changed:** Reworked the tokens in `src/styles/theme.css` so the split is theme-aware: `--surface` is `#faf3e6` in light mode and `#1c1917` in dark, with `--on-surface` flipping to match, while `--panel`/`--on-panel` stay amber in both. `--bg-primary`/`--text-primary` now alias the surface roles, so home copy, buttons, social labels and page backgrounds follow the toggle. Added `--accent-text` (`#a65d00` light, amber dark) for amber-on-cream spots — the home `h1`, contact hover states and the decorative "Contact" word — because raw `--accent` on cream measures about 1.9:1.

**Why:** The toggle previously only nudged the right side between two near-identical darks, so it looked broken. The owner wanted light/dark to visibly change that column.

**Impact:** Light mode is amber block + cream panel with dark type; dark mode is the same amber block + ink panel with cream type. Project strips keep their fixed colours and the cream `--text`. Contact card, navbar and buttons were already on the `--panel`/`--accent` roles and needed no structural change.

**Follow-ups:** `--accent-text` is a derived shade, not part of the supplied palette; if the accent changes hue, recompute it so headings keep WCAG AA contrast on cream.

## [2026-11-22] - Switch to the Amber Palette and a Serif `T` Mark

**What changed:** Replaced the theme tokens in `src/styles/theme.css` with the supplied palette — `--panel: #f5a524`, `--on-panel: #1c1917`, `--ink: #1c1917`, `--text: #faf3e6`, `--accent: #f5a524`, `--on-accent: #1c1917` — keeping derived aliases (`--bg-primary`, `--text-primary`, `--text-secondary`, `--accent-contrast`, `--cursor-color`, `--toggle-color`, `--border-on-panel`) so components stayed untouched in structure. Dark mode now uses a warm dark panel (`#2a2421`) with the amber mark. Swapped the letter-form monogram for an inlined vector `T` path in `BadgeColumn.vue` and `public/favicon.svg`, scaled per surface. Contact card, project strips and social labels were retargeted to the panel/text roles.

**Why:** The owner specified a warmer gold-on-ink palette and asked for a single stylish `T` instead of the plain sans letterform, identical in the page mark and the favicon.

**Impact:** Left block and navbar are amber with dark type; the right half, project page and contact backdrop are ink with cream text. Because the `T` is a path rather than text, it renders identically everywhere and needs no webfont; the favicon now matches the in-page mark. Theme toggle now shows dark on the amber panel and amber on the dark panel.

**Follow-ups:** `--accent` and `--panel` share a value by design, so any future accent change should update both together.

## [2026-11-22] - Add LinkedIn and Hover Labels on the Social Icons

**What changed:** Added a LinkedIn glyph to `src/data/icons.js`, then added `https://www.linkedin.com/in/talib-dar` to `socials` and `platforms` in `src/data/site.js` (so it appears both in the home icon row and in the contact page list). Home icons now carry `data-label` and a CSS-only `::after` popover in `src/views/Home.vue` that reveals the network name on hover and keyboard focus; the row gained extra top margin and the label opens below the icon so it cannot cover the CTA buttons.

**Why:** The owner asked for a LinkedIn link and for the icon row to identify each network on hover, since icons alone are not self-explanatory.

**Impact:** Home shows GitHub, LinkedIn, X; contact lists GitHub, LinkedIn, X (plus Email once `site.email` is set). The popover is decorative only — `aria-label` still provides the accessible name, and the label is never shown to screen readers twice.

## [2026-11-22] - Invert Theme Toggle Icon Colour Per Theme

**What changed:** Added a `--toggle-color` token in `src/styles/theme.css` (`#ffffff` on `:root`, `#111111` on `:root.dark`). `src/components/ThemeToggle.vue` now colours the icon with `var(--toggle-color)` instead of `currentColor`, and `BadgeColumn.vue`'s `.change-theme` no longer forces `--accent-contrast`.

**Why:** The toggle sits on the accent surface on every page, so `currentColor` left the icon white in dark mode, which the owner did not want; it should read white on the light theme and near-black on the dark theme.

**Impact:** Affects the toggle in both placements — top-left of the home badge column and in the navbar on `/projects` and `/contact`. Nav link and monogram colours are unchanged (still white on accent). Build and lint pass.

## [2026-11-22] - Replace Inline Home Links With Call-to-Action Buttons

**What changed:** In `src/views/Home.vue`, removed the inline `projects` / `get in touch` router links from the closing paragraph (and the now-unused `.special-link` rule). Added an `.actions` row with two pill buttons: a filled `.btn--primary` "View projects" and an outlined `.btn--ghost` "Get in touch", both routed. The row fades in at a 0.45s delay, with the socials staggered to 0.55s.

**Why:** The inline links were the same weight as body text and easy to miss; the owner wanted the primary destinations to be obvious at a glance.

**Impact:** Home page only. Buttons wrap on narrow screens, gain a 2px lift on hover, and invert colours for the ghost variant; the paragraph now ends on the sentence about reading source code. Social icons sit slightly lower to make room.

**Follow-ups:** If more destinations are added, keep only one filled button per view so the primary action stays unambiguous.

## [2026-11-22] - Port the Reference Badge and Use a Single-Letter Mark

**What changed:** Rebuilt `src/components/BadgeColumn.vue` as a port of `Column2.vue` from the reference repo: an accent `.column` holding a `.rotating` grid with a static monogram SVG (`scale(1.3)`, `z-index: 1`), a rotating ring SVG (`rotate-intro` 2s then `rotate` 960deg/90s, paused on hover), and an avatar image that flips in via a `front`/`back` class on `mouseenter`. The ring label is a single string (`TALIB MUSHTAQ · FULL-STACK DEVELOPER ·`) on a full-circle `<textPath>`; `fitRing()` measures its natural width with a hidden copy and writes the letter-spacing needed to close the loop exactly, re-running after `document.fonts.ready`. The separators are literal `·` characters inside that string. The monogram is a single white `T` (was `TM`), and the same letter is used for the navbar brand circle and `public/favicon.svg`.

**Why:** Placing words as straight tangential segments made the ring look polygonal, and separate dot circles could not line up with word boundaries. A single curved label guarantees every glyph and separator sits on one circle with even spacing, at any font. The owner also asked for a single `T` rather than `TM` initials wherever the mark appears.

**Impact:** The home badge now matches the reference composition — large solid mark, continuous circular ring of type, slow rotation with pause-on-hover, avatar swap on hover. Because the reference's lettering is hand-drawn paths spelling Micah's name and roles, the ring is rebuilt as text on the same radius and the mark as a letterform; structure, CSS and timings are copied. The theme toggle still occupies the top-left slot.

**Follow-ups:** Commission or draw a proper `T` logo to replace the plain letterform, and custom lettering if a designed sticker is wanted. `fitRing()` depends on the label rendering before measurement; very slow font loads fall back to the browser's metrics, which are re-measured once fonts resolve.

## [2026-11-22] - Build the Portfolio from the micahlt Split-Screen Design

**What changed:** Replaced the Vue starter template with a three-page portfolio. Added `src/router/index.js` (hash history, per-route titles, catch-all redirect), `src/App.vue` (router outlet, fade transition, document-level custom cursor), `src/styles/theme.css` (design tokens, dark palette, focus rings, reduced-motion fallbacks), `src/composables/useTheme.js`, `src/data/site.js` (identity, socials, platforms, nine projects), `src/data/icons.js`, `src/components/{NavBar,ThemeToggle,BadgeColumn}.vue`, and `src/views/{Home,Projects,Contact}.vue`. Rewrote `index.html` with Jost, Open Graph tags, and a pre-paint theme script; replaced `public/favicon.svg` with a red `T` mark; deleted `src/App.css`, `src/index.css`, `public/icons.svg`, and `src/assets/`. Added `vue-router` to dependencies.

**Why:** The owner wanted to reuse the split-screen portfolio design of `micahlt/micahlt.github.io` (cloned read-only to `/tmp/opencode/micahlt.github.io` for reference) with his own content, replacing Vite's demo page.

**Impact:** Three routes: `/` (accent badge column plus intro copy), `/projects` (nine GitHub projects as hover-expanding strips), `/contact` (searchable platform list). Light/dark theme follows the OS on first visit, then persists to `localStorage` under `theme`; the cursor dot is disabled for coarse pointers and reduced-motion users. Project and contact data are all real public repos; `site.email` is empty, so the Email row stays hidden until an address is set. No deployment changes were needed — the Pages workflow still publishes `dist/`.

**Follow-ups:** Set `site.email` in `src/data/site.js` to surface the mail contact row. The rotating nameplate uses a plain `T` letterform where the reference has a designed sticker; swap in custom artwork if wanted. Bio copy mentions no employer, location, or degree, so add those only with real details.

## [2026-11-22] - Migrate Scaffold From React 19 to Vue 3

**What changed:** Replaced `src/App.jsx` and `src/main.jsx` with `src/App.vue` (Composition API, `<script setup>`) and `src/main.js` (`createApp(App).mount('#root')`). Swapped `@vitejs/plugin-react` for `@vitejs/plugin-vue` in `vite.config.js`, replaced `src/assets/react.svg` with `src/assets/vue.svg`, pointed the `index.html` module entry at `/src/main.js`, changed the "Learn more" link to `vuejs.org`, and retargeted `.oxlintrc.json` from the `react` plugin to `vue`. Removed `react`, `react-dom`, `@types/react`, `@types/react-dom`, and `@vitejs/plugin-react`; added `vue` and `@vitejs/plugin-vue`. `README.md` now describes the stack as Vue 3 + Vite.

**Why:** The project owner preferred Vue 3 over React for the portfolio rewrite, before any real page content had been built on top of the scaffold.

**Impact:** Same markup, styling, and counter behavior with identical build output shape; the runtime bundle drops from React's ~190 kB to a ~66 kB Vue bundle. No routing, state library, or server code existed, so no other migration work is required. `src/App.css` and `src/index.css` are unchanged.

**Follow-ups:** The template counter remains a placeholder — replace `src/App.vue` with the actual portfolio layout. Adding Vue SFC type support later would mean introducing TypeScript or `vue-tsc`.

## [2026-11-20] - Serve the Site From dartalib.tech

**What changed:** Set the Pages custom domain to `dartalib.tech` via `gh api PUT /repos/TalibMushtaq/TalibMushtaq.github.io/pages`, and rewrote the "Custom domain" section of `README.md` with the required A/AAAA/`www` CNAME records.

**Why:** The project needs a branded URL; `dartalib.tech` was already registered to this account but its apex pointed at an unreachable Azure host (`20.235.90.230`) and `www` pointed back at the apex, which breaks HTTPS.

**Impact:** Pages now serves from `https://dartalib.tech/`, and `https://talibmushtaq.github.io/` 301-redirects to it. No `CNAME` file is committed — Actions-based publishing ignores build-output `CNAME` files, so the domain lives only in the repository's Pages settings.

**Follow-ups:** HTTPS enforcement stays off until GitHub issues the Let's Encrypt certificate for the new domain; re-enable it once `https_certificate.state` is `approved`.

## [2026-11-20] - Bump Pages Workflow Actions to Node 24 Runtimes

**What changed:** Updated `.github/workflows/deploy.yml` to `actions/checkout@v7`, `actions/setup-node@v7`, `actions/configure-pages@v6`, `actions/upload-pages-artifact@v5`, and `actions/deploy-pages@v5`.

**Why:** The v4/v5/v6-era majors still target the Node 20 runner, which GitHub now forces onto Node 24 and flags on every run; the newer majors ship Node 24 natively.

**Impact:** Deployment behavior is unchanged; the deprecation annotations disappear from workflow runs.

## [2026-11-20] - Barebones React + Vite Scaffold, GitHub Pages CI

**What changed:** Added a Vite 8 / React 19 scaffold (`index.html`, `vite.config.js`, `src/`, `package.json`, `package-lock.json`, `.oxlintrc.json`). Set `index.html` title/meta to Talib Mushtaq, renamed the npm package from `scaffold` to `talibmushtaq.github.io`, replaced the repo `README.md`, added `.github/workflows/deploy.yml`, and deleted the stale `CNAME` file.

**Why:** Bootstrap the portfolio repository with a working build and an automated publish path. The `CNAME` pointed at `talibmushtaq.me`, whose registration expired; with it present, GitHub Pages redirected the `.github.io` URL to a Namecheap parking page.

**Impact:** Site builds with `npm run build` and deploys to `https://talibmushtaq.github.io/` on every push to `main`. No application code, sections, or styling were added — Vite's default template is intentionally left in place.

**Follow-ups:** Replace `src/App.jsx` with the portfolio layout. Pages settings must be switched to `build_type: workflow` and the custom domain cleared, otherwise the legacy branch build keeps serving the old config. Re-adding `talibmushtaq.me` requires renewal plus the DNS steps documented in `README.md`.
