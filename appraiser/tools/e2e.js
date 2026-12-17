/*
 * End-to-end check in headless Chromium with the outside services mocked (NHTSA vPIC, Nominatim, Overpass, OSRM).
 * Run from the repository root: node appraiser/tools/e2e.js [screenshot-dir]
 */
var path = require('path');
var http = require('http');
var fs = require('fs');
var assert = require('assert');
var { chromium } = require('playwright');

var ROOT = path.join(__dirname, '..');
var SHOTS = process.argv[2];
var TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

function serve() {
  return new Promise(function (res) {
    var s = http.createServer(function (req, rsp) {
      var p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
      if (p.endsWith('/')) p += 'index.html';
      fs.readFile(p, function (err, data) {
        if (err) { rsp.writeHead(404); rsp.end(); return; }
        rsp.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
        rsp.end(data);
      });
    }).listen(0, function () { res(s); });
  });
}

var O = { lat: 43.6532, lon: -79.3832 };
var overpass = { elements: [
  { type: 'way', id: 1, center: { lat: 43.6620, lon: -79.3800 }, tags: { amenity: 'parking', parking: 'surface', name: 'Plaza lot' } },
  { type: 'way', id: 2, center: { lat: 43.6560, lon: -79.3840 }, tags: { amenity: 'parking', parking: 'underground' } },
  { type: 'way', id: 3, geometry: [{ lat: 43.676, lon: -79.40 }, { lat: 43.678, lon: -79.39 }, { lat: 43.680, lon: -79.38 }], tags: { highway: 'motorway', ref: '401', maxspeed: '100' } }
] };
function osrm() {
  var c = [[-79.3832, 43.6532], [-79.3815, 43.6575], [-79.3800, 43.6620], [-79.3950, 43.6700], [-79.4000, 43.6760], [-79.3900, 43.6780], [-79.3800, 43.6800], [-79.3700, 43.6650], [-79.3832, 43.6532]];
  return { code: 'Ok', routes: [{ duration: 690, distance: 11800, geometry: { type: 'LineString', coordinates: c }, legs: [
    { duration: 150, distance: 1300, annotation: { distance: [600, 700], duration: [70, 80], speed: [8.5, 8.7] } },
    { duration: 200, distance: 3000, annotation: { distance: [1500, 1500], duration: [100, 100], speed: [13, 15] } },
    { duration: 340, distance: 7500, annotation: { distance: [1400, 1300, 2400, 2400], duration: [50, 47, 120, 123], speed: [27, 27.6, 20, 12] } }
  ] }] };
}

(async function () {
  var server = await serve();
  var base = 'http://127.0.0.1:' + server.address().port + '/';
  var browser = await chromium.launch();
  var ctx = await browser.newContext({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 1, geolocation: { latitude: O.lat, longitude: O.lon }, permissions: ['geolocation'] });
  var page = await ctx.newPage();
  var errors = [];
  page.on('pageerror', function (e) { errors.push(e.message); });
  page.on('console', function (m) { if (m.type() === 'error') errors.push(m.text()); });
  var calls = [];
  await ctx.route(/vpic\.nhtsa\.dot\.gov/, function (r) {
    calls.push('vpic');
    r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ Results: [{ ModelYear: '2015', Make: 'NISSAN', Model: 'Rogue', Trim: 'SV', DisplacementL: '2.5', EngineCylinders: '4', TransmissionStyle: '', DriveType: 'AWD/All-Wheel Drive', FuelTypePrimary: 'Gasoline', ErrorCode: '0' }] }) });
  });
  await ctx.route(/nominatim\.openstreetmap\.org/, function (r) {
    calls.push('nominatim');
    r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify([{ lat: String(O.lat), lon: String(O.lon), display_name: '100 Queen St W, Toronto' }]) });
  });
  await ctx.route(/overpass/, function (r) {
    calls.push('overpass');
    assert.ok(/amenity/.test(decodeURIComponent(r.request().postData())));
    r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(overpass) });
  });
  await ctx.route(/project-osrm\.org/, function (r) {
    calls.push('osrm');
    r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(osrm()) });
  });

  await page.goto(base);
  // ---- Car ----
  await page.fill('#f-vin', 'jn8as5mv4fw123456');
  await page.click('[data-act=decode]');
  await page.waitForSelector('text=Decoded by NHTSA vPIC');
  assert.strictEqual(await page.inputValue('#f-model'), 'Rogue');
  assert.strictEqual(await page.inputValue('#f-year'), '2015');
  await page.waitForSelector('text=Jatco CVT judder');
  assert.ok(await page.isVisible('text=possible: confirm engine/transmission'));
  await page.selectOption('#f-trans', 'cvt');
  await page.waitForSelector('.gcard:not(:has-text("possible"))');
  await page.fill('#f-asking', '14500');
  await page.press('#f-asking', 'Tab');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, '1-car.png'), fullPage: true });

  // ---- Walkaround ----
  await page.click('.tabbar [data-tab=walk]');
  await page.click('#row-records [data-v=ok]');
  await page.click('details[data-sec=tires] summary');
  await page.click('#row-tread [data-v=issue]');
  await page.click('#row-tread input[value=four]');
  await page.fill('#row-tread textarea', 'Inner edges at the wear bars');
  await page.click('details[data-sec=body] summary');
  await page.click('#row-rockers [data-v=issue]');
  // Attach a photo (a tiny generated PNG) to the rocker finding.
  var png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVR42mP8z8Dwn4EIwMjAwMDAAAAmCwP/kwKTxwAAAABJRU5ErkJggg==', 'base64');
  await page.setInputFiles('#row-rockers input[type=file]', { name: 'rust.png', mimeType: 'image/png', buffer: png });
  await page.waitForSelector('#row-rockers .thumb img[src^="blob:"]');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, '2-walkaround.png'), fullPage: false });

  // ---- Loop ----
  await page.click('.tabbar [data-tab=loop]');
  assert.strictEqual(await page.locator('#row-cvt-pull').count(), 1, 'CVT cue present');
  assert.strictEqual(await page.locator('#row-clutch-slip').count(), 0, 'manual cue absent');
  await page.fill('#addr', '100 Queen St W, Toronto');
  await page.click('[data-act=plan]');
  await page.waitForSelector('a:has-text("Start in Google Maps")');
  var href = await page.getAttribute('a:has-text("Start in Google Maps")', 'href');
  assert.ok(/^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&origin=43\.653200,-79\.383200&destination=43\.653200,-79\.383200&travelmode=driving&waypoints=43\.662000,-79\.380000%7C/.test(href), href);
  assert.strictEqual(href.split('%7C').length, 3, 'lot + highway entry + exit');
  var stats = await page.textContent('.route .stats');
  assert.ok(/17 min/.test(stats), stats); // 690 s x 1.2 = 13.8 min drive + 3 min lot tests
  assert.ok(await page.isVisible('svg.map path.line'));
  // GPS path works too (same anchors come from the cache, so no second Overpass call).
  var before = calls.filter(function (c) { return c === 'overpass'; }).length;
  await page.click('[data-act=gps]');
  await page.waitForSelector('a:has-text("Start in Google Maps")');
  assert.strictEqual(calls.filter(function (c) { return c === 'overpass'; }).length, before, 'anchor cache used');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, '3-loop.png'), fullPage: false });

  await page.click('details[data-leg="2"] summary');
  await page.click('#row-g-nissan-cvt [data-v=issue]');
  await page.click('#row-bearing [data-v=issue]');
  if (SHOTS) {
    await page.locator('details[data-leg="2"]').scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(SHOTS, '4-highway-leg.png'), fullPage: false });
  }

  // ---- Report ----
  await page.click('.tabbar [data-tab=report]');
  var verdict = await page.textContent('.verdict');
  assert.ok(/Walk away/.test(verdict), verdict);
  var rows = await page.$$eval('.findings tbody tr', function (t) { return t.map(function (r) { return r.textContent; }); });
  assert.strictEqual(rows.length, 4, rows.join('|'));
  assert.ok(/Jatco CVT/.test(rows[0]), 'deal-breaker first');
  // 4 tires 600-1400, rockers 300-900, CVT 3500-6000, bearing 300-700 => 4700-9000
  assert.ok(/\$4,700–\$9,000/.test(await page.textContent('.findings tfoot')));
  var ladder = await page.textContent('.ladder');
  assert.ok(/\$5,500/.test(ladder) && /\$7,700/.test(ladder) && /\$9,800/.test(ladder), ladder);
  var script = await page.inputValue('#script');
  assert.ok(/2015 Nissan Rogue/.test(script) && /offer \$5,500/.test(script), script);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, '5-report.png'), fullPage: true });

  // ---- Persistence ----
  await page.reload();
  await page.click('.tabbar [data-tab=report]');
  assert.ok(/Walk away/.test(await page.textContent('.verdict')));
  await page.click('.tabbar [data-tab=walk]');
  await page.click('details[data-sec=body] summary');
  await page.waitForSelector('#row-rockers .thumb img[src^="blob:"]');

  // ---- Units ----
  await page.click('.tabbar [data-tab=car]');
  await page.selectOption('#f-s-units', 'mi');
  await page.click('.tabbar [data-tab=loop]');
  assert.ok(/20–30 mph/.test(await page.textContent('details[data-leg="0"] .road')), 'mph conversion');

  assert.deepStrictEqual(errors, []);
  console.log('e2e ok; calls:', calls.join(','));
  await browser.close();
  server.close();
})().catch(function (e) { console.error('E2E FAIL', e); process.exit(1); });
