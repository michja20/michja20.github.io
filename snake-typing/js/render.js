/* Slither Spell — all drawing code. Everything is drawn with canvas shapes; no images are loaded. */
window.SS = window.SS || {};

SS.R = (function () {
  const W = 1200, H = 500;
  const LANES = [150, 275, 400];
  const FONT = '"Comic Sans MS","Chalkboard SE","Comic Neue","Arial Rounded MT Bold","Trebuchet MS",system-ui,sans-serif';

  /* Small seeded random generator so background decorations stay in place every frame. */
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function star(ctx, x, y, r, fill, stroke, rot) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5 + (rot || 0);
      const rad = i % 2 ? r * 0.47 : r;
      ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(2, r * 0.14); ctx.lineJoin = 'round'; ctx.stroke(); }
  }

  function heart(ctx, x, y, s, fill, stroke) {
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.3);
    ctx.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3);
    ctx.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.78, x, y + s);
    ctx.bezierCurveTo(x, y + s * 0.78, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3);
    ctx.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3);
    ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 3; ctx.stroke(); }
  }

  function cloud(ctx, x, y, s, col) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x, y, 22 * s, 0, 7); ctx.arc(x + 25 * s, y - 12 * s, 26 * s, 0, 7);
    ctx.arc(x + 55 * s, y, 22 * s, 0, 7); ctx.arc(x + 28 * s, y + 8 * s, 22 * s, 0, 7);
    ctx.fill();
  }

  /* Wavy path band that the snakes slither along (the "rails"). */
  function lanePaths(ctx, fill, edge, t) {
    LANES.forEach((ly, li) => {
      ctx.beginPath();
      for (let x = 0; x <= W; x += 20) ctx.lineTo(x, ly - 24 + Math.sin(x / 90 + li) * 4);
      for (let x = W; x >= 0; x -= 20) ctx.lineTo(x, ly + 26 + Math.sin(x / 90 + li) * 4);
      ctx.closePath();
      ctx.fillStyle = fill; ctx.fill();
      ctx.strokeStyle = edge; ctx.lineWidth = 3; ctx.setLineDash([14, 12]); ctx.lineDashOffset = -t * 30;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 20) ctx.lineTo(x, ly + Math.sin(x / 90 + li) * 4);
      ctx.stroke(); ctx.setLineDash([]);
    });
  }

  /* Decorations sit in the gaps between the paths. */
  const GAPS = [[176, 249], [301, 374], [426, 500]];
  function decoSpots(seed, n) {
    const r = rng(seed), out = [];
    for (let i = 0; i < n; i++) {
      const g = GAPS[i % 3];
      out.push({ x: 230 + r() * 950, y: g[1] - 6 - r() * 14, s: 0.7 + r() * 0.6, c: r(), k: r() });
    }
    return out;
  }
  const SPOTS = [decoSpots(11, 18), decoSpots(22, 18), decoSpots(33, 14), decoSpots(44, 14)];

  /* ---------- World backgrounds ---------- */
  function garden(ctx, t) {
    let g = ctx.createLinearGradient(0, 0, 0, 130);
    g.addColorStop(0, '#6cc8ff'); g.addColorStop(1, '#d8f3ff');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 130);
    // sun with turning rays
    ctx.save(); ctx.translate(1110, 52); ctx.rotate(t * 0.3);
    ctx.fillStyle = '#ffe066';
    for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.fillRect(40, -4, 18, 8); }
    ctx.restore();
    ctx.fillStyle = '#ffd43b'; ctx.beginPath(); ctx.arc(1110, 52, 34, 0, 7); ctx.fill();
    for (let i = 0; i < 4; i++) cloud(ctx, ((i * 330 + t * (12 + i * 4)) % (W + 240)) - 120, 30 + (i % 2) * 34, 0.8 + (i % 3) * 0.2, 'rgba(255,255,255,.95)');
    // hills
    ctx.fillStyle = '#a8e27f';
    ctx.beginPath(); ctx.moveTo(0, 130);
    for (let x = 0; x <= W; x += 30) ctx.lineTo(x, 104 + Math.sin(x / 160) * 14);
    ctx.lineTo(W, 130); ctx.fill();
    g = ctx.createLinearGradient(0, 112, 0, H);
    g.addColorStop(0, '#7fd35a'); g.addColorStop(1, '#4fb33a');
    ctx.fillStyle = g; ctx.fillRect(0, 118, W, H);
    lanePaths(ctx, 'rgba(240,210,150,.9)', 'rgba(255,255,255,.7)', t);
    SPOTS[0].forEach((p, i) => {
      const sway = Math.sin(t * 2 + i) * 3;
      ctx.strokeStyle = '#2f8f2f'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(p.x + sway, p.y - 14 * p.s, p.x + sway, p.y - 26 * p.s); ctx.stroke();
      const cols = ['#ff6b9a', '#ffd43b', '#b197fc', '#ff922b', '#ffffff'];
      ctx.fillStyle = cols[Math.floor(p.c * cols.length)];
      for (let k = 0; k < 5; k++) { const a = k * 1.256 + t; ctx.beginPath(); ctx.arc(p.x + sway + Math.cos(a) * 7 * p.s, p.y - 26 * p.s + Math.sin(a) * 7 * p.s, 5 * p.s, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#ffec99'; ctx.beginPath(); ctx.arc(p.x + sway, p.y - 26 * p.s, 4 * p.s, 0, 7); ctx.fill();
    });
    // butterflies
    for (let i = 0; i < 3; i++) {
      const bx = (i * 400 + t * 40) % (W + 100) - 50, by = 200 + i * 110 + Math.sin(t * 2 + i) * 20;
      const f = Math.abs(Math.sin(t * 12 + i));
      ctx.fillStyle = ['#ff8fab', '#74c0fc', '#ffd43b'][i];
      ctx.beginPath(); ctx.ellipse(bx - 6, by, 7 * f + 1, 9, 0, 0, 7); ctx.ellipse(bx + 6, by, 7 * f + 1, 9, 0, 0, 7); ctx.fill();
    }
  }

  function jungle(ctx, t) {
    let g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#2b9348'); g.addColorStop(0.3, '#55a630'); g.addColorStop(1, '#2d6a4f');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // tree trunks in the back
    const r = rng(5);
    for (let i = 0; i < 9; i++) { const x = r() * W; ctx.fillStyle = 'rgba(80,50,30,.45)'; ctx.fillRect(x, 0, 26 + r() * 20, 130); }
    // canopy
    ctx.fillStyle = '#1b4332';
    for (let x = -20; x < W + 40; x += 60) { ctx.beginPath(); ctx.arc(x, 10 + Math.sin(x) * 8, 50, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#2d6a4f';
    for (let x = 10; x < W + 40; x += 70) { ctx.beginPath(); ctx.arc(x, 30 + Math.cos(x) * 8, 34, 0, 7); ctx.fill(); }
    // hanging vines
    for (let i = 0; i < 10; i++) {
      const vx = 60 + i * 125, len = 60 + (i % 3) * 30, sw = Math.sin(t * 1.5 + i) * 10;
      ctx.strokeStyle = '#40916c'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(vx, 20); ctx.quadraticCurveTo(vx + sw, 20 + len / 2, vx + sw * 1.5, 20 + len); ctx.stroke();
      ctx.fillStyle = '#74c69d';
      for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.ellipse(vx + sw * k / 3 + 6, 20 + len * k / 4, 9, 4, 0.6, 0, 7); ctx.fill(); }
    }
    g = ctx.createLinearGradient(0, 120, 0, H);
    g.addColorStop(0, '#52b788'); g.addColorStop(1, '#2d6a4f');
    ctx.fillStyle = g; ctx.fillRect(0, 122, W, H);
    lanePaths(ctx, 'rgba(160,110,60,.75)', 'rgba(255,230,160,.6)', t);
    SPOTS[1].forEach((p, i) => {
      ctx.fillStyle = i % 2 ? '#1b4332' : '#40916c';
      for (let k = -2; k <= 2; k++) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(k * 0.45 + Math.sin(t + i) * 0.05); ctx.beginPath(); ctx.ellipse(0, -22 * p.s, 6 * p.s, 22 * p.s, 0, 0, 7); ctx.fill(); ctx.restore(); }
    });
    // fireflies
    for (let i = 0; i < 14; i++) {
      const fx = (i * 97 + Math.sin(t * 0.7 + i) * 40 + 600) % W, fy = 140 + (i * 53) % 340 + Math.cos(t + i) * 10;
      ctx.fillStyle = 'rgba(255,240,120,' + (0.4 + 0.4 * Math.sin(t * 3 + i)) + ')';
      ctx.beginPath(); ctx.arc(fx, fy, 3, 0, 7); ctx.fill();
    }
  }

  function desert(ctx, t) {
    let g = ctx.createLinearGradient(0, 0, 0, 130);
    g.addColorStop(0, '#ff9e5e'); g.addColorStop(1, '#ffe8b0');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 130);
    ctx.fillStyle = '#fff3bf'; ctx.beginPath(); ctx.arc(980, 70, 46, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(980, 70, 60 + Math.sin(t * 2) * 4, 0, 7); ctx.fill();
    // pyramids
    [[180, 60], [300, 44], [700, 52]].forEach(([x, h]) => {
      ctx.fillStyle = '#e0a458'; ctx.beginPath(); ctx.moveTo(x - h * 1.3, 125); ctx.lineTo(x, 125 - h); ctx.lineTo(x + h * 1.3, 125); ctx.fill();
      ctx.fillStyle = '#c98a3e'; ctx.beginPath(); ctx.moveTo(x, 125 - h); ctx.lineTo(x + h * 1.3, 125); ctx.lineTo(x + h * 0.2, 125); ctx.fill();
    });
    g = ctx.createLinearGradient(0, 118, 0, H);
    g.addColorStop(0, '#ffd98e'); g.addColorStop(1, '#f0b35a');
    ctx.fillStyle = g; ctx.fillRect(0, 120, W, H);
    ctx.fillStyle = 'rgba(230,160,80,.35)';
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(i * 230 + 60, 120 + (i % 2) * 6, 160, 18, 0, Math.PI, 0); ctx.fill(); }
    lanePaths(ctx, 'rgba(214,150,80,.55)', 'rgba(255,250,220,.7)', t);
    SPOTS[2].forEach((p, i) => {
      if (i % 2 === 0) { // cactus
        const s = p.s * 1.1;
        ctx.fillStyle = '#2f9e44'; ctx.strokeStyle = '#1b6b2c'; ctx.lineWidth = 2;
        rr(ctx, p.x - 7 * s, p.y - 44 * s, 14 * s, 44 * s, 7 * s); ctx.fill(); ctx.stroke();
        rr(ctx, p.x - 20 * s, p.y - 32 * s, 8 * s, 18 * s, 4 * s); ctx.fill(); ctx.stroke();
        rr(ctx, p.x + 12 * s, p.y - 38 * s, 8 * s, 20 * s, 4 * s); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ff8fab'; ctx.beginPath(); ctx.arc(p.x, p.y - 45 * s, 4 * s, 0, 7); ctx.fill();
      } else { // rocks
        ctx.fillStyle = '#c08a52'; ctx.beginPath(); ctx.ellipse(p.x, p.y - 6, 16 * p.s, 9 * p.s, 0, 0, 7); ctx.fill();
      }
    });
    // rolling tumbleweed
    const tx = W - ((t * 70) % (W + 200)), ty = 362 + Math.abs(Math.sin(t * 4)) * -14;
    ctx.save(); ctx.translate(tx, ty); ctx.rotate(-t * 4);
    ctx.strokeStyle = '#a0703c'; ctx.lineWidth = 2;
    for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(0, 0, 12, k, k + 2.2); ctx.stroke(); }
    ctx.restore();
  }

  function space(ctx, t) {
    let g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#120c3a'); g.addColorStop(1, '#43217f');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const r = rng(9);
    for (let i = 0; i < 120; i++) {
      const x = r() * W, y = r() * H, s = r() * 2 + 0.5, ph = r() * 6;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.35 + 0.65 * Math.abs(Math.sin(t * 1.5 + ph))) + ')';
      ctx.fillRect(x, y, s, s);
    }
    // ringed planet
    ctx.fillStyle = '#ffa94d'; ctx.beginPath(); ctx.arc(1010, 70, 40, 0, 7); ctx.fill();
    ctx.fillStyle = '#ff922b'; ctx.beginPath(); ctx.arc(1000, 62, 40, 0.4, 2.2); ctx.fill();
    ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(1010, 70, 70, 16, -0.3, 0, 7); ctx.stroke();
    ctx.fillStyle = '#74c0fc'; ctx.beginPath(); ctx.arc(250, 60, 20, 0, 7); ctx.fill();
    ctx.fillStyle = '#4dabf7'; ctx.beginPath(); ctx.arc(244, 54, 8, 0, 7); ctx.fill();
    // shooting star
    const sx = ((t * 260) % 2400) - 200, sy = 40 + ((t * 260) % 2400) * 0.05;
    if (sx < W) { const gg = ctx.createLinearGradient(sx - 120, sy - 6, sx, sy); gg.addColorStop(0, 'rgba(255,255,255,0)'); gg.addColorStop(1, '#fff'); ctx.strokeStyle = gg; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx - 120, sy - 6); ctx.lineTo(sx, sy); ctx.stroke(); }
    lanePaths(ctx, 'rgba(180,140,255,.22)', 'rgba(200,180,255,.8)', t);
    SPOTS[3].forEach((p, i) => {
      ctx.fillStyle = i % 2 ? '#8d79c9' : '#6c5aa8';
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 8 + Math.sin(t + i) * 4, 14 * p.s, 10 * p.s, i, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.arc(p.x - 4, p.y - 10 + Math.sin(t + i) * 4, 3 * p.s, 0, 7); ctx.fill();
    });
  }

  const WORLDS = [
    { name: 'Sunny Garden', draw: garden, accent: '#2f9e44' },
    { name: 'Jungle Jumble', draw: jungle, accent: '#2d6a4f' },
    { name: 'Desert Dunes', draw: desert, accent: '#e8590c' },
    { name: 'Starry Space', draw: space, accent: '#7048e8' }
  ];

  /* ---------- Snakes ---------- */
  const PALETTE = [['#ff7aa8', '#ffc2d6'], ['#4dabf7', '#a5d8ff'], ['#ffc933', '#fff1a8'], ['#9775fa', '#d0bfff'],
    ['#51cf66', '#b2f2bb'], ['#ff922b', '#ffd8a8'], ['#22b8cf', '#99e9f2']];

  /* Draws a snake whose head is at (s.x, s.y). Body trails off to the right. */
  function snake(ctx, s, t, opt) {
    opt = opt || {};
    const sc = s.scale || 1;
    const col = s.gold ? ['#fcc419', '#fff3bf'] : PALETTE[s.color % PALETTE.length];
    const n = s.len || 12;
    const shake = s.shake > 0 ? Math.sin(t * 60) * 7 * s.shake * 3 : 0;
    const x0 = s.x + shake, y0 = s.y;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const px = x0 + 20 * sc + i * 15 * sc;
      const py = y0 + 6 * sc + Math.sin(s.phase - i * 0.55) * 11 * sc * Math.min(1, i / 3 + 0.3);
      pts.push([px, py, Math.max(6, (19 - i * 0.8)) * sc]);
    }
    // outline pass then colour pass gives a cartoon outline
    ctx.fillStyle = 'rgba(40,20,60,.85)';
    for (let i = n - 1; i >= 0; i--) { ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1], pts[i][2] + 3, 0, 7); ctx.fill(); }
    for (let i = n - 1; i >= 0; i--) {
      ctx.fillStyle = (i % 3 === 1) ? col[1] : col[0];
      ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1], pts[i][2], 0, 7); ctx.fill();
    }
    // spots on the back
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    for (let i = 1; i < n; i += 2) { ctx.beginPath(); ctx.arc(pts[i][0] - 2, pts[i][1] - pts[i][2] * 0.4, pts[i][2] * 0.3, 0, 7); ctx.fill(); }
    // tail rattle for the desert boss / little tail tip
    const tl = pts[n - 1];
    ctx.fillStyle = s.rattle ? '#e8b04a' : col[0];
    ctx.beginPath(); ctx.arc(tl[0] + 6 * sc, tl[1] + (s.rattle ? Math.sin(t * 30) * 3 : 0), 5 * sc, 0, 7); ctx.fill();
    head(ctx, x0, y0, sc, col, t, s, opt);
    if (s.power) { // golden snake carries a power-up on its back
      const p = pts[Math.min(4, n - 1)];
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(p[0], p[1] - 30, 17, 0, 7); ctx.fill();
      powerIcon(ctx, s.power, p[0], p[1] - 30, 13);
      for (let k = 0; k < 3; k++) star(ctx, p[0] - 30 + k * 30, p[1] - 52 + Math.sin(t * 5 + k) * 5, 5, '#fff', null, t);
    }
    if (s.frozen) {
      ctx.fillStyle = 'rgba(165,216,255,.45)';
      for (let i = 0; i < n; i += 2) { ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1], pts[i][2] + 4, 0, 7); ctx.fill(); }
    }
    return pts;
  }

  function head(ctx, hx, hy, sc, col, t, s, opt) {
    const seed = s.seed || 0;
    ctx.fillStyle = 'rgba(40,20,60,.85)';
    ctx.beginPath(); ctx.ellipse(hx, hy, 31 * sc, 27 * sc, 0, 0, 7); ctx.fill();
    ctx.fillStyle = col[0];
    ctx.beginPath(); ctx.ellipse(hx, hy, 28 * sc, 24 * sc, 0, 0, 7); ctx.fill();
    ctx.fillStyle = col[1];
    ctx.beginPath(); ctx.ellipse(hx - 4 * sc, hy + 9 * sc, 18 * sc, 10 * sc, 0, 0, 7); ctx.fill();
    // tongue flick
    if (Math.sin(t * 3 + seed) > 0.75) {
      ctx.strokeStyle = '#e03131'; ctx.lineWidth = 3 * sc; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hx - 26 * sc, hy + 8 * sc); ctx.lineTo(hx - 40 * sc, hy + 8 * sc);
      ctx.lineTo(hx - 46 * sc, hy + 3 * sc); ctx.moveTo(hx - 40 * sc, hy + 8 * sc); ctx.lineTo(hx - 46 * sc, hy + 13 * sc); ctx.stroke();
    }
    // big friendly eyes, blinking now and then
    const blink = ((t + seed) % 3.7) < 0.13;
    [[-9, -10], [11, -12]].forEach(([ex, ey]) => {
      const X = hx + ex * sc, Y = hy + ey * sc;
      if (blink) { ctx.strokeStyle = '#2b1b3a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X - 8 * sc, Y); ctx.lineTo(X + 8 * sc, Y); ctx.stroke(); return; }
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X, Y, 10 * sc, 0, 7); ctx.fill();
      ctx.strokeStyle = '#2b1b3a'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#2b1b3a'; ctx.beginPath(); ctx.arc(X - 3 * sc, Y + 1 * sc, 5 * sc, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X - 5 * sc, Y - 1 * sc, 1.8 * sc, 0, 7); ctx.fill();
    });
    // rosy cheeks + smile
    ctx.fillStyle = 'rgba(255,120,150,.6)';
    ctx.beginPath(); ctx.arc(hx - 18 * sc, hy + 4 * sc, 4.5 * sc, 0, 7); ctx.arc(hx + 16 * sc, hy + 2 * sc, 4.5 * sc, 0, 7); ctx.fill();
    ctx.strokeStyle = '#2b1b3a'; ctx.lineWidth = 2.5 * sc; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(hx - 8 * sc, hy + 3 * sc, 9 * sc, 0.3, Math.PI - 0.5); ctx.stroke();
    if (opt.crown) {
      ctx.fillStyle = '#ffd43b'; ctx.strokeStyle = '#e67700'; ctx.lineWidth = 2;
      ctx.beginPath(); const cy = hy - 24 * sc;
      ctx.moveTo(hx - 15 * sc, cy); ctx.lineTo(hx - 17 * sc, cy - 18 * sc); ctx.lineTo(hx - 7 * sc, cy - 8 * sc); ctx.lineTo(hx, cy - 22 * sc);
      ctx.lineTo(hx + 7 * sc, cy - 8 * sc); ctx.lineTo(hx + 17 * sc, cy - 18 * sc); ctx.lineTo(hx + 15 * sc, cy); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff6b6b'; ctx.beginPath(); ctx.arc(hx, cy - 5 * sc, 3 * sc, 0, 7); ctx.fill();
    }
    if (opt.dim) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(hx, hy, 29 * sc, 25 * sc, 0, 0, 7); ctx.fill(); }
  }

  /* Boss: one big body with three necks, each head carrying one part of a long word. */
  function boss(ctx, b, t) {
    const sc = 1.25;
    const col = PALETTE[b.color % PALETTE.length];
    const bx = b.x + 150, by = 275;
    // big coiled body
    const n = 16, pts = [];
    for (let i = 0; i < n; i++) pts.push([bx + i * 20, by + 40 + Math.sin(b.phase - i * 0.45) * 26, Math.max(12, 40 - i * 1.7)]);
    ctx.fillStyle = 'rgba(40,20,60,.85)';
    for (let i = n - 1; i >= 0; i--) { ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1], pts[i][2] + 4, 0, 7); ctx.fill(); }
    for (let i = n - 1; i >= 0; i--) { ctx.fillStyle = i % 3 === 1 ? col[1] : col[0]; ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1], pts[i][2], 0, 7); ctx.fill(); }
    const tl = pts[n - 1];
    if (b.rattle) { ctx.fillStyle = '#e8b04a'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(tl[0] + 12 + k * 10, tl[1] + Math.sin(t * 30) * 4, 6, 9, 0, 0, 7); ctx.fill(); } }
    // necks + heads
    const heads = [];
    b.segs.forEach((seg, i) => {
      const hy = SS.R.LANES[i] + Math.sin(t * 2 + i) * 6;
      const hx = b.x + (b.shake > 0 && i === b.segIdx ? Math.sin(t * 60) * 8 : 0) + i * 10;
      if (i < b.segIdx) return; // this head has been poofed already
      ctx.strokeStyle = 'rgba(40,20,60,.85)'; ctx.lineWidth = 30; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bx, by + 30); ctx.quadraticCurveTo(hx + 80, hy + 10, hx + 18, hy); ctx.stroke();
      ctx.strokeStyle = col[0]; ctx.lineWidth = 23;
      ctx.beginPath(); ctx.moveTo(bx, by + 30); ctx.quadraticCurveTo(hx + 80, hy + 10, hx + 18, hy); ctx.stroke();
      head(ctx, hx, hy, sc, col, t, { seed: i * 1.3 }, { crown: true, dim: i !== b.segIdx });
      heads.push({ i, x: hx, y: hy });
    });
    if (b.frozen) { ctx.fillStyle = 'rgba(165,216,255,.4)'; ctx.fillRect(b.x - 50, 90, 520, 380); }
    return heads;
  }

  /* Speech bubble with the letters. Typed letters turn green; the next letter glows. */
  function bubble(ctx, cx, by, text, typed, o) {
    o = o || {};
    const fs = o.fs || (text.length === 1 ? 54 : 40);
    ctx.font = 'bold ' + fs + 'px ' + FONT;
    const chars = Array.from(text);
    const show = c => (o.upper ? c.toUpperCase() : c);
    const widths = chars.map(c => (c === ' ' ? fs * 0.6 : ctx.measureText(show(c)).width + fs * 0.08));
    const total = widths.reduce((a, b) => a + b, 0);
    const pad = fs * 0.38, w = total + pad * 2, h = fs * 1.32;
    let x = Math.max(6, Math.min(W - w - 6, cx - w / 2));
    const y = by - h;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
    ctx.fillStyle = o.gold ? '#fff9db' : '#ffffff';
    rr(ctx, x, y, w, h, 16); ctx.fill();
    ctx.restore();
    ctx.lineWidth = o.active ? 5 : 3;
    ctx.strokeStyle = o.active ? '#fab005' : (o.dim ? '#adb5bd' : '#5f3dc4');
    rr(ctx, x, y, w, h, 16); ctx.stroke();
    // little tail pointing at the head
    ctx.fillStyle = '#fff'; ctx.beginPath();
    const tx = Math.max(x + 14, Math.min(x + w - 14, cx));
    ctx.moveTo(tx - 9, y + h - 2); ctx.lineTo(tx, y + h + 12); ctx.lineTo(tx + 9, y + h - 2); ctx.fill();
    ctx.strokeStyle = o.active ? '#fab005' : (o.dim ? '#adb5bd' : '#5f3dc4'); ctx.lineWidth = o.active ? 5 : 3;
    ctx.beginPath(); ctx.moveTo(tx - 9, y + h); ctx.lineTo(tx, y + h + 12); ctx.lineTo(tx + 9, y + h); ctx.stroke();
    let px = x + pad;
    ctx.textBaseline = 'middle';
    chars.forEach((c, i) => {
      const cw = widths[i];
      if (i === typed && !o.dim) { // highlight the next letter
        ctx.fillStyle = '#fff3bf'; rr(ctx, px - 3, y + 6, cw + 6, h - 12, 8); ctx.fill();
        ctx.strokeStyle = '#fab005'; ctx.lineWidth = 2; rr(ctx, px - 3, y + 6, cw + 6, h - 12, 8); ctx.stroke();
      }
      if (c === ' ') { // visible "space" cup so kids know to press the space bar
        ctx.strokeStyle = i < typed ? '#2b8a3e' : '#868e96'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(px + 4, y + h * 0.62); ctx.lineTo(px + 4, y + h * 0.75); ctx.lineTo(px + cw - 4, y + h * 0.75); ctx.lineTo(px + cw - 4, y + h * 0.62); ctx.stroke();
      } else {
        ctx.fillStyle = i < typed ? '#2b8a3e' : (o.dim ? '#868e96' : '#2b1b3a');
        ctx.fillText(show(c), px + fs * 0.04, y + h / 2 + 2);
      }
      px += cw;
    });
    return { x, y, w, h };
  }

  /* ---------- Hero: Pip the typing robot ---------- */
  function hero(ctx, x, y, t, st) {
    st = st || {};
    const bob = Math.sin(t * 3) * 4;
    const hurt = st.hurt > 0 ? Math.sin(t * 50) * 5 : 0;
    x += hurt; y += bob;
    // tree-stump platform
    ctx.fillStyle = '#8d5a2b'; rr(ctx, x - 48, y + 52 - bob, 96, 34, 10); ctx.fill();
    ctx.fillStyle = '#c08a52'; ctx.beginPath(); ctx.ellipse(x, y + 52 - bob, 48, 12, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#8d5a2b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y + 52 - bob, 28, 6, 0, 0, 7); ctx.stroke();
    // legs
    ctx.fillStyle = '#495057'; rr(ctx, x - 20, y + 36, 12, 18, 5); ctx.fill(); rr(ctx, x + 8, y + 36, 12, 18, 5); ctx.fill();
    // body
    ctx.fillStyle = '#2b1b3a'; rr(ctx, x - 33, y - 13, 66, 56, 20); ctx.fill();
    ctx.fillStyle = st.hurt > 0 ? '#ff8787' : '#20c997'; rr(ctx, x - 30, y - 10, 60, 50, 18); ctx.fill();
    ctx.fillStyle = '#c3fae8'; rr(ctx, x - 14, y + 2, 28, 20, 6); ctx.fill();
    star(ctx, x, y + 12, 8, '#fcc419');
    // head
    ctx.fillStyle = '#2b1b3a'; rr(ctx, x - 37, y - 70, 74, 58, 22); ctx.fill();
    ctx.fillStyle = '#f1f3f5'; rr(ctx, x - 34, y - 67, 68, 52, 20); ctx.fill();
    ctx.fillStyle = '#243b55'; rr(ctx, x - 26, y - 58, 52, 32, 14); ctx.fill();
    // eyes (happy arcs when celebrating)
    ctx.strokeStyle = '#63e6be'; ctx.fillStyle = '#63e6be'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    if (st.happy > 0) {
      ctx.beginPath(); ctx.arc(x - 10, y - 38, 6, Math.PI, 0); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + 12, y - 38, 6, Math.PI, 0); ctx.stroke();
    } else {
      const blink = (t % 4) < 0.12;
      if (blink) { ctx.beginPath(); ctx.moveTo(x - 16, y - 42); ctx.lineTo(x - 4, y - 42); ctx.moveTo(x + 6, y - 42); ctx.lineTo(x + 18, y - 42); ctx.stroke(); } else { ctx.beginPath(); ctx.arc(x - 10, y - 42, 6, 0, 7); ctx.arc(x + 12, y - 42, 6, 0, 7); ctx.fill(); }
    }
    ctx.fillStyle = 'rgba(255,135,135,.7)'; ctx.beginPath(); ctx.arc(x - 26, y - 22, 5, 0, 7); ctx.arc(x + 26, y - 22, 5, 0, 7); ctx.fill();
    // antenna with glowing ball
    ctx.strokeStyle = '#2b1b3a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y - 70); ctx.lineTo(x, y - 86); ctx.stroke();
    ctx.fillStyle = 'hsl(' + ((t * 120) % 360) + ',90%,65%)'; ctx.beginPath(); ctx.arc(x, y - 90, 7, 0, 7); ctx.fill();
    // arm + magic wand (points up when casting)
    const ang = -0.5 - (st.cast > 0 ? 0.5 : 0);
    const wx = x + 30 + Math.cos(ang) * 40, wy = y + 6 + Math.sin(ang) * 40;
    ctx.strokeStyle = '#2b1b3a'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x + 26, y + 6); ctx.lineTo(wx, wy); ctx.stroke();
    ctx.strokeStyle = '#20c997'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + 26, y + 6); ctx.lineTo(wx, wy); ctx.stroke();
    star(ctx, wx + 4, wy - 4, st.cast > 0 ? 15 : 11, '#ffd43b', '#e67700', t * 2);
    if (st.shield) {
      ctx.fillStyle = 'rgba(116,192,252,.18)'; ctx.strokeStyle = 'rgba(116,192,252,.9)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x, y - 10, 82 + Math.sin(t * 4) * 3, 0, 7); ctx.fill(); ctx.stroke();
    }
    return { wandX: wx + 4, wandY: wy - 4 };
  }

  /* Power-up icons: freeze (snowflake), slow (snail), shield. */
  function powerIcon(ctx, type, x, y, r) {
    ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round';
    if (type === 'freeze') {
      ctx.strokeStyle = '#339af0'; ctx.lineWidth = r * 0.22;
      for (let i = 0; i < 3; i++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.moveTo(r * 0.6, 0); ctx.lineTo(r * 0.85, -r * 0.3); ctx.moveTo(r * 0.6, 0); ctx.lineTo(r * 0.85, r * 0.3); ctx.moveTo(-r * 0.6, 0); ctx.lineTo(-r * 0.85, -r * 0.3); ctx.moveTo(-r * 0.6, 0); ctx.lineTo(-r * 0.85, r * 0.3); ctx.stroke(); }
    } else if (type === 'slow') {
      ctx.fillStyle = '#ffa94d'; ctx.beginPath(); ctx.ellipse(-r * 0.1, r * 0.55, r, r * 0.3, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#e8590c'; ctx.beginPath(); ctx.arc(r * 0.05, 0, r * 0.62, 0, 7); ctx.fill();
      ctx.strokeStyle = '#fff3bf'; ctx.lineWidth = r * 0.14; ctx.beginPath();
      for (let a = 0; a < 12; a += 0.3) ctx.lineTo(r * 0.05 + Math.cos(a) * a * 0.045 * r, Math.sin(a) * a * 0.045 * r); ctx.stroke();
      ctx.strokeStyle = '#ffa94d'; ctx.lineWidth = r * 0.12; ctx.beginPath(); ctx.moveTo(-r * 0.8, r * 0.4); ctx.lineTo(-r * 0.95, -r * 0.2); ctx.stroke();
    } else {
      ctx.fillStyle = '#74c0fc'; ctx.strokeStyle = '#1c7ed6'; ctx.lineWidth = r * 0.15;
      ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * 0.85, -r * 0.6); ctx.lineTo(r * 0.7, r * 0.3); ctx.lineTo(0, r); ctx.lineTo(-r * 0.7, r * 0.3); ctx.lineTo(-r * 0.85, -r * 0.6); ctx.closePath(); ctx.fill(); ctx.stroke();
      star(ctx, 0, 0, r * 0.4, '#fff');
    }
    ctx.restore();
  }

  /* Sticker artwork for the sticker book (one per world). */
  function sticker(ctx, i, cx, cy, r, t) {
    t = t || 0;
    ctx.save(); ctx.translate(cx, cy);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#dee2e6'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.stroke();
    const s = r / 50;
    if (i === 0) {
      ctx.strokeStyle = '#2f9e44'; ctx.lineWidth = 6 * s; ctx.beginPath(); ctx.moveTo(0, 10 * s); ctx.lineTo(0, 42 * s); ctx.stroke();
      ctx.fillStyle = '#fcc419'; for (let k = 0; k < 10; k++) { const a = k * 0.628 + t; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 22 * s, -8 * s + Math.sin(a) * 22 * s, 11 * s, 6 * s, a, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#8d5a2b'; ctx.beginPath(); ctx.arc(0, -8 * s, 15 * s, 0, 7); ctx.fill();
    } else if (i === 1) {
      ctx.fillStyle = '#51cf66'; ctx.beginPath(); ctx.ellipse(0, 10 * s, 34 * s, 24 * s, 0, 0, 7); ctx.fill();
      [-16, 16].forEach(ex => { ctx.fillStyle = '#51cf66'; ctx.beginPath(); ctx.arc(ex * s, -14 * s, 13 * s, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex * s, -14 * s, 8 * s, 0, 7); ctx.fill(); ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.arc(ex * s, -14 * s, 4 * s, 0, 7); ctx.fill(); });
      ctx.strokeStyle = '#2b8a3e'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.arc(0, 8 * s, 16 * s, 0.3, Math.PI - 0.3); ctx.stroke();
    } else if (i === 2) {
      ctx.fillStyle = '#40c057'; rr(ctx, -12 * s, -38 * s, 24 * s, 76 * s, 12 * s); ctx.fill();
      rr(ctx, -34 * s, -16 * s, 14 * s, 32 * s, 7 * s); ctx.fill(); rr(ctx, 20 * s, -26 * s, 14 * s, 32 * s, 7 * s); ctx.fill();
      ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.arc(-5 * s, -14 * s, 3 * s, 0, 7); ctx.arc(5 * s, -14 * s, 3 * s, 0, 7); ctx.fill();
      ctx.strokeStyle = '#212529'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.arc(0, -8 * s, 6 * s, 0.3, Math.PI - 0.3); ctx.stroke();
      ctx.fillStyle = '#ff8fab'; ctx.beginPath(); ctx.arc(0, -40 * s, 6 * s, 0, 7); ctx.fill();
    } else {
      ctx.rotate(0.5);
      ctx.fillStyle = '#ff922b'; ctx.beginPath(); ctx.moveTo(-8 * s, 30 * s); ctx.lineTo(0, 48 * s + Math.sin(t * 20) * 4 * s); ctx.lineTo(8 * s, 30 * s); ctx.fill();
      ctx.fillStyle = '#e9ecef'; rr(ctx, -13 * s, -30 * s, 26 * s, 60 * s, 12 * s); ctx.fill();
      ctx.fillStyle = '#ff6b6b'; ctx.beginPath(); ctx.moveTo(-13 * s, -18 * s); ctx.quadraticCurveTo(0, -55 * s, 13 * s, -18 * s); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-13 * s, 14 * s); ctx.lineTo(-26 * s, 32 * s); ctx.lineTo(-13 * s, 28 * s); ctx.fill();
      ctx.beginPath(); ctx.moveTo(13 * s, 14 * s); ctx.lineTo(26 * s, 32 * s); ctx.lineTo(13 * s, 28 * s); ctx.fill();
      ctx.fillStyle = '#74c0fc'; ctx.beginPath(); ctx.arc(0, -6 * s, 7 * s, 0, 7); ctx.fill();
    }
    ctx.restore();
  }

  return { W, H, LANES, FONT, WORLDS, rr, star, heart, snake, boss, bubble, hero, powerIcon, sticker, rng };
})();
