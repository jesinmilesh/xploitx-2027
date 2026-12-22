/* ==========================================================================
   XPLOITX 2.0 — INTERNATIONAL WW3 BATTLEFIELD & CYBER WARFARE FX ENGINE (v5.0)
   - Global Theater Battlefield Backdrops + Volumetric Smoke + Scroll Parallax
   - Subtle Ambient Battlefield Canvas (Horizon Glows, Tracers & Embers)
   - Top Scroll Progress Indicator + Desktop Crosshair Reticle
   - Scroll-Triggered Reveals + Native CSS View Transitions Support
   - Continuous Battleground MP3 Ambiance + Crisp Gunshot MP3 on Click
   Zero click blocking; full prefers-reduced-motion & mobile safety.
   ========================================================================== */
(function () {
  var path = (window.location.pathname || '/').toLowerCase();
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isDesktop = window.matchMedia && window.matchMedia('(hover: hover) and (min-width: 1024px)').matches;
  var allowCanvas = !reducedMotion && window.innerWidth >= 768;

  // 1. Resolve Theater Theme & Lightweight WebP Photography Backdrop per Route
  function resolveTheater() {
    if (path === '/' || path.endsWith('/index.html') || path.endsWith('index.html')) {
      return { key: 'home', img: '/assets/brand/warzone_hero_bg.webp' };
    }
    if (path.indexOf('challenges') !== -1) {
      return { key: 'outpost', img: '/assets/brand/wz_bg_outpost_heli.webp' };
    }
    if (path.indexOf('register') !== -1) {
      return { key: 'register', img: '/assets/brand/wz_bg_ww3_convoy.webp' };
    }
    if (path.indexOf('prizes') !== -1 || path.indexOf('sponsor') !== -1 || path.indexOf('leaderboard') !== -1) {
      return { key: 'armory', img: '/assets/brand/wz_bg_victory_honors.webp' };
    }
    if (path.indexOf('gallery') !== -1) {
      return { key: 'recon', img: '/assets/brand/wz_bg_sniper_recon.webp' };
    }
    return { key: 'bunker', img: '/assets/brand/wz_bg_command_bunker.webp' };
  }

  var theater = resolveTheater();
  document.body.setAttribute('data-wz-theater', theater.key);

  // Inject Global Theater Backdrop & Volumetric Smoke without stealing LCP fetch bandwidth
  var backdrop = document.createElement('div');
  backdrop.id = 'wz-theater-backdrop';
  backdrop.className = 'no-print';
  backdrop.setAttribute('aria-hidden', 'true');
  backdrop.innerHTML =
    '<img id="wz-theater-img" src="' + theater.img + '" alt="" decoding="async" fetchpriority="low" />' +
    '<div id="wz-theater-scrim"></div>' +
    '<div id="wz-smoke-layer-a"></div>' +
    '<div id="wz-smoke-layer-b"></div>';
  document.body.prepend(backdrop);

  var scanlines = document.createElement('div');
  scanlines.id = 'wz-scanlines';
  scanlines.className = 'no-print';
  scanlines.setAttribute('aria-hidden', 'true');
  document.body.appendChild(scanlines);

  // Enhance all Radar Scopes with Target Blips + Telemetry Equalizer Bars
  document.querySelectorAll('.wz-radar-scope').forEach(function (scope) {
    if (!scope.querySelector('.wz-radar-blip')) {
      var b1 = document.createElement('span');
      b1.className = 'wz-radar-blip';
      var b2 = document.createElement('span');
      b2.className = 'wz-radar-blip is-hostile';
      scope.appendChild(b1);
      scope.appendChild(b2);
    }
  });
  var sqHeader = document.querySelector('#home .wz-squad-hud > div:first-child');
  if (sqHeader && !sqHeader.querySelector('.wz-eq-bars')) {
    var eq = document.createElement('span');
    eq.className = 'wz-eq-bars';
    eq.setAttribute('aria-hidden', 'true');
    eq.innerHTML = '<span></span><span></span><span></span><span></span>';
    sqHeader.appendChild(eq);
  }

  // 2. Scroll Progress Indicator + Gentle GPU Backdrop Parallax
  var bar = document.createElement('div');
  bar.id = 'wz-scroll-progress';
  bar.className = 'no-print';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);

  var bgImgEl = document.getElementById('wz-theater-img');
  var floatingRegBtn = document.getElementById('floating-reg-btn');
  var heroHomeEl = document.getElementById('home');
  var cachedMaxScroll = 0;
  var lastScrollPct = -1;
  var lastParallaxShift = -1;
  var scrollTick = false;

  function refreshScrollMetrics() {
    var doc = document.documentElement;
    cachedMaxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
  }
  refreshScrollMetrics();
  window.addEventListener('resize', refreshScrollMetrics, { passive: true });
  window.addEventListener('load', refreshScrollMetrics, { once: true });
  if ('ResizeObserver' in window && document.documentElement) {
    try {
      new ResizeObserver(refreshScrollMetrics).observe(document.documentElement);
    } catch (_) {}
  }

  if (floatingRegBtn && heroHomeEl) {
    if ('IntersectionObserver' in window) {
      var heroDockIo = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          floatingRegBtn.classList.toggle('wz-hero-dock-hidden', entries[i].isIntersecting);
        }
      }, { rootMargin: '-180px 0px 0px 0px', threshold: 0 });
      heroDockIo.observe(heroHomeEl);
    } else {
      floatingRegBtn.classList.toggle('wz-hero-dock-hidden', heroHomeEl.getBoundingClientRect().bottom > 180);
    }
  }

  function updateScrollBar() {
    var y = window.scrollY || 0;
    var pct = cachedMaxScroll > 0 ? Math.min(100, Math.max(0, (y / cachedMaxScroll) * 100)) : 0;
    var pctRounded = Math.round(pct * 200) / 200;
    if (pctRounded !== lastScrollPct) {
      lastScrollPct = pctRounded;
      bar.style.transform = 'scaleX(' + (pct / 100).toFixed(4) + ')';
    }
    if (bgImgEl && !reducedMotion && isDesktop) {
      var shift = Math.min(36, Math.round(y * 0.035 * 10) / 10);
      if (shift !== lastParallaxShift) {
        lastParallaxShift = shift;
        bgImgEl.style.transform = 'scale(1.06) translate3d(0,' + (-shift).toFixed(1) + 'px,0)';
      }
    }
    scrollTick = false;
  }
  window.addEventListener('scroll', function () {
    if (!scrollTick) {
      window.requestAnimationFrame(updateScrollBar);
      scrollTick = true;
    }
  }, { passive: true });
  updateScrollBar();

  // 3. Desktop Pointer Spotlight, Tactical Aiming Gun Cursor & Click Muzzle Smoke
  var hasFinePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var reticle = null;
  var recoilTimer = 0;

  if (hasFinePointer && !reducedMotion) {
    reticle = document.createElement('div');
    reticle.id = 'wz-cursor-reticle';
    reticle.className = 'no-print';
    reticle.setAttribute('aria-hidden', 'true');
    reticle.innerHTML =
      '<svg class="wz-aim-scope" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<circle class="wz-scope-ring" cx="18" cy="18" r="13.5" stroke="rgba(230, 189, 106, 0.85)" stroke-width="1.2" stroke-dasharray="5 3"/>' +
        '<path class="wz-scope-ring" d="M18 1v4.5M18 30.5V35M1 18h4.5M30.5 18H35" stroke="rgba(248, 250, 252, 0.9)" stroke-width="1.3" stroke-linecap="round"/>' +
      '</svg>';
    document.body.appendChild(reticle);

    var rafId = 0;
    var targetX = -100;
    var targetY = -100;
    var reticleVisible = false;
    var aimActiveAdded = false;
    var lastPointerTarget = null;
    var lastHoverState = false;

    function applyReticlePosition() {
      rafId = 0;
      reticle.style.transform = 'translate3d(' + (targetX - 18).toFixed(1) + 'px,' + (targetY - 18).toFixed(1) + 'px,0)';
      if (!reticleVisible) {
        reticleVisible = true;
        reticle.style.opacity = '1';
      }
      if (lastPointerTarget && typeof lastPointerTarget.closest === 'function') {
        var hoveringInteractive = !!lastPointerTarget.closest('a, button, .tilt-card, .swiss-track-card, input, select, summary');
        if (hoveringInteractive !== lastHoverState) {
          lastHoverState = hoveringInteractive;
          reticle.classList.toggle('is-active', hoveringInteractive);
        }
      }
    }

    function scheduleReticleFrame() {
      if (!rafId) {
        rafId = window.requestAnimationFrame(applyReticlePosition);
      }
    }

    function onPointerInput(e) {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      if (!aimActiveAdded) {
        aimActiveAdded = true;
        document.body.classList.add('wz-aim-active');
      }
      targetX = e.clientX;
      targetY = e.clientY;
      lastPointerTarget = e.target;
      scheduleReticleFrame();
    }

    window.addEventListener('pointermove', onPointerInput, { passive: true });
    if ('onpointerrawupdate' in window) {
      window.addEventListener('pointerrawupdate', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
        targetX = e.clientX;
        targetY = e.clientY;
        scheduleReticleFrame();
      }, { passive: true });
    }

    document.addEventListener('mouseleave', function () {
      reticleVisible = false;
      reticle.style.opacity = '0';
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    });
    window.addEventListener('touchstart', function () {
      reticleVisible = false;
      aimActiveAdded = false;
      document.body.classList.remove('wz-aim-active');
      reticle.style.opacity = '0';
    }, { passive: true });
  }

  function makeRadialSprite(size, stops) {
    var sc = document.createElement('canvas');
    sc.width = size;
    sc.height = size;
    var sctx = sc.getContext('2d');
    if (sctx) {
      var half = size * 0.5;
      var rg = sctx.createRadialGradient(half, half, 0, half, half, half);
      for (var i = 0; i < stops.length; i++) {
        rg.addColorStop(stops[i][0], stops[i][1]);
      }
      sctx.fillStyle = rg;
      sctx.fillRect(0, 0, size, size);
    }
    return sc;
  }

  // Dedicated Overlay Click Muzzle-Smoke & Gunpowder Flash Engine (Above all content)
  var clickSmokeController = null;
  if (!reducedMotion) {
    (function initClickSmokeCanvas() {
      var fxCanvas = document.createElement('canvas');
      fxCanvas.id = 'wz-click-fx-canvas';
      fxCanvas.className = 'no-print';
      fxCanvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(fxCanvas);
      var fctx = fxCanvas.getContext('2d');
      if (!fctx) return;

      var resizeFx = function () {
        fxCanvas.width = window.innerWidth;
        fxCanvas.height = window.innerHeight;
      };
      resizeFx();
      window.addEventListener('resize', resizeFx, { passive: true });

      var flashSprite = makeRadialSprite(64, [
        [0, 'rgba(255, 244, 214, 1)'],
        [0.45, 'rgba(230, 148, 56, 0.6)'],
        [1, 'rgba(230, 148, 56, 0)']
      ]);
      var smokeSprites = [
        makeRadialSprite(128, [[0, 'rgba(220, 224, 230, 1)'], [0.32, 'rgba(220, 224, 230, 0.62)'], [0.68, 'rgba(220, 224, 230, 0.2)'], [1, 'rgba(220, 224, 230, 0)']]),
        makeRadialSprite(128, [[0, 'rgba(176, 186, 198, 1)'], [0.32, 'rgba(176, 186, 198, 0.62)'], [0.68, 'rgba(176, 186, 198, 0.2)'], [1, 'rgba(176, 186, 198, 0)']]),
        makeRadialSprite(128, [[0, 'rgba(132, 144, 158, 1)'], [0.32, 'rgba(132, 144, 158, 0.62)'], [0.68, 'rgba(132, 144, 158, 0.2)'], [1, 'rgba(132, 144, 158, 0)']])
      ];

      var smokePuffs = [];
      var muzzleFlashes = [];
      var corditeSparks = [];
      var clickRings = [];
      var fxRunning = false;

      function stepFx() {
        fctx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);

        // Supersonic pressure ring
        for (var r = clickRings.length - 1; r >= 0; r--) {
          var cr = clickRings[r];
          cr.r += (cr.maxR - cr.r) * 0.24 + 1.4;
          cr.alpha *= 0.84;
          if (cr.alpha < 0.015) {
            clickRings.splice(r, 1);
            continue;
          }
          fctx.strokeStyle = 'rgba(238, 213, 139, ' + cr.alpha.toFixed(3) + ')';
          fctx.lineWidth = 1.25;
          fctx.beginPath();
          fctx.arc(cr.x, cr.y, cr.r, 0, Math.PI * 2);
          fctx.stroke();
        }

        // Brief incandescent muzzle flash flare (sprite blit, zero per-frame gradient)
        for (var m = muzzleFlashes.length - 1; m >= 0; m--) {
          var mf = muzzleFlashes[m];
          fctx.globalAlpha = mf.alpha;
          fctx.drawImage(flashSprite, mf.x - mf.r, mf.y - mf.r, mf.r * 2, mf.r * 2);
          mf.r += 2.6;
          mf.alpha *= 0.72;
          if (mf.alpha < 0.02) muzzleFlashes.splice(m, 1);
        }

        // Realistic curling rising steam / chamber vapor plumes (pre-rendered sprites)
        for (var s = smokePuffs.length - 1; s >= 0; s--) {
          var sm = smokePuffs[s];
          sm.age += 1;
          var t = sm.age / sm.maxAge;
          if (t >= 1) {
            smokePuffs.splice(s, 1);
            continue;
          }
          var fadeIn = Math.min(1, sm.age / 7);
          var fadeOut = Math.pow(1 - t, 1.85);
          var a = sm.peakAlpha * fadeIn * fadeOut;
          if (a <= 0.004) continue;

          sm.vx *= 0.97;
          sm.vy = sm.vy * 0.985 - 0.024;
          sm.x += sm.vx + Math.sin(sm.age * sm.freq + sm.phase) * sm.curl;
          sm.y += sm.vy;
          sm.rot += sm.vRot;
          sm.r = sm.startR + (sm.maxR - sm.startR) * Math.pow(t, 0.58);

          fctx.save();
          fctx.globalAlpha = a;
          fctx.translate(sm.x, sm.y);
          fctx.rotate(sm.rot);
          fctx.scale(sm.stretchX, sm.stretchY);
          fctx.drawImage(sm.sprite, -sm.r, -sm.r, sm.r * 2, sm.r * 2);
          fctx.restore();
        }
        fctx.globalAlpha = 1;

        // Fast cordite embers / sparks
        for (var k = corditeSparks.length - 1; k >= 0; k--) {
          var sp = corditeSparks[k];
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.vx *= 0.94;
          sp.vy = sp.vy * 0.94 + 0.06;
          sp.life -= 0.05;
          if (sp.life <= 0) {
            corditeSparks.splice(k, 1);
            continue;
          }
          fctx.fillStyle = 'rgba(255, 212, 128, ' + sp.life.toFixed(3) + ')';
          fctx.beginPath();
          fctx.arc(sp.x, sp.y, 1.4, 0, Math.PI * 2);
          fctx.fill();
        }

        if (smokePuffs.length || muzzleFlashes.length || corditeSparks.length || clickRings.length) {
          window.requestAnimationFrame(stepFx);
        } else {
          fxRunning = false;
        }
      }

      clickSmokeController = {
        fireAt: function (x, y) {
          if (smokePuffs.length > 96) smokePuffs.splice(0, smokePuffs.length - 72);
          muzzleFlashes.push({ x: x, y: y, r: 8, alpha: 0.36 });
          clickRings.push({ x: x, y: y, r: 4, maxR: 26, alpha: 0.3 });

          for (var p = 0; p < 14; p++) {
            var isCore = p < 5;
            var ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 2.1;
            var spd = isCore ? (0.45 + Math.random() * 1.1) : (0.65 + Math.random() * 1.9);
            smokePuffs.push({
              x: x + (Math.random() - 0.5) * 16,
              y: y - 4 + (Math.random() - 0.5) * 14,
              vx: Math.cos(ang) * spd + (Math.random() - 0.38) * 0.55,
              vy: Math.sin(ang) * spd - (0.55 + Math.random() * 0.85),
              age: 0,
              maxAge: isCore ? (74 + Math.random() * 34) : (90 + Math.random() * 44),
              startR: isCore ? (8 + Math.random() * 6) : (12 + Math.random() * 9),
              r: 10,
              maxR: isCore ? (42 + Math.random() * 24) : (56 + Math.random() * 40),
              peakAlpha: isCore ? (0.11 + Math.random() * 0.06) : (0.08 + Math.random() * 0.055),
              rot: Math.random() * Math.PI * 2,
              vRot: (Math.random() - 0.5) * 0.028,
              stretchX: 1.45 + Math.random() * 0.85,
              stretchY: 0.55 + Math.random() * 0.28,
              freq: 0.055 + Math.random() * 0.05,
              phase: Math.random() * Math.PI * 2,
              curl: 0.45 + Math.random() * 0.65,
              sprite: p < 4 ? smokeSprites[0] : (p < 9 ? smokeSprites[1] : smokeSprites[2])
            });
          }

          for (var s = 0; s < 5; s++) {
            var sa = Math.random() * Math.PI * 2;
            var ss = 2.0 + Math.random() * 2.8;
            corditeSparks.push({
              x: x,
              y: y,
              vx: Math.cos(sa) * ss,
              vy: Math.sin(sa) * ss - 0.4,
              life: 0.85
            });
          }

          if (!fxRunning) {
            fxRunning = true;
            window.requestAnimationFrame(stepFx);
          }
        }
      };
    })();
  }

  // 4. Unified Battlefield Canvas Engine (Tracers, Muzzle Flashes, Explosions, Embers)
  function startBattlefieldCanvas(canvasEl, density) {
    if (!canvasEl) return null;
    var ctx = canvasEl.getContext('2d');
    if (!ctx) return null;

    var resize = function () {
      canvasEl.width = canvasEl.offsetWidth || window.innerWidth;
      canvasEl.height = canvasEl.offsetHeight || window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    var emberCount = density === 'hero' ? 28 : 14;
    var embers = [];
    for (var i = 0; i < emberCount; i++) {
      embers.push({
        x: Math.random() * canvasEl.width,
        y: canvasEl.height * (0.35 + Math.random() * 0.65),
        vx: (Math.random() - 0.3) * 0.55,
        vy: -(0.3 + Math.random() * 0.75),
        r: 0.9 + Math.random() * 1.6,
        a: 0.22 + Math.random() * 0.45,
        hue: i % 3 === 0 ? '212, 168, 83' : '224, 122, 48'
      });
    }

    var tracers = [];
    var flashes = [];
    var blasts = [];
    var impactSparks = [];

    var blastSprite = makeRadialSprite(192, [
      [0, 'rgba(255, 142, 48, 1)'],
      [0.45, 'rgba(255, 48, 40, 0.55)'],
      [1, 'rgba(255, 48, 40, 0)']
    ]);
    var tracerFlashAmber = makeRadialSprite(64, [[0, 'rgba(224, 122, 48, 1)'], [1, 'rgba(224, 122, 48, 0)']]);
    var tracerFlashBrass = makeRadialSprite(64, [[0, 'rgba(212, 168, 83, 1)'], [1, 'rgba(212, 168, 83, 0)']]);

    var now0 = performance.now();
    var nextTracerAt = now0 + (density === 'hero' ? 750 : 2200);
    var nextBlastAt = now0 + (density === 'hero' ? 2600 : 4800);

    var isTabVisible = !document.hidden;
    var isInViewport = true;
    var bfRafId = 0;

    function canRunLoop() {
      return isTabVisible && isInViewport;
    }

    function scheduleLoop() {
      if (!bfRafId && canRunLoop()) {
        bfRafId = window.requestAnimationFrame(step);
      }
    }

    document.addEventListener('visibilitychange', function () {
      isTabVisible = !document.hidden;
      if (isTabVisible) scheduleLoop();
    });

    if (density === 'hero' && 'IntersectionObserver' in window) {
      try {
        var bfIo = new IntersectionObserver(function (entries) {
          for (var i = 0; i < entries.length; i++) {
            isInViewport = entries[i].isIntersecting;
            if (isInViewport) scheduleLoop();
          }
        }, { threshold: 0.01 });
        bfIo.observe(canvasEl);
      } catch (_) {}
    }

    function spawnBlast(x, y, maxR) {
      blasts.push({
        x: x,
        y: y,
        r: 8,
        maxR: maxR || (180 + Math.random() * 110),
        alpha: 0.34,
        ringAlpha: 0.42
      });
      for (var k = 0; k < 10; k++) {
        var ang = Math.random() * Math.PI * 2;
        var spd = 1.6 + Math.random() * 3.4;
        impactSparks.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.8,
          life: 1,
          c: Math.random() > 0.35 ? '255, 138, 42' : '255, 62, 40'
        });
      }
      if (impactSparks.length > 48) impactSparks.splice(0, impactSparks.length - 48);
    }

    function spawnTracer() {
      var fromLeft = Math.random() > 0.52;
      var ox = fromLeft ? canvasEl.width * (0.04 + Math.random() * 0.25) : canvasEl.width * (0.7 + Math.random() * 0.26);
      var oy = canvasEl.height * (0.14 + Math.random() * 0.42);
      var speed = 15 + Math.random() * 8;
      var angle = fromLeft ? (0.06 + Math.random() * 0.2) : (Math.PI - 0.08 - Math.random() * 0.2);
      var isAmber = Math.random() > 0.4;
      var col = isAmber ? '224, 122, 48' : '212, 168, 83';

      tracers.push({
        x: ox,
        y: oy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.55,
        life: 1,
        c: col
      });
      flashes.push({ x: ox, y: oy, r: 22 + Math.random() * 14, alpha: 0.42, sprite: isAmber ? tracerFlashAmber : tracerFlashBrass });
    }

    function step(ts) {
      bfRafId = 0;
      if (!canRunLoop()) return;

      ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);

      // Background Horizon Explosion Blooms & Expanding Shockwaves (bounded sprite blit)
      if (ts > nextBlastAt && blasts.length < 2) {
        spawnBlast(
          canvasEl.width * (0.2 + Math.random() * 0.68),
          canvasEl.height * (0.58 + Math.random() * 0.24),
          density === 'hero' ? 230 : 190
        );
        nextBlastAt = ts + (density === 'hero' ? 3800 : 5800) + Math.random() * 3500;
      }
      for (var b = blasts.length - 1; b >= 0; b--) {
        var bl = blasts[b];
        var blastRad = bl.r * 1.4;
        ctx.globalAlpha = bl.alpha;
        ctx.drawImage(blastSprite, bl.x - blastRad, bl.y - blastRad, blastRad * 2, blastRad * 2);
        ctx.globalAlpha = 1;

        ctx.strokeStyle = 'rgba(255, 175, 84, ' + bl.ringAlpha.toFixed(3) + ')';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(bl.x, bl.y, bl.r, 0, Math.PI * 2);
        ctx.stroke();

        bl.r += (bl.maxR - bl.r) * 0.08 + 2.5;
        bl.alpha *= 0.9;
        bl.ringAlpha *= 0.88;
        if (bl.alpha < 0.01 && bl.ringAlpha < 0.01) blasts.splice(b, 1);
      }

      // Animated Bullet Tracer Streaks
      if (ts > nextTracerAt && tracers.length < 3) {
        spawnTracer();
        nextTracerAt = ts + (density === 'hero' ? 1150 : 2400) + Math.random() * 2000;
      }
      for (var f = flashes.length - 1; f >= 0; f--) {
        var fl = flashes[f];
        ctx.globalAlpha = fl.alpha;
        ctx.drawImage(fl.sprite, fl.x - fl.r, fl.y - fl.r, fl.r * 2, fl.r * 2);
        fl.alpha *= 0.78;
        if (fl.alpha < 0.02) flashes.splice(f, 1);
      }
      ctx.globalAlpha = 1;

      for (var t = tracers.length - 1; t >= 0; t--) {
        var tr = tracers[t];
        var tx2 = tr.x - tr.vx * 3.8;
        var ty2 = tr.y - tr.vy * 3.8;
        var tg = ctx.createLinearGradient(tx2, ty2, tr.x, tr.y);
        tg.addColorStop(0, 'rgba(' + tr.c + ', 0)');
        tg.addColorStop(0.7, 'rgba(' + tr.c + ', ' + (tr.life * 0.75).toFixed(3) + ')');
        tg.addColorStop(1, 'rgba(255, 250, 225, ' + tr.life.toFixed(3) + ')');
        ctx.strokeStyle = tg;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tx2, ty2);
        ctx.lineTo(tr.x, tr.y);
        ctx.stroke();

        tr.x += tr.vx;
        tr.y += tr.vy;
        tr.life -= 0.028;
        if (tr.life <= 0) tracers.splice(t, 1);
      }

      // Impact Spark Scatter Particles
      for (var p = impactSparks.length - 1; p >= 0; p--) {
        var sp = impactSparks[p];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vy += 0.09;
        sp.life -= 0.032;
        if (sp.life <= 0) {
          impactSparks.splice(p, 1);
          continue;
        }
        ctx.fillStyle = 'rgba(' + sp.c + ', ' + sp.life.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rising Embers & Glowing Heat Sparks
      for (var e = 0; e < embers.length; e++) {
        var em = embers[e];
        em.x += em.vx;
        em.y += em.vy;
        if (em.y < -12 || em.x > canvasEl.width + 12 || em.x < -12) {
          em.x = Math.random() * canvasEl.width;
          em.y = canvasEl.height + 10;
        }
        ctx.beginPath();
        ctx.arc(em.x, em.y, em.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + em.hue + ', ' + em.a + ')';
        ctx.fill();
      }

      scheduleLoop();
    }
    scheduleLoop();

    return {
      burst: function (x, y) {
        if (impactSparks.length < 36) {
          for (var i = 0; i < 6; i++) {
            var a = Math.random() * Math.PI * 2;
            var s = 1.4 + Math.random() * 2.4;
            impactSparks.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.75, c: '212, 168, 83' });
          }
        }
      }
    };
  }

  var ambientController = null;
  if (allowCanvas) {
    var heroCanvas = document.getElementById('wz-ember-canvas');
    if (heroCanvas) startBattlefieldCanvas(heroCanvas, 'hero');

    var globalCanvas = document.createElement('canvas');
    globalCanvas.id = 'wz-ambient-canvas';
    globalCanvas.className = 'no-print';
    globalCanvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(globalCanvas);
    ambientController = startBattlefieldCanvas(globalCanvas, 'ambient');
  }

  // Click muzzle smoke & gun recoil feedback without ever blocking navigation or forms
  document.addEventListener('pointerdown', function (e) {
    if (e && e.button === 2) return;
    if (reticle) {
      reticle.classList.add('is-firing');
      if (recoilTimer) window.clearTimeout(recoilTimer);
      recoilTimer = window.setTimeout(function () {
        if (reticle) reticle.classList.remove('is-firing');
      }, 145);
    }
    if (clickSmokeController && typeof e.clientX === 'number' && typeof e.clientY === 'number') {
      clickSmokeController.fireAt(e.clientX, e.clientY);
    }
    if (ambientController && e.target && e.target.closest && e.target.closest('a, button, .swiss-track-card, .tilt-card')) {
      ambientController.burst(e.clientX, e.clientY);
    }
  }, { passive: true });

  // 5. Low-Network Friendly Dual-Track Battlefield Audio Engine (User MP3 Tracks)
  // - Deferred off the critical initial load path so slow connections render instantly first.
  // - Track 1 (/assets/audio/battleground.mp3): Continuous looping warzone background audio.
  // - Track 2 (/assets/audio/gunshot.mp3): Crisp polyphonic rifle gunshot on user clicks.
  var BG_SRC = '/assets/audio/battleground.mp3';
  var GUNSHOT_SRC = '/assets/audio/gunshot.mp3';
  var netConn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  var saveDataMode = !!(netConn && netConn.saveData);

  var bgAudio = null;
  var bgStarted = false;
  var userInteracted = false;

  var audioCtx = null;
  var gunshotBuffer = null;
  var gunshotLoading = false;
  var gunshotBaseEl = null;
  var lastGunshotAt = 0;

  function safePlayElement(el) {
    if (!el || typeof el.play !== 'function') return;
    try {
      var res = el.play();
      if (res && typeof res.catch === 'function') {
        res.catch(function () {});
      }
    } catch (_) {}
  }

  function ensureBackgroundAudio() {
    if (!bgAudio && typeof window.Audio === 'function') {
      try {
        bgAudio = new window.Audio();
        bgAudio.preload = saveDataMode ? 'none' : 'metadata';
        bgAudio.loop = true;
        bgAudio.volume = 0.85;
        bgAudio.src = BG_SRC;
        bgAudio.addEventListener('playing', function () {
          bgStarted = true;
        });
      } catch (_) {
        bgAudio = null;
      }
    }
    if (bgAudio) bgAudio.volume = 0.85;
    if (bgAudio && !document.hidden && bgAudio.paused) {
      safePlayElement(bgAudio);
    }
  }

  function ensureGunshotBase() {
    if (!gunshotBaseEl && typeof window.Audio === 'function') {
      try {
        gunshotBaseEl = new window.Audio(GUNSHOT_SRC);
        gunshotBaseEl.preload = saveDataMode ? 'none' : 'auto';
        gunshotBaseEl.volume = 0.78;
      } catch (_) {}
    }
  }

  function ensureGunshotBuffer() {
    if (gunshotBuffer || gunshotLoading || typeof window.fetch !== 'function') return;
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    gunshotLoading = true;
    try {
      if (!audioCtx) audioCtx = new Ctx();
      window.fetch(GUNSHOT_SRC)
        .then(function (resp) {
          if (!resp || !resp.ok) throw new Error('Audio fetch error');
          return resp.arrayBuffer();
        })
        .then(function (buf) {
          if (!audioCtx) return null;
          return audioCtx.decodeAudioData(buf);
        })
        .then(function (decoded) {
          if (decoded) gunshotBuffer = decoded;
        })
        .catch(function () {})
        .finally(function () {
          gunshotLoading = false;
        });
    } catch (_) {
      gunshotLoading = false;
    }
  }

  function playGunshot() {
    if (document.hidden) return;
    var nowMs = performance.now();
    if (nowMs - lastGunshotAt < 55) return;
    lastGunshotAt = nowMs;

    // Zero-latency Web Audio buffer playback when decoded & unlocked
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!audioCtx && Ctx) audioCtx = new Ctx();
      if (audioCtx && audioCtx.state === 'suspended') {
        var r = audioCtx.resume();
        if (r && typeof r.catch === 'function') r.catch(function () {});
      }
      if (audioCtx && audioCtx.state === 'running' && gunshotBuffer) {
        var src = audioCtx.createBufferSource();
        var gain = audioCtx.createGain();
        gain.gain.value = 0.78;
        src.buffer = gunshotBuffer;
        src.connect(gain);
        gain.connect(audioCtx.destination);
        src.start(0);
        return;
      }
    } catch (_) {}

    // Single-source cached clone fallback (no extra pre-download requests on page load)
    ensureGunshotBase();
    if (gunshotBaseEl) {
      try {
        var shotClone = gunshotBaseEl.cloneNode();
        shotClone.volume = 0.78;
        safePlayElement(shotClone);
      } catch (_) {
        try { gunshotBaseEl.currentTime = 0; } catch (__) {}
        safePlayElement(gunshotBaseEl);
      }
    }
  }

  function unlockAudioTracks() {
    userInteracted = true;
    ensureBackgroundAudio();
    ensureGunshotBase();
    ensureGunshotBuffer();
  }

  // Seamless first-interaction unlock on any user gesture (avoids downloading audio during initial page load)
  ['pointerdown', 'mousedown', 'touchstart', 'keydown', 'click'].forEach(function (evtName) {
    document.addEventListener(evtName, function () {
      if (!bgStarted || (bgAudio && bgAudio.paused && !document.hidden) || !userInteracted) {
        unlockAudioTracks();
      }
    }, { passive: true });
  });

  // Fire crisp gunshot MP3 strictly when clicking interactive buttons & button CTAs
  var BUTTON_SOUND_SELECTOR = [
    'button',
    '[role="button"]:not([data-3d-flip-card]):not(.swiss-gallery-item)',
    'input[type="submit"]',
    'input[type="button"]',
    'input[type="reset"]',
    '.wz-cta-primary',
    '.wz-cta-secondary',
    '.wz-cta-ghost',
    '.swiss-btn-register',
    '.swiss-btn-login',
    '.swiss-btn-hero-primary',
    '.swiss-btn-hero-secondary',
    '.swiss-btn-outline-green',
    '.btn-reg-primary',
    '.btn-reg-back',
    '.btn-draft-resume',
    '.btn-draft-dismiss',
    '#floating-reg-btn',
    'header a[href="/portal.html"]:not(.swiss-nav-pill)',
    'a[class*="bg-[#D4A853]"]',
    'a[class*="bg-[#00e659]"]',
    'a[class*="bg-[#00D979]"]',
    'a.bg-emerald-600',
    'a.bg-blue-600',
    'a.bg-xGreen:not(.rounded-full)'
  ].join(', ');

  document.addEventListener('click', function (e) {
    var target = e && e.target;
    if (!target || typeof target.closest !== 'function') return;
    var btn = target.closest(BUTTON_SOUND_SELECTOR);
    if (!btn) return;
    if (btn.disabled || btn.getAttribute('aria-disabled') === 'true') return;
    if (btn.closest('#desktop-navbar-links, .swiss-footer')) return;
    unlockAudioTracks();
    playGunshot();
  }, { passive: true });

  // Pause background ambiance automatically when switching tabs, resume on return
  document.addEventListener('visibilitychange', function () {
    if (!bgAudio) return;
    if (document.hidden) {
      if (!bgAudio.paused) {
        try { bgAudio.pause(); } catch (_) {}
      }
    } else if (userInteracted || bgStarted) {
      safePlayElement(bgAudio);
    }
  });

  // 6. Scroll-Triggered Reveals across All Sections & Cards
  var revealTargets = document.querySelectorAll('main section, .swiss-track-card, .swiss-podium-card, .rb-overview-card, .about-profile-card');
  if (!reducedMotion && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('wz-in-view');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.05, rootMargin: '0px 0px -24px 0px' });

    revealTargets.forEach(function (el) {
      if (el.id === 'home') return;
      var rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.94) {
        el.classList.add('wz-in-view');
      } else {
        el.classList.add('wz-reveal-ready');
        io.observe(el);
      }
    });
  }
})();
