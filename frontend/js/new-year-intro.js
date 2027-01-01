/* XPLOITX 2027 — Luxury Cinematic New Year 2027 Opening Title Sequence
   - Midnight-black & deep emerald aurora + digital skyline + perspective circuit floor
   - Sculpted 3D metallic champagne-gold SVG "2027" with animated specular light sweep
   - Multi-layered realistic canvas fireworks (emerald, champagne gold, cool white) behind title
   - Once per session (preview anytime via ?ny2027=1), auto-expires after 6 Jan 2027 IST
   - No audio, Skip button + Escape, respects prefers-reduced-motion */
(function () {
  var EXPIRES_AT = Date.parse('2027-01-06T23:59:59+05:30');
  var SESSION_KEY = 'xploitx_ny2027_seen';
  var DURATION_MS = 2600;

  var forced = window.location.search && window.location.search.indexOf('ny2027=1') !== -1;
  if (!forced && Date.now() > EXPIRES_AT) return;

  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion && !forced) {
    try { sessionStorage.setItem(SESSION_KEY, '1'); } catch (_) {}
    return;
  }

  if (!forced) {
    try {
      if (sessionStorage.getItem(SESSION_KEY) === '1') return;
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch (_) {}
  }

  var skylineSvg =
    '<svg class="ny-skyline-svg" viewBox="0 0 1440 220" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<defs>' +
        '<linearGradient id="nyTowerBack" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#0a2e24" stop-opacity="0.72"/>' +
          '<stop offset="100%" stop-color="#030d0a" stop-opacity="0.98"/>' +
        '</linearGradient>' +
        '<linearGradient id="nyTowerFront" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#071e18"/>' +
          '<stop offset="100%" stop-color="#020807"/>' +
        '</linearGradient>' +
      '</defs>' +
      // Far atmospheric towers
      '<path fill="url(#nyTowerBack)" d="M0,220 V155 H54 V120 H88 V162 H130 V96 H178 V138 H220 V74 H256 V40 H272 V74 H292 V146 H356 V112 H410 V158 H474 V88 H522 V132 H584 V104 H632 V148 H686 V64 H724 V30 H736 V64 H758 V126 H824 V92 H872 V144 H934 V78 H988 V118 H1052 V56 H1096 V128 H1156 V94 H1214 V142 H1278 V84 H1330 V124 H1394 V148 H1440 V220 Z"/>' +
      // Foreground dark silhouettes
      '<path fill="url(#nyTowerFront)" d="M0,220 V174 H72 V146 H112 V180 H188 V122 H234 V156 H308 V106 H344 V166 H420 V138 H468 V184 H552 V128 H598 V170 H662 V144 H712 V182 H792 V134 H844 V168 H922 V118 H966 V162 H1038 V140 H1104 V178 H1184 V112 H1238 V158 H1316 V136 H1378 V172 H1440 V220 Z"/>' +
      // Subtle emerald & champagne window accents
      '<g fill="#34d399" opacity="0.48">' +
        '<rect x="142" y="112" width="3" height="22"/><rect x="150" y="118" width="2" height="16"/>' +
        '<rect x="242" y="88" width="3" height="34"/><rect x="262" y="54" width="2" height="26"/>' +
        '<rect x="490" y="102" width="3" height="24"/><rect x="702" y="78" width="3" height="44"/>' +
        '<rect x="948" y="92" width="3" height="28"/><rect x="1072" y="72" width="3" height="36"/>' +
        '<rect x="1296" y="100" width="3" height="24"/><rect x="1198" y="128" width="2" height="24"/>' +
      '</g>' +
      '<g fill="#f5d78e" opacity="0.42">' +
        '<rect x="206" y="138" width="12" height="2"/><rect x="322" y="120" width="14" height="2"/>' +
        '<rect x="570" y="142" width="12" height="2"/><rect x="728" y="42" width="4" height="4"/>' +
        '<rect x="810" y="150" width="14" height="2"/><rect x="938" y="134" width="12" height="2"/>' +
        '<rect x="1064" y="84" width="14" height="2"/><rect x="1210" y="140" width="12" height="2"/>' +
      '</g>' +
    '</svg>';

  var yearSvg =
    '<svg class="ny-year-svg" viewBox="0 0 720 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="2027">' +
      '<defs>' +
        '<linearGradient id="nyGoldFace" x1="0%" y1="0%" x2="100%" y2="100%">' +
          '<stop offset="0%" stop-color="#fff8d6"/>' +
          '<stop offset="22%" stop-color="#ebd089"/>' +
          '<stop offset="48%" stop-color="#b5832c"/>' +
          '<stop offset="72%" stop-color="#f7e3a8"/>' +
          '<stop offset="100%" stop-color="#8f631d"/>' +
        '</linearGradient>' +
        '<linearGradient id="nyGoldEdge" x1="0%" y1="0%" x2="0%" y2="100%">' +
          '<stop offset="0%" stop-color="#fffdf0"/>' +
          '<stop offset="50%" stop-color="#d4a64a"/>' +
          '<stop offset="100%" stop-color="#5c3d0f"/>' +
        '</linearGradient>' +
        '<linearGradient id="nySweepGrad" x1="0%" y1="0%" x2="100%" y2="0%">' +
          '<stop offset="0%" stop-color="rgba(255,255,255,0)"/>' +
          '<stop offset="46%" stop-color="rgba(255,252,232,0)"/>' +
          '<stop offset="50%" stop-color="rgba(255,255,255,0.92)"/>' +
          '<stop offset="54%" stop-color="rgba(255,252,232,0)"/>' +
          '<stop offset="100%" stop-color="rgba(255,255,255,0)"/>' +
        '</linearGradient>' +
        '<clipPath id="nyTextClip">' +
          '<text x="360" y="150" text-anchor="middle" font-family="Anton, Barlow Condensed, Impact, sans-serif" font-size="184" font-weight="900" letter-spacing="14">2027</text>' +
        '</clipPath>' +
      '</defs>' +
      // Deep 3D sculptural extrusion layers
      '<text x="360" y="156" text-anchor="middle" font-family="Anton, Barlow Condensed, Impact, sans-serif" font-size="184" font-weight="900" letter-spacing="14" fill="#1e1305" opacity="0.9">2027</text>' +
      '<text x="360" y="154" text-anchor="middle" font-family="Anton, Barlow Condensed, Impact, sans-serif" font-size="184" font-weight="900" letter-spacing="14" fill="#3a2508">2027</text>' +
      '<text x="360" y="152" text-anchor="middle" font-family="Anton, Barlow Condensed, Impact, sans-serif" font-size="184" font-weight="900" letter-spacing="14" fill="#5e3e10">2027</text>' +
      // Brushed champagne-gold metallic face with beveled stroke
      '<text x="360" y="150" text-anchor="middle" font-family="Anton, Barlow Condensed, Impact, sans-serif" font-size="184" font-weight="900" letter-spacing="14" fill="url(#nyGoldFace)" stroke="url(#nyGoldEdge)" stroke-width="2.4">2027</text>' +
      // Animated specular light sweep (2.4s–3.1s)
      '<g clip-path="url(#nyTextClip)">' +
        '<rect x="-320" y="0" width="360" height="190" fill="url(#nySweepGrad)" transform="skewX(-22)">' +
          '<animate attributeName="x" from="-320" to="860" begin="2.15s" dur="0.95s" fill="freeze"/>' +
        '</rect>' +
      '</g>' +
    '</svg>';

  var overlay = document.createElement('div');
  overlay.id = 'ny2027-intro';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Happy New Year 2027 — XPLOITX 2.0');
  overlay.innerHTML =
    '<div class="ny-aurora" aria-hidden="true"></div>' +
    '<div class="ny-horizon-sweep" aria-hidden="true"></div>' +
    '<canvas id="ny2027-canvas" aria-hidden="true"></canvas>' +
    '<div class="ny-skyline-wrap" aria-hidden="true">' + skylineSvg + '</div>' +
    '<div class="ny-haze" aria-hidden="true"></div>' +
    '<div class="ny-floor" aria-hidden="true"><div class="ny-floor-grid"></div><div class="ny-floor-reflection"></div></div>' +
    '<div class="ny-header">' +
      '<div class="ny-brands">' +
        '<img src="/assets/brand/PEC Logo.webp" alt="Prathyusha Engineering College" class="ny-brand-pec" width="48" height="48" decoding="async" />' +
        '<span class="ny-brand-sep" aria-hidden="true"></span>' +
        '<img src="/assets/brand/xploitx_logo.webp" alt="XPLOITX" class="ny-brand-x" width="128" height="42" decoding="async" />' +
      '</div>' +
      '<button type="button" class="ny-skip" id="ny2027-skip-btn" aria-label="Skip opening animation">Skip &rarr;</button>' +
    '</div>' +
    '<div class="ny-stage">' +
      '<p class="ny-greeting">Happy New Year</p>' +
      '<div class="ny-year-wrap">' + yearSvg + '<div class="ny-year-shadow" aria-hidden="true"></div></div>' +
      '<p class="ny-tagline">A New Year. A New Challenge.</p>' +
    '</div>' +
    '<div class="ny-footer">' +
      '<div class="ny-event-meta">XPLOITX 2.0 &nbsp;|&nbsp; 10&ndash;11 February 2027</div>' +
      '<button type="button" class="ny-enter-btn" id="ny2027-enter-btn">Enter XPLOITX &rarr;</button>' +
    '</div>';

  document.body.appendChild(overlay);

  var done = false;
  var rafId = 0;
  var timers = [];

  function dismiss() {
    if (done) return;
    done = true;
    for (var i = 0; i < timers.length; i++) window.clearTimeout(timers[i]);
    if (rafId) window.cancelAnimationFrame(rafId);
    overlay.classList.add('is-leaving');
    document.removeEventListener('keydown', onKey);
    window.setTimeout(function () {
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    }, 680);
  }

  function onKey(e) {
    if (e.key === 'Escape') dismiss();
  }

  overlay.querySelector('#ny2027-skip-btn').addEventListener('click', dismiss);
  overlay.querySelector('#ny2027-enter-btn').addEventListener('click', dismiss);
  document.addEventListener('keydown', onKey);
  timers.push(window.setTimeout(dismiss, DURATION_MS));

  // Realistic multi-stage emerald, champagne-gold & cool-white canvas fireworks (behind title)
  if (!reducedMotion) {
    var canvas = overlay.querySelector('#ny2027-canvas');
    var ctx = canvas && canvas.getContext('2d');
    if (ctx) {
      var resize = function () {
        var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.floor(window.innerWidth * dpr);
        canvas.height = Math.floor(window.innerHeight * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resize();
      window.addEventListener('resize', resize, { passive: true });

      var rockets = [];
      var sparks = [];
      var rings = [];

      var palettes = [
        ['246, 224, 154', '212, 168, 83', '255, 250, 232'], // champagne gold
        ['52, 211, 153', '16, 185, 129', '232, 255, 245'],  // emerald
        ['246, 224, 154', '52, 211, 153', '255, 255, 255']  // gold + emerald hybrid
      ];

      function launchRocket(txFrac, tyFrac, paletteIdx) {
        var vw = window.innerWidth;
        var vh = window.innerHeight;
        var tx = vw * txFrac;
        var ty = vh * tyFrac;
        rockets.push({
          x: tx + (Math.random() - 0.5) * 40,
          y: vh * 0.78,
          tx: tx,
          ty: ty,
          vx: (tx - (tx + (Math.random() - 0.5) * 20)) * 0.04,
          vy: -(9.5 + Math.random() * 2.5),
          palette: palettes[paletteIdx % palettes.length],
          trail: []
        });
      }

      function explode(x, y, palette) {
        rings.push({ x: x, y: y, r: 8, maxR: 72 + Math.random() * 44, alpha: 0.45, color: palette[0] });
        var count = window.innerWidth < 640 ? 44 : 68;
        for (var i = 0; i < count; i++) {
          var isInner = i % 3 === 0;
          var ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.09;
          var spd = isInner ? (1.8 + Math.random() * 1.6) : (3.1 + Math.random() * 2.6);
          sparks.push({
            x: x,
            y: y,
            px: x,
            py: y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 0.2,
            life: 1,
            decay: 0.011 + Math.random() * 0.009,
            color: palette[i % palette.length],
            size: isInner ? 1.3 : 1.9
          });
        }
      }

      // Choreographed bursts behind 2027 (left/right flanks + upper crown, avoiding flashes over text)
      launchRocket(0.18, 0.26, 0);
      timers.push(window.setTimeout(function () { launchRocket(0.82, 0.24, 1); }, 180));
      timers.push(window.setTimeout(function () { launchRocket(0.32, 0.18, 2); }, 520));
      timers.push(window.setTimeout(function () { launchRocket(0.68, 0.19, 0); }, 760));
      timers.push(window.setTimeout(function () { launchRocket(0.14, 0.42, 1); }, 1180));
      timers.push(window.setTimeout(function () { launchRocket(0.86, 0.4, 0); }, 1380));

      function tick() {
        if (done) return;
        var vw = window.innerWidth;
        var vh = window.innerHeight;
        ctx.clearRect(0, 0, vw, vh);

        // Rising light trails
        for (var r = rockets.length - 1; r >= 0; r--) {
          var rk = rockets[r];
          rk.trail.push({ x: rk.x, y: rk.y });
          if (rk.trail.length > 10) rk.trail.shift();
          rk.x += rk.vx;
          rk.y += rk.vy;
          rk.vy *= 0.96;

          ctx.strokeStyle = 'rgba(' + rk.palette[0] + ', 0.65)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (var t = 0; t < rk.trail.length; t++) {
            if (t === 0) ctx.moveTo(rk.trail[t].x, rk.trail[t].y);
            else ctx.lineTo(rk.trail[t].x, rk.trail[t].y);
          }
          ctx.stroke();

          if (rk.y <= rk.ty || rk.vy > -1.4) {
            explode(rk.x, rk.y, rk.palette);
            rockets.splice(r, 1);
          }
        }

        // Expanding thin champagne-gold rings
        for (var g = rings.length - 1; g >= 0; g--) {
          var rg = rings[g];
          rg.r += (rg.maxR - rg.r) * 0.14 + 1.2;
          rg.alpha *= 0.89;
          if (rg.alpha < 0.015) { rings.splice(g, 1); continue; }
          ctx.strokeStyle = 'rgba(' + rg.color + ', ' + rg.alpha.toFixed(3) + ')';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Falling willow embers with soft streak tails
        for (var s = sparks.length - 1; s >= 0; s--) {
          var sp = sparks[s];
          sp.px = sp.x;
          sp.py = sp.y;
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.vx *= 0.962;
          sp.vy = sp.vy * 0.962 + 0.055;
          sp.life -= sp.decay;
          if (sp.life <= 0) { sparks.splice(s, 1); continue; }

          ctx.strokeStyle = 'rgba(' + sp.color + ', ' + (sp.life * 0.85).toFixed(3) + ')';
          ctx.lineWidth = sp.size;
          ctx.beginPath();
          ctx.moveTo(sp.px, sp.py);
          ctx.lineTo(sp.x, sp.y);
          ctx.stroke();

          ctx.fillStyle = 'rgba(255, 255, 255, ' + (sp.life * 0.7).toFixed(3) + ')';
          ctx.fillRect(sp.x - 0.8, sp.y - 0.8, 1.6, 1.6);
        }

        rafId = window.requestAnimationFrame(tick);
      }
      rafId = window.requestAnimationFrame(tick);
    }
  }
})();
