/* ==========================================================================
   XPLOITX 2.0 — INTERNATIONAL WW3 BATTLEFIELD & CYBER WARFARE FX ENGINE (v5.0)
   - Global Theater Battlefield Backdrops + Volumetric Smoke + Scroll Parallax
   - Subtle Ambient Battlefield Canvas (Horizon Glows, Tracers & Embers)
   - Top scroll progress indicator and native browser pointer
   - Scroll-Triggered Reveals + Native CSS View Transitions Support
   - Optional battlefield audio using the existing sound assets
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

  // 3. Preserve the native cursor and keep decorative effects inside the homepage hero.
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

  var heroCanvas = document.getElementById('wz-ember-canvas');
  if (allowCanvas && heroCanvas) {
    var startHeroFx = function () { startBattlefieldCanvas(heroCanvas, 'hero'); };
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(startHeroFx, { timeout: 1500 });
    } else {
      window.setTimeout(startHeroFx, 350);
    }
  }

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

  // Keep registration and reading silent unless the visitor explicitly enables sound.
  var soundEnabled = false;
  var footerBrand = document.querySelector('.swiss-footer-brand');
  if (footerBrand) {
    var sound = document.createElement('button');
    sound.type = 'button';
    sound.className = 'event-sound';
    sound.setAttribute('aria-label', 'Battlefield sound');
    sound.innerHTML = '<i aria-hidden="true"></i><span></span>';
    var updateSound = function () {
      sound.setAttribute('aria-pressed', String(soundEnabled));
      sound.firstElementChild.className = soundEnabled ? 'fas fa-volume-high' : 'fas fa-volume-xmark';
      sound.lastElementChild.textContent = soundEnabled ? 'Sound on' : 'Sound off';
    };
    sound.addEventListener('click', function () {
      soundEnabled = !soundEnabled;
      if (soundEnabled) unlockAudioTracks();
      else if (bgAudio) bgAudio.pause();
      updateSound();
    });
    updateSound();
    footerBrand.appendChild(sound);
  }

  // Retry a blocked play request only after the visitor has turned sound on.
  ['pointerdown', 'mousedown', 'touchstart', 'keydown', 'click'].forEach(function (evtName) {
    document.addEventListener(evtName, function () {
      if (!soundEnabled) return;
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
    if (!soundEnabled || !btn || btn === sound) return;
    if (btn.disabled || btn.getAttribute('aria-disabled') === 'true') return;
    if (btn.closest('#desktop-navbar-links, .swiss-footer')) return;
    unlockAudioTracks();
    playGunshot();
  }, { passive: true });

  // Pause background ambiance automatically when switching tabs, resume on return
  document.addEventListener('visibilitychange', function () {
    if (!bgAudio || !soundEnabled) return;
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
