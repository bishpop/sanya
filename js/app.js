/* ==========================================================================
   Engine Launcher Suite — Minimal Site Script
   - Conditional Popover API polyfill (loaded only when native support missing)
   - Responsive single-tree navbar (ResizeObserver -> .is-wide)
   - Sticky TOC Scrollspy ARIA sync (native scroll-target-group + IO fallback)
   ========================================================================== */

(function () {
  'use strict';

  /* 1. Conditional Popover API polyfill */
  if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
    var poly = document.createElement('script');
    poly.type = 'module';
    poly.src = 'https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js';
    document.head.appendChild(poly);
  }

  /* 2. Responsive Navbar (measure natural inline width, no hardcoded breakpoint) */
  var header = document.querySelector('.site-header');
  var inner = header && header.querySelector('.header-inner');
  var menu = document.getElementById('site-menu');

  if (header && inner && menu) {
    var lastWidth = 0;
    var isWide = false;

    function syncNav(force) {
      var width = header.getBoundingClientRect().width;
      if (!force && !isWide && width <= lastWidth) return;
      lastWidth = width;

      var wasOpen = menu.matches(':popover-open, .\\:popover-open');
      header.classList.add('is-measuring', 'is-wide');
      menu.removeAttribute('popover');

      isWide = inner.scrollWidth <= inner.clientWidth + 1;
      header.classList.toggle('is-wide', isWide);

      if (!isWide) {
        menu.setAttribute('popover', 'auto');
        if (wasOpen && typeof menu.showPopover === 'function') {
          try { menu.showPopover(); } catch (e) {}
        }
      }

      requestAnimationFrame(function () {
        header.classList.remove('is-measuring');
      });
    }

    menu.addEventListener('click', function (e) {
      if (!isWide && e.target.closest('a') && typeof menu.hidePopover === 'function') {
        try { menu.hidePopover(); } catch (err) {}
      }
    });

    if ('ResizeObserver' in window) {
      var ro = new ResizeObserver(function () { syncNav(false); });
      ro.observe(header);
      ro.observe(menu);
    } else {
      window.addEventListener('resize', function () { syncNav(true); });
    }

    syncNav(true);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { syncNav(true); });
    }
  }

  /* 3. Sticky TOC Scrollspy (native scroll-target-group + IntersectionObserver fallback) */
  var tocNav = document.querySelector('.doc-toc-nav');
  if (tocNav) {
    var tocLinks = Array.from(tocNav.querySelectorAll('a[href^="#"]'));
    var supportsScrollTarget = window.CSS && CSS.supports && CSS.supports('scroll-target-group: auto');

    if (supportsScrollTarget) {
      var syncAria = function () {
        var current = tocNav.querySelector('a:target-current');
        tocLinks.forEach(function (link) {
          if (link === current) link.setAttribute('aria-current', 'true');
          else link.removeAttribute('aria-current');
        });
      };
      syncAria();
      document.addEventListener('scrollend', syncAria, { passive: true });
    } else if ('IntersectionObserver' in window) {
      var targets = tocLinks
        .map(function (link) { return document.getElementById(link.getAttribute('href').slice(1)); })
        .filter(Boolean);

      var setActive = function (id) {
        tocLinks.forEach(function (link) {
          var active = link.getAttribute('href') === '#' + id;
          link.classList.toggle('target-current', active);
          if (active) link.setAttribute('aria-current', 'true');
          else link.removeAttribute('aria-current');
        });
      };

      if (targets.length > 0) {
        setActive(targets[0].id);
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) setActive(entry.target.id);
          });
        }, { rootMargin: '-20% 0px -65% 0px', threshold: 0 });
        targets.forEach(function (sec) { io.observe(sec); });
      }
    }
  }
})();
