/* ==========================================================================
   Engine Launcher — Modern Interactive Controller
   - Conditional Popover API polyfill
   - Responsive Single-Tree Navbar (ResizeObserver -> .is-wide)
   - Liquid Dark/Bright Theme Switch with View Transition Circular Wipe
   - Cross-Document & Directional Page Transitions (Next / Previous / Navbar)
   - Frosted Bubble Download Button State Animations
   - Back-to-Top Hover & Launch Click Animation
   - Native Scroll-Snap Looping Carousel (assets/karussel/*.png)
   - Staggered Scroll Reveals & Sticky TOC Scrollspy ARIA Sync
   ========================================================================== */

(function () {
  'use strict';

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

  /* 1. Conditional Popover API polyfill */
  if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
    var poly = document.createElement('script');
    poly.type = 'module';
    poly.src = 'https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js';
    document.head.appendChild(poly);
  }

  /* 2. Directional Cross-Document Page Transitions (Next / Previous / Navbar) */
  function readNavDir() {
    try {
      var d = sessionStorage.getItem('nav-dir');
      sessionStorage.removeItem('nav-dir');
      return d === 'forward' || d === 'backward' || d === 'nav' ? d : null;
    } catch (e) {
      return null;
    }
  }

  function writeNavDir(dir) {
    try {
      sessionStorage.setItem('nav-dir', dir);
    } catch (e) {}
  }

  // Record navigation direction when clicking Next, Previous, Navbar, or internal links
  document.addEventListener('click', function (e) {
    var link = e.target.closest('a[href]');
    if (!link) return;
    if (link.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var href = link.getAttribute('href') || '';
    if (!href || href.startsWith('#') || href.startsWith('http://') || href.startsWith('https://') || href.startsWith('mailto:')) return;

    if (link.classList.contains('pager-link--next')) {
      writeNavDir('forward');
    } else if (link.classList.contains('pager-link--prev')) {
      writeNavDir('backward');
    } else {
      writeNavDir('nav');
    }
  }, true);

  // Native Cross-Document View Transition type hook (Chrome/Edge/Safari)
  window.addEventListener('pageswap', function (e) {
    if (!e.viewTransition) return;
    try {
      var dir = sessionStorage.getItem('nav-dir');
      if (dir === 'forward' || dir === 'backward') {
        e.viewTransition.types.add(dir);
      }
    } catch (err) {}
  });

  var revealHandledByVT = false;
  window.addEventListener('pagereveal', function (e) {
    var dir = readNavDir();
    if (e.viewTransition) {
      revealHandledByVT = true;
      if (dir === 'forward' || dir === 'backward') {
        e.viewTransition.types.add(dir);
      }
      return;
    }
    // Fallback page enter animation when cross-document View Transition didn't fire
    if (dir && !reducedMotion.matches) {
      var mainEl = document.querySelector('main');
      if (mainEl) {
        var cls = 'page-enter-' + dir;
        mainEl.classList.add(cls);
        mainEl.addEventListener('animationend', function () {
          mainEl.classList.remove(cls);
        }, { once: true });
      }
    }
  });

  // Fallback for browsers without onpagereveal (e.g. Firefox)
  if (!('onpagereveal' in window) && !reducedMotion.matches) {
    var fallbackDir = readNavDir();
    if (fallbackDir) {
      var mainNode = document.querySelector('main');
      if (mainNode) {
        var fCls = 'page-enter-' + fallbackDir;
        mainNode.classList.add(fCls);
        mainNode.addEventListener('animationend', function () {
          mainNode.classList.remove(fCls);
        }, { once: true });
      }
    }
  }

  /* 3. Liquid Theme Switch with View Transition Circular Wipe */
  var schemeMeta = document.querySelector('meta[name="color-scheme"]');
  var themeSwitches = Array.from(document.querySelectorAll('.liquid-theme-switch'));

  function getStoredScheme() {
    try {
      var v = localStorage.getItem('color-scheme');
      return v === 'light' || v === 'dark' ? v : null;
    } catch (e) {
      return null;
    }
  }

  function getRenderedScheme() {
    return getStoredScheme() || 'dark';
  }

  function applySchemeMeta(stored) {
    var resolved = stored === 'light' || stored === 'dark' ? stored : 'dark';
    if (schemeMeta) schemeMeta.setAttribute('content', resolved);
    var isDark = resolved === 'dark';
    document.documentElement.setAttribute('data-theme', resolved);
    document.documentElement.style.colorScheme = resolved;
    themeSwitches.forEach(function (sw) {
      sw.setAttribute('aria-checked', isDark ? 'true' : 'false');
    });
  }

  applySchemeMeta(getStoredScheme());

  window.addEventListener('storage', function (e) {
    if (e.key === 'color-scheme') applySchemeMeta(getStoredScheme());
  });

  themeSwitches.forEach(function (sw) {
    sw.addEventListener('click', function (e) {
      e.stopPropagation();
      var target = getRenderedScheme() === 'dark' ? 'light' : 'dark';

      sw.classList.add('is-morphing');
      setTimeout(function () { sw.classList.remove('is-morphing'); }, 220);

      var commit = function () {
        try {
          localStorage.setItem('color-scheme', target);
          applySchemeMeta(target);
        } catch (err) {
          applySchemeMeta(target);
        }
      };

      if (!document.startViewTransition || reducedMotion.matches) {
        commit();
        return;
      }

      var rect = sw.getBoundingClientRect();
      var x = rect.left + rect.width / 2;
      var y = rect.top + rect.height / 2;
      var maxR = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      var transition;
      try {
        transition = document.startViewTransition({ update: commit, types: ['theme'] });
      } catch (err) {
        transition = document.startViewTransition(commit);
      }

      transition.ready.then(function () {
        document.documentElement.animate(
          {
            clipPath: [
              'circle(0px at ' + x + 'px ' + y + 'px)',
              'circle(' + Math.ceil(maxR) + 'px at ' + x + 'px ' + y + 'px)'
            ]
          },
          {
            duration: 540,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)'
          }
        );
      }).catch(function () {});
    });
  });

  /* 4. Responsive Single-Tree Navbar (Rock-Solid Mobile Menu without popover hit-test bugs) */
  var header = document.querySelector('.site-header');
  var inner = header && header.querySelector('.header-inner');
  var menu = document.getElementById('site-menu');
  var menuBtn = header && header.querySelector('.menu-button');

  if (header && inner && menu) {
    var lastWidth = 0;
    var isWide = false;

    // Remove native popover attribute so iOS Safari / Android WebView never swallow taps inside sticky header
    menu.removeAttribute('popover');
    if (menuBtn) {
      menuBtn.removeAttribute('popovertarget');
      menuBtn.removeAttribute('popovertargetaction');
      menuBtn.setAttribute('aria-expanded', 'false');
    }

    function setMobileMenuOpen(open) {
      menu.classList.toggle('is-open', open);
      if (menuBtn) menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    function syncNav(force) {
      var width = header.getBoundingClientRect().width;
      if (!force && Math.abs(width - lastWidth) < 1) return;
      lastWidth = width;

      var wasOpen = menu.classList.contains('is-open');
      header.classList.add('is-measuring', 'is-wide');
      menu.classList.remove('is-open');

      isWide = inner.scrollWidth <= inner.clientWidth + 1;
      header.classList.toggle('is-wide', isWide);

      if (isWide) {
        if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
      } else if (wasOpen) {
        setMobileMenuOpen(true);
      }

      requestAnimationFrame(function () {
        header.classList.remove('is-measuring');
        if (typeof placeBubble === 'function' && activeNavLink) {
          placeBubble(activeNavLink);
        }
      });
    }

    if (menuBtn) {
      menuBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (isWide) return;
        setMobileMenuOpen(!menu.classList.contains('is-open'));
      });
    }

    menu.addEventListener('click', function (e) {
      if (!isWide && e.target.closest('a')) {
        setMobileMenuOpen(false);
      }
    });

    document.addEventListener('click', function (e) {
      if (!isWide && menu.classList.contains('is-open')) {
        if (!menu.contains(e.target) && !(menuBtn && menuBtn.contains(e.target))) {
          setMobileMenuOpen(false);
        }
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !isWide && menu.classList.contains('is-open')) {
        setMobileMenuOpen(false);
        if (menuBtn) menuBtn.focus();
      }
    });

    if ('ResizeObserver' in window) {
      var ro = new ResizeObserver(function () { syncNav(false); });
      ro.observe(header);
    } else {
      window.addEventListener('resize', function () { syncNav(true); });
    }

    window.addEventListener('langchange', function () { syncNav(true); });

    syncNav(true);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { syncNav(true); });
    }

    /* 4b. Hyper-Realistic Navbar Soap Bubble (Pop old -> Inflate new) */
    var navLinks = Array.from(menu.querySelectorAll('a[href]:not(.github-link)'));
    var navBubble = document.createElement('span');
    navBubble.className = 'nav-soap-bubble';
    navBubble.setAttribute('aria-hidden', 'true');
    menu.insertBefore(navBubble, menu.firstChild);

    var activeNavLink = null;
    var bubbleTimer = 0;

    function resolveInitialNavLink() {
      var explicit = navLinks.find(function (a) { return a.getAttribute('aria-current') === 'page'; });
      if (explicit) return explicit;
      var path = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
      var byPath = navLinks.find(function (a) {
        var href = (a.getAttribute('href') || '').toLowerCase();
        return href === path;
      });
      if (byPath) return byPath;
      if (location.hash) {
        var byHash = navLinks.find(function (a) {
          var href = a.getAttribute('href') || '';
          return href === location.hash || href === '/' + location.hash;
        });
        if (byHash) return byHash;
      }
      return navLinks[0] || null;
    }

    function placeBubble(link) {
      if (!link || !isWide) {
        navBubble.classList.remove('is-visible');
        return;
      }
      var menuRect = menu.getBoundingClientRect();
      var linkRect = link.getBoundingClientRect();
      if (linkRect.width <= 0) return;
      navBubble.style.left = (linkRect.left - menuRect.left) + 'px';
      navBubble.style.top = (linkRect.top - menuRect.top) + 'px';
      navBubble.style.width = linkRect.width + 'px';
      navBubble.style.height = linkRect.height + 'px';
      navBubble.classList.add('is-visible');
    }

    function emitPopDroplets(link) {
      if (reducedMotion.matches || !isWide || !link) return;
      var menuRect = menu.getBoundingClientRect();
      var linkRect = link.getBoundingClientRect();
      var cx = (linkRect.left - menuRect.left) + linkRect.width / 2;
      var cy = (linkRect.top - menuRect.top) + linkRect.height / 2;
      var count = 6;
      for (var i = 0; i < count; i++) {
        var angle = (Math.PI * 2 * i) / count + (Math.random() * 0.45 - 0.22);
        var dist = 16 + Math.random() * 14;
        var size = 4 + Math.round(Math.random() * 3);
        var drop = document.createElement('span');
        drop.className = 'soap-droplet';
        drop.style.left = (cx + Math.cos(angle) * (linkRect.width * 0.34)) + 'px';
        drop.style.top = (cy + Math.sin(angle) * (linkRect.height * 0.34)) + 'px';
        drop.style.width = size + 'px';
        drop.style.height = size + 'px';
        drop.style.setProperty('--dx', Math.round(Math.cos(angle) * dist) + 'px');
        drop.style.setProperty('--dy', Math.round(Math.sin(angle) * dist) + 'px');
        menu.appendChild(drop);
        (function (el) {
          setTimeout(function () { el.remove(); }, 390);
        })(drop);
      }
    }

    function switchNavBubble(nextLink, animatePop) {
      if (!nextLink) return;
      var prevLink = activeNavLink;
      if (prevLink === nextLink && navBubble.classList.contains('is-visible')) {
        placeBubble(nextLink);
        return;
      }

      navLinks.forEach(function (a) { a.classList.toggle('is-nav-active', a === nextLink); });
      activeNavLink = nextLink;
      clearTimeout(bubbleTimer);

      if (!isWide || reducedMotion.matches || !animatePop || !prevLink) {
        navBubble.classList.remove('is-popping', 'is-forming');
        placeBubble(nextLink);
        return;
      }

      // 1. Pop old soap bubble at previous link with micro-droplets
      placeBubble(prevLink);
      navBubble.classList.remove('is-forming');
      void navBubble.offsetWidth;
      navBubble.classList.add('is-popping');
      emitPopDroplets(prevLink);

      // 2. Inflate fresh soap bubble under the new link
      bubbleTimer = setTimeout(function () {
        navBubble.classList.remove('is-popping');
        placeBubble(nextLink);
        void navBubble.offsetWidth;
        navBubble.classList.add('is-forming');
        bubbleTimer = setTimeout(function () {
          navBubble.classList.remove('is-forming');
        }, 360);
      }, 155);
    }

    navLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        switchNavBubble(link, true);
      });
    });

    window.addEventListener('resize', function () {
      if (activeNavLink) placeBubble(activeNavLink);
    });
    window.addEventListener('langchange', function () {
      requestAnimationFrame(function () {
        if (activeNavLink) placeBubble(activeNavLink);
      });
    });

    requestAnimationFrame(function () {
      switchNavBubble(resolveInitialNavLink(), false);
    });
  }

  /* 4c. Apple WWDC25 Liquid Glass Pointer & Touch Elastic Wobble on Buttons */
  if (!reducedMotion.matches) {
    document.querySelectorAll('.btn, .neighbor-link, .back-to-top, .menu-button, .carousel-nav-btn').forEach(function (el) {
      var targetX = 0, targetY = 0, targetSX = 1, targetSY = 1, targetRot = 0;
      var curX = 0, curY = 0, curSX = 1, curSY = 1, curRot = 0;
      var velX = 0, velY = 0, velSX = 0, velSY = 0, velRot = 0;
      var raf = 0;
      var stiffness = 0.16;
      var damping = 0.70;

      function tick() {
        velX = (velX + (targetX - curX) * stiffness) * damping;
        velY = (velY + (targetY - curY) * stiffness) * damping;
        velSX = (velSX + (targetSX - curSX) * stiffness) * damping;
        velSY = (velSY + (targetSY - curSY) * stiffness) * damping;
        velRot = (velRot + (targetRot - curRot) * stiffness) * damping;

        curX += velX;
        curY += velY;
        curSX += velSX;
        curSY += velSY;
        curRot += velRot;

        el.style.setProperty('--liq-x', curX.toFixed(2) + 'px');
        el.style.setProperty('--liq-y', curY.toFixed(2) + 'px');
        el.style.setProperty('--liq-sx', curSX.toFixed(4));
        el.style.setProperty('--liq-sy', curSY.toFixed(4));
        el.style.setProperty('--liq-rot', curRot.toFixed(2) + 'deg');

        var settled =
          Math.abs(targetX - curX) < 0.04 && Math.abs(velX) < 0.04 &&
          Math.abs(targetY - curY) < 0.04 && Math.abs(velY) < 0.04 &&
          Math.abs(targetSX - curSX) < 0.001 && Math.abs(velSX) < 0.001 &&
          Math.abs(targetSY - curSY) < 0.001 && Math.abs(velSY) < 0.001;

        if (!settled) {
          raf = requestAnimationFrame(tick);
        } else {
          raf = 0;
        }
      }

      function kick() {
        if (!raf) raf = requestAnimationFrame(tick);
      }

      el.addEventListener('pointerenter', function (e) {
        if (e.pointerType !== 'mouse') return;
        var r = el.getBoundingClientRect();
        var nx = ((e.clientX - r.left) / r.width) * 2 - 1;
        var ny = ((e.clientY - r.top) / r.height) * 2 - 1;
        velSX += 0.055;
        velSY -= 0.042;
        velX += nx * 2.2;
        velY += ny * 1.4;
        kick();
      });

      el.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var r = el.getBoundingClientRect();
        var px = ((e.clientX - r.left) / r.width) * 100;
        var py = ((e.clientY - r.top) / r.height) * 100;
        el.style.setProperty('--mx', px.toFixed(1) + '%');
        el.style.setProperty('--my', py.toFixed(1) + '%');

        var nx = (px / 50) - 1;
        var ny = (py / 50) - 1;
        targetX = nx * 4.5;
        targetY = ny * 3.0;
        targetSX = 1.035 + Math.abs(nx) * 0.025;
        targetSY = 1.015 - Math.abs(nx) * 0.018 + Math.abs(ny) * 0.02;
        targetRot = nx * ny * 2.2;
        kick();
      });

      el.addEventListener('pointerdown', function (e) {
        var r = el.getBoundingClientRect();
        var px = r.width ? ((e.clientX - r.left) / r.width) * 100 : 50;
        var py = r.height ? ((e.clientY - r.top) / r.height) * 100 : 50;
        el.style.setProperty('--mx', px.toFixed(1) + '%');
        el.style.setProperty('--my', py.toFixed(1) + '%');
        velSX += 0.07;
        velSY -= 0.055;
        kick();
      });

      el.addEventListener('pointerup', function () {
        velSX -= 0.04;
        velSY += 0.04;
        kick();
      });

      el.addEventListener('pointerleave', function () {
        targetX = 0;
        targetY = 0;
        targetSX = 1;
        targetSY = 1;
        targetRot = 0;
        velSX -= 0.03;
        velSY += 0.028;
        kick();
      });
    });
  }

  /* 5. Frosted Bubble Download Button State Machine (Preparing -> Downloading -> Ready) */
  document.querySelectorAll('.btn-download').forEach(function (btn) {
    var timers = [];
    function clearAll() {
      timers.forEach(clearTimeout);
      timers = [];
    }

    btn.addEventListener('click', function (e) {
      clearAll();
      btn.classList.remove('is-preparing', 'is-downloading', 'is-done');

      if (!reducedMotion.matches) {
        var rect = btn.getBoundingClientRect();
        var pulse = document.createElement('span');
        pulse.className = 'dl-bubble-pulse';
        pulse.style.left = (e.clientX ? e.clientX - rect.left : rect.width / 2) + 'px';
        pulse.style.top = (e.clientY ? e.clientY - rect.top : rect.height / 2) + 'px';
        btn.appendChild(pulse);
        setTimeout(function () { pulse.remove(); }, 650);
      }

      var labelEl = btn.querySelector('.dl-label');
      var isZh = document.documentElement.lang === 'zh-CN';
      if (labelEl && !btn.dataset.origLabel) {
        btn.dataset.origLabel = labelEl.textContent;
      }

      // Phase 1: Arrow drops into tray
      btn.classList.add('is-preparing');
      if (labelEl) labelEl.textContent = isZh ? '正在准备下载…' : 'Starting download…';

      // Phase 2: Clean spinner while browser hands off installer
      timers.push(setTimeout(function () {
        btn.classList.remove('is-preparing');
        btn.classList.add('is-downloading');
      }, 360));

      // Phase 3: Checkmark draw-in confirmation
      timers.push(setTimeout(function () {
        btn.classList.remove('is-downloading');
        btn.classList.add('is-done');
        if (labelEl) labelEl.textContent = isZh ? '安装程序已开始下载' : 'Installer downloading';
      }, 1450));

      // Return cleanly to idle
      timers.push(setTimeout(function () {
        btn.classList.remove('is-done');
        if (labelEl && btn.dataset.origLabel) {
          labelEl.textContent = btn.dataset.origLabel;
        }
      }, 3400));
    });
  });

  /* 6. Back-to-Top Launch Animation & Smooth Scroll */
  document.querySelectorAll('.back-to-top').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      if (!reducedMotion.matches) {
        btn.classList.remove('is-launching');
        void btn.offsetWidth;
        btn.classList.add('is-launching');
        setTimeout(function () { btn.classList.remove('is-launching'); }, 580);
      }
      window.scrollTo({
        top: 0,
        behavior: reducedMotion.matches ? 'auto' : 'smooth'
      });
    });
  });

  /* 7. 3D Wheel / Coverflow Showcase Carousel (assets/karussel/*.png)
        - Main active screenshot centered at full scale; neighbor screenshots
          arranged around a smooth 3D circular wheel left and right
        - Smooth 3D shrink/grow rotation on Prev/Next, side-card click, dots,
          keyboard arrows, or horizontal touch swipe
        - Live DOM caption dock preserves i18n.js & Stable/Beta channel sync */
  document.querySelectorAll('[data-carousel]').forEach(function (root) {
    var stage = root.querySelector('.carousel-stage');
    var track = root.querySelector('.carousel-track');
    var slides = Array.from(track ? track.querySelectorAll('.carousel-slide') : []);
    var prevBtn = root.querySelector('[data-direction="previous"]');
    var nextBtn = root.querySelector('[data-direction="next"]');
    var markersWrap = root.querySelector('.carousel-markers');
    var statusEl = root.querySelector('[role="status"]');
    var counterEl = root.querySelector('.carousel-counter');

    if (!stage || !track || slides.length === 0) return;

    // Move live <figcaption> elements into stationary frosted-glass dock below 3D wheel
    var captionDock = root.querySelector('.carousel-caption-dock');
    if (!captionDock) {
      captionDock = document.createElement('div');
      captionDock.className = 'carousel-caption-dock';
      stage.insertAdjacentElement('afterend', captionDock);
    }

    var captions = slides.map(function (slide) {
      var cap = slide.querySelector('.carousel-caption');
      if (cap) captionDock.appendChild(cap);
      return cap;
    });

    var markers = [];
    if (markersWrap) {
      markersWrap.innerHTML = '';
      slides.forEach(function (slide, idx) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('aria-label', slide.getAttribute('data-marker-name') || ('Go to slide ' + (idx + 1)));
        btn.addEventListener('click', function () { goToSlide(idx, true); });
        markersWrap.appendChild(btn);
        markers.push(btn);
      });
    }

    var count = slides.length;
    var activeIndex = 0;
    var prevDeltas = new Array(count);

    function signedDelta(idx, center) {
      var d = (idx - center) % count;
      if (d < 0) d += count;
      if (d > Math.floor(count / 2)) d -= count;
      return d;
    }

    function deltaToPos(d) {
      if (d === 0) return '0';
      if (d === -1 || d === 1 || d === -2 || d === 2 || d === -3 || d === 3) return String(d);
      return 'back';
    }

    function renderWheel(targetIdx, announce) {
      var norm = ((targetIdx % count) + count) % count;
      activeIndex = norm;

      slides.forEach(function (slide, i) {
        var nextD = signedDelta(i, activeIndex);
        var prevD = prevDeltas[i];
        var wrapsAcrossRear = typeof prevD === 'number' && Math.abs(nextD - prevD) > 2;

        if (wrapsAcrossRear) {
          slide.classList.add('is-no-transition');
        }

        slide.setAttribute('data-pos', deltaToPos(nextD));
        slide.setAttribute('aria-hidden', nextD === 0 ? 'false' : 'true');

        // Eager-load visible flanking screenshots in the 3D wheel immediately
        if (Math.abs(nextD) <= 2) {
          var img = slide.querySelector('img');
          if (img && img.getAttribute('loading') === 'lazy') {
            img.setAttribute('loading', 'eager');
          }
        }

        if (wrapsAcrossRear) {
          void slide.offsetWidth;
          requestAnimationFrame(function () {
            slide.classList.remove('is-no-transition');
          });
        }

        prevDeltas[i] = nextD;
      });

      captions.forEach(function (cap, i) {
        if (!cap) return;
        var isActive = i === activeIndex;
        cap.classList.toggle('is-active', isActive);
        cap.setAttribute('aria-hidden', isActive ? 'false' : 'true');
      });

      markers.forEach(function (m, i) {
        if (i === activeIndex) m.setAttribute('aria-current', 'true');
        else m.removeAttribute('aria-current');
      });

      if (counterEl) {
        counterEl.textContent = String(activeIndex + 1).padStart(2, '0') + ' / ' + String(count).padStart(2, '0');
      }

      if (announce && statusEl) {
        var name = slides[activeIndex].getAttribute('data-slide-title') || ('Slide ' + (activeIndex + 1));
        statusEl.textContent = name + ' (' + (activeIndex + 1) + ' of ' + count + ')';
      }
    }

    function goToSlide(idx, announce) {
      var norm = ((idx % count) + count) % count;
      if (norm === activeIndex && typeof prevDeltas[0] === 'number') return;
      renderWheel(norm, announce);
    }

    function step(dir) {
      renderWheel(activeIndex + dir, true);
    }

    if (prevBtn) prevBtn.addEventListener('click', function () { step(-1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { step(1); });

    // Touch / pointer horizontal swipe gesture on 3D stage
    var dragStartX = 0;
    var dragStartY = 0;
    var dragging = false;
    var suppressClick = false;

    track.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) return;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragging = true;
      suppressClick = false;
    }, { passive: true });

    track.addEventListener('pointerup', function (e) {
      if (!dragging) return;
      dragging = false;
      var dx = e.clientX - dragStartX;
      var dy = e.clientY - dragStartY;
      if (Math.abs(dx) >= 16) suppressClick = true;
      if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        step(dx < 0 ? 1 : -1);
      }
      if (suppressClick) {
        setTimeout(function () { suppressClick = false; }, 120);
      }
    }, { passive: true });

    track.addEventListener('pointercancel', function () {
      dragging = false;
    }, { passive: true });

    // Clicking flanking 3D cards rotates them to center; clicking active center card opens zoom lightbox
    slides.forEach(function (slide, idx) {
      slide.addEventListener('click', function () {
        if (suppressClick) return;
        if (idx !== activeIndex) {
          goToSlide(idx, true);
        } else if (typeof openLightbox === 'function') {
          var gallery = slides.map(function (s) {
            var img = s.querySelector('img');
            return {
              src: img ? img.getAttribute('src') : '',
              alt: img ? (img.getAttribute('alt') || '') : '',
              title: s.getAttribute('data-slide-title') || (img ? img.getAttribute('alt') : '') || ''
            };
          });
          openLightbox(gallery, idx);
        }
      });
    });

    // Keyboard navigation when carousel stage has focus
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        step(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        step(1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        goToSlide(0, true);
      } else if (e.key === 'End') {
        e.preventDefault();
        goToSlide(count - 1, true);
      }
    });

    renderWheel(0, false);
  });

  /* 7b. Native <dialog> Fullscreen Image Zoom Lightbox (Carousel, Tool Docs, Guides & Rulebook) */
  var lbDialog = null;
  var lbImg = null;
  var lbCap = null;
  var lbCounter = null;
  var lbPrev = null;
  var lbNext = null;
  var lbItems = [];
  var lbIndex = 0;

  function ensureLightbox() {
    if (lbDialog) return;
    lbDialog = document.createElement('dialog');
    lbDialog.className = 'img-lightbox';
    lbDialog.setAttribute('aria-label', 'Image preview');

    var frame = document.createElement('div');
    frame.className = 'img-lightbox-frame';

    var stage = document.createElement('div');
    stage.className = 'img-lightbox-stage';
    lbImg = document.createElement('img');
    lbImg.className = 'img-lightbox-img';
    lbImg.alt = '';
    stage.appendChild(lbImg);

    var bar = document.createElement('div');
    bar.className = 'img-lightbox-bar';

    lbCap = document.createElement('span');
    lbCap.className = 'img-lightbox-caption';

    var actions = document.createElement('div');
    actions.className = 'img-lightbox-actions';

    lbCounter = document.createElement('span');
    lbCounter.className = 'img-lightbox-counter';

    lbPrev = document.createElement('button');
    lbPrev.type = 'button';
    lbPrev.className = 'img-lightbox-btn';
    lbPrev.setAttribute('aria-label', 'Previous image');
    lbPrev.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>';

    lbNext = document.createElement('button');
    lbNext.type = 'button';
    lbNext.className = 'img-lightbox-btn';
    lbNext.setAttribute('aria-label', 'Next image');
    lbNext.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>';

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'img-lightbox-btn';
    closeBtn.setAttribute('aria-label', 'Close image preview');
    closeBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';

    actions.appendChild(lbCounter);
    actions.appendChild(lbPrev);
    actions.appendChild(lbNext);
    actions.appendChild(closeBtn);
    bar.appendChild(lbCap);
    bar.appendChild(actions);
    frame.appendChild(stage);
    frame.appendChild(bar);
    lbDialog.appendChild(frame);
    document.body.appendChild(lbDialog);

    function stepLb(dir) {
      if (lbItems.length < 2) return;
      lbIndex = ((lbIndex + dir) % lbItems.length + lbItems.length) % lbItems.length;
      renderLightbox();
    }

    lbPrev.addEventListener('click', function () { stepLb(-1); });
    lbNext.addEventListener('click', function () { stepLb(1); });
    closeBtn.addEventListener('click', function () {
      if (typeof lbDialog.close === 'function') lbDialog.close();
      else lbDialog.removeAttribute('open');
    });

    lbDialog.addEventListener('click', function (e) {
      if (e.target === lbDialog) {
        if (typeof lbDialog.close === 'function') lbDialog.close();
        else lbDialog.removeAttribute('open');
      }
    });

    lbDialog.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepLb(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); stepLb(1); }
    });
  }

  function renderLightbox() {
    var item = lbItems[lbIndex];
    if (!item || !lbImg) return;
    lbImg.src = item.src;
    lbImg.alt = item.alt || item.title || '';
    if (lbCap) lbCap.textContent = item.title || item.alt || '';
    var multi = lbItems.length > 1;
    if (lbPrev) lbPrev.hidden = !multi;
    if (lbNext) lbNext.hidden = !multi;
    if (lbCounter) {
      lbCounter.hidden = !multi;
      if (multi) {
        lbCounter.textContent = String(lbIndex + 1).padStart(2, '0') + ' / ' + String(lbItems.length).padStart(2, '0');
      }
    }
  }

  function openLightbox(items, startIdx) {
    if (!items || items.length === 0) return;
    ensureLightbox();
    lbItems = items;
    lbIndex = Math.max(0, Math.min(startIdx || 0, items.length - 1));
    renderLightbox();
    if (typeof lbDialog.showModal === 'function') {
      if (!lbDialog.open) lbDialog.showModal();
    } else {
      lbDialog.setAttribute('open', '');
    }
  }

  // Bind click-to-zoom on all standalone doc screenshots (.doc-media img)
  document.querySelectorAll('.doc-media img').forEach(function (img) {
    img.setAttribute('tabindex', '0');
    img.setAttribute('role', 'button');
    img.setAttribute('title', 'Click image to enlarge');
    function openSingle() {
      var fig = img.closest('figure');
      var capEl = fig && fig.querySelector('figcaption');
      openLightbox([{
        src: img.getAttribute('src') || '',
        alt: img.getAttribute('alt') || '',
        title: (capEl && capEl.textContent.trim()) || img.getAttribute('alt') || ''
      }], 0);
    }
    img.addEventListener('click', openSingle);
    img.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openSingle(); }
    });
  });

  // Bind gallery click-to-zoom on multi-slide rulebook pages (.rulebook-slide img)
  var rulebookImgs = Array.from(document.querySelectorAll('.rulebook-slide img'));
  if (rulebookImgs.length > 0) {
    var rbGallery = rulebookImgs.map(function (img) {
      var fig = img.closest('figure');
      var t = fig && fig.querySelector('.rulebook-slide-title');
      return {
        src: img.getAttribute('src') || '',
        alt: img.getAttribute('alt') || '',
        title: (t && t.textContent.trim()) || img.getAttribute('alt') || ''
      };
    });
    rulebookImgs.forEach(function (img, idx) {
      img.setAttribute('tabindex', '0');
      img.setAttribute('role', 'button');
      img.setAttribute('title', 'Click image to enlarge');
      img.addEventListener('click', function () { openLightbox(rbGallery, idx); });
      img.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLightbox(rbGallery, idx); }
      });
    });
  }

  /* 8. Subtle, Ultra-Fluid Staggered Scroll Reveals (Native CSS view() primary, IO fallback) */
  var supportsViewTimeline = window.CSS && CSS.supports && CSS.supports('(animation-timeline: view()) and (animation-range: entry)');
  var revealNodes = Array.from(document.querySelectorAll('[data-reveal]'));
  if (!supportsViewTimeline && revealNodes.length > 0 && 'IntersectionObserver' in window && !reducedMotion.matches) {
    document.documentElement.classList.add('reveal-ready');
    var revObs = new IntersectionObserver(function (entries) {
      var batch = 0;
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var el = entry.target;
          el.style.setProperty('--reveal-delay', Math.min(batch * 45, 225) + 'ms');
          el.classList.add('is-revealed');
          revObs.unobserve(el);
          batch++;
        }
      });
    }, { rootMargin: '0px 0px -4% 0px', threshold: 0.02 });

    revealNodes.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.92) {
        el.classList.add('is-revealed');
      } else {
        revObs.observe(el);
      }
    });
  }

  /* 9. Sticky TOC Scrollspy ARIA Sync */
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

  /* 10. Global Stable / Beta Release Channel Switch (Persisted + EN/ZH Synced + Animated) */
  var channelSwitches = Array.from(document.querySelectorAll('.channel-switch'));
  var channelBoundNodes = Array.from(document.querySelectorAll('[data-ch-stable-ver], [data-ch-stable-en], [data-ch-slide], .doc-channel-panel[data-channel], .changelog-item[data-ch-tag], [data-has-beta="true"]'));

  if (channelSwitches.length > 0 || channelBoundNodes.length > 0) {
    var CHANNEL_KEY = 'sanya-release-channel';

    function getStoredChannel() {
      try {
        var v = localStorage.getItem(CHANNEL_KEY);
        if (v === 'stable' || v === 'beta') return v;
      } catch (e) {}
      return 'beta';
    }

    function getCurrentLang() {
      return document.documentElement.lang && document.documentElement.lang.toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
    }

    function pulseMorph(el) {
      if (!el || reducedMotion.matches) return;
      el.classList.remove('is-ch-morph');
      void el.offsetWidth;
      el.classList.add('is-ch-morph');
      el.addEventListener('animationend', function () {
        el.classList.remove('is-ch-morph');
      }, { once: true });
    }

    function applyChannel(channel, animate) {
      var isBeta = channel === 'beta';
      var lang = getCurrentLang();
      document.documentElement.setAttribute('data-release-channel', channel);

      channelSwitches.forEach(function (sw) {
        sw.classList.remove('is-gliding-beta', 'is-gliding-stable');
        sw.classList.toggle('is-beta', isBeta);
        if (animate && !reducedMotion.matches) {
          void sw.offsetWidth;
          var glideCls = isBeta ? 'is-gliding-beta' : 'is-gliding-stable';
          sw.classList.add(glideCls);
          var thumb = sw.querySelector('.channel-thumb');
          if (thumb) {
            thumb.addEventListener('animationend', function () {
              sw.classList.remove('is-gliding-beta', 'is-gliding-stable');
            }, { once: true });
          } else {
            setTimeout(function () { sw.classList.remove('is-gliding-beta', 'is-gliding-stable'); }, 480);
          }
        }
        sw.querySelectorAll('.channel-btn').forEach(function (btn) {
          var active = btn.getAttribute('data-channel') === channel;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
      });

      // Version badges (tool cards, carousel captions, doc hero badges)
      document.querySelectorAll('[data-ch-stable-ver][data-ch-beta-ver]').forEach(function (el) {
        var nextVer = isBeta ? el.getAttribute('data-ch-beta-ver') : el.getAttribute('data-ch-stable-ver');
        if (el.textContent !== nextVer) {
          el.textContent = nextVer;
          if (animate) pulseMorph(el);
        }
        if (el.classList.contains('tool-ver')) {
          el.classList.toggle('tool-ver--beta', isBeta);
        }
        if (el.classList.contains('badge')) {
          el.classList.toggle('badge-accent', isBeta);
        }
      });

      // Localized channel descriptions, summaries, hints, and specs
      document.querySelectorAll('[data-ch-stable-en][data-ch-beta-en]').forEach(function (el) {
        var attr = isBeta
          ? (lang === 'zh' ? 'data-ch-beta-zh' : 'data-ch-beta-en')
          : (lang === 'zh' ? 'data-ch-stable-zh' : 'data-ch-stable-en');
        var fallbackAttr = isBeta ? 'data-ch-beta-en' : 'data-ch-stable-en';
        var nextText = el.getAttribute(attr) || el.getAttribute(fallbackAttr) || '';
        if (nextText && el.textContent !== nextText) {
          el.textContent = nextText;
          if (animate) pulseMorph(el);
        }
      });

      // Carousel slide metadata
      document.querySelectorAll('[data-ch-slide]').forEach(function (slide) {
        var titleAttr = isBeta ? 'data-ch-beta-title' : 'data-ch-stable-title';
        var nextTitle = slide.getAttribute(titleAttr);
        if (nextTitle) {
          slide.setAttribute('data-slide-title', nextTitle);
          var img = slide.querySelector('img');
          if (img) img.setAttribute('alt', nextTitle + ' screenshot');
        }
      });

      // Highlight cards with active Beta builds + staggered liquid refraction wave on switch
      var betaCards = Array.from(document.querySelectorAll('[data-has-beta="true"]'));
      betaCards.forEach(function (card, idx) {
        card.classList.toggle('is-beta-active', isBeta);
        if (animate && !reducedMotion.matches) {
          setTimeout(function () {
            card.classList.remove('is-channel-pulse');
            void card.offsetWidth;
            card.classList.add('is-channel-pulse');
            card.addEventListener('animationend', function () {
              card.classList.remove('is-channel-pulse');
            }, { once: true });

            var wave = document.createElement('span');
            wave.className = 'water-channel-wave';
            wave.setAttribute('aria-hidden', 'true');
            card.appendChild(wave);
            wave.addEventListener('animationend', function () { wave.remove(); }, { once: true });
          }, idx * 65);
        }
      });

      // Multi-channel detail panels on tool pages
      document.querySelectorAll('.doc-channel-panel[data-channel]').forEach(function (panel) {
        var show = panel.getAttribute('data-channel') === channel;
        panel.hidden = !show;
        if (show && animate) pulseMorph(panel);
      });

      // Changelog row channel indicator
      document.querySelectorAll('.changelog-item[data-ch-tag]').forEach(function (item) {
        item.classList.toggle('is-channel-match', item.getAttribute('data-ch-tag') === channel);
      });

      // Accessible live status announcement
      document.querySelectorAll('[data-channel-status]').forEach(function (statusNode) {
        if (lang === 'zh') {
          statusNode.textContent = isBeta ? '当前显示 Beta 通道（BeatUp、Shooting Star、AuPiano）' : '当前显示 Stable 稳定通道';
        } else {
          statusNode.textContent = isBeta ? 'Showing Beta channel where available (BeatUp, Shooting Star, AuPiano)' : 'Showing Stable releases only';
        }
      });
    }

    var currentChannel = getStoredChannel();
    applyChannel(currentChannel, false);

    channelSwitches.forEach(function (sw) {
      sw.querySelectorAll('.channel-btn').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          var next = btn.getAttribute('data-channel') === 'stable' ? 'stable' : 'beta';
          if (next === currentChannel) return;
          currentChannel = next;
          try { localStorage.setItem(CHANNEL_KEY, next); } catch (err) {}
          applyChannel(next, true);
        });
      });
    });

    window.addEventListener('langchange', function () {
      applyChannel(currentChannel, false);
    });

    window.addEventListener('storage', function (e) {
      if (e.key === CHANNEL_KEY) {
        currentChannel = getStoredChannel();
        applyChannel(currentChannel, true);
      }
    });
  }

  /* 11. Apple Liquid Glass Water-Bubble Spring Membrane Physics (Hover-Capable Desktop Only)
         - Spring-damped 3D water indentation toward cursor tip (needle-on-water feel)
         - Fluid lagging caustic dimple + meniscus halo (.water-meniscus)
         - Concentric water-surface wake ripples on entry, swift glide & press (.water-ripple)
         - Auto-sleeps rAF loop when settled (0% idle CPU) */
  if (window.matchMedia('(hover: hover)').matches && !reducedMotion.matches) {
    document.querySelectorAll('.tool-card, .workflow-step').forEach(function (card) {
      var meniscus = document.createElement('span');
      meniscus.className = 'water-meniscus';
      meniscus.setAttribute('aria-hidden', 'true');
      card.insertBefore(meniscus, card.firstChild);

      var isToolCard = card.classList.contains('tool-card');
      var maxTilt = isToolCard ? 4.0 : 3.0;
      var stiffness = 0.14;
      var damping = 0.72;

      var s = {
        rx: 0, ry: 0, vrx: 0, vry: 0, trx: 0, try_: 0,
        sx: 1, sy: 1, vsx: 0, vsy: 0, tsx: 1, tsy: 1,
        lx: 50, ly: 50, tlx: 50, tly: 50,
        hovering: false,
        raf: 0,
        lastX: 0, lastY: 0, lastRippleTs: 0
      };

      function spawnRipple(x, y) {
        if (card.querySelectorAll('.water-ripple').length >= 3) return;
        var r = document.createElement('span');
        r.className = 'water-ripple';
        r.setAttribute('aria-hidden', 'true');
        r.style.left = Math.round(x) + 'px';
        r.style.top = Math.round(y) + 'px';
        card.insertBefore(r, meniscus.nextSibling);
        r.addEventListener('animationend', function () { r.remove(); }, { once: true });
      }

      function tick() {
        s.raf = 0;
        // Damped harmonic spring for tilt + elastic surface-tension stretch
        s.vrx = (s.vrx + (s.trx - s.rx) * stiffness) * damping;
        s.vry = (s.vry + (s.try_ - s.ry) * stiffness) * damping;
        s.rx += s.vrx;
        s.ry += s.vry;

        s.vsx = (s.vsx + (s.tsx - s.sx) * stiffness) * damping;
        s.vsy = (s.vsy + (s.tsy - s.sy) * stiffness) * damping;
        s.sx += s.vsx;
        s.sy += s.vsy;

        // Fluid lag on refractive water dimple position
        s.lx += (s.tlx - s.lx) * 0.22;
        s.ly += (s.tly - s.ly) * 0.22;

        // Return elastic squash gently back toward 1 while hovering
        if (s.hovering) {
          s.tsx += (1.008 - s.tsx) * 0.14;
          s.tsy += (1.008 - s.tsy) * 0.14;
        }

        card.style.setProperty('--wx', s.lx.toFixed(1) + '%');
        card.style.setProperty('--wy', s.ly.toFixed(1) + '%');
        card.style.setProperty('--px', (s.ry * 0.65).toFixed(2) + 'px');
        card.style.setProperty('--py', (-s.rx * 0.65).toFixed(2) + 'px');

        var settled =
          !s.hovering &&
          Math.abs(s.rx) < 0.02 && Math.abs(s.ry) < 0.02 &&
          Math.abs(s.vrx) < 0.02 && Math.abs(s.vry) < 0.02 &&
          Math.abs(s.sx - 1) < 0.0008 && Math.abs(s.sy - 1) < 0.0008;

        if (settled) {
          card.style.transform = '';
          return;
        }

        if (!card.classList.contains('is-channel-pulse')) {
          card.style.transform =
            'perspective(900px) rotateX(' + s.rx.toFixed(2) + 'deg) rotateY(' + s.ry.toFixed(2) + 'deg) ' +
            'scale3d(' + s.sx.toFixed(4) + ',' + s.sy.toFixed(4) + ',1)';
        }
        s.raf = requestAnimationFrame(tick);
      }

      function wake() {
        if (!s.raf) s.raf = requestAnimationFrame(tick);
      }

      card.addEventListener('pointerenter', function (e) {
        var rect = card.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        s.hovering = true;
        s.lastX = x;
        s.lastY = y;
        s.lx = s.tlx = (x / Math.max(1, rect.width)) * 100;
        s.ly = s.tly = (y / Math.max(1, rect.height)) * 100;
        // Brief surface-tension cushion impulse on contact (no hover circle spam!)
        s.tsx = 1.012;
        s.tsy = 0.994;
        card.style.setProperty('--w-op', '1');
        wake();
      });

      card.addEventListener('pointermove', function (e) {
        var rect = card.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        var nx = (x / Math.max(1, rect.width)) * 2 - 1;
        var ny = (y / Math.max(1, rect.height)) * 2 - 1;

        var dx = x - s.lastX;
        var dy = y - s.lastY;
        var speed = Math.hypot(dx, dy);
        s.lastX = x;
        s.lastY = y;

        // Smooth elastic membrane tilt toward pointer tip
        s.trx = -ny * maxTilt;
        s.try_ = nx * maxTilt;
        s.tlx = (x / Math.max(1, rect.width)) * 100;
        s.tly = (y / Math.max(1, rect.height)) * 100;

        // Velocity-driven elastic surface-tension stretch along pointer travel axis
        if (speed > 2) {
          var stretch = Math.min(0.014, speed * 0.00045);
          if (Math.abs(dx) >= Math.abs(dy)) {
            s.tsx = 1.006 + stretch;
            s.tsy = 1.006 - stretch * 0.65;
          } else {
            s.tsx = 1.006 - stretch * 0.65;
            s.tsy = 1.006 + stretch;
          }
        }
        wake();
      }, { passive: true });

      card.addEventListener('pointerdown', function (e) {
        var rect = card.getBoundingClientRect();
        s.tsx = 0.982;
        s.tsy = 0.982;
        spawnRipple(e.clientX - rect.left, e.clientY - rect.top);
        wake();
      });

      card.addEventListener('pointerleave', function () {
        s.hovering = false;
        s.trx = 0;
        s.try_ = 0;
        s.tsx = 1;
        s.tsy = 1;
        card.style.setProperty('--w-op', '0');
        wake();
      });
    });
  }
})();
