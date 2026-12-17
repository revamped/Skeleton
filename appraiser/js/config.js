/*
 * Shop settings. Fill in the Stripe Payment Link URLs and the public key to take real payments; while the
 * checkout links are empty, the paywall runs in demo mode (test unlocks only, nothing is charged).
 */
window.AB_CONFIG = {
  prices: { car: '$7.99', hunt: '$14.99', pro: '$12.99/mo' },
  checkout: { car: '', hunt: '', pro: '' },
  publicKeyJwk: null,
  // Listing reader (server/listing-worker.js), e.g. 'https://listing.example.workers.dev/listing'. Empty: links are
  // read from the address only, and the app suggests screenshots.
  listingProxy: '',
  // Screenshot reader files. Empty values use the jsDelivr CDN (see js/ocr.js); set them to self-host.
  ocr: {},
  // Partner links shown at the moments they help (history report, professional inspection). Leave empty to hide.
  partners: {
    history: { label: 'Get a vehicle history report', url: '' },
    inspection: { label: 'Book a mobile mechanic inspection', url: '' },
    adapter: { label: 'Get a recommended Bluetooth LE OBD2 adapter', url: '' }
  }
};
