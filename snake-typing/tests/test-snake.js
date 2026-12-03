// Automated play-through test for Slither Spell.
// Usage: node test-snake.js <index.html> [levels e.g. 0-15]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const file = 'file://' + path.resolve(process.argv[2]);
  const [a, b] = (process.argv[3] || '0-15').split('-').map(Number);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto(file);
  await page.waitForTimeout(500);
  const results = [];
  for (let lv = a; lv <= b; lv++) {
    await page.evaluate(i => SS.UI.startLevel(i), lv);
    await page.waitForTimeout(150);
    await page.keyboard.press('Enter'); // "Go!"
    const t0 = Date.now(); let presses = 0, wrong = 0, mode = 'play';
    while (Date.now() - t0 < 60000) {
      const st = await page.evaluate(() => {
        const G = SS.Game.state();
        // speed the test up: spawn immediately and bring snakes on screen
        G.spawnT = 0; G.snakes.forEach(s => { if (s.x > 900) s.x = 900; });
        return { mode: G.mode, hint: G.hint, endT: G.endT };
      });
      mode = st.mode;
      if (mode === 'end') break;
      if (st.hint) {
        // every 7th press, type a wrong key first to exercise the gentle error path
        if (presses % 7 === 3) { await page.keyboard.press('q' === st.hint ? 'z' : 'q'); wrong++; }
        await page.keyboard.press(st.hint === ' ' ? 'Space' : st.hint);
        presses++;
      }
      await page.waitForTimeout(40);
    }
    const info = await page.evaluate(() => ({ unlocked: SS.P.unlocked, stars: SS.P.stars, stickers: SS.P.stickers, overlay: document.querySelector('.card h2') && document.querySelector('.card h2').textContent }));
    results.push({ level: lv, mode, presses, wrong, secs: ((Date.now() - t0) / 1000).toFixed(1), unlocked: info.unlocked, stars: info.stars[lv], overlay: info.overlay });
    if (mode !== 'end') break;
  }
  const final = await page.evaluate(() => ({ stickers: SS.P.stickers, saved: localStorage.getItem('slitherSpell.v1') !== null }));
  console.log(JSON.stringify({ results, final, errors }, null, 1));
  await browser.close();
})();
