/* Slither Spell — game engine: level state, spawning, typing, power-ups and the main loop. */
window.SS = window.SS || {};

SS.Game = (function () {
  const R = SS.R, W = R.W, H = R.H, LANES = R.LANES;
  const HERO_X = 95, HERO_Y = 275;
  const HIT_X = 185;          // a snake head this far left "bumps" the hero
  const PRACTICE_STOP = 300;  // in practice mode snakes wait here instead
  const SPEED_MULT = { slow: 0.7, normal: 1, fast: 1.35 };
  const PRAISE = ['Great!', 'Super!', 'Yay!', 'Wow!', 'Awesome!', 'Nice!', 'Poof!', 'You did it!', 'Brilliant!'];
  const POWERS = ['freeze', 'slow', 'shield'];
  const POWER_TEXT = { freeze: 'FREEZE!', slow: 'SLOW-MO!', shield: 'SHIELD!' };

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  let G = null;     // current level state
  let idSeq = 1;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  const rand = n => Math.floor(Math.random() * n);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const settings = () => SS.P.settings;
  const cur = s => (s.kind === 'boss' ? s.segs[s.segIdx] : s.text);

  /* Build the list of letters/words a level will use. */
  function makeQueue(L) {
    const out = [];
    if (L.type === 'letters') {
      let prev = '';
      for (let i = 0; i < L.count; i++) {
        let c; do { c = L.pool[rand(L.pool.length)]; } while (c === prev && L.pool.length > 1);
        out.push(c); prev = c;
      }
      // make sure the first two letters on level 1 are both shown (f then j)
      if (L.pool === 'fj' && out.length > 1) { out[0] = 'f'; out[1] = 'j'; }
    } else if (L.type === 'words') {
      const fit = w => w.length >= L.min && w.length <= L.max2 && /^[a-z]+$/.test(w);
      let pool = (SS.WORDS[settings().theme] || SS.WORDS.mixed).filter(fit);
      if (pool.length < 8) pool = Array.from(new Set(pool.concat(SS.WORDS.mixed.filter(fit))));
      pool = shuffle(pool.slice());
      for (let i = 0; i < L.count; i++) out.push(pool[i % pool.length]);
    } else {
      const pool = shuffle(SS.WORDS.phrases.slice());
      for (let i = 0; i < L.count; i++) out.push(pool[i % pool.length]);
    }
    return out;
  }

  function newState(levelIdx) {
    const L = SS.LEVELS[levelIdx];
    return {
      levelIdx, L, world: L.world, mode: 'intro', paused: false, t: 0,
      queue: makeQueue(L), snakes: [], parts: [], bolts: [],
      hearts: 5, maxHearts: 5, heartT: 0, restT: 0,
      defeated: 0, needed: L.count, correct: 0, errors: 0, streak: 0, wrongRow: 0,
      sf: 1, spawnT: 0.6, target: null, goldQueued: false,
      boss: null, bossDone: !L.boss, power: { freeze: 0, slow: 0, shield: false },
      hero: { hurt: 0, cast: 0, happy: 0 }, banner: null, endT: -1, spokenId: null, hint: null
    };
  }

  /* ---------- Spawning ---------- */
  function freeLane() {
    const busy = l => G.snakes.some(s => !s.dead && s.kind !== 'boss' && s.lane === l && s.x > W - 380);
    const lanes = G.L.max === 1 ? [1, 0, 2] : shuffle([0, 1, 2]);
    return lanes.find(l => !busy(l));
  }

  function spawnSnake(text, opts) {
    const lane = freeLane();
    if (lane === undefined) return false;
    G.snakes.push(Object.assign({
      id: idSeq++, kind: 'normal', text, typed: 0, x: W + 50, y: LANES[lane], lane,
      color: rand(7), seed: Math.random() * 10, phase: 0, len: 9 + Math.min(text.length, 7),
      shake: 0, errs: 0, gold: false, power: null, scale: 1
    }, opts || {}));
    return true;
  }

  function trySpawn(dt) {
    if (G.boss || G.defeated >= G.needed) { maybeSpawnBoss(); return; }
    G.spawnT -= dt;
    if (G.spawnT > 0) return;
    const alive = G.snakes.filter(s => !s.dead && !s.gold);
    const used = new Set(G.snakes.filter(s => !s.dead).map(s => cur(s)[0]));
    // golden power-up snake, earned by a streak of clean snakes
    if (G.goldQueued && !G.snakes.some(s => s.gold && !s.dead)) {
      const opts = G.L.type === 'letters' ? G.L.pool.split('') : ['go', 'yes', 'fun', 'wow', 'hop', 'zip', 'joy'];
      const txt = opts.filter(o => !used.has(o[0]))[0];
      if (txt && spawnSnake(txt, { gold: true, power: POWERS[rand(3)] })) { G.goldQueued = false; G.spawnT = 1.2; return; }
    }
    const onWay = alive.length;
    if (onWay >= G.L.max || G.defeated + onWay >= G.needed || !G.queue.length) return;
    // pick the first queued item whose first letter is not already on screen (so each key has one target)
    const qi = G.queue.findIndex(q => !used.has(q[0]));
    if (qi < 0) return;
    if (spawnSnake(G.queue[qi])) { G.queue.splice(qi, 1); G.spawnT = 2.4 / Math.max(0.6, G.sf); }
  }

  function maybeSpawnBoss() {
    if (!G.L.boss || G.boss || G.bossDone) return;
    if (G.snakes.some(s => !s.dead && !s.gold)) return;
    const B = G.L.boss;
    G.boss = { id: idSeq++, kind: 'boss', segs: B.segs.slice(), segIdx: 0, typed: 0, x: W + 40, color: [0, 4, 5, 3][G.world],
      phase: 0, shake: 0, errs: 0, rattle: G.world === 2, name: B.name };
    G.snakes.push(G.boss);
    banner('BOSS: ' + B.name.toUpperCase() + '!', '#ff6b6b', 2.2);
    SS.Sound.boss();
  }

  /* ---------- Typing ---------- */
  function alive(s) { return s && !s.dead && G.snakes.indexOf(s) >= 0; }

  function input(c) {
    if (!G || G.mode !== 'play' || G.paused || G.restT > 0) return;
    let tg = alive(G.target) ? G.target : null;
    if (!tg) {
      // lock onto the closest visible snake that starts with this letter
      const cands = G.snakes.filter(s => !s.dead && s.x < W - 30 && cur(s)[0] === c).sort((a, b) => a.x - b.x);
      if (cands.length) tg = G.target = cands[0];
    }
    if (tg && cur(tg)[tg.typed] === c) good(tg, c);
    else bad(tg, c);
  }

  function good(tg, c) {
    tg.typed++; G.correct++; G.wrongRow = 0;
    SS.Sound.correct(tg.typed);
    SS.KB.flash(c, true);
    G.hero.cast = 0.18;
    const hp = headPos(tg);
    G.bolts.push({ x: HERO_X + 55, y: HERO_Y - 40, tx: hp.x, ty: hp.y - 50, t: 0 });
    const text = cur(tg);
    if (tg.typed < text.length) return;
    if (tg.kind === 'boss' && tg.segIdx < tg.segs.length - 1) {
      // one head of the boss is done: poof it and move to the next head
      poof(hp.x, hp.y, 26);
      floatText(hp.x, hp.y - 70, PRAISE[rand(PRAISE.length)], '#ffd43b');
      SS.Sound.poof();
      tg.segIdx++; tg.typed = 0; tg.x = Math.min(W - 200, tg.x + 70);
      SS.say(cur(tg));
      return;
    }
    defeat(tg);
  }

  function bad(tg, c) {
    G.errors++; G.wrongRow++; G.streak = 0;
    G.sf = Math.max(0.45, G.sf - 0.025); // adaptive: slow down a little when it is tricky
    SS.Sound.wrong();
    SS.KB.flash(c, false);
    const near = tg || nearest();
    if (near) { near.shake = 0.35; near.errs++; }
    if (G.wrongRow === 3) { banner('Look for the glowing key!', '#fab005', 1.6); if (G.hint) SS.say(G.hint); }
  }

  function defeat(s) {
    const hp = headPos(s);
    s.dead = true;
    G.snakes = G.snakes.filter(x => x !== s);
    if (G.target === s) G.target = null;
    poof(hp.x + 60, hp.y, s.kind === 'boss' ? 120 : 45);
    floatText(hp.x, hp.y - 60, PRAISE[rand(PRAISE.length)], '#ffffff');
    SS.Sound.poof();
    G.hero.happy = 0.8;
    G.sf = Math.min(1.2, G.sf + (s.errs === 0 ? 0.04 : 0.01));
    // every 4 clean snakes in a row earns a golden power-up snake (not during the boss fight)
    if (s.errs === 0) { G.streak++; if (G.streak % 4 === 0 && s.kind !== 'boss' && G.defeated < G.needed - 1) G.goldQueued = true; }
    if (s.gold) activatePower(s.power);
    else if (s.kind === 'boss') { G.bossDone = true; G.boss = null; SS.Sound.win(); banner('BOSS DEFEATED!', '#51cf66', 2.2); }
    else G.defeated++;
    if (G.streak >= 3 && s.errs === 0 && !s.gold) floatText(HERO_X + 20, HERO_Y - 120, 'Streak ' + G.streak + '!', '#ffd43b');
  }

  function activatePower(p) {
    SS.Sound.power();
    if (p === 'freeze') G.power.freeze = 4;
    if (p === 'slow') G.power.slow = 7;
    if (p === 'shield') G.power.shield = true;
    banner(POWER_TEXT[p], '#74c0fc', 1.5);
    for (let i = 0; i < 30; i++) G.parts.push({ type: 'spark', x: HERO_X, y: HERO_Y - 30, vx: (Math.random() - 0.5) * 500, vy: (Math.random() - 0.5) * 500, life: 0.8, max: 0.8, col: '#a5d8ff', size: 6 });
  }

  function nearest() {
    const v = G.snakes.filter(s => !s.dead).sort((a, b) => a.x - b.x);
    return v[0] || null;
  }

  function headPos(s) {
    if (s.kind === 'boss') return { x: s.x + s.segIdx * 10, y: LANES[s.segIdx] };
    return { x: s.x, y: s.y };
  }

  /* ---------- Effects ---------- */
  function poof(x, y, n) {
    const cols = ['#ff6b6b', '#ffd43b', '#51cf66', '#4dabf7', '#cc5de8', '#ff922b', '#ffffff'];
    for (let i = 0; i < 8; i++) G.parts.push({ type: 'puff', x: x + (Math.random() - 0.5) * 50, y: y + (Math.random() - 0.5) * 30, vx: 0, vy: -20, life: 0.6, max: 0.6, size: 18 + Math.random() * 16, col: '#fff' });
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 150 + Math.random() * 350;
      G.parts.push({ type: 'confetti', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 200, life: 1.4, max: 1.4, col: cols[rand(cols.length)], size: 6 + Math.random() * 6, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12 });
    }
    for (let i = 0; i < 5; i++) G.parts.push({ type: 'star', x, y, vx: (Math.random() - 0.5) * 300, vy: -150 - Math.random() * 200, life: 1, max: 1, col: '#ffd43b', size: 10 });
  }
  function floatText(x, y, text, col) { G.parts.push({ type: 'text', x, y, vx: 0, vy: -50, life: 1.1, max: 1.1, text, col }); }
  function banner(text, col, dur) { G.banner = { text, col, t: 0, dur: dur || 1.6 }; }

  /* ---------- Update ---------- */
  function hit(s) {
    if (G.power.shield) {
      G.power.shield = false;
      s.x += 420; s.shake = 0.3;
      banner('Shield bounce!', '#74c0fc', 1.2); SS.Sound.power();
      return;
    }
    G.hearts--; G.streak = 0;
    G.hero.hurt = 0.5; SS.Sound.hurt();
    G.sf = Math.max(0.45, G.sf - 0.12);
    s.x += s.kind === 'boss' ? 360 : 420; // the snake bounces back and tries again (keeps typed letters)
    if (G.hearts <= 0) {
      // no "game over" for little ones: take a short rest and refill hearts
      G.restT = 3.5; G.hearts = G.maxHearts; G.sf = Math.max(0.45, G.sf * 0.8);
      G.snakes.forEach(o => { o.x = Math.max(o.x, W - 260 + Math.random() * 80); });
      banner('Rest time! Wiggle your fingers', '#ffa8a8', 3.2);
    } else floatText(HERO_X + 10, HERO_Y - 110, 'Oops! Keep going!', '#ffa8a8');
  }

  function update(dt) {
    if (!G) return;
    G.t += dt;
    // particles always animate
    G.parts.forEach(p => { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.type === 'confetti' || p.type === 'star') p.vy += 600 * dt; if (p.rot !== undefined) p.rot += p.vr * dt; });
    G.parts = G.parts.filter(p => p.life > 0);
    G.bolts.forEach(b => { b.t += dt / 0.18; });
    G.bolts = G.bolts.filter(b => { if (b.t >= 1) { G.parts.push({ type: 'spark', x: b.tx, y: b.ty, vx: 0, vy: 0, life: 0.25, max: 0.25, col: '#fff3bf', size: 16 }); return false; } return true; });
    if (G.banner) { G.banner.t += dt; if (G.banner.t > G.banner.dur) G.banner = null; }
    ['hurt', 'cast', 'happy'].forEach(k => { G.hero[k] = Math.max(0, G.hero[k] - dt); });

    if (G.mode === 'title') { demoUpdate(dt); return; }
    if (G.mode !== 'play' || G.paused) return;
    if (G.restT > 0) { G.restT -= dt; return; }

    const P = G.power;
    P.freeze = Math.max(0, P.freeze - dt); P.slow = Math.max(0, P.slow - dt);
    if (G.hearts < G.maxHearts) { G.heartT += dt; if (G.heartT > 12) { G.heartT = 0; G.hearts++; floatText(70, 70, '+1 heart', '#ff8fab'); } }

    trySpawn(dt);

    const practice = settings().practice;
    const mult = SPEED_MULT[settings().speed] || 1;
    G.snakes.forEach(s => {
      s.shake = Math.max(0, s.shake - dt);
      s.frozen = P.freeze > 0;
      if (P.freeze > 0) return;
      let v = (s.kind === 'boss' ? G.L.boss.speed : G.L.speed) * mult * G.sf * (P.slow > 0 ? 0.45 : 1) * (s.gold ? 0.85 : 1);
      if (s.x > W - 70) v = Math.max(v, 140); // slide on-screen quickly
      const stop = practice ? PRACTICE_STOP + (s.kind === 'boss' ? 0 : 0) : -999;
      s.x = Math.max(stop, s.x - v * dt);
      s.phase += dt * (3 + v / 15);
      if (!practice && s.x < HIT_X) hit(s);
    });

    // hint = next key the child should press
    const tg = alive(G.target) ? G.target : null;
    let hs = tg || G.snakes.filter(s => !s.dead && s.x < W - 30).sort((a, b) => a.x - b.x)[0] || null;
    G.hint = hs ? cur(hs)[hs.typed] : null;
    SS.KB.highlight(G.hint);
    if (hs && hs.id !== G.spokenId && hs.typed === 0) { G.spokenId = hs.id; SS.say(cur(hs)); }

    // level complete?
    if (G.endT < 0 && G.defeated >= G.needed && G.bossDone && !G.snakes.some(s => !s.dead && !s.gold)) {
      G.endT = 1.3;
      G.snakes.forEach(s => poof(s.x, s.y, 20)); G.snakes = [];
      SS.Sound.win();
    }
    if (G.endT > 0) { G.endT -= dt; if (G.endT <= 0) finishLevel(); }
  }

  function finishLevel() {
    G.mode = 'end';
    const acc = G.correct / Math.max(1, G.correct + G.errors);
    const stars = acc >= 0.9 ? 3 : acc >= 0.7 ? 2 : 1; // always at least one star: never a failure
    SS.KB.highlight(null);
    SS.UI.levelComplete({ levelIdx: G.levelIdx, stars, acc, letters: G.correct, boss: !!G.L.boss });
  }

  /* Title-screen demo: snakes wiggle across the garden. */
  function demoUpdate(dt) {
    G.snakes.forEach(s => { s.x -= 40 * dt; s.phase += dt * 5; if (s.x < 260) s.x = W + 80 + Math.random() * 100; });
  }

  /* ---------- Draw ---------- */
  function draw() {
    if (!G) return;
    const t = G.t;
    ctx.clearRect(0, 0, W, H);
    R.WORLDS[G.world].draw(ctx, t);
    const upper = settings().upper;
    const list = G.snakes.filter(s => !s.dead).sort((a, b) => (a.kind === 'boss' ? -1 : a.y - b.y));
    const bubbles = [];
    list.forEach(s => {
      if (s.kind === 'boss') {
        const heads = R.boss(ctx, s, t);
        heads.forEach(h => bubbles.push({ x: h.x, by: h.y - 40, text: s.segs[h.i], typed: h.i === s.segIdx ? s.typed : 0, active: h.i === s.segIdx, dim: h.i !== s.segIdx }));
      } else {
        R.snake(ctx, s, t);
        bubbles.push({ x: s.x, by: s.y - 34, text: s.text, typed: s.typed, active: G.target === s || (G.hint && !G.target && nearest() === s), gold: s.gold });
      }
    });
    R.hero(ctx, HERO_X, HERO_Y, t, { hurt: G.hero.hurt, cast: G.hero.cast, happy: G.hero.happy, shield: G.power.shield });
    // magic bolts from the wand
    G.bolts.forEach(b => {
      const x = b.x + (b.tx - b.x) * b.t, y = b.y + (b.ty - b.y) * b.t - Math.sin(b.t * Math.PI) * 40;
      ctx.fillStyle = 'rgba(255,212,59,.35)'; ctx.beginPath(); ctx.arc(x, y, 16, 0, 7); ctx.fill();
      R.star(ctx, x, y, 10, '#ffd43b', '#fff', b.t * 8);
    });
    bubbles.forEach(b => R.bubble(ctx, b.x, b.by, b.text, b.typed, { upper, active: b.active, dim: b.dim, gold: b.gold }));
    drawParts();
    if (G.mode !== 'title') drawHUD();
    if (G.banner) drawBanner();
    if (G.restT > 0) { ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(0, 0, W, H); }
    if (G.power.freeze > 0) { ctx.fillStyle = 'rgba(165,216,255,.12)'; ctx.fillRect(0, 0, W, H); }
  }

  function drawParts() {
    G.parts.forEach(p => {
      const a = Math.max(0, p.life / p.max);
      ctx.globalAlpha = Math.min(1, a * 1.5);
      if (p.type === 'confetti') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col; ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); ctx.restore(); }
      else if (p.type === 'puff') { ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.6 - a), 0, 7); ctx.fill(); }
      else if (p.type === 'star') R.star(ctx, p.x, p.y, p.size, p.col, '#fff', p.life * 6);
      else if (p.type === 'spark') { ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * a, 0, 7); ctx.fill(); }
      else if (p.type === 'text') {
        ctx.font = 'bold 34px ' + R.FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(43,27,58,.9)'; ctx.strokeText(p.text, p.x, p.y); ctx.fillStyle = p.col; ctx.fillText(p.text, p.x, p.y);
        ctx.textAlign = 'left';
      }
      ctx.globalAlpha = 1;
    });
  }

  function pill(x, y, w, h) { ctx.fillStyle = 'rgba(43,27,58,.62)'; R.rr(ctx, x, y, w, h, h / 2); ctx.fill(); }

  function drawHUD() {
    // hearts (or practice badge)
    if (settings().practice) {
      pill(12, 10, 150, 38); ctx.fillStyle = '#c3fae8'; ctx.font = 'bold 20px ' + R.FONT; ctx.textBaseline = 'middle'; ctx.fillText('Practice mode', 26, 30);
    } else {
      pill(12, 10, 176, 38);
      for (let i = 0; i < G.maxHearts; i++) R.heart(ctx, 36 + i * 32, 16, 26, i < G.hearts ? '#ff6b8a' : 'rgba(255,255,255,.25)');
    }
    // level name
    ctx.font = 'bold 22px ' + R.FONT; ctx.textBaseline = 'middle';
    const name = 'World ' + (G.world + 1) + ' · ' + G.L.name;
    const tw = ctx.measureText(name).width + 36;
    pill(W / 2 - tw / 2, 10, tw, 38); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(name, W / 2, 30); ctx.textAlign = 'left';
    // progress
    pill(W - 232, 10, 220, 38);
    const done = G.L.boss ? (G.defeated + (G.boss ? G.boss.segIdx : 0) + (G.bossDone ? G.L.boss.segs.length : 0)) : G.defeated;
    const total = G.needed + (G.L.boss ? G.L.boss.segs.length : 0);
    ctx.fillStyle = 'rgba(255,255,255,.25)'; R.rr(ctx, W - 214, 22, 140, 14, 7); ctx.fill();
    ctx.fillStyle = '#69db7c'; R.rr(ctx, W - 214, 22, Math.max(14, 140 * done / total), 14, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 20px ' + R.FONT; ctx.fillText(done + '/' + total, W - 64, 30);
    // active power-ups
    let px = 24;
    const P = G.power;
    [['freeze', P.freeze / 4], ['slow', P.slow / 7], ['shield', P.shield ? 1 : 0]].forEach(([k, f]) => {
      if (f <= 0) return;
      pill(px - 12, 56, 48, 48); R.powerIcon(ctx, k, px + 12, 80, 14);
      ctx.strokeStyle = '#74c0fc'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(px + 12, 80, 21, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); ctx.stroke();
      px += 56;
    });
    if (G.streak >= 2) { pill(196, 12, 128, 34); ctx.fillStyle = '#ffd43b'; ctx.font = 'bold 18px ' + R.FONT; ctx.fillText('Streak x' + G.streak, 212, 30); }
  }

  function drawBanner() {
    const b = G.banner, k = Math.min(1, b.t * 6), s = 0.6 + 0.4 * k + Math.sin(b.t * 10) * 0.02 * (1 - k);
    ctx.save(); ctx.translate(W / 2, 190); ctx.scale(s, s);
    ctx.font = 'bold 52px ' + R.FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.globalAlpha = Math.min(1, (b.dur - b.t) * 3);
    ctx.lineWidth = 10; ctx.strokeStyle = '#2b1b3a'; ctx.strokeText(b.text, 0, 0);
    ctx.fillStyle = b.col; ctx.fillText(b.text, 0, 0);
    ctx.restore(); ctx.globalAlpha = 1;
  }

  /* ---------- Loop & input ---------- */
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    try { update(dt); draw(); } catch (e) { console.error(e); }
    requestAnimationFrame(frame);
  }

  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    SS.Sound.unlock();
    if (e.key === 'Escape') { e.preventDefault(); SS.UI.togglePause(); return; }
    if (SS.UI.handleKey(e)) return;
    if (!G || G.mode !== 'play' || G.paused) return;
    let k = e.key; if (k === 'Spacebar') k = ' ';
    if (k.length !== 1) return;
    e.preventDefault();
    input(k.toLowerCase());
  });

  return {
    start() { requestAnimationFrame(frame); },
    title() {
      G = newState(0); G.mode = 'title';
      G.snakes = [
        { id: idSeq++, kind: 'normal', text: 'cat', typed: 1, x: 640, y: LANES[0], lane: 0, color: 0, seed: 1, phase: 0, len: 12, shake: 0, errs: 0 },
        { id: idSeq++, kind: 'normal', text: 'f', typed: 0, x: 900, y: LANES[1], lane: 1, color: 1, seed: 2, phase: 1, len: 11, shake: 0, errs: 0 },
        { id: idSeq++, kind: 'normal', text: 'sun', typed: 0, x: 1100, y: LANES[2], lane: 2, color: 2, seed: 3, phase: 2, len: 12, shake: 0, errs: 0 }
      ];
      SS.KB.highlight(null);
    },
    load(levelIdx) { G = newState(levelIdx); SS.KB.highlight(null); return G.L; },
    play() { if (G) { G.mode = 'play'; G.paused = false; } },
    setPaused(p) { if (G && G.mode === 'play') G.paused = p; },
    isPlaying() { return !!G && G.mode === 'play'; },
    isPaused() { return !!G && G.paused; },
    input,
    state() { return G; }
  };
})();
