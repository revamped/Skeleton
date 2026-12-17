/*
 * Paid features ("passes"). No accounts, no subscriptions that renew by surprise.
 *
 *   car  - Deal Pass: everything unlocked for one appraisal, forever.
 *   hunt - Car Hunt Pass: everything unlocked for every appraisal for 30 days.
 *   pro  - Pro (monthly, for flippers / inspectors): like hunt, renewed by the server while the subscription lasts.
 *
 * Purchase flow: the paywall opens a Stripe Payment Link (CONFIG.checkout[kind]) with client_reference_id set
 * to the appraisal id. Stripe redirects to the claim endpoint (server/claim-worker.js), which checks the paid
 * Checkout session and redirects back here with #unlock=<token>. The token is a payload signed with the
 * server's ECDSA P-256 key; the app verifies it with the public key below, so passes can't be forged by editing
 * localStorage. Until a checkout URL is configured the paywall runs in demo mode (a local test unlock).
 */
(function (root) {
  var CONFIG = root.AB_CONFIG || {
    prices: { car: '$7.99', hunt: '$14.99', pro: '$12.99/mo' },
    checkout: { car: '', hunt: '', pro: '' },   // Stripe Payment Link URLs
    publicKeyJwk: null                          // { kty: 'EC', crv: 'P-256', x, y } from tools/make-keys.js
  };
  var KEY = 'ab.passes';
  var DAY = 864e5;

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function save(l) { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) { /* ignore */ } }
  function demo() { return !CONFIG.checkout.car && !CONFIG.checkout.hunt; }

  // The pass that covers this appraisal right now, if any.
  function active(carId, now) {
    now = now || Date.now();
    var best = null;
    load().forEach(function (p) {
      var ok = (p.kind === 'car' && p.car === carId) || ((p.kind === 'hunt' || p.kind === 'pro') && (!p.exp || p.exp > now));
      if (ok && (!best || (p.exp || Infinity) > (best.exp || Infinity))) best = p;
    });
    return best;
  }
  function has(carId) { return !!active(carId); }

  function b64u(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return atob(s); }
  function bytes(s) { var b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }

  // token = base64url(JSON payload) "." base64url(raw P-256 signature over the first part)
  function verify(token) {
    var parts = String(token || '').split('.');
    if (parts.length !== 2) return Promise.reject(new Error('That unlock link is incomplete.'));
    var payload;
    try { payload = JSON.parse(b64u(parts[0])); } catch (e) { return Promise.reject(new Error('That unlock link is damaged.')); }
    if (!CONFIG.publicKeyJwk || !root.crypto || !crypto.subtle) return Promise.reject(new Error('Unlocking isn\'t set up in this copy of the app.'));
    return crypto.subtle.importKey('jwk', CONFIG.publicKeyJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
      .then(function (k) { return crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, bytes(b64u(parts[1])), new TextEncoder().encode(parts[0])); })
      .then(function (ok) {
        if (!ok) throw new Error('That unlock link isn\'t valid.');
        return payload;
      });
  }

  function add(p) {
    var l = load().filter(function (x) { return !(p.sid && x.sid === p.sid); });
    l.push(p); save(l);
    return p;
  }

  // Called at start-up: picks up #unlock=... after a purchase.
  function claimFromUrl() {
    var m = location.hash.match(/unlock=([A-Za-z0-9_\-.]+)/);
    if (!m) return Promise.resolve(null);
    history.replaceState(null, '', location.pathname + location.search);
    return verify(m[1]).then(function (p) { return add({ kind: p.kind, car: p.car || null, exp: p.exp || null, sid: p.sid, at: Date.now() }); });
  }

  function checkoutUrl(kind, carId) {
    var u = CONFIG.checkout[kind];
    if (!u) return '';
    return u + (u.indexOf('?') < 0 ? '?' : '&') + 'client_reference_id=' + encodeURIComponent(carId);
  }

  // Demo mode only: a local, unsigned pass so the paid features can be tried before payments are wired up.
  function demoUnlock(kind, carId) {
    if (!demo()) return null;
    return add({ kind: kind, car: kind === 'car' ? carId : null, exp: kind === 'car' ? null : Date.now() + 30 * DAY, demo: true, at: Date.now(), sid: 'demo-' + Date.now() });
  }
  function clearDemo() { save(load().filter(function (p) { return !p.demo; })); }

  (root.AB = root.AB || {}).pass = { CONFIG: CONFIG, active: active, has: has, verify: verify, claimFromUrl: claimFromUrl,
    checkoutUrl: checkoutUrl, demo: demo, demoUnlock: demoUnlock, clearDemo: clearDemo, list: load };
})(this);
