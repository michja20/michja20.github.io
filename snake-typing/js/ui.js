/* Slither Spell — menus, overlays, settings and saved progress (localStorage). */
window.SS = window.SS || {};

SS.UI = (function () {
  const KEY = 'slitherSpell.v1';
  const DEFAULTS = { unlocked: 0, stars: {}, stickers: [],
    settings: { speed: 'normal', practice: false, upper: false, theme: 'mixed', sound: true, speak: true, hints: true } };
  const $ = id => document.getElementById(id);
  const ov = $('overlay');
  let screen = null;      // which overlay is open
  let primary = null;     // action for the Enter key
  let resetArmed = false;

  /* ---------- storage ---------- */
  function load() {
    let p = {};
    try { p = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { p = {}; }
    return { unlocked: p.unlocked | 0, stars: p.stars || {}, stickers: p.stickers || [],
      settings: Object.assign({}, DEFAULTS.settings, p.settings || {}) };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(SS.P)); } catch (e) { /* private mode: ignore */ } }
  SS.P = load();

  function totalStars() { return Object.values(SS.P.stars).reduce((a, b) => a + b, 0); }
  function refreshTop() {
    $('totalStars').textContent = totalStars();
    $('btnSound').textContent = 'Sound: ' + (SS.P.settings.sound ? 'on' : 'off');
    $('btnSound').setAttribute('aria-pressed', SS.P.settings.sound ? 'true' : 'false');
  }
  function applySettings() {
    const s = SS.P.settings;
    SS.Sound.setEnabled(s.sound);
    SS.KB.setUpper(s.upper);
    SS.KB.setHints(s.hints);
    refreshTop();
  }

  const starSVG = (on, big) => '<svg class="star-svg' + (on ? ' on' : '') + '" viewBox="0 0 50 50" width="' + (big ? 64 : 22) + '" height="' + (big ? 64 : 22) + '"><polygon points="25,3 31,18 47,19 35,30 39,46 25,37 11,46 15,30 3,19 19,18"/></svg>';

  /* ---------- overlay helpers ---------- */
  function show(name, html, enterAction) {
    screen = name; primary = enterAction || null;
    ov.innerHTML = '<div class="card card-' + name + '">' + html + '</div>';
    ov.classList.add('open');
    ov.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => { SS.Sound.unlock(); SS.Sound.click(); act(b.dataset.act, b); }));
  }
  function hide() { screen = null; primary = null; ov.classList.remove('open'); ov.innerHTML = ''; }

  function act(a, el) {
    if (a === 'play') return startLevel(Math.min(SS.P.unlocked, SS.LEVELS.length - 1));
    if (a === 'map') return showMap();
    if (a === 'go') { hide(); SS.Game.play(); return; }
    if (a === 'level') return startLevel(+el.dataset.i);
    if (a === 'next') return startLevel(+el.dataset.i);
    if (a === 'resume') { hide(); SS.Game.setPaused(false); return; }
    if (a === 'settings') return showSettings();
    if (a === 'stickers') return showStickers();
    if (a === 'about') return showAbout();
    if (a === 'title') return showTitle();
    if (a === 'back') return backFromMenu();
    if (a === 'set') {
      const k = el.dataset.k; let v = el.dataset.v;
      if (v === 'true') v = true; else if (v === 'false') v = false;
      SS.P.settings[k] = v; save(); applySettings(); showSettings(); return;
    }
    if (a === 'reset') {
      if (!resetArmed) { resetArmed = true; el.textContent = 'Tap again to erase all progress'; return; }
      resetArmed = false;
      const keep = SS.P.settings; SS.P = JSON.parse(JSON.stringify(DEFAULTS)); SS.P.settings = keep; save(); refreshTop(); showSettings();
    }
  }

  /* After closing a menu, go back to the game if one is paused, otherwise to the title. */
  function backFromMenu() {
    if (SS.Game.isPlaying() && SS.Game.isPaused()) return showPause();
    showTitle();
  }

  /* ---------- screens ---------- */
  function showTitle() {
    SS.Game.title();
    show('title',
      '<h1 class="big-title">Slither Spell</h1>' +
      '<p class="sub">Silly snakes are sliding in! Type their letters to <b>poof</b> them with Pip the robot\'s magic wand.</p>' +
      '<div class="row"><button class="btn btn-go" data-act="play">' + (SS.P.unlocked > 0 ? 'Keep playing' : 'Play!') + '</button>' +
      '<button class="btn" data-act="map">Level map</button></div>' +
      '<div class="row small"><button class="btn btn-s" data-act="stickers">Stickers</button><button class="btn btn-s" data-act="settings">Grown-ups</button><button class="btn btn-s" data-act="about">How to play</button></div>' +
      '<p class="tiny">Press <kbd>Enter</kbd> to start · Made for poidh bounty #1573</p>',
      () => act('play'));
  }

  function showMap() {
    SS.Game.title();
    let html = '<h2>Level map</h2><div class="map">';
    SS.R.WORLDS.forEach((w, wi) => {
      html += '<div class="world w' + wi + '"><div class="world-name">World ' + (wi + 1) + ': ' + w.name + '</div><div class="lv-row">';
      SS.LEVELS.forEach((L, i) => {
        if (L.world !== wi) return;
        const locked = i > SS.P.unlocked, st = SS.P.stars[i] || 0;
        html += '<button class="lv' + (L.boss ? ' lv-boss' : '') + (locked ? ' locked' : '') + '" ' + (locked ? 'disabled' : 'data-act="level" data-i="' + i + '"') + ' title="' + L.name + '">' +
          '<span class="lv-n">' + (L.boss ? 'BOSS' : (i + 1)) + '</span><span class="lv-name">' + L.name.replace('Boss: ', '') + '</span>' +
          '<span class="lv-stars">' + [1, 2, 3].map(k => starSVG(k <= st)).join('') + '</span></button>';
      });
      html += '</div></div>';
    });
    html += '</div><div class="row"><button class="btn" data-act="back">Back</button></div>';
    show('map', html, () => act('play'));
  }

  function startLevel(i) {
    const L = SS.Game.load(i);
    const w = SS.R.WORLDS[L.world];
    const what = L.type === 'letters' ? 'Letters: <b class="mono">' + L.pool.split('').join(' ') + '</b>' :
      L.type === 'words' ? 'Words with ' + (L.min === L.max2 ? L.min : L.min + '–' + L.max2) + ' letters' : 'Short phrases with spaces';
    show('intro',
      '<div class="tag">World ' + (L.world + 1) + ' · ' + w.name + ' · Level ' + (i + 1) + '</div>' +
      '<h2>' + L.name + '</h2><p class="sub">' + L.intro + '</p><p class="what">' + what + '</p>' +
      '<div class="row"><button class="btn btn-go" data-act="go">Go!</button><button class="btn btn-s" data-act="map">Map</button></div>' +
      '<p class="tiny">Press <kbd>Enter</kbd> or tap Go</p>',
      () => act('go'));
  }

  function levelComplete(r) {
    const prev = SS.P.stars[r.levelIdx] || 0;
    SS.P.stars[r.levelIdx] = Math.max(prev, r.stars);
    SS.P.unlocked = Math.max(SS.P.unlocked, Math.min(SS.LEVELS.length - 1, r.levelIdx + 1));
    const L = SS.LEVELS[r.levelIdx];
    let stickerHtml = '';
    if (r.boss) {
      const sIdx = L.world;
      const isNew = SS.P.stickers.indexOf(sIdx) < 0;
      if (isNew) SS.P.stickers.push(sIdx);
      stickerHtml = '<div class="sticker-win"><canvas id="stickerWin" width="140" height="140"></canvas><div>' + (isNew ? 'New sticker: ' : 'Sticker: ') + '<b>' + SS.STICKERS[sIdx] + '</b></div></div>';
    }
    save(); refreshTop();
    const last = r.levelIdx >= SS.LEVELS.length - 1;
    const cheer = r.stars === 3 ? 'Amazing typing!' : r.stars === 2 ? 'Great job!' : 'You did it! Practice makes perfect.';
    show('end',
      '<h2>' + (last ? 'You beat Slither Spell!' : 'Level complete!') + '</h2>' +
      '<div class="stars-big">' + [1, 2, 3].map(k => starSVG(k <= r.stars, true)).join('') + '</div>' +
      '<p class="sub">' + cheer + '</p>' +
      '<p class="what">' + r.letters + ' letters typed · ' + Math.round(r.acc * 100) + '% on target</p>' + stickerHtml +
      '<div class="row">' + (last ? '' : '<button class="btn btn-go" data-act="next" data-i="' + (r.levelIdx + 1) + '">Next level</button>') +
      '<button class="btn btn-s" data-act="level" data-i="' + r.levelIdx + '">Play again</button><button class="btn btn-s" data-act="map">Map</button></div>',
      () => (last ? showMap() : startLevel(r.levelIdx + 1)));
    const c = $('stickerWin');
    if (c) { const cx = c.getContext('2d'); let t0 = performance.now(); (function spin() { if (!document.body.contains(c)) return; const t = (performance.now() - t0) / 1000; cx.clearRect(0, 0, 140, 140); SS.R.sticker(cx, L.world, 70, 70, 60, t); requestAnimationFrame(spin); })(); }
  }

  function showPause() {
    show('pause',
      '<h2>Paused</h2><p class="sub">Take a break! The snakes will wait for you.</p>' +
      '<div class="row"><button class="btn btn-go" data-act="resume">Keep playing</button><button class="btn btn-s" data-act="map">Map</button><button class="btn btn-s" data-act="settings">Grown-ups</button></div>' +
      '<p class="tiny">Press <kbd>Enter</kbd> or <kbd>Esc</kbd> to continue</p>',
      () => act('resume'));
  }

  function togglePause() {
    if (screen === 'pause') { act('resume'); return; }
    if (SS.Game.isPlaying() && !screen) { SS.Game.setPaused(true); showPause(); }
  }

  function opt(k, v, label) {
    const on = SS.P.settings[k] === v;
    return '<button class="seg' + (on ? ' on' : '') + '" data-act="set" data-k="' + k + '" data-v="' + v + '" aria-pressed="' + on + '">' + label + '</button>';
  }
  function showSettings() {
    const r = (title, help, btns) => '<div class="set-row"><div><div class="set-t">' + title + '</div><div class="set-h">' + help + '</div></div><div class="segs">' + btns + '</div></div>';
    show('settings',
      '<h2>Grown-ups corner</h2><div class="settings">' +
      r('Snake speed', 'Snakes also slow down by themselves when your child finds it tricky.', opt('speed', 'slow', 'Slow') + opt('speed', 'normal', 'Normal') + opt('speed', 'fast', 'Fast')) +
      r('Practice mode', 'No hearts at all: snakes stop and wait until they are typed.', opt('practice', false, 'Off') + opt('practice', true, 'On')) +
      r('Letters look like', 'Lower case is easier to read for most beginners.', opt('upper', false, 'abc') + opt('upper', true, 'ABC')) +
      r('Word theme', 'Which words the snakes carry in word levels.', opt('theme', 'mixed', 'Mixed') + opt('theme', 'animals', 'Animals') + opt('theme', 'colours', 'Colours') + opt('theme', 'food', 'Food')) +
      r('Sound effects', 'Cheerful beeps made by the browser, no downloads.', opt('sound', true, 'On') + opt('sound', false, 'Off')) +
      r('Read words aloud', 'Uses the device voice to say each new letter or word.', opt('speak', true, 'On') + opt('speak', false, 'Off')) +
      r('Finger hints', 'Coloured keys and glowing fingers show which finger to use.', opt('hints', true, 'On') + opt('hints', false, 'Off')) +
      '</div><div class="row"><button class="btn" data-act="back">Done</button><button class="btn btn-s btn-warn" data-act="reset">Reset progress</button></div>' +
      '<p class="tiny">Progress is saved only in this browser. No accounts, no ads, no tracking.</p>',
      () => act('back'));
  }

  function showStickers() {
    let html = '<h2>Sticker book</h2><p class="sub">Beat each world\'s boss snake to win its sticker.</p><div class="stickers">';
    SS.STICKERS.forEach((n, i) => {
      const has = SS.P.stickers.indexOf(i) >= 0;
      html += '<div class="sticker' + (has ? '' : ' missing') + '"><canvas data-s="' + i + '" width="120" height="120"></canvas><div>' + (has ? n : '???') + '</div></div>';
    });
    html += '</div><p class="what">Stars collected: <b>' + totalStars() + '</b> of ' + SS.LEVELS.length * 3 + '</p><div class="row"><button class="btn" data-act="back">Back</button></div>';
    show('stickers', html, () => act('back'));
    ov.querySelectorAll('canvas[data-s]').forEach(c => {
      const i = +c.dataset.s, cx = c.getContext('2d');
      SS.R.sticker(cx, i, 60, 60, 52, 0);
      if (SS.P.stickers.indexOf(i) < 0) { cx.globalCompositeOperation = 'source-atop'; cx.fillStyle = '#ced4da'; cx.fillRect(0, 0, 120, 120); cx.globalCompositeOperation = 'source-over'; }
    });
  }

  function showAbout() {
    show('about',
      '<h2>How to play</h2><ol class="how">' +
      '<li>Rest your fingers on the home row: pointers on <b>F</b> and <b>J</b> (feel the bumps).</li>' +
      '<li>A snake slides in carrying a letter or word. Type it! Each right letter turns <span class="green">green</span> and Pip zaps a magic star.</li>' +
      '<li>The glowing key and the coloured finger show you what to press next.</li>' +
      '<li>Finish the word and the snake goes <b>poof</b> into confetti.</li>' +
      '<li>Four clean snakes in a row bring a <b>golden snake</b> with a power-up: Freeze, Slow-mo or Shield.</li>' +
      '<li>If a snake bumps Pip you lose a heart, but hearts come back, and if they run out you just take a little rest. No game over!</li>' +
      '<li>Beat the three-headed boss at the end of each world to win a sticker.</li></ol>' +
      '<p class="tiny">Slither Spell is free and open source (MIT). Built for <a href="https://poidh.xyz/base/bounty/1573" target="_blank" rel="noopener">poidh bounty #1573</a>. Works offline, no tracking.</p>' +
      '<div class="row"><button class="btn" data-act="back">Back</button></div>',
      () => act('back'));
  }

  /* Overlays use Enter/Space for their main button; returns true if the key was handled. */
  function handleKey(e) {
    if (!screen) return false;
    if ((e.key === 'Enter' || e.key === ' ') && primary) {
      if (document.activeElement && document.activeElement.tagName === 'BUTTON' && ov.contains(document.activeElement)) return true; // let the focused button click
      e.preventDefault(); const p = primary; p(); return true;
    }
    return true;
  }

  /* ---------- wiring ---------- */
  function init() {
    SS.KB.build($('keyboard'), k => {
      SS.Sound.unlock();
      if (screen) { if (k === ' ' && primary) primary(); return; }
      SS.Game.input(k);
    });
    $('handLeft').innerHTML = SS.KB.handSVG('L');
    $('handRight').innerHTML = SS.KB.handSVG('R');
    $('btnMap').onclick = () => { SS.Sound.unlock(); if (SS.Game.isPlaying()) SS.Game.setPaused(true); showMap(); };
    $('btnStickers').onclick = () => { SS.Sound.unlock(); if (SS.Game.isPlaying()) SS.Game.setPaused(true); showStickers(); };
    $('btnSettings').onclick = () => { SS.Sound.unlock(); if (SS.Game.isPlaying()) SS.Game.setPaused(true); showSettings(); };
    $('btnAbout').onclick = () => { SS.Sound.unlock(); if (SS.Game.isPlaying()) SS.Game.setPaused(true); showAbout(); };
    $('btnPause').onclick = () => { SS.Sound.unlock(); togglePause(); };
    $('btnSound').onclick = () => { SS.P.settings.sound = !SS.P.settings.sound; save(); applySettings(); SS.Sound.unlock(); SS.Sound.click(); };
    // pause automatically when the tab is hidden
    document.addEventListener('visibilitychange', () => { if (document.hidden && SS.Game.isPlaying() && !screen) togglePause(); });
    applySettings();
    SS.Game.start();
    showTitle();
  }

  return { init, levelComplete, togglePause, handleKey, startLevel, showTitle, hide };
})();

SS.UI.init();
