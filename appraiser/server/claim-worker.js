/*
 * Pass claim endpoint (Cloudflare Worker, or any runtime with fetch + WebCrypto).
 *
 * Stripe Payment Link "after payment" redirect:  https://<worker>/claim?session_id={CHECKOUT_SESSION_ID}
 * The worker asks Stripe whether that Checkout session is paid, works out which pass was bought from the
 * Payment Link it came from, signs a short token, and redirects to the app with #unlock=<token>.
 * Claiming the same session again gives the same pass back (useful on a second phone).
 *
 * Secrets / vars:
 *   STRIPE_SECRET_KEY   restricted key with read access to Checkout Sessions
 *   PRIVATE_JWK         the private key JSON printed by appraiser/tools/make-keys.js
 *   APP_URL             e.g. https://revamped.github.io/Skeleton/appraiser/
 *   LINK_CAR, LINK_HUNT, LINK_PRO   Stripe Payment Link ids (plink_...) for each pass
 */
var DAY = 864e5;

function b64u(buf) {
  var s = typeof buf === 'string' ? buf : String.fromCharCode.apply(null, new Uint8Array(buf));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function sign(payload, jwk) {
  var key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  var head = b64u(JSON.stringify(payload));
  var sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(head));
  return head + '.' + b64u(sig);
}

export default {
  async fetch(req, env) {
    var url = new URL(req.url);
    if (url.pathname !== '/claim') return new Response('Not found', { status: 404 });
    var sid = url.searchParams.get('session_id') || '';
    if (!/^cs_[A-Za-z0-9_]+$/.test(sid)) return new Response('Missing or bad session_id', { status: 400 });

    var r = await fetch('https://api.stripe.com/v1/checkout/sessions/' + sid, { headers: { Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY } });
    if (!r.ok) return new Response('Couldn\'t look up that purchase', { status: 502 });
    var s = await r.json();
    if (s.payment_status !== 'paid' && s.status !== 'complete') return new Response('That purchase isn\'t paid yet', { status: 402 });

    var kind = s.payment_link === env.LINK_CAR ? 'car' : s.payment_link === env.LINK_HUNT ? 'hunt' : s.payment_link === env.LINK_PRO ? 'pro' : null;
    if (!kind) return new Response('Unknown product', { status: 400 });
    var created = s.created * 1000;
    var payload = { kind: kind, sid: sid, iat: Date.now() };
    if (kind === 'car') payload.car = s.client_reference_id || null;
    // Hunt: 30 days from purchase. Pro: a month at a time; the app asks again with the same session after it lapses.
    if (kind === 'hunt') payload.exp = created + 30 * DAY;
    if (kind === 'pro') payload.exp = Date.now() + 32 * DAY;

    var token = await sign(payload, JSON.parse(env.PRIVATE_JWK));
    return Response.redirect(env.APP_URL + '#unlock=' + token, 302);
  }
};
