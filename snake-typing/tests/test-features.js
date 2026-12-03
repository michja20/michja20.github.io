// Feature checks: hits/hearts/rest, power-ups, practice mode, pause, tap keyboard, settings persistence.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const file = 'file://' + path.resolve(process.argv[2]);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  const errors = [], out = {};
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto(file); await page.waitForTimeout(400);
  const ev = (f, a) => page.evaluate(f, a);

  // 1) hearts: let snakes reach the hero without typing
  await ev(() => { SS.UI.startLevel(2); }); await page.keyboard.press('Enter');
  await ev(() => { const G = SS.Game.state(); G.spawnT = 0; });
  await page.waitForTimeout(400);
  await ev(() => { const G = SS.Game.state(); G.snakes.forEach(s => s.x = 180); });
  await page.waitForTimeout(200);
  out.afterHit = await ev(() => { const G = SS.Game.state(); return { hearts: G.hearts, snakesStill: G.snakes.length, xs: G.snakes.map(s => Math.round(s.x)) }; });
  // drain hearts -> rest time (no game over)
  out.heartSeq = [];
  for (let i = 0; i < 4; i++) { await ev(() => { const G = SS.Game.state(); G.snakes.forEach(s => s.x = 180); }); await page.waitForTimeout(60); out.heartSeq.push(await ev(() => SS.Game.state().hearts)); }
  out.rest = await ev(() => { const G = SS.Game.state(); return { hearts: G.hearts, restT: +G.restT.toFixed(2), mode: G.mode, sf: +G.sf.toFixed(2), banner: G.banner && G.banner.text }; });
  await page.screenshot({ path: '/tmp/rest.png' });

  // 2) wrong key: shake, no progress lost
  await ev(() => { SS.UI.startLevel(6); }); await page.keyboard.press('Enter');
  await ev(() => { SS.Game.state().spawnT = 0; }); await page.waitForTimeout(600);
  await ev(() => SS.Game.state().snakes.forEach(s => s.x = 700));
  const h = await ev(() => SS.Game.state().hint);
  await page.keyboard.press(h);
  const before = await ev(() => { const G = SS.Game.state(); return G.target && G.target.typed; });
  await page.keyboard.press(h === 'q' ? 'z' : 'q');
  out.wrong = await ev(() => { const G = SS.Game.state(); return { typed: G.target && G.target.typed, shake: G.target && G.target.shake > 0, errors: G.errors }; });
  out.wrong.typedBefore = before;

  // 3) gold snake + power-ups
  for (const p of ['freeze', 'slow', 'shield']) {
    await ev(() => { SS.UI.startLevel(1); }); await page.keyboard.press('Enter');
    await ev(p => { const G = SS.Game.state(); G.snakes.push({ id: 999, kind: 'normal', text: 'k', typed: 0, x: 600, y: 275, lane: 1, color: 2, seed: 1, phase: 0, len: 10, shake: 0, errs: 0, gold: true, power: p, scale: 1 }); }, p);
    await page.waitForTimeout(100);
    await page.keyboard.press('k');
    out['power_' + p] = await ev(() => { const G = SS.Game.state(); const P = G.power; return { err: G.errors, cor: G.correct, sn: G.snakes.length, banner: G.banner && G.banner.text, freeze: P.freeze > 0, slow: P.slow > 0, shield: P.shield }; });
  }
  // shield blocks a hit
  await ev(() => { const G = SS.Game.state(); G.spawnT = 0; }); await page.waitForTimeout(400);
  const hb = await ev(() => SS.Game.state().hearts);
  await ev(() => SS.Game.state().snakes.forEach(s => s.x = 188)); await page.waitForTimeout(100);
  out.shieldBlock = await ev(() => ({ heartsBefore: 5, hearts: SS.Game.state().hearts, shield: SS.Game.state().power.shield }));
  out.shieldBlock.heartsBefore = hb;

  // 4) streak of 4 clean snakes queues a golden snake
  await ev(() => { SS.UI.startLevel(2); }); await page.keyboard.press('Enter');
  let sawGold = false;
  for (let i = 0; i < 80 && !sawGold; i++) {
    const st = await ev(() => { const G = SS.Game.state(); G.spawnT = 0; G.snakes.forEach(s => { if (s.x > 900) s.x = 900; }); return { hint: G.hint, gold: G.snakes.some(s => s.gold) || G.goldQueued }; });
    if (st.gold) { sawGold = true; break; }
    if (st.hint) await page.keyboard.press(st.hint);
    await page.waitForTimeout(40);
  }
  out.goldSnakeFromStreak = sawGold;

  // 5) practice mode: snakes stop and wait, hearts untouched
  await ev(() => { SS.P.settings.practice = true; SS.UI.startLevel(0); }); await page.keyboard.press('Enter');
  await ev(() => { SS.Game.state().spawnT = 0; }); await page.waitForTimeout(500);
  await ev(() => SS.Game.state().snakes.forEach(s => s.x = 320)); await page.waitForTimeout(1500);
  out.practice = await ev(() => { const G = SS.Game.state(); return { hearts: G.hearts, xs: G.snakes.map(s => Math.round(s.x)) }; });
  await ev(() => { SS.P.settings.practice = false; });

  // 6) pause via Esc freezes movement
  await ev(() => { SS.UI.startLevel(0); }); await page.keyboard.press('Enter');
  await ev(() => { SS.Game.state().spawnT = 0; }); await page.waitForTimeout(500);
  await page.keyboard.press('Escape');
  const x1 = await ev(() => SS.Game.state().snakes.map(s => s.x)); await page.waitForTimeout(700);
  const x2 = await ev(() => SS.Game.state().snakes.map(s => s.x));
  out.pause = { paused: await ev(() => SS.Game.isPaused()), overlay: await ev(() => document.querySelector('.card h2').textContent), still: JSON.stringify(x1) === JSON.stringify(x2) };
  await page.keyboard.press('Escape');
  out.pause.resumed = !(await ev(() => SS.Game.isPaused()));

  // 7) tapping the on-screen keyboard types
  await ev(() => SS.Game.state().snakes.forEach(s => s.x = 700)); await page.waitForTimeout(100);
  const hint = await ev(() => SS.Game.state().hint);
  const defeatedBefore = await ev(() => SS.Game.state().defeated);
  await page.click('.key[data-k="' + hint + '"]');
  await page.waitForTimeout(100);
  out.tap = { hint, defeatedBefore, defeatedAfter: await ev(() => SS.Game.state().defeated) };

  // 8) settings persist + capitals + theme words
  await page.click('#btnSettings'); await page.waitForTimeout(200);
  await page.click('.seg[data-k="upper"][data-v="true"]');
  await page.click('.seg[data-k="theme"][data-v="animals"]');
  await page.click('.seg[data-k="sound"][data-v="false"]');
  await page.reload(); await page.waitForTimeout(400);
  out.settings = await ev(() => ({ s: SS.P.settings, keyLabel: document.querySelector('.key[data-k="a"]').textContent, soundBtn: document.getElementById('btnSound').textContent }));
  await ev(() => { SS.UI.startLevel(8); }); await page.keyboard.press('Enter');
  out.animalQueue = await ev(() => SS.Game.state().queue);

  // 9) screens open without errors
  for (const id of ['btnMap', 'btnStickers', 'btnAbout']) { await page.click('#' + id); await page.waitForTimeout(200); }
  console.log(JSON.stringify({ out, errors }, null, 1));
  await browser.close();
})();
