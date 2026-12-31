/* IArbLC — interactive globe for the "Global Excellence" section.
   <canvas class="gx-globe" data-mode="labels">  filled countries, borders and country names
                                                  (needs d3-array, d3-geo, topojson-client, assets/data/world-110m.js)
   <canvas class="gx-globe" data-mode="dots">    dotted gold continents, no names
                                                  (needs assets/data/globe-landmask.js)
   Auto-rotates; drag to turn it. Respects prefers-reduced-motion. */
(function () {
  'use strict';
  var c = document.querySelector('.gx-globe');
  if (!c) return;
  var x = c.getContext('2d');
  var mode = c.getAttribute('data-mode') === 'labels' ? 'labels' : 'dots';
  var k = Math.PI / 180;
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // view: centre longitude / latitude in degrees
  var lon0 = mode === 'labels' ? 42 : 20, lat0 = mode === 'labels' ? 22 : 15;
  var spinDegPerMs = 360 / (mode === 'labels' ? 150000 : 45000);
  var size = 0, dpr = 1, ready = false, visible = true, dragging = false, last = 0, raf = 0;

  function resize() {
    var w = c.clientWidth || 600;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var px = Math.round(w * dpr);
    if (c.width !== px) { c.width = px; c.height = px; }
    size = w;
  }

  function ocean(cx, cy, R) {
    var g = x.createRadialGradient(cx - R * 0.26, cy - R * 0.3, R * 0.05, cx, cy, R);
    g.addColorStop(0, '#4a74c4'); g.addColorStop(0.65, '#1d3a75'); g.addColorStop(1, '#0a1633');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 2 * Math.PI); x.fill();
  }

  /* ───────── dotted mode ───────── */
  var P = null;
  function buildDots(done) {
    var img = new Image();
    img.onload = function () {
      var o = document.createElement('canvas'); o.width = 2048; o.height = 1024;
      var q = o.getContext('2d'); q.drawImage(img, 0, 0);
      var M = q.getImageData(0, 0, 2048, 1024).data, step = 1.25; P = [];
      for (var la = -88; la <= 88; la += step) {
        var n = Math.round(360 * Math.cos(la * k) / step);
        for (var i = 0; i < n; i++) {
          var lo = -180 + 360 * i / n,
              px = Math.floor((lo + 180) / 360 * 2048), py = Math.floor((90 - la) / 180 * 1024);
          if (M[(py * 2048 + px) * 4] > 127) P.push(Math.sin(la * k), Math.cos(la * k), lo * k);
        }
      }
      done();
    };
    img.src = window.GLOBE_LANDMASK;
  }
  function drawDots(cx, cy, R) {
    var t = lat0 * k, rot = -lon0 * k, ct = Math.cos(t), st = Math.sin(t), s = size / 800;
    for (var n = 0; n < P.length; n += 3) {
      var sa = P[n], ca = P[n + 1], l = P[n + 2] + rot,
          X = ca * Math.sin(l), z = ca * Math.cos(l),
          Y = sa * ct - z * st, Z = sa * st + z * ct;
      if (Z <= 0) continue;
      x.fillStyle = 'rgba(238,208,142,' + Math.max(0.25, Math.min(1, 0.55 * Z - 0.35 * X + 0.35 * Y + 0.35)) + ')';
      x.beginPath(); x.arc(cx + R * X, cy - R * Y, (1 + 1.9 * Math.sqrt(Z)) * s, 0, 2 * Math.PI); x.fill();
    }
  }

  /* ───────── labelled mode ───────── */
  var land, borders, countries, labels, proj, path, widthCache = {};
  var SKIP = { 'Antarctica': 1, 'Fr. S. Antarctic Lands': 1, 'N. Cyprus': 1, 'Somaliland': 1 };
  var NAMES = {
    'Dem. Rep. Congo': 'Democratic Republic of the Congo', 'Central African Rep.': 'Central African Republic',
    'Dominican Rep.': 'Dominican Republic', 'Bosnia and Herz.': 'Bosnia and Herzegovina',
    'Eq. Guinea': 'Equatorial Guinea', 'S. Sudan': 'South Sudan', 'W. Sahara': 'Western Sahara',
    'Solomon Is.': 'Solomon Islands', 'Falkland Is.': 'Falkland Islands',
    'United States of America': 'United States', 'Macedonia': 'North Macedonia', 'eSwatini': 'Eswatini'
  };
  // where the centroid falls in the wrong place (overseas territories, odd shapes)
  var AT = {
    'France': [2.4, 46.6], 'United States of America': [-98, 39], 'Russia': [92, 62], 'Norway': [9, 61.5],
    'Canada': [-102, 58], 'Malaysia': [102, 4], 'Chile': [-71, -32], 'Croatia': [16, 45.5],
    'Vietnam': [106, 15], 'Indonesia': [114, -1], 'Greece': [22, 39.5], 'Italy': [12.8, 42.8],
    'United Kingdom': [-1.8, 53], 'Japan': [138.5, 36.5], 'New Zealand': [172, -42], 'Denmark': [9.3, 56]
  };
  // small states missing from the 110m outlines: shown as a dot with a name
  var EXTRA = [
    ['Maldives', 73.4, 3.2], ['Seychelles', 55.5, -4.6], ['Singapore', 103.8, 1.35],
    ['Bahrain', 50.55, 26.05], ['Mauritius', 57.55, -20.25], ['Malta', 14.4, 35.9],
    ['Hong Kong', 114.17, 22.3]
  ];

  function buildLabelled() {
    var w = window.WORLD_110M;
    land = topojson.feature(w, w.objects.land);
    countries = topojson.feature(w, w.objects.countries).features;
    borders = topojson.mesh(w, w.objects.countries, function (a, b) { return a !== b; });
    labels = [];
    countries.forEach(function (f) {
      var n = f.properties && f.properties.name;
      if (!n || SKIP[n]) return;
      labels.push({ name: NAMES[n] || n, at: AT[n] || d3.geoCentroid(f), area: d3.geoArea(f), dot: false });
    });
    EXTRA.forEach(function (e) { labels.push({ name: e[0], at: [e[1], e[2]], area: 0.0004, dot: true }); });
    labels.sort(function (a, b) { return b.area - a.area; });
    proj = d3.geoOrthographic().clipAngle(90).precision(0.6);
    path = d3.geoPath(proj, x);
  }

  function drawLabelled(cx, cy, R, dt) {
    proj.translate([cx, cy]).scale(R).rotate([-lon0, -lat0]);

    x.beginPath(); path(land); x.fillStyle = '#e9d29c'; x.fill();
    x.lineJoin = 'round';
    x.beginPath(); path(borders); x.strokeStyle = 'rgba(92,72,38,.55)'; x.lineWidth = 0.7; x.stroke();
    x.beginPath(); path(land); x.strokeStyle = 'rgba(70,55,28,.55)'; x.lineWidth = 0.8; x.stroke();

    // spherical shading on top of the land
    var g = x.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.1, cx, cy, R);
    g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(0.6, 'rgba(10,22,51,0)'); g.addColorStop(1, 'rgba(8,16,40,.55)');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 2 * Math.PI); x.fill();

    // names: overlapping names are hidden, but every change is a smooth cross-fade:
    //  1. names already on screen keep their place (bigger country wins if two collide)
    //  2. a new name may only appear once its space is completely clear
    //     (not even a name still fading out there) and has stayed clear for a moment
    //  3. fades are eased, and names fade gently towards the edge of the globe
    var fs = Math.max(9, Math.min(12.5, size / 52)), h = fs + 2, PAD = 3;
    var FADE = 600, HOLD = 160;                         // ms
    x.font = '600 ' + fs + 'px Inter, system-ui, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    var centre = [lon0, lat0], shown = [], waiting = [], placed = [], busy = [], i, j, L;
    for (i = 0; i < labels.length; i++) {              // labels are sorted biggest first
      L = labels[i]; L.p = null;
      L.d = d3.geoDistance(L.at, centre);
      if (L.d < 1.35) L.p = proj(L.at);
      if (!L.p) { L.a = 0; L.hold = 0; continue; }
      var key = fs + L.name, wd = widthCache[key] || (widthCache[key] = x.measureText(L.name).width);
      L.ly = L.dot ? L.p[1] + h * 0.75 : L.p[1];
      L.b = [L.p[0] - wd / 2 - PAD, L.ly - h / 2, L.p[0] + wd / 2 + PAD, L.ly + h / 2];
      (L.a > 0.001 ? shown : waiting).push(L);
    }
    function hits(b, list) {
      for (var n = 0; n < list.length; n++) {
        var q = list[n];
        if (b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]) return true;
      }
      return false;
    }
    for (i = 0; i < shown.length; i++) {               // 1. on-screen names
      L = shown[i]; busy.push(L.b);
      L.want = !hits(L.b, placed);
      if (L.want) placed.push(L.b);
    }
    for (i = 0; i < waiting.length; i++) {             // 2. new names wait for a clear space
      L = waiting[i];
      L.want = !hits(L.b, busy);
      if (L.want) { placed.push(L.b); busy.push(L.b); }
    }
    var step = still ? 1 : Math.min(1, dt / FADE);
    x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 2 * Math.PI); x.clip();   // keep names inside the globe
    for (i = labels.length - 1; i >= 0; i--) {         // draw small first so big names sit on top
      L = labels[i];
      if (!L.p) continue;
      if (L.want) {
        L.hold = (L.hold || 0) + dt;
        if (L.a > 0 || L.hold >= HOLD || still) L.a = Math.min(1, (L.a || 0) + step);
      } else {
        L.hold = 0; L.a = Math.max(0, (L.a || 0) - step);
      }
      if (L.a <= 0.001) continue;
      var e = L.a * L.a * (3 - 2 * L.a);                 // smoothstep easing
      var rim = L.d > 1.05 ? Math.max(0, (1.35 - L.d) / 0.3) : 1;
      x.globalAlpha = e * rim * rim * (3 - 2 * rim);
      if (x.globalAlpha < 0.01) continue;
      var p = L.p, ly = L.ly, f = fs;
      if (L.dot) {
        x.beginPath(); x.arc(p[0], p[1], Math.max(1.6, f / 5), 0, 2 * Math.PI);
        x.fillStyle = '#e9d29c'; x.fill(); x.strokeStyle = '#14213f'; x.lineWidth = 0.8; x.stroke();
      }
      x.lineWidth = 3; x.strokeStyle = 'rgba(251,246,233,.92)'; x.strokeText(L.name, p[0], ly);
      x.fillStyle = '#14213f'; x.fillText(L.name, p[0], ly);
    }
    x.restore();
    x.globalAlpha = 1;
  }

  /* ───────── loop ───────── */
  function draw(dt) {
    if (!ready) return;
    dt = dt || 16;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.clearRect(0, 0, size, size);
    var cx = size / 2, cy = size / 2, R = size * 0.475;
    ocean(cx, cy, R);
    if (mode === 'labels') drawLabelled(cx, cy, R, dt); else drawDots(cx, cy, R);
  }
  function frame(ms) {
    raf = 0;
    var dt = last ? Math.min(ms - last, 100) : 0; last = ms;
    if (!dragging) lon0 -= dt * spinDegPerMs;
    draw(dt || 16);
    if (!still && visible) raf = requestAnimationFrame(frame);
  }
  function start() {
    if (still) { draw(); return; }
    if (!raf && visible) { last = 0; raf = requestAnimationFrame(frame); }
  }

  // drag to rotate
  var id = null, px = 0, py = 0;
  c.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    id = e.pointerId; px = e.clientX; py = e.clientY; dragging = true;
    c.setPointerCapture(id); c.classList.add('is-dragging');
  });
  c.addEventListener('pointermove', function (e) {
    if (e.pointerId !== id) return;
    var r = size * 0.475 * k;               // pixels per degree at the centre
    lon0 -= (e.clientX - px) / r;
    lat0 = Math.max(-60, Math.min(60, lat0 + (e.clientY - py) / r));
    px = e.clientX; py = e.clientY;
    if (still) draw();
  });
  function end(e) {
    if (e.pointerId !== id) return;
    id = null; dragging = false; c.classList.remove('is-dragging');
  }
  c.addEventListener('pointerup', end);
  c.addEventListener('pointercancel', end);

  window.addEventListener('resize', function () { resize(); draw(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting;
      if (visible) start();
    }).observe(c);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { widthCache = {}; draw(); });

  resize();
  if (mode === 'labels') {
    if (!window.WORLD_110M || !window.d3 || !window.topojson) return;
    buildLabelled(); ready = true; start();
  } else {
    if (!window.GLOBE_LANDMASK) return;
    buildDots(function () { ready = true; start(); });
  }
})();
