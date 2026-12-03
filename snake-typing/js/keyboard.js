/* Slither Spell — on-screen keyboard and finger hints.
 * Keys are coloured by the finger that should press them (standard touch-typing).
 * The next key glows, and the matching finger lights up on the hand pictures.
 * Keys can be tapped, so the game also works on tablets and phones.
 */
window.SS = window.SS || {};

SS.KB = (function () {
  const ROWS = [['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';'],
    ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.'],
    [' ']];
  const FINGER = { q: 'L5', a: 'L5', z: 'L5', w: 'L4', s: 'L4', x: 'L4', e: 'L3', d: 'L3', c: 'L3',
    r: 'L2', f: 'L2', v: 'L2', t: 'L2', g: 'L2', b: 'L2', y: 'R2', h: 'R2', n: 'R2', u: 'R2', j: 'R2', m: 'R2',
    i: 'R3', k: 'R3', ',': 'R3', o: 'R4', l: 'R4', '.': 'R4', p: 'R5', ';': 'R5', ' ': 'T' };
  const COLOR = { L5: '#ff8fab', L4: '#ffb86b', L3: '#ffe066', L2: '#8ce99a', R2: '#74c0fc', R3: '#b197fc',
    R4: '#faa2c1', R5: '#63e6be', T: '#ced4da' };
  const NAME = { L5: 'LEFT pinky', L4: 'LEFT ring finger', L3: 'LEFT middle finger', L2: 'LEFT pointer finger',
    R2: 'RIGHT pointer finger', R3: 'RIGHT middle finger', R4: 'RIGHT ring finger', R5: 'RIGHT pinky', T: 'thumb' };

  const keyEls = {};
  let onTap = null, current = null, upper = false, hints = true;

  function build(container, tapHandler) {
    onTap = tapHandler;
    container.innerHTML = '';
    ROWS.forEach((row, ri) => {
      const r = document.createElement('div');
      r.className = 'kb-row kb-row' + ri;
      row.forEach(k => {
        const b = document.createElement('button');
        b.className = 'key' + (k === ' ' ? ' key-space' : '') + (k === 'f' || k === 'j' ? ' key-bump' : '');
        b.dataset.k = k;
        b.style.setProperty('--fc', COLOR[FINGER[k]]);
        b.setAttribute('aria-label', k === ' ' ? 'space' : k);
        b.textContent = k === ' ' ? 'space' : k;
        // pointerdown feels instant on touch screens; preventDefault stops focus stealing
        b.addEventListener('pointerdown', e => { e.preventDefault(); if (onTap) onTap(k); });
        r.appendChild(b);
        keyEls[k] = b;
      });
      container.appendChild(r);
    });
  }

  function setUpper(u) {
    upper = !!u;
    Object.keys(keyEls).forEach(k => { if (k !== ' ') keyEls[k].textContent = upper ? k.toUpperCase() : k; });
  }
  function setHints(on) { hints = !!on; document.body.classList.toggle('no-hints', !hints); }

  /* Glow the next key and light the right finger. */
  function highlight(ch) {
    if (ch === current) return;
    if (current && keyEls[current]) keyEls[current].classList.remove('next');
    current = ch;
    document.querySelectorAll('.finger.on').forEach(f => f.classList.remove('on'));
    const tip = document.getElementById('fingerTip');
    if (!ch || !keyEls[ch]) { if (tip) tip.innerHTML = 'Type the letters on the snakes!'; return; }
    keyEls[ch].classList.add('next');
    const f = FINGER[ch];
    if (f === 'T') document.querySelectorAll('.finger[data-f="T"]').forEach(el => el.classList.add('on'));
    else { const el = document.querySelector('.finger[data-f="' + f + '"]'); if (el) el.classList.add('on'); }
    if (tip) {
      const label = ch === ' ' ? 'SPACE' : (upper ? ch.toUpperCase() : ch);
      tip.innerHTML = 'Press <b class="tip-key" style="background:' + COLOR[f] + '">' + label + '</b> with your <b>' + NAME[f] + '</b>';
    }
  }

  /* Quick feedback flash on a pressed key (green = right, orange wobble = try again). */
  function flash(ch, ok) {
    const el = keyEls[ch]; if (!el) return;
    const cls = ok ? 'hit' : 'miss';
    el.classList.remove('hit', 'miss'); void el.offsetWidth; el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), 300);
  }

  /* Simple SVG hands. Each finger has data-f so it can light up. */
  function handSVG(side) {
    const L = side === 'L';
    const fingers = L ? ['L5', 'L4', 'L3', 'L2'] : ['R2', 'R3', 'R4', 'R5'];
    const heights = L ? [46, 60, 66, 58] : [58, 66, 60, 46];
    let s = '<svg viewBox="0 0 150 150" class="hand-svg" aria-hidden="true">';
    s += '<rect x="22" y="78" width="102" height="66" rx="30" class="palm"/>';
    fingers.forEach((f, i) => {
      const x = 24 + i * 25, h = heights[i];
      s += '<rect data-f="' + f + '" class="finger" x="' + x + '" y="' + (86 - h) + '" width="22" height="' + (h + 10) + '" rx="11" style="--fc:' + COLOR[f] + '"/>';
    });
    const tx = L ? 118 : 8;
    s += '<rect data-f="T" class="finger" x="' + tx + '" y="84" width="22" height="48" rx="11" transform="rotate(' + (L ? -35 : 35) + ' ' + (tx + 11) + ' 108)" style="--fc:' + COLOR.T + '"/>';
    s += '<text x="75" y="128" text-anchor="middle" class="hand-label">' + (L ? 'left hand' : 'right hand') + '</text>';
    return s + '</svg>';
  }

  return { build, highlight, flash, setUpper, setHints, handSVG, FINGER, COLOR, NAME };
})();
