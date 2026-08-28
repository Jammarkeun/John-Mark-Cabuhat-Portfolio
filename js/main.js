/* ==========================================================================
   main.js
   Preloader, Lenis smooth scroll, nav behaviour, theme, custom cursor.
   ========================================================================== */

(function () {
    'use strict';

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const touch   = window.matchMedia('(hover: none)').matches;

    /* ══════════ Loader ══════════ */
    /* Progress drives --p, which floods the peach copy of the name through
       the dim one. The stack word is mapped to the same progress so the last
       item lands exactly as the letters finish filling. */
    const STACK = ['html', 'css', 'javascript', 'php', 'mysql', 'bootstrap', 'git'];

    function runLoader() {
        const el   = document.getElementById('preloader');
        const word = document.getElementById('loaderWord');
        if (!el) { finish(); return; }

        if (reduced) {
            el.style.setProperty('--p', '100%');
            el.classList.add('is-done');
            finish();
            setTimeout(() => el.remove(), 400);
            return;
        }

        const dur   = 1650;
        const start = performance.now();
        let shown   = -1;

        function step(now) {
            const t = Math.min((now - start) / dur, 1);
            // Smoothstep, not easeOut — an easeOut fills the name in a rush
            // and then visibly crawls the last few letters.
            const eased = t * t * (3 - 2 * t);

            el.style.setProperty('--p', (eased * 100).toFixed(2) + '%');

            const i = Math.min(Math.floor(eased * STACK.length), STACK.length - 1);
            if (word && i !== shown) { word.textContent = STACK[i]; shown = i; }

            if (t < 1) { requestAnimationFrame(step); return; }

            // Hold the finished name for a beat, then open the slats.
            setTimeout(() => {
                el.classList.add('is-done');
                finish();
                setTimeout(() => el.remove(), 1600);
            }, 200);
        }
        requestAnimationFrame(step);
    }

    function finish() {
        document.body.classList.add('is-ready');
        document.dispatchEvent(new CustomEvent('portfolio:ready'));
    }

    /* ══════════ Smooth scroll (Lenis) ══════════ */
    let lenis = null;

    function initSmoothScroll() {
        if (reduced || typeof Lenis === 'undefined') return;

        lenis = new Lenis({
            duration: 1.1,
            easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            smoothWheel: true,
            touchMultiplier: 1.6
        });

        function raf(time) {
            lenis.raf(time);
            requestAnimationFrame(raf);
        }
        requestAnimationFrame(raf);

        // certs.js pauses/resumes this while the certificate viewer is open.
        window.__lenis = lenis;

        // Keep ScrollTrigger in step with Lenis' virtual scroll.
        const ST = window.__portfolioScrollTrigger || window.ScrollTrigger;
        if (ST) {
            lenis.on('scroll', ST.update);
            ST.refresh();
        }
    }

    function scrollTo(target) {
        const el = typeof target === 'string' ? document.querySelector(target) : target;
        if (!el) return;
        if (lenis) lenis.scrollTo(el, { offset: 0, duration: 1.2 });
        else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    }

    /* ══════════ Navigation ══════════ */
    function initNav() {
        const nav    = document.getElementById('nav');
        const burger = document.getElementById('navBurger');
        const links  = Array.from(document.querySelectorAll('.nav__link'));

        /* Anchor links */
        document.querySelectorAll('a[href^="#"]').forEach(a => {
            a.addEventListener('click', e => {
                const href = a.getAttribute('href');
                if (!href || href === '#') return;
                const target = document.querySelector(href);
                if (!target) return;
                e.preventDefault();
                closeMenu();
                scrollTo(target);
            });
        });

        /* Burger */
        function openMenu()  { nav.classList.add('is-open');  document.body.classList.add('is-locked');  if (lenis) lenis.stop(); }
        function closeMenu() { nav.classList.remove('is-open'); document.body.classList.remove('is-locked'); if (lenis) lenis.start(); }

        if (burger) {
            burger.addEventListener('click', () => {
                nav.classList.contains('is-open') ? closeMenu() : openMenu();
            });
        }
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && nav.classList.contains('is-open')) closeMenu();
        });

        /* Scrolled state — the hero is dark, everything after it is cream,
           so the nav swaps its palette once the hero is behind us. */
        const hero = document.querySelector('.hero');
        function onScroll() {
            const y = window.scrollY || window.pageYOffset;
            const heroEnd = hero ? hero.offsetHeight - 90 : 200;
            nav.classList.toggle('is-scrolled', y > heroEnd);
            highlight(y);
        }

        /* Active section */
        const sections = Array.from(document.querySelectorAll('section[id]'));
        function highlight(y) {
            let current = '';
            sections.forEach(sec => {
                if (y >= sec.offsetTop - 160 && y < sec.offsetTop + sec.offsetHeight - 160) {
                    current = sec.id;
                }
            });
            links.forEach(l => {
                l.classList.toggle('is-active', l.getAttribute('href') === '#' + current);
            });
        }

        let ticking = false;
        window.addEventListener('scroll', () => {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(() => { onScroll(); ticking = false; });
        }, { passive: true });
        onScroll();

    }

    /* ══════════ Theme ══════════ */
    function initTheme() {
        const toggle = document.getElementById('themeToggle');
        const media  = window.matchMedia('(prefers-color-scheme: dark)');
        const saved  = localStorage.getItem('theme');

        setTheme(saved || (media.matches ? 'dark' : 'light'));

        if (toggle) {
            toggle.addEventListener('click', () => {
                const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
                setTheme(next);
                localStorage.setItem('theme', next);
            });
        }

        media.addEventListener('change', e => {
            if (!localStorage.getItem('theme')) setTheme(e.matches ? 'dark' : 'light');
        });
    }

    function setTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        const icon = document.querySelector('#themeToggle i');
        if (icon) icon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    }

    /* ══════════ Custom cursor ══════════ */
    function initCursor() {
        if (touch) return;
        const cursor = document.getElementById('cursor');
        const label  = document.getElementById('cursorLabel');
        if (!cursor) return;

        let x = 0, y = 0, cx = 0, cy = 0;

        window.addEventListener('mousemove', e => {
            x = e.clientX; y = e.clientY;
            if (!cursor.classList.contains('is-active')) cursor.classList.add('is-active');
        }, { passive: true });

        (function loop() {
            cx += (x - cx) * 0.18;
            cy += (y - cy) * 0.18;
            cursor.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
            requestAnimationFrame(loop);
        })();

        const hoverables = 'a, button, [data-cursor], .card, .workhead__folder';
        document.querySelectorAll(hoverables).forEach(el => {
            el.addEventListener('mouseenter', () => {
                cursor.classList.add('is-hover');
                if (label) label.textContent = el.getAttribute('data-cursor') || '';
            });
            el.addEventListener('mouseleave', () => {
                cursor.classList.remove('is-hover');
                if (label) label.textContent = '';
            });
        });

        document.addEventListener('mouseleave', () => cursor.classList.remove('is-active'));
    }

    /* ══════════ Magnetic buttons ══════════ */
    function initMagnetic() {
        if (touch || reduced) return;
        document.querySelectorAll('.nav__link, .nav__social a, .nav__theme, .btn, .ctaband__arrow').forEach(el => {
            el.addEventListener('mousemove', e => {
                const r = el.getBoundingClientRect();
                const mx = e.clientX - r.left - r.width / 2;
                const my = e.clientY - r.top - r.height / 2;
                el.style.transform = `translate(${mx * 0.22}px, ${my * 0.3}px)`;
            });
            el.addEventListener('mouseleave', () => { el.style.transform = ''; });
        });
    }

    /* ══════════ Lazy images ══════════ */
    function initLazy() {
        if ('loading' in HTMLImageElement.prototype) return;
        const imgs = document.querySelectorAll('img[loading="lazy"]');
        if (!('IntersectionObserver' in window)) return;
        const io = new IntersectionObserver((entries, obs) => {
            entries.forEach(en => {
                if (!en.isIntersecting) return;
                const img = en.target;
                if (img.dataset.src) img.src = img.dataset.src;
                obs.unobserve(img);
            });
        }, { rootMargin: '200px' });
        imgs.forEach(i => io.observe(i));
    }

    /* ══════════ Boot ══════════ */
    function boot() {
        initTheme();
        initNav();
        initCursor();
        initMagnetic();
        initLazy();
        initSmoothScroll();
        runLoader();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }

    window.addEventListener('load', () => {
        const ST = window.__portfolioScrollTrigger || window.ScrollTrigger;
        if (ST) ST.refresh();
    });
})();
