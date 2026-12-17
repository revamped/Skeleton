# Appraiser Buddy: used-car inspection companion (MVP)

A pocket mechanic for everyday used-car shoppers. It helps you spot money pits while the seller is standing next to you, then turns what you found into a counter-offer you can back up line by line.

Open `index.html` in a browser, or use the hosted copy once GitHub Pages is on for this repository: `https://revamped.github.io/Skeleton/appraiser/`. On Android, open it in Chrome and choose **Install** (or menu → **Add to Home screen**) to get an app icon that opens full-screen and works offline. There's no build step, no account, and no API keys.

## The flow

1. **Car**: type the VIN and tap **Decode**.
   - Offline, it checks the format and check digit and reads the model year and make.
   - Online, NHTSA's free vPIC service fills in the model, engine size, drive and fuel. It rarely includes the transmission, so the app asks you to confirm it, because the test-drive checklist depends on it.
   - The **Gotcha sheet** lists known failure traps for that model and year: Nissan/Jatco CVTs, Ford PowerShift, Hyundai/Kia Theta II and Nu/Gamma engines, Mazda rust, EcoBoost coolant intrusion, GM 2.4 Ecotec, Subaru EJ25 head gaskets, VW EA888 tensioners, BMW N20 and others (34 rules in `js/data/gotchas.js`).
   - Each trap says why it matters, how to check for it, which step to check it in, and a typical repair cost.
2. **Walkaround**: guided checks covering paperwork, body and glass, tires and brakes, underbody, the engine bay (cold) and the cabin. Each check is **OK / Issue / N/A**.
   - For an issue you pick what you found, and its repair estimate fills in (you can edit it). You can also add a note and photos.
   - Photos are shrunk to about 200 KB and stay on the phone (IndexedDB).
3. **Test loop**: the 15-Minute Diagnostic Loop (details below). The four legs carry checklists that match the drivetrain: automatic, CVT, dual-clutch, manual, hybrid, EV and AWD each get their own cues. Gotchas appear at the top of the leg where you test for them. **Read aloud** speaks a leg's brief for a passenger or at a red light.
4. **Report**:
   - A condition score out of 100 and a verdict. Any deal-breaker means "walk away or get a professional inspection".
   - Coverage: how many checks are done. A watch-list trap you haven't checked yet gets a warning.
   - The findings, sorted by severity, with a total repair range.
   - An offer ladder:
     - **open at**: asking price minus the high repair estimate
     - **aim for**: asking price minus the midpoint
     - **walk away above**: asking price minus the low estimate
   - An offer script to copy, share or print.

Everything is saved in the browser. Several appraisals can be kept and switched from the header.

## How the loop is planned (`js/route.js`)

1. **Start point**: the seller's address (OpenStreetMap Nominatim), the phone's GPS, or a typed `lat, lon`.
2. **Anchors**: one Overpass API query finds:
   - public surface parking within 2.5 km. Underground, multi-storey, rooftop, street-side and private lots are skipped.
   - motorway and trunk roads within 5.5 km, which count as fast even when `maxspeed` is missing.
   - primary roads within 5.5 km, but only those tagged 70 km/h or more.
   - If no fast road is found, it searches again out to 9 km.
   - If the first Overpass server fails, a second one is tried. Results are cached for 7 days per geohash-6 tile (about 1.2 km), so planning again from the same address makes no Overpass call.
3. **Candidates**: up to 4 highway points on different roads, best road class first, ideally 1.5–4.5 km away. For each one, the lot that adds the least detour is chosen.
4. **Routing and re-rolls**: each loop (Start → Lot → Highway → Start) is routed with the public OSRM server, with per-segment speed annotations.
   - Drive time is OSRM's estimate × 1.2, to allow for lights and the test manoeuvres.
   - The **highway-speed distance** is measured from the segments at 70 km/h or more.
   - The first loop that takes 10–20 minutes and has at least 2 km at highway speed is accepted. Otherwise the next candidate is tried, and the best-scoring loop is kept.
5. **Hand-off**: **Start in Google Maps** opens a directions URL with three waypoints: the parking lot, and the points where the routed path joins and leaves highway speed. Those points come from the routed path itself, so they are on the correct carriageway. This prevents the divided-highway mistake, where a point on the wrong side of the road forces a long interchange detour. You get Google's voice navigation and Android Auto/CarPlay at no cost.
   - Google may still choose slightly different streets between the waypoints.
   - **Check the route on OpenStreetMap** shows the same waypoints in OSRM.

## Files

| Path | What it is |
|---|---|
| `js/data/checklists.js` | Walkaround sections and the four loop legs: items, issues, severity and repair ranges, and the drivetrain filters |
| `js/data/gotchas.js` | VIN gotcha rules and the matcher |
| `js/vin.js` | VIN validation, check digit, model year, WMI → make, and the vPIC decode |
| `js/route.js` | Loop planner (geocode, anchors, scoring, OSRM evaluation, Google/OSM links) |
| `js/score.js` | Score, verdict, offer ladder and offer script |
| `js/store.js` | localStorage for appraisals and settings; IndexedDB for photos |
| `js/app.js` | The UI |
| `sw.js`, `manifest.webmanifest`, `icons/` | Offline support and installation (`tools/make-icons.py` redraws the icons) |
| `tools/test.js` | Unit tests: `node appraiser/tools/test.js` |
| `tools/e2e.js` | Browser test of the whole flow, with the services mocked: `node appraiser/tools/e2e.js [screenshot-dir]` (needs Playwright) |

## Limits of this MVP

- The public Nominatim, Overpass and OSRM servers are free but rate-limited, with fair-use policies. They suit field testing, not a launch. For production, move anchor lookups to a backend with a geohash tile cache, and use a self-hosted or paid router.
- Repair figures are rough independent-shop ranges for negotiating, not quotes. Gotcha rules summarise widely reported problems; check warranty extensions and recalls by VIN.
- While Google Maps is navigating, the browser app is in the background, so it can't speak prompts on its own. Tap **Read aloud** when stopped, or have a passenger use it.

## Next steps (v2)

- Paste a listing URL to fill the car details and asking price.
- Hands-free audio cues triggered by each leg, and one-tap voice memos to flag an issue.
- Passive phone telemetry from the accelerometer and GPS in the cupholder: highway vibration, and pull under hard braking.
- An AI pass over the walkaround photos (panel-gap, rust and tire-wear detection) that feeds the same scorecard.
- Wrapping it as a native Android app (Expo/EAS) for background audio and location, if field tests show the PWA isn't enough.
