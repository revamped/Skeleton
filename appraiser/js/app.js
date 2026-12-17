/* Appraiser Buddy UI: Car -> Walkaround -> Loop -> Report. */
(function () {
  'use strict';
  var AB = window.AB, CL = AB.checklists, G = AB.gotchas, R = AB.route, S = AB.score, V = AB.vin, ST = AB.store;

  var list = ST.load();
  var settings = ST.settings();
  var cur = list.filter(function (a) { return a.id === ST.current(); })[0] || list[0];
  if (!cur) { cur = ST.blank(); list.unshift(cur); }
  var tab = 'car';
  var openSec = {};      // which walkaround sections are expanded
  var openHow = {};      // which "how to check" notes are expanded
  var planning = false, planMsg = '', planErr = '';
  var decodeMsg = '';

  var $ = function (s, el) { return (el || document).querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function persist() {
    cur.updated = Date.now();
    if (!ST.save(list)) toast('Storage is full: delete old appraisals to keep saving.');
    ST.setCurrent(cur.id);
  }

  // Speeds in data are written as {50} km/h.
  function speeds(s) {
    return String(s).replace(/\{(\d+)\}/g, function (m, n) {
      return settings.units === 'mi' ? Math.round(n / 1.609 / 5) * 5 + ' mph' : n + ' km/h';
    }).replace(/(\d+ (?:km\/h|mph))–(\d+ (?:km\/h|mph))/g, function (m, a, b) {
      return a.split(' ')[0] + '–' + b; // "40 km/h–80 km/h" -> "40–80 km/h"
    });
  }
  function money(n) { return S.money(n, settings.currency); }
  function range(c) { return S.range(c, settings.currency); }
  function km(n) { return settings.units === 'mi' ? (n / 1.609).toFixed(1) + ' mi' : n.toFixed(1) + ' km'; }

  // ---------- item sets ----------
  function tags() { return CL.tagsFor(cur.vehicle); }
  function gotchaItems() {
    var v = cur.vehicle;
    var model = [v.model, v.trim].filter(Boolean).join(' ');
    return G.match({ make: v.make, model: model, year: v.year, disp: v.disp, trans: v.trans, transGuessed: !v.transKnown, fuel: v.fuel }).map(G.asItem);
  }
  function walkItems() {
    var t = tags(), out = [];
    CL.WALKAROUND.forEach(function (sec) { sec.items.forEach(function (it) { if (CL.applies(it, t)) out.push(it); }); });
    return out;
  }
  function legItems(leg) { var t = tags(); return leg.items.filter(function (it) { return CL.applies(it, t); }); }
  function allItems() {
    var out = walkItems();
    CL.LEGS.forEach(function (l) { out = out.concat(legItems(l)); });
    return out.concat(gotchaItems());
  }
  function itemById(id) { return allItems().filter(function (i) { return i.id === id; })[0]; }
  function st(id) { return cur.state[id] || {}; }

  // ---------- item row ----------
  function sevChip(sev) { return '<span class="sev sev-' + sev + '">' + CL.SEVERITY[sev].label + '</span>'; }
  function row(it) {
    var s = st(it.id), status = s.status || '';
    var h = '<div class="item ' + (status ? 'is-' + status : '') + (it.gotcha ? ' gotcha' : '') + '" id="row-' + esc(it.id) + '" data-item="' + esc(it.id) + '">';
    h += '<div class="item-main"><div class="item-text">' + (it.gotcha ? '<span class="tag">VIN watch-list' + (it.possible ? ' · possible' : '') + '</span> ' : '') + esc(speeds(it.text)) + '</div>';
    if (it.how || it.why) h += '<button class="link how-btn" data-act="how" aria-expanded="' + !!openHow[it.id] + '">' + (openHow[it.id] ? 'Hide' : 'How to check') + '</button>';
    h += '</div>';
    if ((it.how || it.why) && openHow[it.id]) {
      h += '<div class="how">' + (it.why ? '<p>' + esc(speeds(it.why)) + '</p>' : '') + (it.how ? '<p><b>Check:</b> ' + esc(speeds(it.how)) + '</p>' : '') + '</div>';
    }
    h += '<div class="seg" role="group" aria-label="Result">' +
      btn('ok', 'OK', status) + btn('issue', 'Issue', status) + btn('na', 'N/A', status) + '</div>';
    if (status === 'issue') {
      var chosen = s.issue || it.issues[0].id;
      h += '<div class="issue-box">';
      if (it.issues.length > 1) {
        h += '<div class="issue-pick">' + it.issues.map(function (x) {
          return '<label class="radio"><input type="radio" name="iss-' + esc(it.id) + '" value="' + esc(x.id) + '"' + (x.id === chosen ? ' checked' : '') + ' data-act="pick"> ' + esc(x.label) + ' ' + sevChip(x.sev) + '</label>';
        }).join('') + '</div>';
      } else {
        h += '<div class="issue-one">' + esc(it.issues[0].label) + ' ' + sevChip(it.issues[0].sev) + '</div>';
      }
      var iss = it.issues.filter(function (x) { return x.id === chosen; })[0] || it.issues[0];
      var c = s.cost || iss.cost;
      h += '<div class="cost-row"><span>Repair estimate</span> ' + esc(settings.currency) +
        '<input type="number" inputmode="numeric" min="0" step="50" class="cost" data-act="cost" data-i="0" value="' + c[0] + '" aria-label="Low estimate">–' +
        '<input type="number" inputmode="numeric" min="0" step="50" class="cost" data-act="cost" data-i="1" value="' + c[1] + '" aria-label="High estimate">' +
        (s.cost ? ' <button class="link" data-act="reset-cost">reset</button>' : '') + '</div>';
      h += '<textarea class="note" data-act="note" rows="2" placeholder="Note (what you saw or heard)">' + esc(s.note || '') + '</textarea>';
      h += photoStrip(it.id);
      h += '</div>';
    }
    return h + '</div>';
  }
  function btn(v, label, status) {
    return '<button class="seg-btn ' + v + (status === v ? ' on' : '') + '" data-act="status" data-v="' + v + '" aria-pressed="' + (status === v) + '">' + label + '</button>';
  }
  function photoStrip(owner) {
    var ids = cur.photos[owner] || [];
    return '<div class="photos" data-owner="' + esc(owner) + '">' + ids.map(function (p) {
      return '<span class="thumb"><img data-photo="' + p + '" alt="Inspection photo"><button class="x" data-act="del-photo" data-photo-id="' + p + '" aria-label="Delete photo">×</button></span>';
    }).join('') + '<label class="add-photo">📷 Add photo<input type="file" accept="image/*" capture="environment" data-act="photo" hidden></label></div>';
  }

  // ---------- tabs ----------
  function render() {
    document.querySelectorAll('.tabbar button').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === tab); b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false'); });
    var html = tab === 'car' ? carTab() : tab === 'walk' ? walkTab() : tab === 'loop' ? loopTab() : reportTab();
    $('#main').innerHTML = html;
    renderPicker();
    loadThumbs();
  }

  function renderPicker() {
    var sel = $('#pick');
    sel.innerHTML = list.map(function (a) {
      return '<option value="' + a.id + '"' + (a.id === cur.id ? ' selected' : '') + '>' + esc(title(a)) + '</option>';
    }).join('');
  }
  function title(a) {
    var v = a.vehicle;
    var t = [v.year, v.make && V.titleCase(v.make), v.model].filter(Boolean).join(' ');
    return t || 'New appraisal · ' + new Date(a.created).toLocaleDateString();
  }

  function field(id, label, val, attrs) {
    return '<label class="field"><span>' + label + '</span><input id="f-' + id + '" data-field="' + id + '" value="' + esc(val == null ? '' : val) + '" ' + (attrs || '') + '></label>';
  }
  function select(id, label, val, opts) {
    return '<label class="field"><span>' + label + '</span><select id="f-' + id + '" data-field="' + id + '">' + opts.map(function (o) {
      return '<option value="' + o[0] + '"' + (o[0] === val ? ' selected' : '') + '>' + o[1] + '</option>';
    }).join('') + '</select></label>';
  }

  function carTab() {
    var v = cur.vehicle, g = gotchaItems();
    var h = '<section class="card"><h2>The car</h2>' +
      '<div class="vin-row">' + field('vin', 'VIN', v.vin, 'maxlength="17" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="17 characters, dash or door jamb"') +
      '<button class="btn primary" data-act="decode">Decode</button></div>' +
      (decodeMsg ? '<p class="hint">' + decodeMsg + '</p>' : '') +
      '<div class="grid">' +
      field('year', 'Year', v.year, 'inputmode="numeric" maxlength="4"') +
      field('make', 'Make', v.make && V.titleCase(v.make), 'list="makes" autocomplete="off"') +
      field('model', 'Model', v.model, 'autocomplete="off"') +
      field('trim', 'Trim / series', v.trim, 'autocomplete="off"') +
      field('disp', 'Engine (litres)', v.disp, 'inputmode="decimal" placeholder="e.g. 2.5"') +
      select('trans', 'Transmission', v.trans, [['auto', 'Automatic'], ['cvt', 'CVT'], ['dct', 'Dual-clutch (DCT)'], ['manual', 'Manual']]) +
      select('fuel', 'Fuel', v.fuel, [['gas', 'Gasoline'], ['diesel', 'Diesel'], ['hybrid', 'Hybrid'], ['ev', 'Electric']]) +
      select('drive', 'Drive', v.drive, [['fwd', 'FWD'], ['rwd', 'RWD'], ['awd', 'AWD'], ['4wd', '4WD']]) +
      field('odo', 'Odometer (' + (settings.units === 'mi' ? 'mi' : 'km') + ')', v.odo, 'inputmode="numeric"') +
      field('asking', 'Asking price (' + esc(settings.currency) + ')', v.asking, 'inputmode="numeric"') +
      '</div>' +
      (!v.transKnown && v.fuel !== 'ev' ? '<p class="hint warn">Confirm the transmission: the test-drive checklist changes with it (CVTs, dual-clutches and manuals each fail differently).</p>' : '') +
      '</section>';

    h += '<section class="card"><h2>Gotcha sheet</h2>';
    if (!v.make || !v.year) h += '<p class="muted">Decode the VIN or enter year, make and model to see known failure traps for this car.</p>';
    else if (!g.length) h += '<p class="muted">No known model-specific traps on file for this car. The full walkaround and loop still apply.</p>';
    else {
      h += '<p class="muted">Known failure traps for this model and year. Each one is checked off in the step where it shows (marked below), and counts in the report.</p>';
      g.forEach(function (it) {
        var s = st(it.id);
        var iss = it.issues[0];
        h += '<div class="gcard' + (s.status ? ' is-' + s.status : '') + '"><div class="gtitle">' + esc(it.text) + ' ' + sevChip(iss.sev) + (it.possible ? ' <span class="tag">possible: confirm engine/transmission</span>' : '') + '</div>' +
          '<p>' + esc(speeds(it.why)) + '</p><p><b>Check:</b> ' + esc(speeds(it.how)) + '</p>' +
          '<p class="gmeta">Where: <b>' + legName(it.leg) + '</b>' + (iss.cost[1] ? ' · Typical repair ' + range(iss.cost) : '') +
          (s.status ? ' · <b>' + (s.status === 'ok' ? 'Checked OK' : s.status === 'issue' ? 'Symptoms found' : 'N/A') + '</b>' : '') + '</p></div>';
      });
    }
    h += '</section>';

    h += '<section class="card"><h2>Settings</h2><div class="grid">' +
      select('s-units', 'Units', settings.units, [['km', 'km and km/h'], ['mi', 'miles and mph']]) +
      field('s-currency', 'Currency symbol', settings.currency, 'maxlength="4"') +
      select('s-voice', 'Voice prompts on the loop', settings.voice ? 'on' : 'off', [['on', 'On'], ['off', 'Off']]) +
      '</div><div class="row-btns"><button class="btn" data-act="new">New appraisal</button><button class="btn danger" data-act="delete">Delete this appraisal</button></div></section>';
    return h;
  }
  function legName(id) {
    if (id === 'walkaround') return 'Walkaround';
    var l = CL.LEGS.filter(function (x) { return x.id === id; })[0];
    return l ? 'Loop leg ' + l.n + ': ' + l.title : id;
  }

  function progress(items) {
    var done = items.filter(function (i) { return st(i.id).status; }).length;
    var bad = items.filter(function (i) { return st(i.id).status === 'issue'; }).length;
    return '<span class="prog">' + done + '/' + items.length + (bad ? ' · <b class="badtxt">' + bad + ' issue' + (bad > 1 ? 's' : '') + '</b>' : '') + '</span>';
  }

  function walkTab() {
    var t = tags();
    var gw = gotchaItems().filter(function (i) { return i.leg === 'walkaround'; });
    var h = '<p class="lead">Walk the car in daylight before you drive it. Photograph anything you flag: it backs up your offer.</p>';
    if (gw.length) h += secCard('gw', 'VIN watch-list', gw, null);
    CL.WALKAROUND.forEach(function (sec) {
      var items = sec.items.filter(function (it) { return CL.applies(it, t); });
      h += secCard(sec.id, sec.title, items, sec.photo);
    });
    return h;
  }
  function secCard(id, ttl, items, photo) {
    var open = openSec[id] !== undefined ? openSec[id] : id === 'gw' || id === 'papers';
    var h = '<details class="card sec" data-sec="' + id + '"' + (open ? ' open' : '') + '><summary><h2>' + esc(ttl) + '</h2>' + progress(items) + '</summary>';
    if (photo) h += '<div class="photo-prompt"><span>📸 ' + esc(photo) + '</span>' + photoStrip('sec:' + id) + '</div>';
    h += items.map(row).join('') + '</details>';
    return h;
  }

  function loopTab() {
    var r = cur.route;
    var h = '<section class="card"><h2>15-Minute Diagnostic Loop</h2>' +
      '<p class="muted">Sellers like a 5-minute loop that never passes 50 km/h. This plans a 12–18 minute round trip from the car\'s location that includes residential streets, a parking lot, a highway merge and a stop-and-go return.</p>' +
      '<div class="vin-row"><label class="field grow"><span>Seller\'s address (or "lat, lon")</span><input id="addr" value="' + esc(cur.addr || '') + '" placeholder="123 Main St, Springfield" autocomplete="street-address"></label></div>' +
      '<div class="row-btns"><button class="btn" data-act="gps"' + (planning ? ' disabled' : '') + '>📍 Use my location</button><button class="btn primary" data-act="plan"' + (planning ? ' disabled' : '') + '>' + (r ? 'Re-plan route' : 'Plan route') + '</button></div>' +
      (planMsg ? '<p class="hint" role="status">' + esc(planMsg) + '</p>' : '') +
      (planErr ? '<p class="hint bad" role="alert">' + esc(planErr) + '</p>' : '') + '</section>';
    if (r) {
      h += '<section class="card route"><div class="stats"><div><b>' + r.totalMin + ' min</b><span>total, incl. lot tests</span></div><div><b>' + km(r.km) + '</b><span>distance</span></div><div><b>' + km(r.fastKm) + '</b><span>at highway speed</span></div></div>' +
        mapSvg(r) +
        (r.warnings || []).map(function (w) { return '<p class="hint warn">' + esc(w) + '</p>'; }).join('') +
        '<a class="btn primary big" href="' + esc(r.gmaps) + '" target="_blank" rel="noopener">▶ Start in Google Maps</a>' +
        '<p class="small muted">Google Maps gives voice navigation and Android Auto/CarPlay. The waypoints are the parking lot and where the route joins and leaves the highway, so it follows this loop. <a href="' + esc(r.osm) + '" target="_blank" rel="noopener">Check the route on OpenStreetMap</a>' +
        (r.tries && r.tries.length > 1 ? ' · Tried ' + r.tries.length + ' highway options.' : '') + '</p></section>';
    }
    var leg = cur.leg || 0;
    h += '<div class="voice-row"><span class="muted small">Passenger or at a red light: tap a leg to hear its brief.</span></div>';
    CL.LEGS.forEach(function (l, i) {
      var items = gotchaItems().filter(function (g) { return g.leg === l.id; }).concat(legItems(l));
      var lr = r && r.legs ? legStats(r, l.id) : '';
      h += '<details class="card leg' + (i === leg ? ' current' : '') + '" data-leg="' + i + '"' + (i === leg ? ' open' : '') + '>' +
        '<summary><span class="legno">' + l.n + '</span><h2>' + esc(l.title) + '</h2>' + progress(items) + '</summary>' +
        '<p class="road">' + esc(speeds(l.road)) + (lr ? ' · ' + lr : '') + '</p>' +
        '<p>' + esc(speeds(l.brief)) + '</p>' +
        '<div class="row-btns"><button class="btn" data-act="say" data-leg="' + i + '">🔊 Read aloud</button>' +
        (i < CL.LEGS.length - 1 ? '<button class="btn" data-act="next-leg" data-leg="' + i + '">Next leg ›</button>' : '<button class="btn primary" data-act="tab" data-tab="report">See the report ›</button>') + '</div>' +
        items.map(row).join('') + '</details>';
    });
    return h;
  }
  function legStats(r, id) {
    // OSRM legs: [start->lot, lot->highway, highway->start] (or 2 legs without a lot).
    var L = r.legs, hasLot = L.length === 3;
    if (id === 'crawl' && hasLot) return '~' + Math.round(L[0].min) + ' min, ' + km(L[0].km);
    if (id === 'lot') return hasLot ? '~' + R.LOT_STOP_MIN + ' min of tests' : 'any quiet lot on the way';
    if (id === 'highway') { var x = hasLot ? L[1] : L[0]; return '~' + Math.round(x.min) + ' min, ' + km(x.km); }
    if (id === 'return') { var y = L[L.length - 1]; return '~' + Math.round(y.min) + ' min, ' + km(y.km); }
    return '';
  }

  // A small keyless map: the route line projected into an SVG, with start, lot and highway markers.
  function mapSvg(r) {
    var pts = r.path || [];
    if (pts.length < 2) return '';
    var W = 340, H = 220, pad = 16;
    var all = pts.concat([[r.origin.lat, r.origin.lon]]);
    var k = Math.cos(r.origin.lat * Math.PI / 180);
    var xs = all.map(function (p) { return p[1] * k; }), ys = all.map(function (p) { return p[0]; });
    var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs), minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
    var sc = Math.min((W - 2 * pad) / ((maxX - minX) || 1e-6), (H - 2 * pad) / ((maxY - minY) || 1e-6));
    var ox = (W - (maxX - minX) * sc) / 2, oy = (H - (maxY - minY) * sc) / 2;
    function P(lat, lon) { return [ox + (lon * k - minX) * sc, H - (oy + (lat - minY) * sc)]; }
    var d = pts.map(function (p, i) { var q = P(p[0], p[1]); return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('');
    function mark(p, label, cls) {
      if (!p) return '';
      var q = P(p.lat, p.lon);
      return '<g class="mk ' + cls + '"><circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="9"/><text x="' + q[0].toFixed(1) + '" y="' + (q[1] + 4).toFixed(1) + '">' + label + '</text></g>';
    }
    return '<svg class="map" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Route sketch: start, parking lot, highway stretch, back to start">' +
      '<path d="' + d + '" class="line"/>' +
      (r.stretch ? mark(r.stretch.from, 'H', 'hwy') + mark(r.stretch.to, 'H', 'hwy') : mark(r.hwy, 'H', 'hwy')) +
      mark(r.lot, 'P', 'lot') + mark(r.origin, 'S', 'start') + '</svg>' +
      '<p class="legend small muted"><b>S</b> start/finish · <b>P</b> parking lot' + (r.lot && r.lot.name ? ' (' + esc(r.lot.name) + ')' : '') + ' · <b>H</b> highway stretch' + (r.hwy && (r.hwy.ref || r.hwy.name) ? ' (' + esc(r.hwy.ref || r.hwy.name) + ')' : '') + '</p>';
  }

  function reportTab() {
    var v = cur.vehicle;
    var res = S.compute(allItems(), cur.state, v.asking);
    var tone = res.verdict.tone;
    var h = '<section class="card report"><div class="score-wrap"><div class="ring ' + tone + '" style="--p:' + res.score + '"><span>' + res.score + '</span></div>' +
      '<div><h2>' + esc(title(cur)) + '</h2><p class="verdict ' + tone + '">' + esc(res.verdict.label) + '</p>' +
      '<p class="muted small">' + res.checked + ' of ' + res.total + ' checks done (' + Math.round(res.coverage * 100) + '%)' + (v.odo ? ' · ' + Number(v.odo).toLocaleString() + (settings.units === 'mi' ? ' mi' : ' km') : '') + '</p></div></div>';
    if (res.coverage < 0.6) h += '<p class="hint warn">Less than 60% of the checks are done, so this score is provisional.</p>';
    if (res.unchecked.length) h += '<p class="hint warn">Not yet checked from the VIN watch-list: ' + res.unchecked.map(function (i) { return esc(i.text); }).join('; ') + '.</p>';
    h += '</section>';

    h += '<section class="card"><h2>Findings</h2>';
    if (!res.findings.length) h += '<p class="muted">No issues flagged yet.</p>';
    else {
      h += '<table class="findings"><thead><tr><th>Issue</th><th>Severity</th><th class="num">Est. repair</th></tr></thead><tbody>' +
        res.findings.map(function (f) {
          return '<tr><td>' + esc(f.issue.label) + (f.note ? '<div class="small muted">' + esc(f.note) + '</div>' : '') + '</td><td>' + sevChip(f.issue.sev) + '</td><td class="num">' + range(f.cost) + '</td></tr>';
        }).join('') + '</tbody><tfoot><tr><td colspan="2">Total repair estimate</td><td class="num"><b>' + range(res.repair) + '</b></td></tr></tfoot></table>';
    }
    h += '</section>';

    h += '<section class="card"><h2>Offer</h2>' + field('asking2', 'Asking price (' + esc(settings.currency) + ')', v.asking, 'inputmode="numeric"');
    var o = res.offer;
    if (!o) h += '<p class="muted">Enter the asking price to get an offer range.</p>';
    else if (o.none) h += '<p class="muted">No cost-backed flaws found, so any discount comes from comparing similar listings, not from this inspection.</p>';
    else {
      h += '<div class="ladder">' +
        '<div><span>Open at</span><b>' + money(o.opening) + '</b><small>asking minus the high estimate</small></div>' +
        '<div><span>Aim for</span><b>' + money(o.target) + '</b><small>minus the midpoint</small></div>' +
        '<div><span>Walk away above</span><b>' + money(o.walkaway) + '</b><small>minus the low estimate</small></div></div>';
      if (res.dealbreakers) h += '<p class="hint bad">A deal-breaker was found. A discount may not cover the risk: walk away, or pay for an independent pre-purchase inspection first.</p>';
    }
    var text = S.script(res, { year: v.year, make: v.make, model: v.model }, settings.currency);
    h += '<h3>Offer script</h3><textarea id="script" rows="9" readonly>' + esc(text) + '</textarea>' +
      '<div class="row-btns"><button class="btn primary" data-act="copy">Copy</button>' + (navigator.share ? '<button class="btn" data-act="share">Share</button>' : '') +
      '<button class="btn" data-act="print">Print / PDF</button></div>' +
      '<p class="small muted">Repair figures are rough independent-shop ranges for negotiating, not quotes. Prices vary by region. For anything flagged major, get a mechanic\'s pre-purchase inspection.</p></section>';
    return h;
  }

  // ---------- photo thumbs ----------
  var urlCache = {};
  function loadThumbs() {
    document.querySelectorAll('img[data-photo]').forEach(function (img) {
      var id = img.dataset.photo;
      if (urlCache[id]) { img.src = urlCache[id]; return; }
      ST.getPhoto(id).then(function (b) { if (b) { urlCache[id] = URL.createObjectURL(b); img.src = urlCache[id]; } }).catch(function () {});
    });
  }

  // ---------- events ----------
  function rerow(id) {
    var el = document.getElementById('row-' + id);
    var it = itemById(id);
    if (el && it) { el.outerHTML = row(it); loadThumbs(); }
    // refresh the section/leg progress counters
    document.querySelectorAll('details.sec, details.leg').forEach(function (d) {
      var items = Array.prototype.map.call(d.querySelectorAll('.item'), function (n) { return itemById(n.dataset.item); }).filter(Boolean);
      var p = d.querySelector('summary .prog');
      if (p) p.outerHTML = progress(items);
    });
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (b && b.tagName !== 'INPUT') {
      var act = b.dataset.act, itemEl = b.closest('[data-item]'), id = itemEl && itemEl.dataset.item;
      if (act === 'status') {
        var s = cur.state[id] = cur.state[id] || {};
        s.status = s.status === b.dataset.v ? '' : b.dataset.v;
        if (s.status === 'issue' && !s.issue) s.issue = itemById(id).issues[0].id;
        persist(); rerow(id);
      } else if (act === 'how') { openHow[id] = !openHow[id]; rerow(id); }
      else if (act === 'reset-cost') { delete cur.state[id].cost; persist(); rerow(id); }
      else if (act === 'del-photo') { delPhoto(b.dataset.photoId, b.closest('.photos').dataset.owner); }
      else if (act === 'decode') decode();
      else if (act === 'plan') planFromAddress();
      else if (act === 'gps') planFromGps();
      else if (act === 'say') say(+b.dataset.leg);
      else if (act === 'next-leg') { cur.leg = +b.dataset.leg + 1; persist(); render(); var n = document.querySelector('details.leg.current'); if (n) n.scrollIntoView({ behavior: 'smooth', block: 'start' }); if (settings.voice) say(cur.leg); }
      else if (act === 'tab') { tab = b.dataset.tab; render(); window.scrollTo(0, 0); }
      else if (act === 'copy') copy();
      else if (act === 'share') navigator.share({ title: 'Offer: ' + title(cur), text: $('#script').value }).catch(function () {});
      else if (act === 'print') window.print();
      else if (act === 'new') { cur = ST.blank(); list.unshift(cur); decodeMsg = ''; planErr = planMsg = ''; persist(); tab = 'car'; render(); }
      else if (act === 'delete') removeCurrent();
      return;
    }
    var tb = e.target.closest('.tabbar button');
    if (tb) { tab = tb.dataset.tab; render(); window.scrollTo(0, 0); }
  });

  // Remember which sections are open; opening a loop leg makes it the current leg.
  document.addEventListener('toggle', function (e) {
    var d = e.target;
    if (d.dataset && d.dataset.sec) openSec[d.dataset.sec] = d.open;
    if (d.dataset && d.dataset.leg && d.open && +d.dataset.leg !== cur.leg) {
      cur.leg = +d.dataset.leg; persist();
      document.querySelectorAll('details.leg').forEach(function (x) { x.classList.toggle('current', x === d); });
    }
  }, true);

  document.addEventListener('change', function (e) {
    var el = e.target, act = el.dataset.act, itemEl = el.closest('[data-item]'), id = itemEl && itemEl.dataset.item;
    if (act === 'pick') { cur.state[id].issue = el.value; delete cur.state[id].cost; persist(); rerow(id); return; }
    if (act === 'photo') { addPhoto(el); return; }
    if (el.id === 'pick') { cur = list.filter(function (a) { return a.id === el.value; })[0]; decodeMsg = planErr = planMsg = ''; persist(); render(); return; }
    var f = el.dataset.field;
    if (!f) return;
    if (f === 's-units') { settings.units = el.value; ST.saveSettings(settings); render(); return; }
    if (f === 's-voice') { settings.voice = el.value === 'on'; ST.saveSettings(settings); return; }
    if (f === 's-currency') { settings.currency = el.value.trim() || '$'; ST.saveSettings(settings); return; }
    if (f === 'trans') cur.vehicle.transKnown = true;
    if (f === 'fuel' && el.value === 'ev') cur.vehicle.transKnown = true;
    if (f === 'asking2') f = 'asking';
    setField(f, el.value);
    persist();
    // Fields that change which checks apply, or the gotcha sheet, need a redraw.
    if (/^(year|make|model|trim|disp|trans|fuel|drive|asking)$/.test(f)) render();
  });
  document.addEventListener('input', function (e) {
    var el = e.target, act = el.dataset.act, itemEl = el.closest('[data-item]'), id = itemEl && itemEl.dataset.item;
    if (act === 'note') { cur.state[id].note = el.value; persist(); }
    else if (act === 'cost') {
      var s = cur.state[id], it = itemById(id);
      var iss = it.issues.filter(function (x) { return x.id === s.issue; })[0] || it.issues[0];
      var c = (s.cost || iss.cost).slice();
      c[+el.dataset.i] = Math.max(0, +el.value || 0);
      if (c[0] > c[1]) c[1] = c[0];
      s.cost = c; persist();
    } else if (el.id === 'addr') { cur.addr = el.value; persist(); }
  });

  function setField(f, val) {
    var v = cur.vehicle;
    if (f === 'year') v.year = parseInt(val, 10) || null;
    else if (f === 'make') v.make = val.trim().toUpperCase() || null;
    else if (f === 'disp') v.disp = parseFloat(val) || null;
    else if (f === 'odo' || f === 'asking') v[f] = parseInt(String(val).replace(/[^\d]/g, ''), 10) || null;
    else if (f === 'vin') v.vin = V.clean(val);
    else v[f] = val.trim ? val.trim() : val;
  }

  function decode() {
    var raw = $('#f-vin').value;
    var loc = V.decodeLocal(raw);
    cur.vehicle.vin = loc.vin;
    if (!loc.valid) { decodeMsg = '<span class="badtxt">' + esc(loc.errors.join(' ')) + '</span>'; persist(); render(); return; }
    if (loc.year) cur.vehicle.year = loc.year;
    if (loc.make) cur.vehicle.make = loc.make;
    decodeMsg = 'Decoding with NHTSA…' + (loc.errors.length ? ' <span class="badtxt">' + esc(loc.errors.join(' ')) + '</span>' : '');
    persist(); render();
    V.decodeOnline(loc.vin).then(function (d) {
      var v = cur.vehicle;
      ['year', 'make', 'model', 'trim', 'disp', 'drive', 'fuel'].forEach(function (k) { if (d[k]) v[k] = d[k]; });
      if (d.fuel === 'ev') v.transKnown = true;
      if (d.trans) { v.trans = d.trans; v.transKnown = true; }
      var got = [d.model && 'model', d.disp && 'engine', d.trans && 'transmission', d.drive && 'drive'].filter(Boolean);
      decodeMsg = 'Decoded by NHTSA vPIC' + (got.length ? ': ' + got.join(', ') + '.' : '.') +
        (d.trans ? '' : ' The transmission wasn\'t in the VIN data: pick it below.') +
        (loc.errors.length ? ' <span class="badtxt">' + esc(loc.errors.join(' ')) + '</span>' : '');
      persist(); render();
    }).catch(function () {
      decodeMsg = 'Offline decode: year and make filled' + (loc.make ? '' : ' (make not recognised)') + '. Enter the model, engine and transmission yourself.' +
        (loc.errors.length ? ' <span class="badtxt">' + esc(loc.errors.join(' ')) + '</span>' : '');
      render();
    });
  }

  // ---------- route planning ----------
  function slimPlan(p) {
    // Keep at most ~300 path points in storage.
    var path = p.eval.path, step = Math.max(1, Math.ceil(path.length / 300));
    var slim = path.filter(function (x, i) { return i % step === 0 || i === path.length - 1; }).map(function (x) { return [+x[0].toFixed(5), +x[1].toFixed(5)]; });
    return { origin: p.origin, lot: p.lot, hwy: p.hwy, stretch: p.eval.stretch, km: p.eval.km, fastKm: p.eval.fastKm, legs: p.eval.legs,
      totalMin: p.totalMin, warnings: p.warnings, tries: p.tries, gmaps: p.gmaps, osm: p.osm, path: slim, at: Date.now() };
  }
  function runPlan(originP) {
    planning = true; planErr = ''; planMsg = 'Locating…'; render();
    originP.then(function (o) {
      return R.plan(o, { storage: localStorage, onProgress: function (m) { planMsg = m; var h = document.querySelector('.hint[role=status]'); if (h) h.textContent = m; } });
    }).then(function (p) {
      cur.route = slimPlan(p); cur.leg = 0; planMsg = ''; planning = false; persist(); render();
    }).catch(function (e) {
      planning = false; planMsg = ''; planErr = e.message || String(e); render();
    });
  }
  function planFromAddress() {
    var q = ($('#addr').value || '').trim();
    if (!q) { planErr = 'Enter the seller\'s address, or use your location.'; render(); return; }
    cur.addr = q; persist();
    runPlan(R.geocode(q, fetch.bind(window)));
  }
  function planFromGps() {
    if (!navigator.geolocation) { planErr = 'This browser can\'t share your location. Type the address instead.'; render(); return; }
    runPlan(new Promise(function (res, rej) {
      navigator.geolocation.getCurrentPosition(function (pos) {
        res({ lat: pos.coords.latitude, lon: pos.coords.longitude, label: 'Your location' });
      }, function (err) {
        rej(new Error(err.code === 1 ? 'Location permission was denied. Type the address instead.' : 'Couldn\'t get your location. Type the address instead.'));
      }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
    }));
  }

  function say(i) {
    var l = CL.LEGS[i];
    if (!l || !window.speechSynthesis) return;
    speechSynthesis.cancel();
    var text = speeds(l.say) + ' ' + gotchaItems().filter(function (g) { return g.leg === l.id; }).concat(legItems(l)).slice(0, 6).map(function (it) { return speeds(it.text); }).join('. ') + '.';
    speechSynthesis.speak(new SpeechSynthesisUtterance(text.replace(/km\/h/g, 'kilometres an hour').replace(/mph/g, 'miles an hour')));
  }

  // ---------- photos ----------
  function addPhoto(input) {
    var file = input.files && input.files[0];
    if (!file) return;
    var owner = input.closest('.photos').dataset.owner;
    ST.resize(file).then(ST.putPhoto).then(function (pid) {
      (cur.photos[owner] = cur.photos[owner] || []).push(pid);
      persist();
      refreshPhotos(owner);
    }).catch(function (e) { toast(e.message || 'Couldn\'t save the photo.'); });
  }
  function delPhoto(pid, owner) {
    cur.photos[owner] = (cur.photos[owner] || []).filter(function (x) { return x !== pid; });
    persist();
    ST.delPhoto(pid).catch(function () {});
    refreshPhotos(owner);
  }
  function refreshPhotos(owner) {
    var el = document.querySelector('.photos[data-owner="' + CSS.escape(owner) + '"]');
    if (el) { el.outerHTML = photoStrip(owner); loadThumbs(); }
  }

  function removeCurrent() {
    if (!confirm('Delete "' + title(cur) + '" and its photos?')) return;
    Object.keys(cur.photos).forEach(function (k) { cur.photos[k].forEach(function (p) { ST.delPhoto(p).catch(function () {}); }); });
    list = list.filter(function (a) { return a !== cur; });
    if (!list.length) list.push(ST.blank());
    cur = list[0]; tab = 'car'; persist(); render();
  }

  function copy() {
    var t = $('#script');
    (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(function () { toast('Copied'); }, function () { t.select(); document.execCommand('copy'); toast('Copied'); });
  }
  var toastTimer;
  function toast(msg) {
    var el = $('#toast'); el.textContent = msg; el.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.hidden = true; }, 2500);
  }

  // ---------- install + offline ----------
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; $('#install').hidden = false; });
  $('#install').addEventListener('click', function () { if (deferred) { deferred.prompt(); deferred = null; $('#install').hidden = true; } });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }

  persist();
  render();
  window.__ab = { get cur() { return cur; }, render: render }; // for tests and debugging
})();
