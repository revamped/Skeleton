# Appraiser Buddy: product and business plan (draft)

## 1. Who it's for and the promise

**Everyday used-car shoppers who don't know much about cars.** They're nervous about being ripped off, they don't know what to look at, and they don't know what a fair price is.

Promise: *"Check a used car like a mechanic, and know exactly what to pay, in about 30 minutes."*

The user should never have to know car jargon. Every check says what to look at, what it means in plain words, and what it costs to fix.

## 2. What's already out there (Dec 2026)

| Product | What it does | Price | What we take from it / where we differ |
|---|---|---|---|
| **Checklist apps** (Checklist Used Cars, CarCheck, Car Inspector, Used Car Buying Guide) | Long question lists, some with PDF export | Free to ~$5 one-time, or in-app purchases | Proves people want a guided checklist. Most are long and generic, with no prices, no test-drive plan and no offer. |
| **AI photo apps** (Inspectrai, Kaime, CarIntel, Vehixly, FairMoto) | Photo damage scans, reliability info, value estimates, negotiation tips | Mostly in-app purchases | Shows where things are heading (photo AI, "co-pilot" framing). Accuracy isn't independently tested; a photo can't hear a CVT whine. |
| **Carfax / AutoCheck** | Vehicle history reports | Carfax about $45–50 per report, AutoCheck about $30 | The paper history. We complement it (condition and price) and can refer to it. |
| **Mobile inspectors** (Lemon Squad and others) | A mechanic inspects the car for you | About $220 (Lemon Squad); about $70–200 at local shops | The gold standard, but costly and slow (24–48 h). Our price sits far below it; for major red flags we refer people to them. |
| **CarEdge** | Pricing data, AI negotiator, concierge | Pro is a monthly subscription; AI agent about $50 per car; concierge $999 | People pay for negotiation help. A common pattern is subscribing for a month during the search, then cancelling. |
| **FIXD** | OBD2 sensor and app | Sensor about $60, Premium about $70–100 a year | A warning: many complaints about trials that turned into subscriptions without clear consent. **We don't auto-renew. Trust is the brand.** |

**Our gap:** nobody combines the *guided inspection*, a *test-drive route that exposes hidden problems*, *model-specific known issues*, the *market price*, and a *ready-to-use offer* in one simple flow at an impulse price.

## 3. Business model: free to start, pay at the moment of value

The free tier must be genuinely useful, so people trust it and tell friends. The paid part is the thing they need right before handing over thousands of dollars: **the numbers.**

### Free (the hook)
- VIN lookup and car details
- The **first known issue** for the model, in full (the "wow, it knew that" moment); the others are listed with severity but locked
- The full **walkaround checklist**, with plain-language "how to check" help and photos
- The **15-minute test-drive loop**: route planning, Google Maps hand-off, and checklists for each leg
- **Price check**: enter similar listings and see their median price
- **Report**: condition score, verdict, and the list of problems found

### Paid ("Buddy Pass", one-time, nothing renews)
| Pass | Price | What it is | Who buys it |
|---|---|---|---|
| **Deal Pass** | $7.99 | Everything unlocked for one car, forever | Someone serious about one car |
| **Car Hunt Pass** | $14.99 | Every car they check for 30 days | Most shoppers: people look at 2–5 cars |

Unlocks: repair cost for every problem, all known issues with costs, the fair price adjusted for mileage (and whether the asking price is too high), the offer numbers (open / aim / walk away), a word-for-word offer script, and a shareable PDF report.

**Why these prices:** the shopper is about to spend $5,000–30,000. A Carfax costs about $45–50 and a mobile inspection about $220, so $8–15 is an easy "yes" if it saves even $100. The one-time "no subscription" message answers the biggest complaint in this category (FIXD).

### Steady revenue (the part that recurs)
Car buyers only buy every few years, so recurring revenue comes from other groups and other channels:

1. **Pro: $12.99 a month** for side-hustle car flippers, small lots, and mobile inspectors. Unlimited cars, and (to build) branded PDF reports they hand to their own customers. These users buy cars every week, so this is the real recurring income. The paywall already links to it.
2. **Partner referrals**, shown only at the moment they help and always labelled:
   - a vehicle-history report (affiliate programmes)
   - "Book a mobile inspection" when the score is low or there's a deal-breaker (referral fee)
   - later: car loans, insurance quotes and extended warranties. These pay well, but they must never steer the verdict, so keep them out of the score and offer screens.
3. **Annual "Garage" plan (later, optional)**: after the purchase, switch to owner mode, with maintenance reminders for that model's known issues and recall alerts. This keeps people in the app until their next purchase. Price around $19.99 a year, or keep it free to retain users.
4. **Business deals (later)**: a white-label version for credit unions and auto lenders to offer their borrowers.

### Rough numbers
- Stripe takes about 2.9% + $0.30, so a $7.99 pass nets about $7.45 and a $14.99 pass about $14.25.
- Running costs are close to zero: static hosting plus one small claim worker. The free public map and routing servers are fine for testing only. At scale, budget about $50–200 a month for a hosted router and Overpass cache, or self-host them.
- Example: 10,000 monthly users × 4% buying a pass × $12 average = about **$4,800 a month**, plus Pro and referrals. Treat these numbers as placeholders until real conversion data exists.

## 4. How people find it
- **SEO from our own data:** a public page per model and year range, such as "2013–2018 Nissan Altima: known problems and what to check before buying", generated from `gotchas.js`. These searches happen right before a purchase, and each page links into the app.
- **Shareable reports:** every shared report or offer script carries a "Checked with Appraiser Buddy" link.
- **Short-form video:** "the 15-minute test drive that catches what sellers hide" is very demonstrable.
- **Communities:** Reddit r/whatcarshouldIbuy and r/UsedCars, and local Facebook groups. Be helpful first.

## 5. Payments and app stores
- **Now (web app):** Stripe Payment Links, then a tiny claim worker (`server/claim-worker.js`) that checks the payment and returns a signed pass token, which the app verifies with a public key. No accounts, no passwords, nothing stored about the buyer in the app.
- **Google Play:** an installable web app needs no store. If we list it on Play (as a wrapped web app, TWA), Google's billing rules apply to digital unlocks, so we'd use Play Billing (or Google's alternative-billing programme where it's available) for purchases made inside the Play version. Web purchases stay on Stripe.
- **iOS:** the same applies with Apple In-App Purchase if we ship a native or wrapped app.

## 6. Principles (the brand)
1. Useful for free, no tricks: no auto-renewing trials, cancel-proof by design.
2. Plain language everywhere; a buddy, not a mechanic lecturing you.
3. Partner links never change a score or verdict, and are always labelled.
4. Honest limits: estimates, not quotes; for big red flags we say "get a pro inspection".

## 7. What to measure
- Activation: % of new users who decode a VIN or enter a car
- Depth: % who finish 60% of the walkaround; % who plan a loop
- Paywall: views → purchase rate, Hunt vs Deal split
- Referral clicks and conversions
- Pro trials → paid; Pro churn

## 8. Roadmap
**Next (to launch):**
- Connect Stripe: create the products, then deploy the claim worker
- Pro features: unlimited cars and branded reports
- A "restore my pass" option by email receipt
- The SEO model pages, generated from the gotcha data
- Privacy-friendly analytics

**After launch:**
- Listing link import: paste a link to fill the car, the asking price and comps
- AI photo checks (paint mismatch, rust, tire wear) feeding the same scorecard
- Hands-free audio during the drive; phone-sensor vibration and braking checks
- Owner mode with maintenance reminders and recalls (the Garage plan)
- Canada and the US first (km/h and mph are already supported); grow the gotcha database to about 100 rules
