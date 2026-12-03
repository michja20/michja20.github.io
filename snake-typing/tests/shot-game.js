// Captures a mid-gameplay screenshot. Usage: node shot-game.js <index.html> <out.png> <level> [w h]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const [, , file, out, lv = '9', w = '1200', h = '800'] = process.argv;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: +w, height: +h } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('file://' + path.resolve(file)); await page.waitForTimeout(400);
  await page.evaluate(i => { SS.P.settings.sound = false; SS.UI.startLevel(i); }, +lv); await page.keyboard.press('Enter');
  // stage a lively scene: three snakes on the rails, one about to be poofed
  await page.evaluate(() => {
    const G = SS.Game.state(); G.queue = []; G.spawnT = 99; G.hearts = 4; G.streak = 3; G.defeated = 4; G.power.shield = true; G.power.slow = 5;
    const mk = (text, lane, x, color, extra) => Object.assign({ id: Math.random(), kind: 'normal', text, typed: 0, x, y: SS.R.LANES[lane], lane, color, seed: lane * 2, phase: lane, len: 9 + text.length, shake: 0, errs: 0, gold: false, power: null, scale: 1 }, extra || {});
    G.snakes = [mk('frog', 0, 860, 4), mk('sun', 1, 520, 1), mk('cake', 2, 700, 0), mk('dog', 0, 1080, 3, { gold: true, power: 'freeze' })];
  });
  await page.keyboard.press('s'); await page.waitForTimeout(80);
  await page.keyboard.press('u'); await page.waitForTimeout(80);
  await page.keyboard.press('n'); // poof!
  await page.waitForTimeout(120);
  await page.keyboard.press('c'); await page.waitForTimeout(60);
  await page.keyboard.press('a'); await page.waitForTimeout(90);
  await page.screenshot({ path: out });
  console.log(JSON.stringify({ out, errors }));
  await browser.close();
})();
