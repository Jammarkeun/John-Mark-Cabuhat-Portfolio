# John Mark Cabuhat — Portfolio

A single-page portfolio built with plain HTML, CSS and JavaScript. The visual
language is editorial and warm: a cream ground, warm-grey type instead of
black, a peach accent, oversized vw-scaled display headings, and scroll-driven
motion.

## Design system

Tokens live at the top of `css/style.css`.

| Token | Light | Role |
| --- | --- | --- |
| `--bg-warm` | `#faf6ef` | Page ground |
| `--bg-grey` | `#f4f4f4` | Alternating sections |
| `--bg-dark` | `#191614` | Hero frame, work header, footer |
| `--peach` | `#ffbc95` | Primary accent |
| `--peach-deep` | `#f99e76` | Accent on light surfaces |
| `--text` | `#96908c` | Body copy |
| `--text-strong` | `#706b67` | Section headings |
| `--text-deep` | `#3a3532` | Titles, form input |
| `--on-dark` | `#faf6ef` | Foreground on always-dark surfaces — never themed |

`--on-dark` is deliberately outside the `[data-theme="dark"]` block. The hero
frame, statement band and footer are dark in *both* themes, so their text must
not follow the theme flip.

Type is `Space Grotesk` for display — it holds up at huge sizes with tight
negative tracking — and `Inter` for body copy.

## Structure

```
index.html            single page — hero, services, certifications, work,
                      statement, benefits, skills, CTA, contact, footer
css/style.css         tokens, layout, components
css/animations.css    reveal states + keyframes
css/responsive.css    breakpoints and the mobile nav sheet
js/main.js            preloader, Lenis smooth scroll, nav, theme, cursor
js/animations.js      split-text reveals, counters, skill bars, parallax
js/certs.js           certification filtering + full-size certificate viewer
js/contact.js         form validation + EmailJS submission
images/certs/         certificate scans (10)
```

`js/config.js` and `js/utils.js` are not loaded by the page.

## Dependencies

All from CDN, no build step:

- [Lenis](https://github.com/darkroomengineering/lenis) — smooth scroll
- [GSAP + ScrollTrigger](https://gsap.com) — parallax (optional; the page
  degrades to IntersectionObserver without it)
- [Font Awesome](https://fontawesome.com) — icons
- [EmailJS](https://www.emailjs.com) — contact form delivery
- Google Fonts — Space Grotesk, Inter

## Motion notes

- Headings marked `data-split="lines"` / `data-split="words"` are wrapped in
  overflow-hidden masks at runtime and rise into place. The hero plays on the
  `portfolio:ready` event; everything else plays on scroll.
- Blocks marked `data-reveal` fade and rise via IntersectionObserver.
- GSAP tweens only target elements with **no** CSS transform of their own —
  inline transforms from GSAP would otherwise override the CSS entry
  animations. That's why parallax runs on `.hero__media`, not `.hero__portrait`.
- Everything is disabled under `prefers-reduced-motion: reduce`.

## Certifications

The giant display block introduces a filterable grid of 10 credentials
(Cisco Networking Academy, AWS, DICT). Clicking a card opens a viewer with
prev/next, keyboard control (`←` `→` `Esc`), touch swipe, focus trapping and
scroll locking.

`js/certs.js` reads every field off the DOM, so index.html is the single
source of truth — to add a certificate, drop the image in `images/certs/`
and copy an existing `.cert` button, giving it the next `data-index` and a
`data-cat` matching one of the filter buttons. No JavaScript change needed.

## Running it

Any static server works:

```bash
python -m http.server 8000
```

Then open <http://localhost:8000>.

## Contact form

`js/contact.js` posts through EmailJS. The keys are in `index.html`
(`emailjs.init`) and `js/contact.js` (`service_kurh8nq` / `template_cahfwdg`).
The form requires the field names `name`, `email`, `subject`, `message` and a
submit button containing `.btn-text` and `.btn-loading`.
