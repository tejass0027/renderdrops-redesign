# RenderDrops — redesign pitch

A single-page redesign of **renderdrops.in** for the student-run studio from Bangalore. Plain HTML + CSS + vanilla JS: no framework, no build step, no dependencies. Open `index.html` or deploy the folder as it is.

```
index.html      all content (readable by Google and link previews without JS)
styles.css      the whole design system, in page order
script.js       progressive enhancement: nav, reveal, filter, modal, form
assets/         favicon.ico, favicon-32.png, apple-touch-icon.png, icon-512.png, logo-*.webp (+ drop video/logos here)
og-image.jpg    1200×630 link-preview image (served at /og-image.jpg)
robots.txt, sitemap.xml
tools/sync-critical-css.mjs   optional dev script, see "Editing the CSS"
```

## Run locally

```bash
node tools/dev-server.mjs
```

Then open http://localhost:5173. This tiny server (Node 18+, no installs) disables caching, so edits to the CSS/JS show up on a normal refresh. Python's `python -m http.server` also works, but it sends no cache headers, so your browser may keep showing an old `styles.css`: hard-refresh with Ctrl+Shift+R if a change doesn't appear. Any static server works for deploys.

## Deploy

No build command and no output folder to configure.

- **Vercel:** import the repo → Framework preset **Other** → leave build command empty → Deploy.
- **Netlify:** import the repo → leave build command empty, publish directory `.` → Deploy.

After deploying, check the link preview with the [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/) and test performance on the live URL with [PageSpeed Insights](https://pagespeed.web.dev/).

---

## ⚠️ Placeholders the owner must replace

Everything below is deliberately fake or borrowed. **Do not launch until each line is done.** Each place is also marked with an HTML comment in `index.html` that starts with `FORMSPREE`, `ADD REAL WORK`, `PLACEHOLDERS`, `SWAP IN REAL LOGOS`, `TEAM PHOTOS`, `WHATSAPP` or `DROP YOUR AFTERMOVIE HERE`. Search for those words.

| # | What | Where | What to do |
|---|------|-------|------------|
| 1 | **Contact form endpoint** | `<form id="contact-form" action="https://formspree.io/f/YOUR_FORM_ID">` | Create a free form at [formspree.io](https://formspree.io), copy its ID, replace `YOUR_FORM_ID`. **Until then the form runs in demo mode:** it validates and shows the success message but sends nothing (the browser console says so). |
| 2 | **WhatsApp number** | `href="https://wa.me/910000000000?…"` in the contact section | Replace `910000000000` with the number in international format, no `+`, spaces or dashes (e.g. `919876543210`). |
| 3 | **Hero aftermovie video** | `<video class="hero__video">` in the hero | Save an MP4 (H.264, 1080p, no audio, 10–15 s loop, ideally under 6 MB) as `assets/video/aftermovie.mp4` and uncomment the `<source>` line. The poster image shows until it loads (and for data-saver / reduced-motion users). |
| 4 | **Hero poster image** | `poster="…"` on the `<video>` **and** the `<link rel="preload" as="image">` in `<head>` | Both URLs must match so the preload is reused. Use a darkish 1400px-wide WebP of a real event. |
| 5 | **All work-card images** | 6 cards in `#work` (`src`, `srcset`, `data-large`) | **All six are Unsplash stock photos**, including the three real projects (AuraFesta, Flashmob, Sponsor Pulse). Swap in real stills. |
| 6 | **3 "Your next project" cards** | `work-card--placeholder` items in `#work` | Replace with real projects (image, title, one-line description, metric). They're marked with a dashed "Placeholder" tag; remove it when done. |
| 7 | **Project video embeds** | `data-video=""` on each work card | Paste a YouTube/Vimeo **embed** URL (e.g. `https://www.youtube-nocookie.com/embed/VIDEO_ID`) to fill the modal's video slot. Must be `https://`. |
| 8 | **Services photos** | `<figure class="service__media">` inside each of the 4 `.service` panels | Four Unsplash stock images (the photo on the card that appears when you hover or select a service). Replace with your own work, 900px wide or more. |
| 9 | **Testimonials (3)** | `#testimonials` | Every quote, name and role is in `[square brackets]`. Replace with real words, **with the client's permission**, then delete the "Placeholder — replace" tag. |
| 10 | **Sponsor logos (4)** | `#partners` | Each tile is ready for a logo: drop approved files into `assets/logos/` (`indian-garage-co.svg`, `perimeter-salon.svg`, `fusion-groove.svg`, `campa-cola.svg`; see the README in that folder). Until a file exists the styled text wordmark shows instead. Add logos **only with each brand's written permission**. |
| 11 | **Team photos (5)** | `#team` | Unsplash portraits of strangers sit under the real names. Replace with real photos, **all shot against the same background and lighting** (4:5, ≥720×900). If one is missing or fails to load, the card shows the person's initials on a dark tile instead. |
| 12 | **Crew avatars** | `.crew__avatars` | Stock faces. Swap or delete the row. |
| 13 | **Open Graph image** | `og-image.jpg` | The clapperboard brand graphic. Replace with another 1200×630 JPG at the same path to change it. |
| 14 | **Numbers & claims** | hero stats, work metrics, partners intro | `10K+ live audience`, `4 sponsor wins`, `48H shoot-to-screen`, `₹1.5L+`, `15K+ impressions`, `15 creators`. Taken from the brief; **confirm each is accurate.** |
| 15 | **Copy written for this pitch** | section intros (Work, Services, Partners), manifesto paragraphs, "What happens next" text, form success message, meta descriptions | Draft wording. Edit freely, but keep claims you can back up. |
| 16 | **Contact details & domain** | `hello@renderdrops.in`, Instagram `@renderdropsco`, `https://www.renderdrops.in/` (canonical, OG, sitemap) | Confirm they're right. If the site lives on another domain, update the canonical, `og:url`, `og:image`, `twitter:image`, JSON-LD and `sitemap.xml`. |
| 17 | **"We're hiring creators →"** | footer | Opens an email. Point it at a form or careers page if you add one. |

Image credits: all placeholder photography is from [Unsplash](https://unsplash.com) (free licence). Replace before launch.

---

## Editing

**Brand colours and fonts:** the tokens are at the very top of `styles.css` (`--bg`, `--accent`, `--font-display`, …).

**Add a work card:** copy an existing `<li class="work-card">` in `#work`. Set `data-category` to one of `design | vfx | photo | pr` (this drives the filter buttons and the modal's "Start a project like this" pre-select). The first card is the large one; later cards fill the bento grid automatically.

**Editing the CSS:** `styles.css` is the single source of truth. A small slice (tokens, base, navbar, hero, marquee, reduced-motion; the parts between `/* @critical */` and `/* @end-critical */`) is also **inlined into `index.html`** so the first screen paints without waiting for the stylesheet. After changing anything *inside those regions*, run:

```bash
node tools/sync-critical-css.mjs
```

(Node 18+, no installs.) If you forget, nothing breaks: the full `styles.css` loads right after and wins, you'd only see a brief flash of the old values on first paint. Edits outside those regions never need the script.

**Rules to keep when changing the above-the-fold area:**
- Anything that appears *before* `<main>` or in the first screen and is styled only in the non-critical part of `styles.css` will jump on load. Add its out-of-flow/size rules inside an `@critical` region.
- The headline is three fixed lines (`.line`) so the web-font swap can't re-wrap it and shift the layout.

## How it behaves

- **No popup on load.** The old site's popup is replaced by a quiet footer link.
- **Without JavaScript:** all content is visible and styled, services lists are open, the form posts natively to Formspree. If `script.js` fails to run within 4 s, reveal animations switch themselves off so nothing stays hidden.
- **Live hero background:** two soft stage spotlights (one warm, one red) sweep slowly across the crowd photo and a layer of sparks drifts up through them. It is built to be cheap on weak machines: each light is one pre-blurred SVG image on its own layer (no masks, clip-paths or per-dot layers), the sparks are a single tall tiled layer that moves exactly one tile per loop, and only `transform`/`opacity` animate. Measured in a software-rendering browser on a slow laptop: 60 fps while idle on the hero and ~22 ms average while scrolling (vs 61 ms / 96 ms for a first version with 34 separate glowing dots, which was visibly laggy). It pauses when the hero is off screen and is hidden for reduced-motion visitors. Tune or remove it in the `Live hero background` CSS block (just after the first `@end-critical`) and the `Hero: pause the live background` block of `script.js`; delete the two `.hero__beam` divs and the `.hero__sparks` div in `index.html` to drop it entirely. (When you add the aftermovie video you may want to lower the beam opacity.) **Rule of thumb if you add more motion: fewer layers beats fewer pixels; a page of many small animated elements, a full-screen translucent overlay, or `mask`/`clip-path` on moving elements is what makes pages feel laggy.**
- **RenderDrops logo:** the clapperboard artwork (red and white striped board, RENDERDROPS wordmark, REC / timecode viewfinder frame). `assets/logo-source.png` is the untouched original (1752x1200, dark background); the page uses two transparent WebP copies made from it, `assets/logo-nav.webp` (just the clapperboard and wordmark, 60px tall in the navbar) and `assets/logo-footer.webp` (the full framed mark, 300px wide in the footer). To change the logo, replace the source and re-export those two (the background is turned transparent so it sits cleanly on the dark page). The favicon, app icons (`favicon.ico`, `favicon-32.png`, `apple-touch-icon.png`, `icon-512.png`) and the link-preview image (`og-image.jpg`) all use the clapperboard artwork; the icons are the striped clapper over the wordmark's first "R", cut from `logo-source.png`.
- **Sponsor logos:** each tile is an `<img>` (full colour, 40px tall, slight zoom on hover). If the file is missing or fails to load, `onerror` adds `.logo-missing` to the tile and the text wordmark appears. Without JavaScript the text wordmarks always show. Until logos are added, a visitor who scrolls to the section makes four harmless 404 requests (lazy-loaded, so they don't affect page-load scores).
- **Nav highlight (scroll-spy):** exactly one link is active at a time (`aria-current="true"` + `.is-active`, also applied to the mobile menu). The active section is the last one whose top has passed a line 40% down the screen; at the top of the page (hero) none is active, at the very bottom Contact is. Testimonials and Partners have no nav link, so About stays highlighted through them.
- **Stats:** the real numbers (10K+, 4, 48H, 04, 20, 48H) are written in the HTML. When a stat scrolls into view, JavaScript briefly resets it to 0 and counts up to its `data-count` (with optional `data-suffix` / `data-pad`) once, about 1.5 s. Reduced motion, no JS or a script error leave the real numbers untouched, and screen readers hear the real number throughout.
- **Section headings:** each has one accent word in the same language as the hero, either `<span class="hl-red">` (solid red) or `<span class="hl-out">` (hollow outline, only on "blend in"). Move or remove the span in `index.html` to change which word.
- **Hero headline type:** the three lines get lighter as they go: solid white, solid red (IMPOSSIBLE), then hollow outline (TO IGNORE) with a red full stop. A small "Design • Create • Shoot • Edit" stamp spins after the last word (CSS-only, 768px and up, paused off screen). The outline is `-webkit-text-stroke` on `.w--out`; delete that class in `index.html` to make a word solid again.
- **Hero animation:** the label line draws in and its terms appear one by one, the headline words rise with a slight tilt, a soft glow pulses behind IMPOSSIBLE, the stats count up (the real numbers are in the HTML, so search engines and no-JS visitors see them), "View Work" gets an occasional attention ring, the background does one slow pull-back on load and shifts slightly with the mouse, and the hero text lifts and fades as you scroll (browsers with scroll-linked animations). Everything is transform/opacity only, so it stays on the GPU. To tone it down, see the `/* === 2. Hero` block in `styles.css` and the two "Hero:" blocks in `script.js`.
- **`prefers-reduced-motion`:** every animation and transition is off, the marquee becomes a static wrapped list, the hero video is paused.
- **Services (soft stone-white section):** a stats strip (4 crafts / 20 deliverables / 48H), then a showcase: on screens 1100px and wider the four big titles act as a selector (hover, click or Tab) and the active service's dark photo card sits on the right with an icon badge, a `01 / 04` counter, previous/next arrows, a "What's included" chip list, the "Brief us" button and two perks (free 15-min call, fixed-price quote). Below 1100px it's an accordion. A dark bar under the list ("Need more than one craft?") jumps to the contact form with *Full-Service Package* pre-selected. The faint dot grid is one static background (no extra layers), so scrolling stays smooth. Without JavaScript every service is simply shown. **Check the claims in the stats strip and perks ("20 deliverables", "48H", "free 15-min call") before launch.**
- **Red arrow cursor** is a real CSS cursor (SVG data-URI in `--cur` / `--cur-link`), so it has zero lag. It applies only for a mouse (`hover: hover` + `pointer: fine`); touch devices are untouched.
- **Keyboard & screen readers:** skip link, visible focus rings, native `<dialog>` modal (focus trap + Esc), accordion with `aria-expanded`, inline form errors with `aria-invalid`/`role="alert"`, live-region status for the filter and the form.

## Performance notes

Measured with Lighthouse 12 against a locally served build with gzip/brotli (as Vercel/Netlify do):

| | Performance | Accessibility | Best Practices | SEO |
|---|---|---|---|---|
| Desktop | 98–100 | 100 | 100 | 100 |
| Mobile (simulated slow 4G, 4× CPU) | typically **85–96** (see note) | 100 | 100 | 100 |

**Read the mobile number with care.** It was measured on a slow development laptop (Lighthouse benchmark index ≈ 730; typical laptops score 1,000–3,000), and Lighthouse's simulated throttling multiplies that on top. Identical code scored anywhere from 62 to 96 depending on how busy the machine was, so single runs mean little: the range above comes from medians of five runs at different times. A side-by-side run of the version before the hero animations against the one with them showed no measurable cost from the animations (median 82 before vs 89 after, in the same slow period). **Re-test the deployed site on PageSpeed Insights** (Google's servers, consistent hardware) and use the median of a few runs.

What was done for speed: critical CSS inlined; Google Fonts requested after first paint with metric-matched fallback fonts (no layout shift); `content-visibility: auto` on every below-the-fold section (with placeholder heights measured at 375 / 768 / 1280 px in `styles.css`, plus a small script that re-aligns the page after an in-page link jump); `₹` set in a system font so the 83 KB Inter latin-extended file is never downloaded; no CSS `filter` on the hero video and no blur on the work-card tags (blur is kept only for the scrolled navbar and the modal backdrop); lazy-loaded WebP images with `srcset`, explicit dimensions and `fetchpriority` on the hero poster.

**If you change the height of a section a lot** (adding services, many more projects), update its `--cis` placeholder height near the top of the non-critical CSS, or anchor links may land a little off until the page has been scrolled once.

## Browser support

Current Chrome, Edge, Safari and Firefox. Uses `<dialog>`, `:has()`, `content-visibility`, container query units and `backdrop-filter`; each degrades to a working (plainer) page in older browsers.
