/* Public Trust Ledger — static, dependency-free front end. Data: window.TRACKER_DATA (data/data.js). */
(function () {
  'use strict';
  const DATA = (window.TRACKER_DATA || []).slice();
  const META = window.TRACKER_META || {};
  const STATUSES = [
    { key: 'Allegation (reported)', cls: 'alleg', short: 'Allegation',
      def: 'Claims reported by credible journalists, whistleblowers or officials that have not been established by an official finding. Includes reported motives or links between events.' },
    { key: 'Documented fact (public record)', cls: 'fact', short: 'Documented fact',
      def: 'The core event is shown by a primary record (executive order, clemency warrant, financial disclosure, filing, press release) or consistent reporting by multiple established outlets. Does not imply wrongdoing.' },
    { key: 'Ongoing investigation/litigation', cls: 'ongoing', short: 'Ongoing',
      def: 'An open lawsuit, inspector-general review, congressional or judicial inquiry without a final resolution.' },
    { key: 'Official finding/ruling', cls: 'finding', short: 'Official finding',
      def: 'A court ruling, GAO decision, inspector-general report or watchdog determination has made a formal finding. Rulings may still be appealed.' }
  ];
  const SBY = Object.fromEntries(STATUSES.map(s => [s.key, s]));
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fmtDate = d => { if (!d) return 'date n/a'; const p = d.split('-'); if (p.length === 1) return p[0]; if (p.length === 2) return MONTHS[+p[1] - 1] + ' ' + p[0]; return MONTHS[+p[1] - 1] + ' ' + (+p[2]) + ', ' + p[0]; };
  const fmtUSD = n => n >= 1e9 ? '$' + (n / 1e9).toFixed(n % 1e9 ? 2 : 0).replace(/\.?0+$/, '') + 'B' : n >= 1e6 ? '$' + (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : n >= 1e3 ? '$' + Math.round(n / 1e3) + 'K' : '$' + n;
  const badge = st => { const s = SBY[st]; return `<span class="badge st-${s ? s.cls : 'fact'}" title="${esc(s ? s.def : '')}">${esc(s ? s.short : st)}</span>`; };
  const statusColor = st => `var(--s-${(SBY[st] || STATUSES[1]).cls})`;
  const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };

  DATA.sort((a, b) => b.date.localeCompare(a.date));
  const state = { q: '', cat: '', year: '', statuses: new Set(STATUSES.map(s => s.key)), view: 'table', sort: { k: 'date', dir: -1 }, tab: 'explore', pType: 'people', profile: null };

  // ---------- indexes ----------
  const ent = new Map(); // name -> {name,type,recs:[]}
  DATA.forEach(r => {
    (r.people || []).forEach(n => addEnt(n, 'person', r));
    (r.organizations || []).forEach(n => addEnt(n, 'org', r));
  });
  function addEnt(n, type, r) { const k = type + ':' + n; if (!ent.has(k)) ent.set(k, { key: k, name: n, type, recs: [] }); ent.get(k).recs.push(r); }

  // ---------- filters ----------
  const cats = [...new Set(DATA.map(r => r.category))].sort();
  $('#fcat').insertAdjacentHTML('beforeend', cats.map(c => `<option>${esc(c)}</option>`).join(''));
  const years = [...new Set(DATA.map(r => r.date.slice(0, 4)))].sort();
  $('#fyear').insertAdjacentHTML('beforeend', years.map(y => `<option>${y}</option>`).join(''));
  $('#fstatus').innerHTML = STATUSES.map(s => `<button class="chip" aria-pressed="true" data-st="${esc(s.key)}" title="${esc(s.def)}"><span class="dot" style="background:var(--s-${s.cls})"></span>${esc(s.short)}</button>`).join('');
  $('#fstatus').addEventListener('click', e => {
    const b = e.target.closest('.chip'); if (!b) return;
    const k = b.dataset.st;
    if (state.statuses.has(k) && state.statuses.size === STATUSES.length) { state.statuses = new Set([k]); }
    else if (state.statuses.has(k)) { state.statuses.delete(k); if (!state.statuses.size) state.statuses = new Set(STATUSES.map(s => s.key)); }
    else state.statuses.add(k);
    render();
  });
  $('#q').addEventListener('input', e => { state.q = e.target.value; render(); });
  $('#fcat').addEventListener('change', e => { state.cat = e.target.value; render(); });
  $('#fyear').addEventListener('change', e => { state.year = e.target.value; render(); });
  $('#reset').addEventListener('click', () => { state.q = ''; state.cat = ''; state.year = ''; state.statuses = new Set(STATUSES.map(s => s.key)); $('#q').value = ''; $('#fcat').value = ''; $('#fyear').value = ''; render(); });

  function hay(r) {
    return [r.title, r.summary, r.category, r.status, r.response, (r.people || []).join(' '), (r.organizations || []).join(' '), (r.tags || []).join(' '), r.sources.map(s => s.outlet + ' ' + s.title).join(' '), r.date].join(' ').toLowerCase();
  }
  DATA.forEach(r => { r._h = hay(r); });
  function filtered() {
    const terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);
    return DATA.filter(r => state.statuses.has(r.status) && (!state.cat || r.category === state.cat) && (!state.year || r.date.startsWith(state.year)) && terms.every(t => r._h.includes(t)));
  }

  // ---------- tabs ----------
  document.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('button[data-tab]'); if (b) setTab(b.dataset.tab); });
  function setTab(t, push = true) {
    state.tab = t;
    document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === t));
    document.querySelectorAll('main .panel').forEach(p => { p.hidden = p.id !== 'tab-' + t; });
    $('#filters').style.display = ['explore', 'timeline', 'money'].includes(t) ? '' : 'none';
    if (push && location.hash !== '#' + t && !(t === 'profiles' && state.profile)) history.replaceState(null, '', '#' + t);
    render();
  }

  // ---------- explore ----------
  $('#vTable').onclick = () => { state.view = 'table'; $('#vTable').classList.add('on'); $('#vCards').classList.remove('on'); render(); };
  $('#vCards').onclick = () => { state.view = 'cards'; $('#vCards').classList.add('on'); $('#vTable').classList.remove('on'); render(); };

  function renderStats(list) {
    const c = {}; list.forEach(r => c[r.status] = (c[r.status] || 0) + 1);
    const total = list.length || 1;
    $('#stats').innerHTML = `<div class="stat total"><b>${list.length}</b><small>records shown of ${DATA.length} · ${DATA.reduce((n, r) => n + r.sources.length, 0)} source links</small></div>` +
      STATUSES.map(s => `<button class="stat" data-only="${esc(s.key)}" title="Show only: ${esc(s.def)}"><b style="color:var(--s-${s.cls})">${c[s.key] || 0}</b><small>${esc(s.key)}</small></button>`).join('') +
      `<div class="statbar" aria-hidden="true">${STATUSES.map(s => `<div style="width:${(c[s.key] || 0) / total * 100}%;background:var(--s-${s.cls})"></div>`).join('')}</div>`;
    $('#stats').querySelectorAll('[data-only]').forEach(b => b.onclick = () => { state.statuses = new Set([b.dataset.only]); render(); });
  }
  function renderExplore(list) {
    renderStats(list);
    $('#count').textContent = `${list.length} record${list.length === 1 ? '' : 's'} · click any record for details and sources`;
    if (!list.length) { $('#results').innerHTML = '<div class="empty">No records match these filters.</div>'; return; }
    const s = state.sort;
    const sorted = list.slice().sort((a, b) => { const x = (a[s.k] || ''), y = (b[s.k] || ''); return (x < y ? -1 : x > y ? 1 : 0) * s.dir; });
    if (state.view === 'table') {
      const arrow = k => s.k === k ? (s.dir > 0 ? ' ▲' : ' ▼') : '';
      $('#results').innerHTML = `<table><thead><tr><th data-k="date">Date${arrow('date')}</th><th data-k="title">Event${arrow('title')}</th><th data-k="status">Status${arrow('status')}</th><th data-k="category" class="hide-sm">Category${arrow('category')}</th><th class="hide-sm">Sources</th></tr></thead><tbody>` +
        sorted.map(r => `<tr data-id="${esc(r.id)}"><td class="date">${fmtDate(r.date)}</td><td class="t">${esc(r.title)}${r.amount_usd ? ` <span class="cat">· ${fmtUSD(r.amount_usd)}</span>` : ''}</td><td>${badge(r.status)}</td><td class="hide-sm cat">${esc(r.category)}</td><td class="hide-sm srcline">${esc([...new Set(r.sources.map(x => x.outlet.replace(/\s*\(.*\)$/, '')))].slice(0, 2).join(', '))}${r.sources.length > 2 ? ' +' + (r.sources.length - 2) : ''}</td></tr>`).join('') + '</tbody></table>';
      $('#results').querySelectorAll('th[data-k]').forEach(th => th.onclick = () => { const k = th.dataset.k; state.sort = { k, dir: s.k === k ? -s.dir : (k === 'date' ? -1 : 1) }; render(); });
    } else {
      $('#results').innerHTML = '<div class="cards">' + sorted.map(r => `<article class="card b-${SBY[r.status].cls}" data-id="${esc(r.id)}" tabindex="0"><div class="meta">${badge(r.status)}<span>${fmtDate(r.date)}</span><span>· ${esc(r.category)}</span></div><h3>${esc(r.title)}</h3><p>${esc(r.summary)}</p><div class="srcline">Sources: ${esc(r.sources.map(x => x.outlet).join(' · '))}</div></article>`).join('') + '</div>';
    }
  }
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-id]'); const ea = e.target.closest('a');
    if (el && (!ea || ea.hasAttribute('data-id'))) openRecord(el.dataset.id);
    const p = e.target.closest('[data-ent]'); if (p) { openProfile(p.dataset.ent); }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeDrawer();
    if (e.key === 'Enter' && e.target.matches('[data-id]')) openRecord(e.target.dataset.id);
  });

  // ---------- record drawer ----------
  function openRecord(id) {
    const r = DATA.find(x => x.id === id); if (!r) return;
    const s = SBY[r.status];
    const ents = [...(r.people || []).map(n => ['person', n]), ...(r.organizations || []).map(n => ['org', n])];
    $('#dBody').innerHTML = `<div>${badge(r.status)} <span class="cat">${fmtDate(r.date)} · ${esc(r.category)}</span></div>
      <h2 id="dTitle">${esc(r.title)}</h2>
      <p class="statusnote"><strong>Status:</strong> ${esc(r.status)} — ${esc(s.def)}</p>
      <p>${esc(r.summary)}</p>
      ${r.response ? `<div class="resp"><strong>Response / denial (as reported):</strong> ${esc(r.response)}</div>` : ''}
      <dl class="dl">
        ${r.amount_usd ? `<dt>Amount</dt><dd><strong>${fmtUSD(r.amount_usd)}</strong> — ${esc(r.amount_label || '')}${r.money_from ? `<br><span class="flow">${esc(r.money_from)} → ${esc(r.money_to || '')}</span>` : ''}</dd>` : ''}
        <dt>Named in sources</dt><dd><div class="pills">${ents.map(([t, n]) => `<button class="pill" data-ent="${esc(t + ':' + n)}">${t === 'person' ? '' : '▣ '}${esc(n)}</button>`).join('') || '—'}</div></dd>
        ${r.tags && r.tags.length ? `<dt>Tags</dt><dd>${esc(r.tags.join(', '))}</dd>` : ''}
        <dt>Record ID</dt><dd><code>${esc(r.id)}</code></dd>
      </dl>
      <h3>Original sources — read these</h3>
      <ul class="srcs">${r.sources.map(x => `<li><span class="kind">${esc(x.kind)}</span> · ${esc(x.outlet)}${x.date ? ' · ' + fmtDate(x.date) : ''}<br><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.title)} ↗</a><br><span class="cat">${esc(host(x.url))}</span></li>`).join('')}</ul>
      <p class="cat">Summary written for this project; all reporting credit belongs to the sources above. Spot an error or have a response to add? See CONTRIBUTING.md.</p>`;
    $('#drawer').hidden = false; $('#dClose').focus();
  }
  function closeDrawer() { $('#drawer').hidden = true; }
  $('#dClose').onclick = closeDrawer;
  $('#drawer').addEventListener('click', e => { if (e.target.id === 'drawer') closeDrawer(); });

  // ---------- timeline ----------
  function renderTimeline(list) {
    const asc = list.slice().sort((a, b) => a.date.localeCompare(b.date));
    let html = '', cur = '';
    asc.forEach(r => {
      const m = r.date.length >= 7 ? r.date.slice(0, 7) : r.date.slice(0, 4);
      if (m !== cur) { cur = m; html += `<div class="tl-month">${m.length === 7 ? MONTHS[+m.slice(5) - 1] + ' ' + m.slice(0, 4) : m + ' (month not specified)'}</div>`; }
      html += `<div class="tl-item" data-id="${esc(r.id)}" tabindex="0" style="--c:${statusColor(r.status)}"><span class="d">${fmtDate(r.date)}</span> ${badge(r.status)} <span class="cat">${esc(r.category)}</span><b>${esc(r.title)}</b></div>`;
    });
    $('#timeline').innerHTML = html || '<div class="empty">No records match these filters.</div>';
  }

  // ---------- follow the money ----------
  function renderMoney(list) {
    const rows = list.filter(r => typeof r.amount_usd === 'number' && r.amount_usd > 0).sort((a, b) => b.amount_usd - a.amount_usd);
    if (!rows.length) { $('#money').innerHTML = '<div class="empty">No sourced amounts in the current filter.</div>'; return; }
    const max = Math.log10(rows[0].amount_usd), min = Math.log10(Math.min(...rows.map(r => r.amount_usd))) - 0.5;
    $('#money').innerHTML = rows.map(r => {
      const w = 8 + 92 * (Math.log10(r.amount_usd) - min) / (max - min || 1);
      return `<div class="money-row" data-id="${esc(r.id)}" tabindex="0"><div class="lbl"><b>${esc(r.amount_label || r.title)}</b><small>${fmtDate(r.date)} · ${badge(r.status)}</small>${r.money_from ? `<div class="flow">${esc(r.money_from)} → ${esc(r.money_to || '')}</div>` : ''}</div><div class="barwrap"><div class="bar" style="width:${w}%;background:${statusColor(r.status)}"><span>${fmtUSD(r.amount_usd)}</span></div></div></div>`;
    }).join('') + `<p class="hint" style="margin-top:12px">${rows.length} records carry a sourced figure. Click a row for the record and its sources.</p>`;
  }

  // ---------- network ----------
  let netCache = null;
  ['#netPeople', '#netOrgs', '#netMin'].forEach(s => $(s).addEventListener('change', () => { netCache = null; renderNetwork(); }));
  function buildGraph() {
    const minR = +$('#netMin').value, wantP = $('#netPeople').checked, wantO = $('#netOrgs').checked;
    const nodes = [...ent.values()].filter(e => e.recs.length >= minR && ((e.type === 'person' && wantP) || (e.type === 'org' && wantO)));
    const idx = new Map(nodes.map((n, i) => [n.key, i]));
    const em = new Map();
    DATA.forEach(r => {
      const ks = [...(r.people || []).map(n => 'person:' + n), ...(r.organizations || []).map(n => 'org:' + n)].filter(k => idx.has(k));
      for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) { const a = idx.get(ks[i]), b = idx.get(ks[j]); const k = a < b ? a + '-' + b : b + '-' + a; em.set(k, (em.get(k) || 0) + 1); }
    });
    const edges = [...em.entries()].map(([k, w]) => { const [a, b] = k.split('-').map(Number); return { a, b, w }; });
    // deterministic force layout
    const W = 1000, H = 640, N = nodes.length;
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    nodes.forEach((n, i) => { const ang = i / N * Math.PI * 2; n.x = W / 2 + Math.cos(ang) * 250 + rnd() * 20; n.y = H / 2 + Math.sin(ang) * 200 + rnd() * 20; n.vx = 0; n.vy = 0; n.r = 5 + Math.sqrt(n.recs.length) * 4; });
    const k = Math.sqrt(W * H / Math.max(N, 1)) * 0.95;
    for (let it = 0; it < 380; it++) {
      const t = 1 - it / 380;
      for (let i = 0; i < N; i++) { const a = nodes[i]; for (let j = i + 1; j < N; j++) { const b = nodes[j]; let dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy + 0.01, d = Math.sqrt(d2); const f = Math.min(k * k / d2 * 1.4, 60); dx /= d; dy /= d; a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f; } }
      edges.forEach(e => { const a = nodes[e.a], b = nodes[e.b]; let dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) + 0.01; const f = (d * d / k) * 0.004 * Math.min(e.w, 3); dx /= d; dy /= d; a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f; });
      nodes.forEach(n => { n.vx += (W / 2 - n.x) * 0.006; n.vy += (H / 2 - n.y) * 0.009; const sp = Math.sqrt(n.vx * n.vx + n.vy * n.vy) || 1, lim = 18 * t + 0.5; n.x += n.vx / sp * Math.min(sp, lim); n.y += n.vy / sp * Math.min(sp, lim); n.vx *= 0.5; n.vy *= 0.5; n.x = Math.max(30, Math.min(W - 30, n.x)); n.y = Math.max(20, Math.min(H - 20, n.y)); });
    }
    return { nodes, edges };
  }
  function renderNetwork() {
    if (!netCache) netCache = buildGraph();
    const { nodes, edges } = netCache, svg = $('#net');
    const labelMin = nodes.length > 60 ? 3 : 2;
    svg.innerHTML = `<g class="edges">${edges.map((e, i) => `<line data-e="${i}" x1="${nodes[e.a].x.toFixed(1)}" y1="${nodes[e.a].y.toFixed(1)}" x2="${nodes[e.b].x.toFixed(1)}" y2="${nodes[e.b].y.toFixed(1)}" style="stroke-width:${Math.min(1 + e.w * 0.6, 4)}"></line>`).join('')}</g>` +
      `<g class="nodes">${nodes.map((n, i) => `<circle data-n="${i}" data-ent="${esc(n.key)}" class="${n.type}" cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="${n.r.toFixed(1)}"><title>${esc(n.name)} — ${n.recs.length} record(s)</title></circle>`).join('')}</g>` +
      `<g class="labels">${nodes.map((n, i) => n.recs.length >= labelMin ? `<text data-l="${i}" x="${(n.x > 820 ? n.x - n.r - 3 : n.x + n.r + 3).toFixed(1)}" y="${(n.y + 4).toFixed(1)}"${n.x > 820 ? ' text-anchor="end"' : ''}>${esc(n.name)}</text>` : '').join('')}</g>` +
      `<g transform="translate(16,616)"><circle cx="6" cy="0" r="6" class="person"></circle><text x="16" y="4">Person</text><circle cx="86" cy="0" r="6" class="org"></circle><text x="96" y="4">Organization</text><text x="210" y="4">${nodes.length} nodes · ${edges.length} links</text></g>`;
    const tip = $('#netTip');
    svg.querySelectorAll('circle[data-n]').forEach(c => {
      c.addEventListener('mouseenter', () => {
        const i = +c.dataset.n, nb = new Set([i]);
        svg.querySelectorAll('line').forEach(l => { const e = edges[+l.dataset.e]; const on = e.a === i || e.b === i; l.classList.toggle('hl', on); if (on) { nb.add(e.a); nb.add(e.b); } });
        svg.querySelectorAll('circle[data-n]').forEach(o => o.classList.toggle('dim', !nb.has(+o.dataset.n)));
        svg.querySelectorAll('text[data-l]').forEach(o => o.classList.toggle('dim', !nb.has(+o.dataset.l)));
        const n = nodes[i]; tip.hidden = false; tip.innerHTML = `<b>${esc(n.name)}</b><br>${n.recs.length} record(s) · ${nb.size - 1} connection(s)`;
        const bb = svg.getBoundingClientRect(), sc = bb.width / 1000; tip.style.left = Math.min(n.x * sc + 12, bb.width - 200) + 'px'; tip.style.top = (n.y * sc + 10) + 'px';
      });
      c.addEventListener('mouseleave', () => { tip.hidden = true; svg.querySelectorAll('.hl,.dim').forEach(o => o.classList.remove('hl', 'dim')); });
    });
  }

  // ---------- profiles ----------
  $('#pPeople').onclick = () => { state.pType = 'people'; $('#pPeople').classList.add('on'); $('#pOrgs').classList.remove('on'); renderProfiles(); };
  $('#pOrgs').onclick = () => { state.pType = 'orgs'; $('#pOrgs').classList.add('on'); $('#pPeople').classList.remove('on'); renderProfiles(); };
  $('#pq').addEventListener('input', renderProfiles);
  function openProfile(key) {
    closeDrawer(); state.profile = key; const e = ent.get(key); if (e) { state.pType = e.type === 'person' ? 'people' : 'orgs'; $('#pPeople').classList.toggle('on', state.pType === 'people'); $('#pOrgs').classList.toggle('on', state.pType === 'orgs'); }
    history.replaceState(null, '', '#profile=' + encodeURIComponent(key)); setTab('profiles', false);
  }
  function renderProfiles() {
    const q = $('#pq').value.toLowerCase(), t = state.pType === 'people' ? 'person' : 'org';
    const list = [...ent.values()].filter(e => e.type === t && e.name.toLowerCase().includes(q)).sort((a, b) => b.recs.length - a.recs.length || a.name.localeCompare(b.name));
    $('#plist').innerHTML = list.map(e => `<li><button data-ent="${esc(e.key)}" class="${e.key === state.profile ? 'on' : ''}"><span>${esc(e.name)}</span><small>${e.recs.length}</small></button></li>`).join('');
    const e = ent.get(state.profile) || list[0];
    if (!e) { $('#profile').innerHTML = '<p class="hint">No match.</p>'; return; }
    const st = {}; e.recs.forEach(r => st[r.status] = (st[r.status] || 0) + 1);
    const co = new Map(); e.recs.forEach(r => [...(r.people || []).map(n => 'person:' + n), ...(r.organizations || []).map(n => 'org:' + n)].forEach(k => { if (k !== e.key) co.set(k, (co.get(k) || 0) + 1); }));
    const cos = [...co.entries()].sort((a, b) => b[1] - a[1]).slice(0, 24);
    const money = e.recs.filter(r => r.amount_usd);
    const outlets = [...new Set(e.recs.flatMap(r => r.sources.map(s => s.outlet)))];
    $('#profile').innerHTML = `<span class="kind">${e.type === 'person' ? 'Person' : 'Organization'}</span><h2>${esc(e.name)}</h2>
      <p class="hint">Named in ${e.recs.length} record(s) in this dataset. Being named does not imply wrongdoing — many entries are officials who investigated, ruled, or raised concerns.</p>
      <div class="pills">${STATUSES.filter(s => st[s.key]).map(s => `<span class="badge st-${s.cls}">${st[s.key]} × ${esc(s.short)}</span>`).join(' ')}</div>
      ${money.length ? `<p><strong>Sourced amounts in these records:</strong> ${money.map(r => `${fmtUSD(r.amount_usd)} (${esc(r.amount_label)})`).join('; ')}</p>` : ''}
      <h3>Records</h3>${e.recs.slice().sort((a, b) => b.date.localeCompare(a.date)).map(r => `<div class="prec" data-id="${esc(r.id)}" tabindex="0"><span class="cat">${fmtDate(r.date)}</span> ${badge(r.status)}<br><b>${esc(r.title)}</b></div>`).join('')}
      <h3>Appears alongside</h3><div class="pills">${cos.map(([k, n]) => `<button class="pill" data-ent="${esc(k)}">${k.startsWith('org:') ? '▣ ' : ''}${esc(k.split(':').slice(1).join(':'))} · ${n}</button>`).join('') || '—'}</div>
      <h3>Reporting cited</h3><p class="cat">${esc(outlets.join(' · '))}</p>`;
  }

  // ---------- sources ----------
  function outletKey(o) { return o.replace(/\s*\((via|republishing)[^)]*\)\s*$/i, '').replace(/\s*\(.*?\)\s*$/, '').trim(); }
  function renderSources() {
    const m = new Map();
    DATA.forEach(r => r.sources.forEach(s => { const k = outletKey(s.outlet); if (!m.has(k)) m.set(k, { name: k, kinds: new Set(), items: [] }); const o = m.get(k); o.kinds.add(s.kind); o.items.push({ s, r }); }));
    const list = [...m.values()].sort((a, b) => b.items.length - a.items.length || a.name.localeCompare(b.name));
    const kinds = { primary: 0, news: 0, congressional: 0, watchdog: 0 }; DATA.forEach(r => r.sources.forEach(s => kinds[s.kind]++));
    $('#sources').innerHTML = `<div class="prose"><h2>Sources &amp; attribution</h2>
      <p>This ledger exists because of the reporters, editors, watchdog groups, auditors, judges' clerks and public servants who produced the underlying work. Every record links directly to them. Please <strong>read, subscribe to and support</strong> the original outlets. Summaries here are our own short descriptions; no article text is reproduced beyond a few words. Linking does not imply that any outlet or agency endorses this project.</p>
      <p>Where an article is paywalled, we sometimes link a syndicated or archived copy and still credit the original outlet (shown as “via …”). Partisan congressional letters are labelled <em>congressional</em> and used for what they document.</p>
      <p class="cat">${list.length} outlets/bodies · ${kinds.primary} primary documents · ${kinds.news} news reports · ${kinds.congressional} congressional documents · ${kinds.watchdog} watchdog publications</p></div>
      <div class="outlets">${list.map(o => `<div class="outlet"><h3>${esc(o.name)}</h3><span class="kind">${[...o.kinds].join(' · ')} · ${o.items.length} link(s)</span><ul>${o.items.map(({ s, r }) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a>${s.date ? ' <span class="cat">(' + fmtDate(s.date) + ')</span>' : ''}<br><span class="cat">cited in: <a href="#" data-id="${esc(r.id)}">${esc(r.title.slice(0, 70))}${r.title.length > 70 ? '…' : ''}</a></span></li>`).join('')}</ul></div>`).join('')}</div>`;
  }

  // ---------- about ----------
  $('#legend').innerHTML = STATUSES.map(s => `<div><span>${badge(s.key)}<br><small>${esc(s.key)}</small></span><span>${esc(s.def)}</span></div>`).join('');
  $('#aboutCount').textContent = DATA.length;
  $('#built').textContent = META.generated || 'n/a';

  // ---------- render ----------
  function render() {
    document.querySelectorAll('#fstatus .chip').forEach(b => b.setAttribute('aria-pressed', state.statuses.has(b.dataset.st)));
    const list = filtered();
    if (state.tab === 'explore') renderExplore(list);
    else if (state.tab === 'timeline') renderTimeline(list);
    else if (state.tab === 'money') renderMoney(list);
    else if (state.tab === 'network') renderNetwork();
    else if (state.tab === 'profiles') renderProfiles();
    else if (state.tab === 'sources') renderSources();
  }
  document.addEventListener('click', e => { const a = e.target.closest('a[data-id]'); if (a) e.preventDefault(); });

  const h = decodeURIComponent(location.hash.slice(1));
  if (h.startsWith('profile=')) { state.profile = h.slice(8); const e = ent.get(state.profile); if (e) state.pType = e.type === 'person' ? 'people' : 'orgs'; $('#pPeople').classList.toggle('on', state.pType === 'people'); $('#pOrgs').classList.toggle('on', state.pType === 'orgs'); setTab('profiles', false); }
  else if (h.startsWith('record=')) { setTab('explore', false); openRecord(h.slice(7)); }
  else setTab(['explore', 'timeline', 'network', 'money', 'profiles', 'sources', 'about'].includes(h) ? h : 'explore', false);
  window.__ledger = { setTab, openRecord, openProfile, count: DATA.length };
})();
