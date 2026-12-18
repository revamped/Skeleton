/*
 * VIN "Gotcha" sheet: model- and year-specific failure traps.
 *
 * Each entry matches on make (as decoded, upper case), a model pattern, a model-year range and optionally
 * engine displacement (litres), transmission (auto | cvt | dct | manual) and fuel (gas | diesel | hybrid | ev).
 * A rule whose transmission or engine can't be confirmed from the vehicle details still shows, marked "possible".
 *
 * `leg` says where to test for it: walkaround or one of the loop legs (crawl, lot, highway, return).
 * Costs are rough independent-shop ranges for negotiation, not quotes. Known extended warranties and recall
 * campaigns are mentioned because they change what a fault costs you; always confirm coverage by VIN.
 */
(function (root) {
  var G = [
    // ---- Nissan / Jatco CVT ----
    { id: 'nissan-cvt', ask: "Has the CVT transmission ever been replaced or had its fluid changed? Do you have receipts?", make: ['NISSAN'], model: 'altima|sentra|rogue|versa|note|pathfinder|murano|juke|kicks|qashqai|x-?trail|maxima|quest',
      years: [2007, 2020], trans: ['cvt'],
      title: 'Jatco CVT judder, whine and failure',
      why: 'Nissan\'s Jatco CVTs (JF011E/JF015E/JF016E/JF017E) in these years are known for shudder, whining and sudden failure, often between 100,000 and 160,000 km. Nissan extended CVT warranties on many of them, but most have now expired.',
      check: 'Light, steady throttle between {40} and {80}: feel for judder like rumble strips. Listen for a whine that rises with speed. Ask for CVT fluid-change records.',
      leg: 'highway', sev: 'dealbreaker', cost: [3500, 6000] },
    // ---- Ford PowerShift DPS6 ----
    { id: 'ford-powershift', ask: "Have the transmission clutches or the transmission control module ever been replaced? Any shuddering when pulling away?", make: ['FORD'], model: 'focus|fiesta', years: [2011, 2018], trans: ['dct', 'auto'],
      title: 'PowerShift (DPS6) dual-clutch shudder and TCM failure',
      why: 'The Focus/Fiesta "automatic" is the DPS6 dry dual-clutch. Clutch shudder, slipping, harsh 1-2 shifts and transmission control module (TCM) failures are common; it was the subject of class actions and extended clutch/TCM warranties.',
      check: 'Pull away gently from a stop several times and creep in traffic: shudder, hesitation, grinding or a "neutral" moment are the signs. Ask whether the clutches or TCM were replaced.',
      leg: 'crawl', sev: 'major', cost: [1500, 3500] },
    // ---- Ford EcoBoost coolant intrusion ----
    { id: 'ford-ecoboost-coolant', make: ['FORD'], model: 'escape|fusion|edge|explorer|transit connect|mkc|bronco sport', years: [2013, 2019], disp: [1.5, 2.0],
      title: '1.5/1.6/2.0 EcoBoost coolant intrusion (cracked head/block)',
      why: 'Some 1.5L, 1.6L and 2.0L EcoBoost engines leak coolant into cylinders, leading to misfires, white smoke and engine replacement. The 1.6L also had an overheating/fire recall.',
      check: 'Check the coolant level under the hood (low with no visible leak is a red flag). Watch for white exhaust smoke at the cold start and a misfire or stumble.',
      leg: 'crawl', sev: 'major', cost: [4000, 8000] },
    { id: 'ford-35-pump', ask: "Has the water pump been replaced? Any coolant loss?", make: ['FORD', 'LINCOLN'], model: 'explorer|edge|flex|taurus|mkx|mkt|mks|mkz|fusion|transit(?! ?connect)|f-?150', years: [2007, 2019], disp: [3.5, 3.7],
      title: '3.5/3.7 V6 internal water pump',
      why: 'The water pump on the 3.5L/3.7L Duratec/Cyclone V6 is driven by the timing chain inside the engine. When its seal fails, coolant mixes with oil and can destroy the engine; replacement is a big labour job.',
      check: 'Check the oil for a milky look and the coolant reservoir for a dropping level. Ask if the water pump has been done.',
      leg: 'walkaround', sev: 'major', cost: [1500, 2800] },
    { id: 'ford-54-3v', make: ['FORD'], model: 'f-?150|expedition|f-?250|f-?350|explorer', years: [2004, 2010], disp: [5.4, 5.4],
      title: '5.4L 3-valve cam phaser and timing chain noise',
      why: 'The 5.4L 3V V8 develops cam-phaser knock and timing-chain wear, especially with poor oil-change history.',
      check: 'Listen at hot idle for a diesel-like tick or knock; it may quiet down with revs.',
      leg: 'return', sev: 'major', cost: [2000, 4000] },
    { id: 'ford-10r80', make: ['FORD', 'LINCOLN'], model: 'f-?150|mustang|expedition|navigator|ranger|explorer|aviator', years: [2017, 2021], trans: ['auto'],
      title: '10-speed (10R80) harsh or erratic shifting',
      why: 'Early 10R80 transmissions are prone to harsh, clunky or erratic shifts, some fixed by software, some needing valve-body or clutch-pack work.',
      check: 'Feel for clunky low-speed downshifts when slowing to a stop and harsh 2-3 shifts once warm.',
      leg: 'return', sev: 'moderate', cost: [300, 3500] },
    // ---- Hyundai / Kia engines ----
    { id: 'hk-theta2', ask: "Has the engine been replaced, or the knock-sensor software update done, under Hyundai/Kia's recall or warranty?", make: ['HYUNDAI', 'KIA'], model: 'sonata|santa fe|tucson|optima|sorento|sportage|forte', years: [2011, 2019], disp: [2.0, 2.4], fuel: ['gas', 'hybrid'],
      title: 'Theta II 2.0/2.4 GDI connecting-rod bearing failure',
      why: 'Theta II GDI engines can spin a rod bearing, causing knocking, oil consumption, stalling and engine seizure or fire. Many are covered by a recall knock-sensor software update and a lifetime engine warranty for original and later owners; confirm by VIN with a dealer.',
      check: 'Listen for a rhythmic knock that rises with revs, at cold start and under load. Check the oil level (low = consumption). Ask for the knock-sensor (KSDS) update and engine-replacement records.',
      leg: 'crawl', sev: 'dealbreaker', cost: [4000, 8000] },
    { id: 'hk-nu-gamma', ask: "Does it use any oil between changes? Any knocking or ticking from the engine?", make: ['HYUNDAI', 'KIA'], model: 'elantra|forte|soul|tucson|kona|seltos|veloster|accent|rio', years: [2011, 2021], disp: [1.6, 2.0], fuel: ['gas'],
      title: 'Nu / Gamma engine piston slap, knock and oil consumption',
      why: 'The 1.8L/2.0L Nu and 1.6L Gamma engines in these years are known for piston slap, knocking and oil consumption; some 2.0L MPI (2017–2021) also had rod-bearing failures covered by extended warranty.',
      check: 'Listen at cold start for a hollow ticking/slap that fades as it warms, and for knock under load. Check the dipstick level and ask how often it needs topping up.',
      leg: 'crawl', sev: 'major', cost: [3500, 7000] },
    { id: 'hk-7dct', make: ['HYUNDAI', 'KIA'], model: 'tucson|elantra|veloster|sonata|forte|kona|soul', years: [2016, 2020], trans: ['dct'],
      title: '7-speed dry DCT hesitation and clutch wear',
      why: 'The 7DCT used with 1.4T/1.6T engines can hesitate from a stop, shudder, and wear its clutches early, especially in stop-and-go use.',
      check: 'Pull away from a stop and creep at walking pace: feel for hesitation, lurching or shudder.',
      leg: 'crawl', sev: 'major', cost: [1500, 3500] },
    // ---- Mazda ----
    { id: 'mazda-rust', ask: "Any rust on the rear wheel arches or underneath? Can I look under it?", make: ['MAZDA'], model: 'mazda ?3|^3\\b|mazda ?5|^5\\b|mazda ?6|^6\\b|cx-?7|cx-?9|tribute|protege|mpv|rx-?8', years: [2000, 2013],
      title: 'Rear wheel-arch, rocker and subframe rust',
      why: 'Mazdas of this era rust aggressively at the rear wheel arches, rocker panels and rear subframe/control-arm mounts, especially in salt-belt climates.',
      check: 'Inspect the rear arch lips and rocker seams closely, and the rear subframe from underneath with a flashlight.',
      leg: 'walkaround', sev: 'major', cost: [800, 3000] },
    { id: 'mazda-cx7-turbo', make: ['MAZDA'], model: 'cx-?7|mazdaspeed|speed ?3|speed ?6', years: [2006, 2012], disp: [2.3, 2.3],
      title: '2.3L turbo timing chain and turbo failure',
      why: 'The 2.3 DISI turbo is known for timing-chain stretch, turbo failure and oil consumption, especially with infrequent oil changes.',
      check: 'Cold-start rattle, blue smoke on acceleration and a lack of boost on the highway merge.',
      leg: 'crawl', sev: 'major', cost: [1500, 4000] },
    // ---- Honda / Acura ----
    { id: 'honda-15t', ask: "Has the oil-dilution software update been done? Does the oil ever smell like gas?", make: ['HONDA'], model: 'cr-?v|civic', years: [2016, 2019], disp: [1.5, 1.5],
      title: '1.5L turbo oil dilution',
      why: 'In cold climates the 1.5T can build up fuel in the oil, raising the level and smelling of gasoline. Honda issued software updates and extended warranties in some regions.',
      check: 'Pull the dipstick: an oil level above full or a fuel smell is the sign. Ask whether the software update was done.',
      leg: 'walkaround', sev: 'moderate', cost: [200, 1500] },
    { id: 'honda-5at', make: ['HONDA', 'ACURA'], model: 'accord|odyssey|pilot|cr-?v|element|civic|mdx|tl|cl|rl', years: [1999, 2007], trans: ['auto'],
      title: 'Early-2000s automatic transmission failure',
      why: 'Honda/Acura automatics of this era (especially V6 Accord, Odyssey, Pilot, MDX, TL) are known for slipping 2nd/3rd gears and outright failure.',
      check: 'Feel for flare or slip in the 2-3 shift and on the highway kickdown; check the fluid isn\'t dark or burnt-smelling.',
      leg: 'highway', sev: 'major', cost: [2500, 4500] },
    { id: 'honda-vcm', make: ['HONDA', 'ACURA'], model: 'odyssey|pilot|accord|ridgeline|mdx|tl|rdx', years: [2008, 2017], disp: [3.5, 3.7],
      title: 'V6 Variable Cylinder Management (VCM) oil consumption and misfires',
      why: 'VCM can cause oil consumption, fouled plugs, misfires and engine-mount wear on these V6s. A class action extended some coverage.',
      check: 'At light cruise, feel for a vibration as cylinders deactivate. Look for oil-fouling signs and ask about spark plugs and mounts.',
      leg: 'highway', sev: 'moderate', cost: [500, 2500] },
    // ---- Toyota ----
    { id: 'toyota-2az', make: ['TOYOTA', 'SCION'], model: 'camry|rav ?4|corolla|matrix|highlander|solara|tc|xb', years: [2006, 2011], disp: [2.4, 2.4],
      title: '2AZ-FE 2.4L oil consumption',
      why: 'The 2.4L 2AZ-FE can burn oil because of piston-ring problems. Toyota ran an extended warranty, long since expired.',
      check: 'Check the oil level and ask how often it is topped up. Watch for blue smoke on the highway merge.',
      leg: 'highway', sev: 'moderate', cost: [500, 3500] },
    { id: 'toyota-frame', ask: "Has the frame been inspected or replaced under Toyota's frame program?", make: ['TOYOTA'], model: 'tacoma|tundra|sequoia', years: [2000, 2011],
      title: 'Frame rust-through',
      why: 'These trucks had a frame-corrosion campaign; many frames were replaced. A rotted frame can be unsafe.',
      check: 'Inspect the frame rails from underneath, especially near the rear leaf-spring mounts. Tap with a key: crunchy flakes mean rot.',
      leg: 'walkaround', sev: 'dealbreaker', cost: [0, 0] },
    { id: 'toyota-prius-gen3', make: ['TOYOTA'], model: 'prius', years: [2010, 2015], fuel: ['hybrid', 'gas'],
      title: 'Gen-3 Prius EGR clogging, head gasket and hybrid battery age',
      why: 'The 1.8L can clog its EGR cooler and intake, leading to misfires and head-gasket failure. The hybrid battery is also ageing at this point.',
      check: 'Look for a misfire or shudder under load, coolant loss, and hybrid warning lights. Ask whether the EGR cooler was cleaned.',
      leg: 'highway', sev: 'major', cost: [1500, 4000] },
    // ---- Subaru ----
    { id: 'subaru-ej25', ask: "Have the head gaskets been replaced? Any oil leaks or overheating?", make: ['SUBARU'], model: 'forester|outback|legacy|impreza|baja|tribeca', years: [1999, 2012], disp: [2.5, 2.5],
      title: 'EJ25 head-gasket leaks',
      why: 'The non-turbo 2.5L EJ25 commonly leaks oil or coolant at the head gaskets, usually after 150,000 km.',
      check: 'Look for oil wetness at the bottom of each cylinder head (sides of the engine), low coolant, and any overheating on the hot return leg.',
      leg: 'return', sev: 'major', cost: [1800, 3000] },
    { id: 'subaru-fb25', make: ['SUBARU'], model: 'forester|outback|legacy|impreza|crosstrek|xv', years: [2011, 2015],
      title: 'FB-engine oil consumption',
      why: 'Early FB20/FB25 engines are known for oil consumption from piston rings; some were covered by an extended warranty.',
      check: 'Check the oil level and ask about top-ups between changes.',
      leg: 'walkaround', sev: 'moderate', cost: [500, 4000] },
    { id: 'subaru-cvt', make: ['SUBARU'], model: 'forester|outback|legacy|impreza|crosstrek|xv|wrx|ascent', years: [2010, 2019], trans: ['cvt'],
      title: 'Lineartronic CVT judder and torque-converter issues',
      why: 'Subaru extended warranties on many CVTs for judder, valve-body and torque-converter faults.',
      check: 'Light throttle from a stop and at {30}–{60}: feel for judder or a hesitation. Check for a flashing AWD light.',
      leg: 'crawl', sev: 'major', cost: [3500, 7000] },
    // ---- GM ----
    { id: 'gm-14t', make: ['CHEVROLET', 'BUICK', 'CHEVY'], model: 'cruze|sonic|trax|encore', years: [2011, 2016], disp: [1.4, 1.4],
      title: '1.4L turbo coolant leaks and PCV/valve-cover failures',
      why: 'The 1.4T leaks coolant from the water pump, outlet and hoses, and its PCV valve (in the valve cover) fails, causing oil leaks, whistling and a lean code.',
      check: 'Sweet coolant smell, low coolant, a whistle at idle with the cap off, and oil around the valve cover.',
      leg: 'return', sev: 'moderate', cost: [300, 1200] },
    { id: 'gm-24-ecotec', ask: "Does it burn oil between changes? Were the pistons replaced under GM's program?", make: ['CHEVROLET', 'GMC', 'BUICK', 'PONTIAC', 'SATURN', 'CHEVY'], model: 'equinox|terrain|malibu|lacrosse|regal|captiva|vue|torrent|g6|aura', years: [2010, 2017], disp: [2.4, 2.4],
      title: '2.4L Ecotec oil consumption and timing-chain wear',
      why: 'The LEA/LAF 2.4L burns oil from stuck piston rings; the low oil then wears the timing chain. GM ran an extended warranty and piston replacement program.',
      check: 'Check the oil level, listen for a cold-start chain rattle, and ask about piston replacement or oil-consumption testing.',
      leg: 'crawl', sev: 'major', cost: [1500, 5000] },
    { id: 'gm-36-chain', make: ['CHEVROLET', 'GMC', 'BUICK', 'CADILLAC', 'SATURN', 'CHEVY'], model: 'traverse|acadia|enclave|outlook|equinox|terrain|malibu|impala|camaro|lacrosse|cts|srx', years: [2007, 2013], disp: [3.0, 3.6],
      title: '3.0/3.6L V6 timing-chain stretch',
      why: 'These V6s stretch their timing chains, especially with long oil-change intervals, setting cam-correlation codes (P0008/P0017) and eventually causing rough running.',
      check: 'Cold-start rattle, a check-engine light, and a rough idle. Ask for oil-change records.',
      leg: 'crawl', sev: 'major', cost: [1800, 3500] },
    { id: 'gm-8spd', make: ['CHEVROLET', 'GMC', 'CADILLAC', 'CHEVY'], model: 'silverado|sierra|tahoe|suburban|yukon|escalade|colorado|canyon|camaro|corvette|ct6|cts', years: [2015, 2019], trans: ['auto'],
      title: '8-speed (8L90/8L45) torque-converter shudder',
      why: 'GM 8-speed automatics shudder at light throttle around {40}–{80} from moisture-absorbing original fluid. A fluid flush often cures it; sometimes the converter needs replacing.',
      check: 'Light, steady throttle between {40} and {80}: feel for a rumble-strip vibration. Ask if the fluid was changed to the updated type.',
      leg: 'highway', sev: 'moderate', cost: [300, 2500] },
    // ---- Stellantis ----
    { id: 'fca-24-tigershark', make: ['JEEP', 'CHRYSLER', 'DODGE', 'FIAT', 'RAM'], model: '^cherokee|renegade|compass|^200|dart|500x|promaster city', years: [2013, 2019], disp: [2.4, 2.4],
      title: '2.4L Tigershark oil consumption',
      why: 'The 2.4L Tigershark is known for heavy oil consumption from piston rings, sometimes leading to engine failure.',
      check: 'Check the oil level and ask about top-ups. Blue smoke on the highway merge is a bad sign.',
      leg: 'highway', sev: 'major', cost: [1500, 5000] },
    { id: 'fca-948te', make: ['JEEP', 'CHRYSLER', 'DODGE', 'FIAT'], model: '^cherokee|renegade|compass|^200|500x', years: [2014, 2017], trans: ['auto'],
      title: '9-speed (948TE) harsh shifts and hesitation',
      why: 'Early ZF-designed 9-speeds shift roughly, hesitate and occasionally fail; software updates helped some.',
      check: 'Feel for harsh low-speed shifts, a lurch when slowing, and a delay when accelerating from a roll.',
      leg: 'crawl', sev: 'moderate', cost: [300, 4500] },
    { id: 'fca-36-tick', make: ['JEEP', 'CHRYSLER', 'DODGE', 'RAM'], model: 'grand cherokee|wrangler|durango|journey|grand caravan|town ?& ?country|300|charger|challenger|1500|pacifica', years: [2011, 2013], disp: [3.6, 3.6],
      title: '3.6L Pentastar left-head ticking',
      why: 'Early Pentastars can fail a valve seat in the left cylinder head, causing ticking and a misfire (often cylinder 2). Many were covered by an extended warranty.',
      check: 'Listen for a tick from the driver-side head at idle and feel for a misfire under load.',
      leg: 'crawl', sev: 'major', cost: [1500, 3000] },
    { id: 'fca-62te', make: ['DODGE', 'CHRYSLER', 'VOLKSWAGEN'], model: 'journey|grand caravan|caravan|town ?& ?country|avenger|routan', years: [2008, 2020], trans: ['auto'],
      title: '62TE transmission harsh shifts and failure',
      why: 'The 62TE six-speed in these vans and crossovers is known for harsh shifts, slipping and solenoid failures.',
      check: 'Feel for harsh 1-2 and 2-3 shifts and slipping on the highway kickdown, especially once hot.',
      leg: 'return', sev: 'major', cost: [2500, 4500] },
    // ---- VW / Audi ----
    { id: 'vag-ea888', ask: "Has the timing chain tensioner been replaced with the updated part? Any receipts?", make: ['VOLKSWAGEN', 'AUDI'], model: 'gti|jetta|passat|tiguan|cc|eos|golf|beetle|a3|a4|a5|q5|tt', years: [2008, 2013], disp: [2.0, 2.0],
      title: 'EA888 2.0 TSI timing-chain tensioner failure',
      why: 'Early EA888 engines have a timing-chain tensioner that can fail without warning, letting the chain jump teeth and wrecking the engine. They also tend to burn oil.',
      check: 'Ask whether the updated tensioner was installed. Listen for a cold-start chain rattle.',
      leg: 'crawl', sev: 'dealbreaker', cost: [2000, 6000] },
    { id: 'vag-dsg', make: ['VOLKSWAGEN', 'AUDI'], model: 'gti|jetta|golf|passat|tiguan|cc|a3|tt|beetle', years: [2006, 2016], trans: ['dct'],
      title: 'DSG mechatronic unit faults',
      why: 'DSG gearboxes need fluid changes about every 60,000 km. Skipped services lead to mechatronic failures, flashing PRNDS lights and lurching.',
      check: 'Feel for clunky low-speed shifts and lurching in stop-and-go. Ask for DSG service records.',
      leg: 'crawl', sev: 'major', cost: [1500, 3500] },
    // ---- BMW / Mini ----
    { id: 'bmw-n20', ask: "Has the timing chain been replaced? Any receipts?", make: ['BMW'], model: '(^| )(128|228|320|328|428|528|x1|x3|x4|z4)', years: [2011, 2015], disp: [2.0, 2.0],
      title: 'N20 timing-chain guide failure',
      why: 'The N20 2.0T\'s plastic timing-chain guides can break, letting the chain fail and destroying the engine.',
      check: 'Listen for a whine or rattle from the rear of the engine at idle and cold start. Ask if the chain was replaced.',
      leg: 'crawl', sev: 'dealbreaker', cost: [2500, 5000] },
    { id: 'mini-prince', make: ['MINI'], model: 'cooper|clubman|countryman|paceman', years: [2007, 2013], disp: [1.6, 1.6],
      title: '1.6L (N14/N18) timing chain, oil consumption and carbon',
      why: 'The Prince engines are known for timing-chain rattle, oil consumption and carbon buildup on the turbo (S) versions.',
      check: 'Cold-start rattle (a "death rattle" for 1–3 seconds), and check the oil level.',
      leg: 'crawl', sev: 'major', cost: [1500, 3500] },
    // ---- Mitsubishi ----
    { id: 'mitsu-cvt', make: ['MITSUBISHI'], model: 'outlander|lancer|rvr|outlander sport|eclipse cross|mirage', years: [2008, 2020], trans: ['cvt'],
      title: 'Jatco CVT overheating and whine',
      why: 'Mitsubishi uses Jatco CVTs that can overheat (going into a reduced-power mode) and develop whine and judder.',
      check: 'Listen for whine on the highway; watch for a reduced-power warning after the climb or highway leg.',
      leg: 'highway', sev: 'major', cost: [3500, 6000] },
    // ---- Universal / age rules ----
    { id: 'any-ev-battery', ask: "Do you have a battery health (state of health) report? What range does it get on a full charge?", make: ['*'], model: '.', years: [2010, 2030], fuel: ['ev'],
      title: 'Traction-battery health',
      why: 'An EV\'s battery is its most expensive part. Range loss above ~20% or any battery warning is a big negotiation point.',
      check: 'Compare the range shown at the current charge to the original rated range; ask for a battery-health (SOH) report.',
      leg: 'crawl', sev: 'major', cost: [1000, 15000] }
  ];

  function norm(s) { return String(s || '').toUpperCase().trim(); }
  // Make aliases vPIC and people use interchangeably.
  var MAKE_ALIAS = { CHEVY: 'CHEVROLET', VW: 'VOLKSWAGEN', 'MERCEDES': 'MERCEDES-BENZ' };

  /*
   * vehicle: { make, model, year, disp, trans, fuel }
   * Returns [{ rule, possible }] where possible = matched on make/model/year but an engine or transmission
   * condition couldn't be confirmed.
   */
  function match(vehicle) {
    var make = norm(vehicle.make); make = MAKE_ALIAS[make] || make;
    var model = String(vehicle.model || '').toLowerCase().trim();
    var year = parseInt(vehicle.year, 10);
    var disp = parseFloat(vehicle.disp);
    var out = [];
    G.forEach(function (r) {
      var anyMake = r.make[0] === '*';
      if (!anyMake && r.make.map(function (m) { return MAKE_ALIAS[m] || m; }).indexOf(make) < 0) return;
      if (!anyMake && (!model || !new RegExp(r.model, 'i').test(model))) return;
      if (!year || year < r.years[0] || year > r.years[1]) return;
      var possible = false;
      if (r.fuel) {
        if (!vehicle.fuel) { if (anyMake) return; possible = true; }
        else if (r.fuel.indexOf(vehicle.fuel) < 0) return;
      } else if (vehicle.fuel === 'ev') return; // engine/transmission traps don't apply to EVs
      if (r.disp) {
        if (!disp) possible = true;
        else if (disp < r.disp[0] - 0.05 || disp > r.disp[1] + 0.05) return;
      }
      if (r.trans) {
        if (!vehicle.trans || vehicle.transGuessed) possible = true;
        else if (r.trans.indexOf(vehicle.trans) < 0) return;
      }
      out.push({ rule: r, possible: possible });
    });
    return out;
  }

  // A gotcha as a checklist item, so it can be ticked off and priced like the rest.
  function asItem(m) {
    var r = m.rule;
    return {
      id: 'g-' + r.id, gotcha: true, possible: m.possible, leg: r.leg,
      text: r.title, how: r.check, why: r.why, ask: r.ask || null,
      issues: [{ id: 'found', label: r.title, sev: r.sev, cost: r.cost }]
    };
  }

  var api = { RULES: G, match: match, asItem: asItem };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.AB = root.AB || {}).gotchas = api;
})(this);
