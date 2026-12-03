/* Voices in the Wilderness — app logic. No dependencies, no network. MIT licence. */
(function () {
  "use strict";
  var D = window.ADVENT_DATA;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var esc = function (t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var R = {}; D.readings.forEach(function (r) { R[r.id] = r; });
  var ERA = {}; D.eras.forEach(function (e) { ERA[e.id] = e; });
  var TH = {}; D.themes.forEach(function (t) { TH[t.id] = t; });
  var BY_ID = {}; D.entries.forEach(function (e) { BY_ID[e.id] = e; });

  var state = { view: "explorer", reading: "isa", verse: null, theme: D.themes[0].id, eras: {}, author: "", type: "", q: "", sel: null };

  function shortRef(e) {
    var r = R[e.reading];
    var book = { isa: "Isa 40", ps: "Ps 85", pet: "2 Pt 3", mk: "Mk 1" }[e.reading];
    var v = e.verses; var vs = v.length > 1 ? v[0] + "–" + v[v.length - 1] : v[0];
    return '<span class="vref ' + e.reading + '" title="' + esc(r.ref) + '">' + book + ":" + vs + "</span>";
  }
  function hl(text) {
    text = esc(text);
    if (!state.q) return text;
    var q = state.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return text.replace(new RegExp("(" + esc(q) + ")", "gi"), "<mark>$1</mark>");
  }
  function passes(e) {
    var anyEra = Object.keys(state.eras).some(function (k) { return state.eras[k]; });
    if (anyEra && !state.eras[e.era]) return false;
    if (state.author && e.authorId !== state.author) return false;
    if (state.type === "quote" && !e.quote) return false;
    if (state.type === "summary" && !e.summary) return false;
    if (state.q) {
      var hay = [e.author, e.work, e.section, e.quote, e.summary, e.note, R[e.reading].ref].join(" ").toLowerCase();
      if (hay.indexOf(state.q.toLowerCase()) < 0) return false;
    }
    return true;
  }
  function byYear(a, b) { return a.year - b.year || a.id.localeCompare(b.id, undefined, { numeric: true }); }

  function card(e) {
    var h = '<article class="entry" data-r="' + e.reading + '" id="card-' + e.id + '">';
    h += '<div class="who"><div><b>' + hl(e.author) + '</b> <span class="when">(' + esc(e.dates) + ")</span></div>";
    h += '<div><span class="era">' + esc(ERA[e.era].name) + " · " + esc(ERA[e.era].span) + "</span>" + shortRef(e) + "</div></div>";
    if (e.quote) h += '<div><span class="badge q">Direct quotation</span></div><blockquote>' + hl(e.quote) + "</blockquote>";
    if (e.summary) h += '<div class="summary"><span class="badge s">Summary / interpretation</span>' + hl(e.summary) + "</div>";
    if (e.note) h += '<div class="note"><span class="badge n">Note</span>' + hl(e.note) + "</div>";
    h += '<div class="cite"><i>' + hl(e.work) + "</i>, " + hl(e.section) + ' — <a href="' + esc(e.url) + '" target="_blank" rel="noopener">source</a>';
    if (e.themes && e.themes.length) { h += " · "; e.themes.forEach(function (t) { h += '<button class="themeTag" data-theme="' + t + '">' + esc(TH[t].name) + "</button>"; }); }
    h += '<span class="rights">' + esc(e.rights) + "</span></div></article>";
    return h;
  }

  /* ---------- filters ---------- */
  function initFilters() {
    var ec = $("#eraChips");
    ec.innerHTML = D.eras.map(function (e) { return '<button class="chip" data-era="' + e.id + '" title="' + esc(e.span) + '">' + esc(e.name) + "</button>"; }).join("");
    ec.addEventListener("click", function (ev) {
      var b = ev.target.closest(".chip"); if (!b) return;
      state.eras[b.dataset.era] = !state.eras[b.dataset.era]; b.classList.toggle("on", state.eras[b.dataset.era]); render();
    });
    var seen = {}, authors = [];
    D.entries.slice().sort(byYear).forEach(function (e) { if (!seen[e.authorId]) { seen[e.authorId] = 1; authors.push(e); } });
    $("#authorSel").innerHTML += authors.map(function (e) { return '<option value="' + e.authorId + '">' + esc(e.author) + " (" + esc(e.dates) + ")</option>"; }).join("");
    $("#authorSel").addEventListener("change", function () { state.author = this.value; render(); });
    $("#typeSel").addEventListener("change", function () { state.type = this.value; render(); });
    $("#q").addEventListener("input", function () { state.q = this.value.trim(); render(); });
    $("#resetBtn").addEventListener("click", function () {
      state.eras = {}; state.author = ""; state.type = ""; state.q = "";
      $("#q").value = ""; $("#authorSel").value = ""; $("#typeSel").value = ""; $$(".chip").forEach(function (c) { c.classList.remove("on"); }); render();
    });
    document.addEventListener("click", function (ev) {
      var t = ev.target.closest(".themeTag"); if (!t) return;
      state.theme = t.dataset.theme; setView("threads");
    });
    var authorsN = authors.length, q = D.entries.filter(function (e) { return e.quote; }).length;
    $("#stats").textContent = D.entries.length + " sourced entries · " + q + " direct quotations · " + authorsN + " voices · " + D.eras.length + " eras · 4 readings";
  }

  /* ---------- explorer ---------- */
  function renderExplorer() {
    $("#readingTabs").innerHTML = D.readings.map(function (r) {
      var n = D.entries.filter(function (e) { return e.reading === r.id && passes(e); }).length;
      return '<button class="rtab' + (r.id === state.reading ? " active" : "") + '" data-r="' + r.id + '"><small>' + esc(r.title) + "</small><b>" + esc(r.ref) + "</b> · " + n + "</button>";
    }).join("");
    var r = R[state.reading];
    var h = "<h2>" + esc(r.ref) + "</h2><p class=\"tr\">Douay-Rheims (Challoner), public domain — " + esc(r.drRef) + '. <a href="' + esc(r.src) + '" target="_blank" rel="noopener">text source</a> · <a href="' + esc(D.usccb) + '" target="_blank" rel="noopener">Lectionary text (NABRE) at USCCB</a></p>';
    h += '<button class="verse' + (state.verse === null ? " active" : "") + '" data-v="all"><i>All verses</i></button>';
    r.verses.forEach(function (v) {
      var n = D.entries.filter(function (e) { return e.reading === r.id && e.verses.indexOf(v[0]) >= 0 && passes(e); }).length;
      h += '<button class="verse' + (state.verse === v[0] ? " active" : "") + '" data-v="' + v[0] + '"><span class="cnt' + (n ? "" : " zero") + '">' + n + "</span><sup>" + v[0] + "</sup>" + esc(v[1]) + "</button>";
    });
    $("#scripture").innerHTML = h;
    var list = D.entries.filter(function (e) { return e.reading === r.id && (state.verse === null || e.verses.indexOf(state.verse) >= 0) && passes(e); }).sort(byYear);
    var head = state.verse === null ? "All commentary on " + r.ref : r.ref.split(":")[0] + ":" + state.verse + " across the centuries";
    var c = "<h3>" + esc(head) + " <small class=\"hint\">(" + list.length + ", oldest first)</small></h3>";
    c += list.length ? list.map(card).join("") : '<div class="empty">No entries match this verse and filter. Verse without commentary yet? See README to add one from a public-domain source.</div>';
    $("#commentary").innerHTML = c;
  }

  /* ---------- timeline ---------- */
  function renderTimeline() {
    var W = 1140, H = 345, L = 40, Rr = 20, min = 0, max = 2100;
    var x = function (y) { return L + (y - min) / (max - min) * (W - L - Rr); };
    var list = D.entries.filter(passes).sort(byYear);
    var lanes = { isa: 70, ps: 110, pet: 150, mk: 190 };
    var col = { isa: "#6b3fa0", ps: "#2f7a5b", pet: "#b8572c", mk: "#2d5fa0" };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" width="100%" role="img" aria-label="Timeline of commentary, 1st to 21st century">';
    D.eras.forEach(function (e, i) {
      s += '<rect x="' + x(e.from) + '" y="40" width="' + (x(e.to) - x(e.from)) + '" height="170" fill="' + (i % 2 ? "#f6f0fb" : "#efe7f7") + '"/>';
      s += '<text x="' + (x(e.from) + 4) + '" y="54" font-size="11" fill="#6b3fa0">' + esc({ golden: "Great Fathers" }[e.id] || e.name) + "</text>";
    });
    for (var c = 1; c <= 21; c++) {
      var yr = (c - 1) * 100; s += '<line x1="' + x(yr) + '" x2="' + x(yr) + '" y1="210" y2="216" stroke="#888"/>';
      s += '<text x="' + (x(yr) + 2) + '" y="230" font-size="10" fill="#6a5e75">' + c + (c === 1 ? "st" : c === 2 ? "nd" : c === 3 ? "rd" : c === 21 ? "st" : "th") + "</text>";
    }
    s += '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="210" y2="210" stroke="#4b2a6b" stroke-width="2"/>';
    Object.keys(lanes).forEach(function (k) { s += '<text x="2" y="' + (lanes[k] + 4) + '" font-size="10" fill="' + col[k] + '">' + { isa: "Isa", ps: "Ps", pet: "2Pt", mk: "Mk" }[k] + "</text>"; });
    var stack = {};
    list.forEach(function (e) {
      var key = e.reading + "|" + Math.round(x(e.year) / 9);
      var k = stack[key] = (stack[key] || 0) + 1;
      var cy = lanes[e.reading] + ((k - 1) % 3 - 1) * 9, cx = x(e.year) + Math.floor((k - 1) / 3) * 9;
      s += '<circle class="tdot' + (state.sel === e.id ? " sel" : "") + '" data-id="' + e.id + '" cx="' + cx.toFixed(1) + '" cy="' + cy + '" r="5.5" fill="' + col[e.reading] + '"><title>' + esc(e.author) + " — " + esc(R[e.reading].ref) + "</title></circle>";
    });
    D.milestones.forEach(function (m, i) {
      var mx = x(m.year), my = 244 + i * 14, end = mx > W * 0.62;
      s += '<line x1="' + mx + '" x2="' + mx + '" y1="210" y2="' + (my - 9) + '" stroke="#c99a2e" stroke-dasharray="2 2"/>';
      s += '<text x="' + (end ? mx - 3 : mx + 3) + '" y="' + my + '" font-size="10" fill="#7a5b12"' + (end ? ' text-anchor="end"' : "") + '>' + esc(m.label) + "</text>";
    });
    s += "</svg>";
    $("#timeline").innerHTML = s;
    var sel = state.sel && BY_ID[state.sel];
    $("#timelineDetail").innerHTML = sel ? card(sel) : '<p class="hint">' + list.length + " entries shown. Select a dot.</p>";
  }

  /* ---------- threads ---------- */
  function renderThreads() {
    $("#threadTabs").innerHTML = D.themes.map(function (t) {
      var n = D.entries.filter(function (e) { return e.themes.indexOf(t.id) >= 0 && passes(e); }).length;
      return '<button data-t="' + t.id + '" class="' + (t.id === state.theme ? "active" : "") + '">' + esc(t.name) + " · " + n + "</button>";
    }).join("");
    var t = TH[state.theme];
    var list = D.entries.filter(function (e) { return e.themes.indexOf(t.id) >= 0 && passes(e); }).sort(byYear);
    var h = '<p class="threadIntro">' + esc(t.blurb) + ' <span class="hint">A thread through all four readings, oldest voice first.</span></p><div class="thread">';
    h += list.length ? list.map(card).join("") : '<div class="empty">No entries match the current filters.</div>';
    $("#threadBody").innerHTML = h + "</div>";
  }

  /* ---------- compare ---------- */
  function verseKeys() {
    var out = [];
    D.readings.forEach(function (r) { r.verses.forEach(function (v) {
      var n = D.entries.filter(function (e) { return e.reading === r.id && e.verses.indexOf(v[0]) >= 0; }).length;
      if (n >= 2) out.push({ k: r.id + ":" + v[0], label: r.ref.split(":")[0] + ":" + v[0] + " (" + n + " voices)" });
    }); });
    return out;
  }
  function initCompare() {
    var vk = verseKeys();
    $("#cmpVerse").innerHTML = vk.map(function (v) { return '<option value="' + v.k + '">' + esc(v.label) + "</option>"; }).join("");
    $("#cmpVerse").value = "mk:3";
    $("#cmpVerse").addEventListener("change", function () { fillCompare(true); });
    $("#cmpA").addEventListener("change", function () { showCmp(); });
    $("#cmpB").addEventListener("change", function () { showCmp(); });
    fillCompare(true);
  }
  function fillCompare(reset) {
    var p = $("#cmpVerse").value.split(":"), rid = p[0], v = +p[1];
    var list = D.entries.filter(function (e) { return e.reading === rid && e.verses.indexOf(v) >= 0; }).sort(byYear);
    var opts = list.map(function (e) { return '<option value="' + e.id + '">' + esc(e.author) + " — " + esc(ERA[e.era].span) + "</option>"; }).join("");
    $("#cmpA").innerHTML = opts; $("#cmpB").innerHTML = opts;
    if (reset && list.length) { $("#cmpA").value = list[0].id; $("#cmpB").value = list[list.length - 1].id; }
    showCmp();
  }
  function showCmp() {
    var a = BY_ID[$("#cmpA").value], b = BY_ID[$("#cmpB").value];
    $("#cmpAOut").innerHTML = a ? card(a) : ""; $("#cmpBOut").innerHTML = b ? card(b) : "";
  }

  /* ---------- routing ---------- */
  function setView(v) {
    state.view = v;
    $$(".tabs button").forEach(function (b) { b.classList.toggle("active", b.dataset.view === v); });
    $$(".view").forEach(function (s) { s.classList.toggle("active", s.id === "view-" + v); });
    if (location.hash !== "#" + v) history.replaceState(null, "", "#" + v);
    render();
  }
  function render() {
    if (state.view === "explorer") renderExplorer();
    else if (state.view === "timeline") renderTimeline();
    else if (state.view === "threads") renderThreads();
    else if (state.view === "compare") showCmp();
  }

  document.addEventListener("DOMContentLoaded", function () {
    initFilters();
    $(".tabs").addEventListener("click", function (ev) { var b = ev.target.closest("button[data-view]"); if (b) setView(b.dataset.view); });
    $("#readingTabs").addEventListener("click", function (ev) { var b = ev.target.closest(".rtab"); if (!b) return; state.reading = b.dataset.r; state.verse = null; render(); });
    $("#scripture").addEventListener("click", function (ev) { var b = ev.target.closest(".verse"); if (!b) return; state.verse = b.dataset.v === "all" ? null : +b.dataset.v; render(); });
    $("#timeline").addEventListener("click", function (ev) { var d = ev.target.closest(".tdot"); if (!d) return; state.sel = d.getAttribute("data-id"); renderTimeline(); });
    $("#threadTabs").addEventListener("click", function (ev) { var b = ev.target.closest("button"); if (!b) return; state.theme = b.dataset.t; renderThreads(); });
    initCompare();
    state.verse = 3;
    var h = (location.hash || "").slice(1);
    setView(["explorer", "timeline", "threads", "compare"].indexOf(h) >= 0 ? h : "explorer");
  });
  window.AdventApp = { state: state, setView: setView, render: render };
})();
