/* Cowboys Misery Index — vanilla JS, hand-rolled SVG. All data comes from window.MISERY_DATA (js/data.js). */
(function () {
  'use strict';
  var D = window.MISERY_DATA;
  var NS = 'http://www.w3.org/2000/svg';
  var $ = function (id) { return document.getElementById(id); };
  var SRC = {};
  D.sources.list.forEach(function (s) { SRC[s.id] = s; });
  var srcLink = function (id, label) { return '<a href="' + SRC[id].url + '" target="_blank" rel="noopener">' + (label || id) + '</a>'; };

  function el(tag, attrs, parent, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function svg(container, w, h) {
    container.innerHTML = '';
    return el('svg', { viewBox: '0 0 ' + w + ' ' + h, role: 'img' }, container);
  }
  var tip = $('tip');
  function showTip(html, ev) {
    tip.innerHTML = html; tip.classList.add('on');
    var x = ev.clientX + 14, y = ev.clientY + 14;
    if (x + 300 > window.innerWidth) x = ev.clientX - 300;
    if (y + 140 > window.innerHeight) y = ev.clientY - 140;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  function hideTip() { tip.classList.remove('on'); }
  function bindTip(node, html) {
    node.addEventListener('mousemove', function (e) { showTip(html, e); });
    node.addEventListener('mouseleave', hideTip);
    node.addEventListener('click', function (e) { showTip(html, e); });
  }
  var pct = function (x) { return (x * 100).toFixed(1) + '%'; };
  var f3 = function (x) { return x.toFixed(3).replace(/^0/, ''); };

  /* ---------------- Derived Cowboys numbers (computed, not typed) ---------------- */
  var S = D.seasons.seasons;
  var full = S.filter(function (s) { return !s.partial; });
  var wp = function (s) { return (s.w + 0.5 * s.t) / (s.w + s.l + s.t); };
  var poW = 0, poL = 0, trips = 0, oneDone = 0, divTitles = 0, twelve = [];
  full.forEach(function (s) {
    poW += s.poW; poL += s.poL;
    if (s.po !== 'none') { trips++; if (s.poW === 0) oneDone++; }
    if (s.div === '1st') divTitles++;
    if (s.w >= 12) twelve.push(s);
  });
  var hb = D.heartbreak.games;
  // one-score playoff losses (<= 8 points), from the season playoff notes parsed from sourced scores
  var playoffLossMargins = [];
  full.forEach(function (s) {
    if (!s.poNote) return;
    var m = s.poNote.match(/L (\d+)–(\d+)/);
    if (m) playoffLossMargins.push(+m[2] - +m[1]);
  });
  var oneScore = playoffLossMargins.filter(function (d) { return d <= 8; }).length;
  var cur = S[S.length - 1];

  /* ---------------- Misery Index (32 teams) ---------------- */
  var T = D.nfl.teams.map(function (t) {
    var pw = t.po[0] / (t.po[0] + t.po[1]);
    var rw = (t.reg[0] + 0.5 * t.reg[3]) / t.reg[1];
    return { t: t.t, ab: t.ab, conf: t.conf, pw: pw, rw: rw, P: 1 - pw, H: rw - pw, C: t.ccg, Sb: t.sb, L: t.po[1], raw: t };
  });
  var KEYS = [
    { k: 'P', name: 'Playoff futility', desc: '1 − playoff win% since 2000', w: 25 },
    { k: 'H', name: 'Hope Gap', desc: 'regular-season win% − playoff win%', w: 20 },
    { k: 'C', name: 'Conf. title-game drought', desc: 'seasons since last conference championship game', w: 25 },
    { k: 'Sb', name: 'Super Bowl drought', desc: 'seasons since last Super Bowl win', w: 15 },
    { k: 'L', name: 'Playoff losses', desc: 'count of playoff losses since 2000 (more trips = more ways to be hurt)', w: 15 }
  ];
  KEYS.forEach(function (K) {
    var a = T.map(function (t) { return t[K.k]; });
    var lo = Math.min.apply(null, a), hi = Math.max.apply(null, a);
    T.forEach(function (t) { t['n' + K.k] = (t[K.k] - lo) / (hi - lo); });
    K.lo = lo; K.hi = hi;
  });
  function scoreAll(weights) {
    var tot = 0; KEYS.forEach(function (K) { tot += weights[K.k]; });
    T.forEach(function (t) {
      var s = 0; KEYS.forEach(function (K) { s += weights[K.k] * t['n' + K.k]; });
      t.M = tot ? 100 * s / tot : 0;
    });
    return T.slice().sort(function (a, b) { return b.M - a.M; });
  }
  var defaultW = {}; KEYS.forEach(function (K) { defaultW[K.k] = K.w; });
  var ranked = scoreAll(defaultW);
  var dalRank = ranked.findIndex(function (t) { return t.ab === 'DAL'; }) + 1;
  var hopeRank = T.slice().sort(function (a, b) { return b.H - a.H; }).findIndex(function (t) { return t.ab === 'DAL'; }) + 1;
  var dal = T.find(function (t) { return t.ab === 'DAL'; });

  /* ---------------- Hero ---------------- */
  var heroStats = [
    { b: poW + '–' + poL, s: 'playoff record since 2000 (' + pct(poW / (poW + poL)) + ')', src: 'S3', hot: true },
    { b: '0', s: 'NFC Championship Games in ' + full.length + ' completed seasons, despite ' + divTitles + ' division titles', src: 'S5' },
    { b: oneDone + ' of ' + trips, s: 'playoff trips that ended in the team\'s first game', src: 'S2' },
    { b: oneScore + ' of ' + playoffLossMargins.length, s: 'playoff losses decided by one score (8 points or fewer)', src: 'S2' },
    { b: '21', s: 'points blown on Thanksgiving 2026, the biggest blown lead in Thanksgiving history', src: 'S8', hot: true },
    { b: '#' + dalRank + ' / 32', s: 'on the NFL Fan Misery Index (default weights)', src: null }
  ];
  $('hero-stats').innerHTML = heroStats.map(function (h) {
    return '<div class="stat' + (h.hot ? ' hot' : '') + '"><b>' + h.b + '</b><span>' + h.s + '</span>' +
      (h.src ? '<br>' + srcLink(h.src, 'source') : '<br><a href="#league">see the index</a>') + '</div>';
  }).join('');

  /* ---------------- Timeline ---------------- */
  var OUT = {
    none: { c: '#5b6b80', l: 'Missed playoffs' },
    wc: { c: '#d9534f', l: 'Lost first playoff game (Wild Card)' },
    div: { c: '#e3a33b', l: 'Out in Divisional round' },
    tbd: { c: '#8fb3e6', l: '2026: in progress (5–7)' }
  };
  $('tl-legend').innerHTML = Object.keys(OUT).map(function (k) { return '<span><i style="background:' + OUT[k].c + '"></i>' + OUT[k].l + '</span>'; }).join('') +
    '<span><i style="background:#dfe3e6;height:3px;vertical-align:3px"></i>Expectation (prior-year win%)</span>';

  function seasonPieces(s, i) {
    var prev = i === 0 ? D.seasons.prior1999 : S[i - 1];
    var exp = wp(prev), act = wp(s);
    var LP = 1 - act;
    var EM = Math.max(0, Math.min(1, (exp - act) / 0.5));
    var HC = (s.po === 'wc' || s.po === 'div') ? act * (s.poW === 0 ? 1 : 0.7) : 0;
    return { exp: exp, act: act, LP: LP, EM: EM, HC: HC, SMS: 100 * (0.35 * LP + 0.25 * EM + 0.40 * HC) };
  }
  var P = S.map(seasonPieces);

  (function drawTimeline() {
    var W = 1120, H = 330, m = { l: 44, r: 12, t: 16, b: 46 };
    var g = svg($('tl-chart'), W, H);
    var iw = W - m.l - m.r, ih = H - m.t - m.b, bw = iw / S.length;
    var y = function (v) { return m.t + ih * (1 - v); };
    [0, .25, .5, .75, 1].forEach(function (v) {
      el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: 'rgba(255,255,255,' + (v === .5 ? .35 : .1) + ')', 'stroke-dasharray': v === .5 ? '4 4' : '' }, g);
      el('text', { x: m.l - 8, y: y(v) + 4, 'text-anchor': 'end', fill: '#a5acaf', 'font-size': 11 }, g, (v * 100) + '%');
    });
    el('text', { x: W - m.r, y: y(.5) - 6, 'text-anchor': 'end', fill: '#a5acaf', 'font-size': 11 }, g, '.500');
    var pts = [];
    S.forEach(function (s, i) {
      var x = m.l + i * bw, p = P[i];
      var r = el('rect', { x: x + bw * .14, y: y(p.act), width: bw * .72, height: ih * p.act, rx: 3, fill: OUT[s.po].c, opacity: s.partial ? .65 : .95 }, g);
      if (s.partial) r.setAttribute('stroke-dasharray', '3 3'), r.setAttribute('stroke', '#fff');
      el('text', { x: x + bw / 2, y: H - m.b + 16, 'text-anchor': 'middle', fill: '#c9d2da', 'font-size': 11 }, g, "'" + String(s.y).slice(2));
      el('text', { x: x + bw / 2, y: H - m.b + 30, 'text-anchor': 'middle', fill: '#8d969b', 'font-size': 9.5 }, g, s.w + '-' + s.l + (s.t ? '-' + s.t : ''));
      if (s.w >= 12) el('text', { x: x + bw / 2, y: y(p.act) - 6, 'text-anchor': 'middle', fill: '#fff', 'font-size': 13 }, g, '★');
      pts.push([x + bw / 2, y(p.exp)]);
      var hit = el('rect', { x: x, y: m.t, width: bw, height: ih + 34, fill: 'transparent', style: 'cursor:pointer' }, g);
      bindTip(hit, '<b>' + s.y + (s.partial ? ' (in progress)' : '') + ': ' + s.w + '–' + s.l + (s.t ? '–' + s.t : '') + '</b>, ' + s.div + ' in NFC East<br>' +
        'Win% ' + pct(p.act) + ' vs expected ' + pct(p.exp) + '<br>' + (s.poNote ? 'Playoffs: ' + s.poNote : (s.partial ? 'Season in progress' : 'No playoffs')) +
        '<br>Points ' + s.pf + '–' + s.pa + ' · ' + s.coach + '<br>Season Misery Score: <b>' + p.SMS.toFixed(0) + '</b>');
    });
    el('polyline', { points: pts.map(function (p) { return p.join(','); }).join(' '), fill: 'none', stroke: '#dfe3e6', 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'pointer-events': 'none' }, g);
    pts.forEach(function (p) { el('circle', { cx: p[0], cy: p[1], r: 3, fill: '#dfe3e6', 'pointer-events': 'none' }, g); });
    el('text', { x: m.l + 4, y: m.t + 2, fill: '#fff', 'font-size': 12 }, g, '★ = 12+ win season');
  })();

  (function drawSMS() {
    var W = 1120, H = 230, m = { l: 44, r: 12, t: 14, b: 26 };
    var g = svg($('sms-chart'), W, H);
    var iw = W - m.l - m.r, ih = H - m.t - m.b, bw = iw / S.length;
    var max = 70;
    var y = function (v) { return m.t + ih * (1 - v / max); };
    [0, 20, 40, 60].forEach(function (v) {
      el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: 'rgba(255,255,255,.1)' }, g);
      el('text', { x: m.l - 8, y: y(v) + 4, 'text-anchor': 'end', fill: '#a5acaf', 'font-size': 11 }, g, v);
    });
    var parts = [['LP', .35, '#5b7fae', 'Losing pain'], ['EM', .25, '#a5acaf', 'Expectation miss'], ['HC', .40, '#d9534f', 'Hope crush']];
    S.forEach(function (s, i) {
      var x = m.l + i * bw + bw * .14, acc = 0, p = P[i];
      parts.forEach(function (q) {
        var v = 100 * q[1] * p[q[0]];
        if (v <= 0) return;
        el('rect', { x: x, y: y(acc + v), width: bw * .72, height: y(acc) - y(acc + v), fill: q[2], opacity: s.partial ? .6 : 1 }, g);
        acc += v;
      });
      el('text', { x: x + bw * .36, y: y(acc) - 4, 'text-anchor': 'middle', fill: '#fff', 'font-size': 10 }, g, Math.round(acc));
      el('text', { x: x + bw * .36, y: H - 8, 'text-anchor': 'middle', fill: '#c9d2da', 'font-size': 11 }, g, "'" + String(s.y).slice(2));
      var hit = el('rect', { x: m.l + i * bw, y: m.t, width: bw, height: ih, fill: 'transparent' }, g);
      bindTip(hit, '<b>' + s.y + '</b> Season Misery Score ' + p.SMS.toFixed(1) + '<br>Losing pain ' + (35 * p.LP).toFixed(1) + ' + Expectation miss ' + (25 * p.EM).toFixed(1) + ' + Hope crush ' + (40 * p.HC).toFixed(1));
    });
    var lg = el('g', { transform: 'translate(' + (W - 360) + ',' + 6 + ')' }, g);
    parts.forEach(function (q, j) {
      el('rect', { x: j * 120, y: 0, width: 11, height: 11, rx: 2, fill: q[2] }, lg);
      el('text', { x: j * 120 + 16, y: 10, fill: '#dfe3e6', 'font-size': 12 }, lg, q[3]);
    });
    // callouts
    var completed = S.map(function (s, i) { return { s: s, p: P[i] }; }).filter(function (o) { return !o.s.partial; });
    var worst = completed.slice().sort(function (a, b) { return b.p.SMS - a.p.SMS; });
    var crushTop = completed.slice().sort(function (a, b) { return b.p.HC - a.p.HC; })[0];
    $('tl-callouts').innerHTML = [
      '<div class="callout">Most miserable completed season by score: <b>' + worst[0].s.y + '</b> (' + worst[0].s.w + '–' + worst[0].s.l + ', score ' + worst[0].p.SMS.toFixed(0) + '), then <b>' + worst[1].s.y + '</b> and <b>' + worst[2].s.y + '</b>.</div>',
      '<div class="callout">The biggest hope crush was <b>' + crushTop.s.y + '</b>: ' + crushTop.s.w + '–' + crushTop.s.l + ', then ' + crushTop.s.poNote + '. Losing a lot hurts. Being great and losing anyway hurts differently.</div>',
      '<div class="callout"><b>2026, so far:</b> ' + cur.w + '–' + cur.l + ', yet they\'ve outscored opponents ' + cur.pf + '–' + cur.pa + '. Per AP, they\'re the first team to average 30+ points through 12 games with a losing record. ' + srcLink('S8', 'AP') + '</div>'
    ].join('');
  })();

  /* ---------------- Heartbreak Hall ---------------- */
  hb.forEach(function (g) {
    var seedGap = (g.dalSeed && g.oppSeed && g.oppSeed > g.dalSeed) ? g.oppSeed - g.dalSeed : 0;
    g.parts = { lead: g.leadBlown, dagger: g.dagger ? 7 : 0, home: g.home ? 3 : 0, rival: g.rival ? 3 : 0, seed: 2 * seedGap };
    g.HS = g.stakes * (g.parts.lead + g.parts.dagger + g.parts.home + g.parts.rival + g.parts.seed);
    g.seedGap = seedGap;
  });
  var hbSorted = hb.slice().sort(function (a, b) { return b.HS - a.HS; });
  var hsMax = hbSorted[0].HS;
  var fmtDate = function (iso) { var d = new Date(iso + 'T12:00:00Z'); return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }); };
  $('hall-list').innerHTML = hbSorted.map(function (g, i) {
    var chips = [];
    chips.push(g.stakes === 2 ? 'Playoffs ×2' : 'Regular season ×1');
    if (g.parts.lead) chips.push('Blew ' + g.parts.lead + '-pt lead');
    if (g.parts.dagger) chips.push('Decided in final 5:00' + (g.ot ? ' / OT' : '') + ' +7');
    if (g.parts.home) chips.push('At home +3');
    if (g.parts.rival) chips.push('Division rival +3');
    if (g.parts.seed) chips.push('#' + g.dalSeed + ' seed lost to #' + g.oppSeed + ' +' + g.parts.seed);
    return '<article class="card"><span class="rank">#' + (i + 1) + '</span>' +
      '<div class="meta">' + fmtDate(g.date) + ' · ' + g.round + '</div>' +
      '<div class="score"><b>DAL ' + g.dal + '</b><span class="opp">' + g.opp + ' ' + g.oppScore + '</span></div>' +
      '<div class="meter"><i style="width:' + (100 * g.HS / hsMax).toFixed(0) + '%"></i></div>' +
      '<div class="hs">Heartbreak Score <b>' + g.HS + '</b></div>' +
      '<div class="breakdown">' + chips.map(function (c) { return '<span class="chip">' + c + '</span>'; }).join('') + '</div>' +
      '<p>' + g.story + '</p><ul>' + g.facts.map(function (f) { return '<li>' + f + '</li>'; }).join('') + '</ul>' +
      '<div class="src">' + g.src.map(function (u, j) { return '<a href="' + u + '" target="_blank" rel="noopener">' + (j === 0 ? 'Box score' : 'Source ' + (j + 1)) + '</a>'; }).join('') + '</div></article>';
  }).join('');

  /* ---------------- False Hope Ledger ---------------- */
  $('ledger').innerHTML = twelve.map(function (s) {
    var p = wp(s);
    return '<div class="lrow"><div class="yr">' + s.y + '</div><div class="lbar"><i style="width:' + (p * 100).toFixed(0) + '%"></i><span>' + s.w + '–' + s.l + ' · ' + pct(p) + '</span></div>' +
      '<div class="lres">' + (s.div === '1st' ? 'Won NFC East. ' : '') + s.poNote.replace(/L (\d+–\d+)/g, '<b>L $1</b>') + '</div></div>';
  }).join('');
  var twelveRecord = twelve.reduce(function (a, s) { return [a[0] + s.poW, a[1] + s.poL]; }, [0, 0]);
  $('pain-facts').innerHTML = [
    '<div class="callout"><b>' + twelve.length + '</b> seasons with 12+ wins. <b>0</b> NFC Championship Games. Their playoff record in those seasons: <b>' + twelveRecord[0] + '–' + twelveRecord[1] + '</b>.</div>',
    '<div class="callout">2021–2023: the first team in NFL history to win 12+ games in three straight seasons without reaching a conference title game. ' + srcLink('S9g', 'Wikipedia') + '</div>',
    '<div class="callout">Twice the NFC\'s <b>No. 1 seed</b> (2007, 2016), and both times out in their first game, at home. ' + srcLink('S9d', '2007') + ' · ' + srcLink('S9f', '2016') + '</div>',
    '<div class="callout">In 2023 they became the first team to lose to a <b>No. 7 seed</b> since the playoffs expanded in 2020, and they were down 27–0 before halftime. ' + srcLink('S6g', 'box score') + '</div>'
  ].join('');

  /* ---------------- League chart + sliders ---------------- */
  var weights = Object.assign({}, defaultW);
  $('sliders').innerHTML = '<b>Weights</b>' + KEYS.map(function (K) {
    return '<label title="' + K.desc + '">' + K.name + ' <span class="val" id="v-' + K.k + '">' + K.w + '</span><input type="range" min="0" max="50" step="5" value="' + K.w + '" data-k="' + K.k + '" aria-label="' + K.name + ' weight"></label>';
  }).join('') + '<button type="button" id="reset-w">Reset weights</button><div class="verdict" id="verdict"></div>';
  Array.prototype.forEach.call($('sliders').querySelectorAll('input'), function (inp) {
    inp.addEventListener('input', function () { weights[inp.dataset.k] = +inp.value; $('v-' + inp.dataset.k).textContent = inp.value; drawLeague(); });
  });
  $('reset-w').addEventListener('click', function () {
    weights = Object.assign({}, defaultW);
    Array.prototype.forEach.call($('sliders').querySelectorAll('input'), function (inp) { inp.value = weights[inp.dataset.k]; $('v-' + inp.dataset.k).textContent = inp.value; });
    drawLeague();
  });

  function drawLeague() {
    var r = scoreAll(weights);
    var W = 760, rowH = 21, m = { l: 96, r: 54, t: 6, b: 6 }, H = m.t + m.b + rowH * r.length;
    var g = svg($('league-chart'), W, H);
    var iw = W - m.l - m.r;
    r.forEach(function (t, i) {
      var yy = m.t + i * rowH, isD = t.ab === 'DAL';
      el('text', { x: m.l - 8, y: yy + 15, 'text-anchor': 'end', fill: isD ? '#fff' : '#c9d2da', 'font-size': 12.5, 'font-weight': isD ? 800 : 400 }, g, (i + 1) + '. ' + t.t);
      var bar = el('rect', { x: m.l, y: yy + 3, width: Math.max(1, iw * t.M / 100), height: rowH - 6, rx: 3, fill: isD ? '#dfe3e6' : (t.conf === 'NFC' ? '#2f5f9e' : '#2a4a72') }, g);
      el('text', { x: m.l + iw * t.M / 100 + 6, y: yy + 15, fill: isD ? '#fff' : '#a5acaf', 'font-size': 11.5, 'font-weight': isD ? 800 : 400 }, g, t.M.toFixed(1));
      bindTip(bar, '<b>' + t.t + '</b> — Misery ' + t.M.toFixed(1) + '<br>Playoffs since 2000: ' + t.raw.po[0] + '–' + t.raw.po[1] + ' (' + pct(t.pw) + ')<br>Regular season: ' + pct(t.rw) +
        '<br>Hope Gap: ' + (t.H >= 0 ? '+' : '') + f3(Math.abs(t.H)).replace(/^/, t.H < 0 ? '−' : '') + '<br>Conf. title-game drought: ' + t.C + ' seasons<br>Super Bowl drought: ' + t.Sb + ' seasons' + (t.raw.note ? '<br><i>' + t.raw.note + '</i>' : ''));
    });
    var dr = r.findIndex(function (t) { return t.ab === 'DAL'; }) + 1;
    var lines = { 1: 'Officially the most miserable fanbase in the NFL with these weights. Congratulations, sort of.', 2: 'Second. Even at misery they don\'t make it to the end.', 3: 'Third. Somehow that seems about right.' };
    $('verdict').innerHTML = 'Cowboys rank: <b>#' + dr + ' of 32</b><br><span class="note">' + (lines[dr] || 'Lower than usual. Your weights are kinder than January has been.') + '</span>';
  }
  drawLeague();

  (function drawScatter() {
    var W = 1120, H = 470, m = { l: 56, r: 20, t: 16, b: 44 };
    var g = svg($('scatter'), W, H);
    var x0 = .3, x1 = .72, y0 = .1, y1 = .75;
    var X = function (v) { return m.l + (W - m.l - m.r) * (v - x0) / (x1 - x0); };
    var Y = function (v) { return m.t + (H - m.t - m.b) * (1 - (v - y0) / (y1 - y0)); };
    for (var v = .3; v <= .701; v += .1) {
      el('line', { x1: X(v), x2: X(v), y1: m.t, y2: H - m.b, stroke: 'rgba(255,255,255,.08)' }, g);
      el('text', { x: X(v), y: H - m.b + 16, 'text-anchor': 'middle', fill: '#a5acaf', 'font-size': 11 }, g, f3(v));
    }
    for (var u = .1; u <= .701; u += .1) {
      el('line', { x1: m.l, x2: W - m.r, y1: Y(u), y2: Y(u), stroke: 'rgba(255,255,255,.08)' }, g);
      el('text', { x: m.l - 8, y: Y(u) + 4, 'text-anchor': 'end', fill: '#a5acaf', 'font-size': 11 }, g, f3(u));
    }
    el('line', { x1: X(.3), y1: Y(.3), x2: X(.72), y2: Y(.72), stroke: '#dfe3e6', 'stroke-dasharray': '6 5', opacity: .6 }, g);
    el('text', { x: X(.62), y: Y(.65) - 6, fill: '#dfe3e6', 'font-size': 11.5, opacity: .8 }, g, 'January = September');
    el('text', { x: (m.l + W - m.r) / 2, y: H - 6, 'text-anchor': 'middle', fill: '#c9d2da', 'font-size': 12 }, g, 'Regular-season win% since 2000 →');
    el('text', { x: 14, y: (m.t + H - m.b) / 2, 'text-anchor': 'middle', fill: '#c9d2da', 'font-size': 12, transform: 'rotate(-90 14 ' + (m.t + H - m.b) / 2 + ')' }, g, 'Playoff win% since 2000 →');
    var placed = [];
    T.slice().sort(function (a, b) { return b.pw - a.pw; }).forEach(function (t) {
      var isD = t.ab === 'DAL';
      var lx = X(t.rw) + (isD ? 13 : 8), ly = Y(t.pw) + 4;
      for (var k = 0; k < 6; k++) {
        var clash = placed.some(function (p) { return Math.abs(p[0] - lx) < 30 && Math.abs(p[1] - ly) < 11; });
        if (!clash) break; ly += 11;
      }
      placed.push([lx, ly]); t._lx = lx; t._ly = ly;
    });
    T.forEach(function (t) {
      var isD = t.ab === 'DAL';
      if (isD) {
        el('line', { x1: X(t.rw), y1: Y(t.rw), x2: X(t.rw), y2: Y(t.pw), stroke: '#ff8a80', 'stroke-width': 2, 'stroke-dasharray': '3 3' }, g);
      }
      var c = el('circle', { cx: X(t.rw), cy: Y(t.pw), r: isD ? 9 : 5.5, fill: isD ? '#fff' : (t.conf === 'NFC' ? '#4f8fdb' : '#7c95b8'), stroke: isD ? '#ff8a80' : 'none', 'stroke-width': 3 }, g);
      el('text', { x: t._lx, y: t._ly, fill: isD ? '#fff' : '#a5acaf', 'font-size': isD ? 13 : 10.5, 'font-weight': isD ? 800 : 400 }, g, t.ab);
      bindTip(c, '<b>' + t.t + '</b><br>Regular season ' + pct(t.rw) + '<br>Playoffs ' + t.raw.po[0] + '–' + t.raw.po[1] + ' (' + pct(t.pw) + ')<br>Hope Gap ' + (t.H >= 0 ? '+' : '−') + f3(Math.abs(t.H)));
    });
    el('text', { x: X(dal.rw) + 14, y: (Y(dal.rw) + Y(dal.pw)) / 2, fill: '#ff8a80', 'font-size': 12.5, 'font-weight': 700 }, g, 'Hope Gap ' + f3(dal.H) + ' (#' + hopeRank + ' of 32)');
  })();

  /* ---------------- Cross-sport ---------------- */
  $('cs-rank').textContent = D.cross.cowboysRank + 'th';
  $('cs-total').textContent = D.cross.totalTeams;
  (function drawDrought() {
    var rows = D.cross.droughts, W = 600, rowH = 25, m = { l: 160, r: 60, t: 22, b: 8 }, H = m.t + m.b + rowH * rows.length;
    var g = svg($('drought-chart'), W, H), iw = W - m.l - m.r, max = 80;
    var LC = { NFL: '#4f8fdb', NBA: '#e3a33b', MLB: '#5fb87a', NHL: '#b48ae0' };
    el('text', { x: 0, y: 12, fill: '#dfe3e6', 'font-size': 12.5, 'font-weight': 700 }, g, 'Seasons since last league title (selected teams)');
    rows.forEach(function (r, i) {
      var yy = m.t + i * rowH;
      el('text', { x: m.l - 8, y: yy + 16, 'text-anchor': 'end', fill: r.me ? '#fff' : (r.dfw ? '#dfe3e6' : '#c9d2da'), 'font-size': 12, 'font-weight': r.me ? 800 : 400 }, g, r.t);
      var b = el('rect', { x: m.l, y: yy + 4, width: iw * r.yrs / max, height: rowH - 8, rx: 3, fill: r.me ? '#ffffff' : LC[r.lg], opacity: r.me ? 1 : .8 }, g);
      el('text', { x: m.l + iw * r.yrs / max + 6, y: yy + 16, fill: '#dfe3e6', 'font-size': 11.5 }, g, r.yrs + ' · ' + r.lg);
      bindTip(b, '<b>' + r.t + '</b> (' + r.lg + ')<br>Last title: ' + r.last + '<br>' + r.yrs + ' completed seasons');
    });
  })();
  (function drawDFW() {
    var rows = D.cross.dfwFinalsSince1996, W = 540, rowH = 54, m = { l: 128, r: 16, t: 10, b: 30 }, H = m.t + m.b + rowH * rows.length;
    var g = svg($('dfw-chart'), W, H), iw = W - m.l - m.r, a = 1996, b = 2026;
    var X = function (y) { return m.l + iw * (y - a) / (b - a); };
    [1996, 2001, 2006, 2011, 2016, 2021, 2026].forEach(function (y) {
      el('line', { x1: X(y), x2: X(y), y1: m.t, y2: H - m.b, stroke: 'rgba(255,255,255,.08)' }, g);
      el('text', { x: X(y), y: H - 10, 'text-anchor': 'middle', fill: '#a5acaf', 'font-size': 11 }, g, y);
    });
    var total = 0, titles = 0;
    rows.forEach(function (r, i) {
      var yy = m.t + i * rowH + rowH / 2, me = r.lg === 'NFL';
      el('text', { x: m.l - 10, y: yy + 4, 'text-anchor': 'end', fill: me ? '#fff' : '#c9d2da', 'font-size': 12.5, 'font-weight': me ? 800 : 400 }, g, r.t);
      el('line', { x1: m.l, x2: W - m.r, y1: yy, y2: yy, stroke: 'rgba(255,255,255,.18)' }, g);
      r.finals.forEach(function (y) {
        var won = r.titles.indexOf(y) >= 0; total++; if (won) titles++;
        var c = el('circle', { cx: X(y), cy: yy, r: won ? 10 : 7, fill: won ? '#e3c25b' : '#4f8fdb', stroke: '#041e42', 'stroke-width': 2 }, g);
        bindTip(c, '<b>' + r.t + '</b> reached the ' + r.lg + ' final in ' + y + (won ? ' and <b>won the title</b>' : ''));
      });
      if (me) el('text', { x: X(2011), y: yy + 4, 'text-anchor': 'middle', fill: '#ff8a80', 'font-size': 12.5, 'font-style': 'italic' }, g, 'no conference title games, let alone a final');
    });
    $('dfw-note').innerHTML = 'Since the 1995 season, Dallas–Fort Worth\'s other three major teams have reached <b>' + total + '</b> league finals and won <b>' + titles + '</b> titles (gold). The Cowboys haven\'t reached one. ' + srcLink('S10b', 'Wikipedia: Sports in Dallas') + ' · ' + srcLink('S10a', 'championshipdrought.com');
  })();

  /* ---------------- Methodology ---------------- */
  var methods = [
    ['NFL Fan Misery Index (32 teams)', 'Every input is scaled 0–1 across the 32 teams (min→0, max→1). The weights can be changed with the sliders, and the index is the weighted average × 100.<pre>' +
      KEYS.map(function (K) { return K.name + ' (' + K.w + '%): ' + K.desc + '   [range ' + (K.k === 'P' || K.k === 'H' ? f3(K.lo) + '…' + f3(K.hi) : K.lo + '…' + K.hi) + ']'; }).join('\n') +
      '</pre>Playoff W-L comes from StatMuse (' + srcLink('S3') + '). Regular-season W/L/T comes from StatMuse (' + srcLink('S4') + ', ' + srcLink('S4b') + ') and includes 2026 games played so far. Droughts come from Wikipedia as of the end of the 2025 season (' + srcLink('S5') + '). The Texans started in 2002. "Never won a Super Bowl" teams are counted from the start of the Super Bowl era, following the Wikipedia list.'],
    ['Season Misery Score (Cowboys, per season)', '<pre>SMS = 100 × (0.35·LP + 0.25·EM + 0.40·HC)\nLP (losing pain)      = 1 − win%\nEM (expectation miss) = clamp((expected − actual) / 0.5, 0, 1)\nexpected              = previous season\'s win%  (1999: 8–8)\nHC (hope crush)       = win% × 1.0  if out in the first playoff game\n                        win% × 0.7  if out after winning a playoff game\n                        0           if they missed the playoffs</pre>Why prior-year win% stands in for expectations: I couldn\'t find a consistent, citable set of preseason Super Bowl odds or win totals for 2000–2026, so I used a proxy anyone can check. Ties count as half a win.'],
    ['Heartbreak Score (per game)', '<pre>HS = stakes × (leadBlown + dagger + home + rival + 2 × seedGap)\nstakes   = 2 playoff, 1 regular season\nleadBlown= the Dallas lead (points) the box score shows them giving up\ndagger   = +7 if decided in the final 5:00 of regulation or OT\nhome     = +3 if at home\nrival    = +3 if the opponent is an NFC East rival\nseedGap  = opponent seed − Dallas seed, only when Dallas was the higher seed\n           and both seeds are verified (2007, 2016, 2023)</pre>Leads and scores come from the Pro-Football-Reference scoring summaries. Narrative details come from Wikipedia and AP.'],
    ['Counting rules', 'The window is the 2000 season through 3 Dec 2026. "Playoff trips" and "one-and-done" count completed seasons only. A one-score loss means a margin of 8 points or fewer. Cowboys counts (4–10 playoff record, 7 division titles, 6 twelve-win seasons) are computed in the browser from <code>data/cowboys-seasons.json</code>, and they match StatMuse\'s 4–10.'],
    ['What I left out', 'Anything I couldn\'t verify from a page I actually read: preseason odds and win totals, play-by-play details of the 2021 wild-card ending, and seeds for the 2003, 2006, 2009, 2014, 2018, 2021 and 2022 playoffs, which no metric uses. Cross-sport droughts come from a single aggregator (championshipdrought.com), cross-checked against Wikipedia for the Dallas teams.']
  ];
  $('method-body').innerHTML = methods.map(function (m) { return '<div class="m"><h4>' + m[0] + '</h4>' + m[1] + '</div>'; }).join('');

  /* ---------------- Sources ---------------- */
  $('source-list').innerHTML = D.sources.list.map(function (s) {
    return '<li><span class="id">' + s.id + '</span><a href="' + s.url + '" target="_blank" rel="noopener">' + s.title + '</a><br><span class="used">' + s.used + ' · accessed ' + D.sources.accessed + '</span></li>';
  }).join('');

  window.__MISERY = { dalRank: dalRank, hopeRank: hopeRank, poW: poW, poL: poL, oneDone: oneDone, trips: trips, oneScore: oneScore, ranked: ranked.map(function (t) { return t.ab + ':' + t.M.toFixed(1); }), hs: hbSorted.map(function (g) { return g.id + ':' + g.HS; }), sms: S.map(function (s, i) { return s.y + ':' + P[i].SMS.toFixed(1); }) };
})();
