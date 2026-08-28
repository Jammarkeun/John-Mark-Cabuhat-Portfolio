/* ==========================================================================
   animations.js
   Split-text line reveals, scroll-triggered states, counters, skill bars.
   GSAP is used when present; everything degrades to IntersectionObserver.
   ========================================================================== */

(function () {
    'use strict';

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ── Split text into masked lines / words ──────────────────────────── */
    function splitElement(el) {
        const mode = el.getAttribute('data-split');
        const html = el.innerHTML;
        el.setAttribute('data-original', html);

        if (mode === 'words') {
            // Preserve inline <em> emphasis while wrapping each word.
            const tmp = document.createElement('div');
            tmp.innerHTML = html;
            const out = [];

            tmp.childNodes.forEach(node => {
                if (node.nodeType === Node.TEXT_NODE) {
                    node.textContent.split(/(\s+)/).forEach(chunk => {
                        if (!chunk.trim()) { out.push(chunk); return; }
                        out.push(`<span class="split-word"><span class="split-word__inner">${chunk}</span></span>`);
                    });
                } else {
                    const tag = node.tagName ? node.tagName.toLowerCase() : 'span';
                    out.push(`<span class="split-word"><span class="split-word__inner"><${tag}>${node.textContent}</${tag}></span></span>`);
                }
            });

            el.innerHTML = out.join('');
            return Array.from(el.querySelectorAll('.split-word__inner'));
        }

        // Line mode: split on explicit <br>, otherwise treat the block as one line.
        const parts = html.split(/<br\s*\/?>/i);
        el.innerHTML = parts
            .map(p => `<span class="split-line"><span class="split-line__inner">${p.trim()}</span></span>`)
            .join('');
        return Array.from(el.querySelectorAll('.split-line__inner'));
    }

    function playLines(targets, delay) {
        targets.forEach((t, i) => {
            t.style.transition = `transform .95s cubic-bezier(.165,.84,.44,1) ${(delay || 0) + i * 0.075}s`;
            t.style.transform = 'translateY(0)';
        });
    }

    /* ── Observer helper ───────────────────────────────────────────────── */
    function observe(el, onEnter, options) {
        if (!('IntersectionObserver' in window)) { onEnter(); return; }
        const io = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                onEnter();
                obs.unobserve(entry.target);
            });
        }, Object.assign({ threshold: 0.15, rootMargin: '0px 0px -8% 0px' }, options || {}));
        io.observe(el);
    }

    /* ── Boot ──────────────────────────────────────────────────────────── */
    function init() {
        /* Split-text headings */
        document.querySelectorAll('[data-split]').forEach(el => {
            const targets = splitElement(el);
            if (reduced) {
                targets.forEach(t => { t.style.transform = 'none'; });
                return;
            }

            // The hero headline plays on load, the rest on scroll.
            if (el.closest('.hero')) {
                const play = () => playLines(targets, 0.45);
                if (document.body.classList.contains('is-ready')) play();
                else document.addEventListener('portfolio:ready', play, { once: true });
            } else {
                observe(el, () => playLines(targets, 0));
            }
        });

        /* Generic [data-reveal] blocks */
        document.querySelectorAll('[data-reveal]').forEach(el => {
            observe(el, () => el.classList.add('is-in'));
        });

        /* Section-level states */
        ['.statement', '.workhead'].forEach(sel => {
            const el = document.querySelector(sel);
            if (el) observe(el, () => el.classList.add('is-in'), { threshold: 0.25 });
        });

        /* Animated counters */
        document.querySelectorAll('.stat__num').forEach(el => {
            const target = parseInt(el.getAttribute('data-target'), 10) || 0;
            observe(el, () => countTo(el, target), { threshold: 0.6 });
        });

        /* Skill bars */
        const skillList = document.querySelector('.skills__list');
        if (skillList) {
            observe(skillList, () => {
                skillList.querySelectorAll('.skill__fill').forEach((fill, i) => {
                    const w = fill.getAttribute('data-width');
                    setTimeout(() => { fill.style.width = w + '%'; }, reduced ? 0 : i * 90);
                });
            }, { threshold: 0.25 });
        }

        /* Duplicate the marquee so the -50% loop is seamless */
        const track = document.querySelector('.marquee__track');
        if (track) track.innerHTML += track.innerHTML;

        /* GSAP parallax on hero shapes + statement image */
        if (window.gsap && window.ScrollTrigger && !reduced) {
            gsap.registerPlugin(ScrollTrigger);

            // Shapes keep their CSS float loop (a GSAP tween on `y` would be
            // overridden by the running animation), so parallax the hero art.
            gsap.to('.hero__media', {
                yPercent: 6,
                ease: 'none',
                scrollTrigger: {
                    trigger: '.hero',
                    start: 'top top',
                    end: 'bottom top',
                    scrub: true
                }
            });

            gsap.to('.hero__bottom', {
                y: () => window.innerHeight * 0.12,
                opacity: 0.35,
                ease: 'none',
                scrollTrigger: {
                    trigger: '.hero',
                    start: 'top top',
                    end: 'bottom top',
                    scrub: true
                }
            });

            gsap.to('.workhead__big', {
                scale: 1.06,
                ease: 'none',
                scrollTrigger: {
                    trigger: '.workhead',
                    start: 'top bottom',
                    end: 'bottom top',
                    scrub: true
                }
            });

            window.__portfolioScrollTrigger = ScrollTrigger;
        }
    }

    function countTo(el, target) {
        if (reduced) { el.textContent = target; return; }
        const dur = 1500;
        const start = performance.now();
        function step(now) {
            const p = Math.min((now - start) / dur, 1);
            // easeOutExpo
            const eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
            el.textContent = Math.round(target * eased);
            if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
