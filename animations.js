/* BluGrid page animations
   Load in <head>, NOT deferred:
     root pages:     <script src="animations.js"></script>
     contact/ pages: <script src="../animations.js"></script>
*/
(function () {
    var d = document;
    var root = d.documentElement;
    var OUT = 200;   // ms the old page takes to fade out

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var leaving = false;
    var readied = false;

    root.classList.add('js');

    function ready() {
        if (readied) return;
        readied = true;
        root.classList.add('is-ready');
    }

    // Safety net: never leave the page waiting
    setTimeout(ready, 2500);

    /* ---------- Leaving: quick fade, then navigate ---------- */
    function leave(url) {
        if (leaving) return;
        leaving = true;
        root.classList.add('is-leaving');
        setTimeout(function () { window.location.href = url; }, OUT);
    }

    if (!reduce) {
        d.addEventListener('click', function (e) {
            if (e.defaultPrevented || e.button !== 0 ||
                e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            var a = e.target.closest ? e.target.closest('a[href]') : null;
            if (!a) return;
            if ((a.target && a.target !== '_self') || a.hasAttribute('download')) return;

            var u;
            try { u = new URL(a.href, window.location.href); } catch (err) { return; }
            if (u.protocol !== window.location.protocol) return;          // mailto:, tel:
            if (u.origin !== window.location.origin) return;              // external
            if (u.pathname === window.location.pathname &&
                u.search === window.location.search) return;              // #anchors, "#"

            e.preventDefault();
            leave(u.href);
        });
    }

    // Prefetch the next page as soon as someone points at a link
    var prefetched = {};
    function prefetch(e) {
        var a = e.target.closest ? e.target.closest('a[href]') : null;
        if (!a) return;
        var u;
        try { u = new URL(a.href, window.location.href); } catch (err) { return; }
        if (u.origin !== window.location.origin || u.pathname === window.location.pathname) return;
        if (prefetched[u.href]) return;
        prefetched[u.href] = true;
        var l = d.createElement('link');
        l.rel = 'prefetch';
        l.href = u.href;
        d.head.appendChild(l);
    }
    d.addEventListener('pointerover', prefetch);
    d.addEventListener('touchstart', prefetch, { passive: true });

    // Back/forward cache: page returns still faded out
    window.addEventListener('pageshow', function (e) {
        if (!e.persisted) return;
        leaving = false;
        root.classList.remove('is-leaving');
        ready();
    });

    /* ---------- Scroll reveals ---------- */
    function setupReveals() {
        var items = d.querySelectorAll('.work-item, .contact-footer, .inquiry-footer');
        if (!items.length) return;

        var grid = d.querySelector('.work-grid');
        var cols = grid
            ? getComputedStyle(grid).gridTemplateColumns.split(' ').length
            : 1;

        var workIndex = 0;
        [].forEach.call(items, function (el) {
            el.classList.add('reveal');
            if (el.classList.contains('work-item')) {
                el.style.setProperty('--rd', workIndex % cols);
                workIndex++;
            }
        });

        if (!('IntersectionObserver' in window)) {
            [].forEach.call(items, function (el) { el.classList.add('is-visible'); });
            return;
        }
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                if (en.isIntersecting) {
                    en.target.classList.add('is-visible');
                    io.unobserve(en.target);
                }
            });
        }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
        [].forEach.call(items, function (el) { io.observe(el); });
    }

    /* ---------- Init ---------- */
    function init() {
        if (reduce) { ready(); return; }

        var fields = d.querySelectorAll('.field');
        [].forEach.call(fields, function (f, i) { f.style.setProperty('--i', i); });
        var sb = d.querySelector('.submit-btn');
        if (sb) sb.style.setProperty('--i', fields.length);

        setupReveals();

        // Brief wait for fonts so text doesn't jump mid-animation
        var fonts = (d.fonts && d.fonts.ready)
            ? Promise.race([d.fonts.ready, new Promise(function (r) { setTimeout(r, 400); })])
            : Promise.resolve();

        fonts.then(function () { requestAnimationFrame(ready); });
    }

    if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init);
    else init();
})();