/* ==========================================================================
   certs.js
   Certification filtering + the full-size certificate viewer (lightbox).
   Cert metadata is read off the DOM, so index.html stays the single source
   of truth — add a .cert button and it works with no change here.
   ========================================================================== */

(function () {
    'use strict';

    const grid = document.getElementById('certsGrid');
    const box  = document.getElementById('lightbox');
    if (!grid || !box) return;

    const cards = Array.from(grid.querySelectorAll('.cert'));

    /* Snapshot each card once; `visible` is rebuilt whenever a filter runs so
       the viewer's prev/next only walks what the visitor can actually see. */
    const items = cards.map(card => ({
        card,
        cat:    card.dataset.cat,
        src:    card.querySelector('img').getAttribute('src'),
        alt:    card.querySelector('img').getAttribute('alt'),
        issuer: card.querySelector('.cert__issuer').textContent.trim(),
        title:  card.querySelector('.cert__title').textContent.trim(),
        date:   card.querySelector('time').textContent.trim()
    }));

    let visible = items.slice();
    let current = 0;

    /* ── Filtering ─────────────────────────────────────────────────────── */
    const filters = Array.from(document.querySelectorAll('.cfilter'));
    const empty   = document.getElementById('certsEmpty');

    filters.forEach(btn => {
        btn.addEventListener('click', () => {
            const cat = btn.dataset.filter;
            filters.forEach(b => b.classList.toggle('is-active', b === btn));

            visible = [];
            items.forEach(item => {
                const show = cat === 'all' || item.cat === cat;
                item.card.classList.toggle('is-hidden', !show);
                if (show) visible.push(item);
            });

            if (empty) empty.hidden = visible.length > 0;

            // Cards filtered back in may never have crossed the observer.
            visible.forEach(i => i.card.classList.add('is-in'));
            if (window.ScrollTrigger) window.ScrollTrigger.refresh();
        });
    });

    /* ── Viewer ────────────────────────────────────────────────────────── */
    const img     = document.getElementById('lbImage');
    const elIss   = document.getElementById('lbIssuer');
    const elTitle = document.getElementById('lbTitle');
    const elDate  = document.getElementById('lbDate');
    const elCount = document.getElementById('lbCount');

    let lastFocus = null;

    function render(i) {
        const item = visible[i];
        if (!item) return;
        current = i;
        img.setAttribute('src', item.src);
        img.setAttribute('alt', item.alt);
        elIss.textContent   = item.issuer;
        elTitle.textContent = item.title;
        elDate.textContent  = item.date;
        elCount.textContent = `${i + 1} / ${visible.length}`;
    }

    function open(item) {
        const i = visible.indexOf(item);
        if (i === -1) return;

        lastFocus = document.activeElement;
        render(i);

        box.hidden = false;
        // Force a reflow so the opacity/scale transition actually runs.
        void box.offsetWidth;
        box.classList.add('is-open');

        document.body.classList.add('is-locked');
        if (window.__lenis) window.__lenis.stop();
        document.getElementById('lbClose').focus();
    }

    function close() {
        box.classList.remove('is-open');
        document.body.classList.remove('is-locked');
        if (window.__lenis) window.__lenis.start();

        const done = () => { box.hidden = true; };
        setTimeout(done, 400);

        if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    function step(delta) {
        if (!visible.length) return;
        render((current + delta + visible.length) % visible.length);
    }

    cards.forEach((card, i) => {
        card.addEventListener('click', () => open(items[i]));
    });

    // The folder in the display block opens the viewer at the first card.
    const folder = document.getElementById('certFolder');
    if (folder) {
        folder.addEventListener('click', () => {
            if (visible.length) open(visible[0]);
        });
    }

    document.getElementById('lbClose').addEventListener('click', close);
    document.getElementById('lbPrev').addEventListener('click', () => step(-1));
    document.getElementById('lbNext').addEventListener('click', () => step(1));
    box.querySelector('[data-close]').addEventListener('click', close);

    document.addEventListener('keydown', e => {
        if (box.hidden) return;
        if (e.key === 'Escape')     { e.preventDefault(); close(); }
        if (e.key === 'ArrowLeft')  { e.preventDefault(); step(-1); }
        if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
        // Keep tab focus inside the dialog.
        if (e.key === 'Tab') {
            const f = box.querySelectorAll('button');
            const first = f[0], last = f[f.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
    });

    /* Swipe between certificates on touch. */
    let touchX = null;
    box.addEventListener('touchstart', e => { touchX = e.changedTouches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', e => {
        if (touchX === null) return;
        const dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 60) step(dx < 0 ? 1 : -1);
        touchX = null;
    }, { passive: true });
})();
