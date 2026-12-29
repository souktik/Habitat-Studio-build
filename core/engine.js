// LASAR LAB habitat engine. Generated from the tested version 2 simulator.
// Do not edit by hand and do not paste into a chat: the public functions are listed in ENGINE_API.md.
class Sim {
constructor() { this.props = {}; this.state = { off: {}, mission: { flights: [] }, name: 'My habitat', note: '' }; }
setState(u) { const p = typeof u === 'function' ? u(this.state) : u; this.state = Object.assign({}, this.state, p); }
state = { step: null, site: null, crew: null, days: null, build: null, fn: null, tab: null, seen: {}, answers: {}, src: null, ang: 45, zoom: 1, px: 0, py: 0, day: null, playing: false, off: {}, name: 'My habitat', note: '', png: null, codeIn: '', codeMsg: '', veh: 'starship', fleet: null, ride: 'us' };

stop() {}
fmt(n) { return Math.round(n).toLocaleString('en-US'); }
tonnes(n) { return n >= 100 ? this.fmt(n) + ' t' : n >= 1 ? n.toFixed(1) + ' t' : Math.round(n * 1000) + ' kg'; }

sites() {
  return {
    pole: { name: 'Moon south pole', line: 'Low Sun. Shadows last days.', coords: '89.5° S, 223° E', img: 'img/pole.jpg', alt: 'Orbital image of the sunlit ridge beside Shackleton crater', credit: 'LROC QuickMap (NASA/GSFC/Intuitive Machines)', days: 180, soil: '#141A29', grid: '#2A3346', edge: '#39435A' },
    equator: { name: 'Moon equator', line: 'Flat ground. Night lasts 354 hours.', coords: '0.7° N, 23.4° E', img: 'img/equator.jpg', alt: 'Orbital image of a flat dark plain with small craters', credit: 'LROC QuickMap (NASA/GSFC/Intuitive Machines)', days: 180, soil: '#1A1C22', grid: '#353842', edge: '#484C58' },
    mars: { name: 'Mars plain', line: 'Long stay. Dust storms. Thin CO₂ air.', coords: '4.5° N, 135.7° E', img: 'img/mars.jpg', alt: 'Orbital image of a smooth Martian plain with a winding ridge', credit: 'Mars QuickMap (NASA/JPL/MSSS/Esri)', days: 500, soil: '#2A1712', grid: '#4A2C22', edge: '#66402F' }
  };
}

// Where each figure comes from. says = a plain summary in our words.
sources() {
  const N = 'https://ntrs.nasa.gov/citations/', W = 'https://en.wikipedia.org/wiki/';
  return {
    bvad: { title: 'NASA Life Support Baseline Values and Assumptions (2022)', says: 'Design values NASA uses for crew needs, shell mass per cubic metre, minimum volume, water shelters, batteries and exercise time.', url: N + '20210024855' },
    logi: { title: 'NASA crew logistics rates (ASCEND 2023)', says: 'Planning rates per person per day for food as shipped, water, and hygiene supplies.', url: N + '20230013896' },
    water: { title: 'NASA: water recovery milestone on the space station (2023)', says: 'Water recovery rose from 93–94% to 98% with the brine processor.', url: 'https://www.nasa.gov/missions/station/iss-research/nasa-achieves-water-recovery-milestone-on-international-space-station' },
    o2rec: { title: 'NASA spacecraft oxygen recovery', says: 'The station Sabatier system gets back about 47% of the oxygen on average.', url: 'https://www.nasa.gov/spacecraft-oxygen-recovery-scor' },
    acls: { title: 'ESA Advanced Closed Loop System (DGLR 2018)', says: 'One rack makes 2.5 kg of oxygen a day, removes 3 kg of CO₂ a day and draws 2.1 kW.', url: 'https://www.dglr.de/publikationen/2018/480090.pdf' },
    oga: { title: 'Space station Oxygen Generation Assembly', says: 'Splits water into up to 5.4 kg of oxygen a day.', url: N + '20230008013' },
    wheeler: { title: 'Wheeler, agriculture for space (NASA, 2014)', says: 'About 20–25 m² of crops can give one person’s oxygen; about 50 m² can give their food energy.', url: N + '20140017323' },
    dlr: { title: 'DLR space crop module study (2020)', says: 'Lights and equipment power and mass for a plant chamber. The 0.69 kW per m² used here is worked out from it.', url: 'https://elib.dlr.de/135979/' },
    gcr: { title: 'Matthiä & Berger, radiation on the Moon (Space Weather, 2024)', says: 'Daily dose behind 0, 7, 30 and 60 cm of soil at solar minimum, and how much soil stops solar storms.', url: 'https://elib.dlr.de/210448/' },
    rad: { title: 'Curiosity radiation measurements on Mars', says: 'About 0.64 mSv a day on the surface. A 180 + 500 + 180 day mission adds up to about 1,010 mSv.', url: 'https://www.space.com/23875-mars-radiation-life-manned-mission.html' },
    change: { title: 'Chang’e 4 surface dose (Science Advances, 2020)', says: 'A lander on the Moon measured about 1.37 mSv a day (dose equivalent).', url: 'https://www.science.org/doi/10.1126/sciadv.aaz1334' },
    limit: { title: 'NASA career radiation limit', says: 'Astronaut career limit: 600 mSv.', url: 'https://ntrs.nasa.gov/api/citations/20250006168/downloads/ASCEND%20Simonsen%20draft%201.pdf' },
    light: { title: 'Gläser et al., sunlight near the lunar south pole (Icarus, 2014)', says: 'The best ridge is lit about 92% of the time at 2 m height. The longest dark spells are typically 3–5 days.', url: 'https://ui.adsabs.harvard.edu/abs/2014Icar..243...78G' },
    night: { title: 'eoPortal: Fission Surface Power', says: 'A lunar night lasts about 354 hours; a Mars night about 12 hours.', url: 'https://www.eoportal.org/satellite-missions/fsp-fission' },
    fsp: { title: 'NASA Fission Surface Power project', says: 'A surface reactor giving at least 40 kW.', url: 'https://www.nasa.gov/technology/power-propulsion/nasas-fission-surface-power-project-energizes-lunar-exploration/' },
    fspm: { title: 'Fission surface power mass target (arXiv 2408.05823)', says: 'The 40 kW unit is meant to weigh under 6 t.', url: 'https://arxiv.org/pdf/2408.05823' },
    vsat: { title: 'Astrobotic: vertical solar array study', says: 'A tall 10 kW solar mast, about 0.4 t.', url: 'https://www.astrobotic.com/astrobotic-awarded-lunar-power-study-with-vsat-xl/' },
    atm: { title: 'NASA exploration atmosphere', says: 'NASA plans 8.2 psia (57 kPa) with 34% oxygen for exploration, which shortens spacewalk preparation.', url: N + '20240003211' },
    preb: { title: 'Prebreathing before spacewalks (ICES 2024)', says: 'From sea-level air, crew need about 4 hours of pure-oxygen breathing before a spacewalk.', url: 'https://ntrs.nasa.gov/api/citations/20240007817/downloads/ICES-2024-128-Final%20Presentation.pdf' },
    flam: { title: 'NASA life support study of the exploration atmosphere (2026)', says: 'Fire risk is the biggest hurdle; about 70% of the subsystems studied need material changes.', url: N + '20260003925' },
    quest: { title: 'Quest Joint Airlock (space station)', says: 'Mass 6,064 kg; volume 34 m³.', url: W + 'Quest_Joint_Airlock' },
    beam: { title: 'Bigelow Expandable Activity Module', says: 'An inflatable room attached to the space station in 2016.', url: W + 'Bigelow_Expandable_Activity_Module' },
    rego: { title: 'NASA carbothermal oxygen paper (2025)', says: 'Lunar soil is about 45% oxygen by mass.', url: 'https://ntrs.nasa.gov/api/citations/20250004151/downloads/Carbothermal_Paper_Final.pdf' },
    lcross: { title: 'LCROSS water in Cabeus crater', says: 'The plume held about 5.6 ± 2.9% water by mass.', url: N + '20260004073' },
    moxie: { title: 'MOXIE oxygen experiment on Mars', says: 'Made 122 g of oxygen in total from the Martian air.', url: 'https://stateofthefuture.io' },
    hls: { title: 'NASA Human Landing System paper (IAC 2026)', says: 'NASA needs Starship HLS to land 15 t of cargo; the company claims up to 100 t.', url: 'https://ntrs.nasa.gov/api/citations/20260008717/downloads/HLS%20IAC%202026%20FINAL.pdf' },
    blue: { title: 'Blue Origin: Blue Moon', says: 'Maker figures: Mk1 lands 3 t; the Mk2 cargo version 30 t one way.', url: 'https://www.blueorigin.com/blue-moon' },
    argo: { title: 'ESA Argonaut lander', says: 'Designed to land about 1.5 t.', url: W + 'Argonaut_(lunar_lander)' },
    shdesign: { title: 'SpaceX Starship design history', says: 'SpaceX has described up to 100 t of crew and cargo per ship to Mars, with refuelling in orbit.', url: W + 'SpaceX_Starship_design_history' },
    perse: { title: 'Perseverance rover', says: 'About 1 t: the heaviest thing landed on Mars so far.', url: W + 'Perseverance_(rover)' },
    wolf: { title: 'Wolf Amendment', says: 'US law stops NASA working directly with China without special approval.', url: W + 'Wolf_Amendment' },
    est: { title: 'Estimate made for this simulator', says: 'No single published figure was used. It is a rounded engineering guess so the trade-offs can be explored. Check it before using it in a design.', url: '' },
    calc: { title: 'Worked out from published figures', says: 'Simple arithmetic on the figures listed in this simulator, for example water electrolysis (1.125 kg water per kg of oxygen), signal delay (distance ÷ speed of light) or people’s body heat.', url: '' }
  };
}
tagName(t) { return { P: 'published', M: 'maker claim', R: 'reported', E: 'estimate', K: 'calculated' }[t]; }

mission() {
  const s = this.state, siteId = s.site || this.props.site || 'pole';
  return { siteId: siteId, N: s.crew || 4, D: s.days || this.sites()[siteId].days };
}
empty() { return { orient: 'lying', dia: 6, len: 10, extra: 0, pattern: 'line', link: 'tunnel', exit2: false, mobile: false, rooms: {}, capture: 'sieve', reduce: 'sabatier', rfc: 0, rtg: 0, cooling: 'pumped', shell: 'none', design: null, hv: 29, atm: 'low', shelter: false, cover: 0, area: 0, mli: false, masts: 0, batt: 0, fission: 0, air: 'none', airDays: 0, rec: 'none', waterT: 0, crop: 'none', foodDays: 0, exit: 'none', fire: 'none', med: 'none', comms: 'none', o2isru: false, ice: false }; }

// Static numbers of one design: loads, supply, heat, volume.
plan(site, N, b) {
  const mars = site === 'mars';
  const racks = b.air === 'regen' ? Math.ceil(N / 3) : 0;
  const area = { none: 0, salad: 2, half: 25, full: 50 }[b.crop] * N;
  const grow = Math.min(0.9, area / (50 * N));
  const rec = { none: 0, r93: 0.93, r98: 0.98 }[b.rec];
  const ice = b.ice && site !== 'equator';
  const amine = b.capture === 'amine', bosch = b.reduce === 'bosch' && !amine, passive = b.cooling === 'passive';
  const P = { base: 4 + 0.5 * N - (passive ? 0.5 : 0), air: b.air === 'stored' ? 0.3 : (amine ? 1.6 : 2.1 + (bosch ? 1 : 0)) * racks, water: { none: 0, r93: 0.8, r98: 1.2 }[b.rec], med: b.med === 'bay' ? 0.8 : 0, comms: { none: 0, earth: 0.2, relay: 0.4 }[b.comms], crop: area * 0.69, isru: (b.o2isru ? 25 * 0.84 * N / 24 : 0) + (ice ? 5 : 0) };
  const ess = P.base + P.air + P.water + P.med + P.comms, total = ess + P.crop + P.isru;
  const mast = mars ? 2 : 10;
  const solar = b.masts * mast, fis = b.fission * 40 + (b.rtg || 0) * 0.11, supply = solar + fis;
  const cropOn = supply >= ess + P.crop - 0.001, isruOn = supply >= total - 0.001;
  const run = ess + (cropOn ? P.crop : 0) + (isruOn ? P.isru : 0);
  const gain = { pole: [1.5, 0.3], equator: [3, 0.5], mars: [0.5, 0.2] }[site][b.mli ? 1 : 0];
  const rej = { pole: 0.25, equator: 0.15, mars: 0.2 }[site];
  const Q = run + 0.137 * N + gain;
  const PV = N * b.hv / 0.6;
  return { N: N, racks: racks, area: area, grow: grow, rec: rec, ice: ice, P: P, ess: ess, total: total, mast: mast, solar: solar, fis: fis, supply: supply, cropOn: cropOn, isruOn: isruOn, run: run, gain: gain, rej: rej, Q: Q, cap: b.area * rej * (passive ? 0.6 : 1), E: b.batt * 250 + (b.rfc || 0) * 500, PV: PV, heater: b.mli ? 0 : 2 };
}

// Mass of each function, in tonnes, and the separate pieces a lander has to carry.
masses(site, N, D, b) {
  const p = this.plan(site, N, b);
  const m = {}, pieces = [];
  const piece = (fn, name, t) => { if (t > 0.0005) { m[fn] = (m[fn] || 0) + t; pieces.push({ fn: fn, name: name, t: t, bulk: false }); } };
  const bulk = (fn, name, t) => { if (t <= 0.0005) return; m[fn] = (m[fn] || 0) + t; for (let left = t; left > 0.0005; left -= 0.5) pieces.push({ fn: fn, name: name, t: Math.min(0.5, left), bulk: true }); };
  if (b.shell !== 'none') {
    const hull = p.PV * (b.shell === 'rigid' ? 66.7 : 28.1) / 1000, n = b.shell === 'rigid' ? Math.ceil(p.PV / 100) : 1;
    for (let i = 0; i < n; i++) piece('shell', b.shell === 'rigid' ? 'Rigid module' : 'Inflatable shell', hull / n);
    bulk('shell', 'Cabin gas', p.PV * (b.atm === 'earth' ? 1.2 : 0.67) / 1000);
  }
  if (b.shelter) bulk('rad', 'Shelter water', 2.304 * N / 4);
  if (b.cover > 0 && !b.mobile) piece('rad', 'Soil-moving rover', 1);
  for (let i = 0; i < b.area / 10; i++) piece('heat', 'Radiator panel', 0.1);
  if (b.mli) piece('heat', 'Insulation blankets', 0.2);
  for (let i = 0; i < b.masts; i++) piece('power', 'Solar mast', 0.4);
  for (let i = 0; i < b.batt; i++) piece('power', 'Battery unit', 2.2);
  for (let i = 0; i < b.fission; i++) piece('power', 'Fission unit', 6);
  for (let i = 0; i < (b.rfc || 0); i++) piece('power', 'Regenerative fuel cell', 2.4);
  for (let i = 0; i < (b.rtg || 0); i++) piece('power', 'Radioisotope generator', 0.045);
  if (b.air !== 'none') {
    for (let i = 0; i < p.racks; i++) piece('air', 'Air rack', b.capture === 'amine' ? 0.5 : b.reduce === 'bosch' ? 1.05 : b.reduce === 'none' ? 0.6 : 0.75);
    bulk('air', 'Oxygen, tanks and CO₂ canisters', b.airDays * N * (1.5 + 0.84 * 1.36) / 1000);
  }
  if (b.rec !== 'none') piece('water', 'Water recycler', 1.4);
  if (b.rec === 'r98') piece('water', 'Brine processor', 0.12);
  bulk('water', 'Water and tanks', b.waterT * 1.1);
  bulk('water', 'Hygiene supplies', 0.59 * N * D / 1000);
  bulk('food', 'Packaged food', b.foodDays * N * 2.36 / 1000);
  if (p.area) bulk('food', 'Growing racks', p.area * 0.1015);
  if (b.exit === 'airlock') piece('exit', 'Airlock', 6.064);
  if (b.exit === 'suitport') piece('exit', 'Suitport', 1.5);
  if (b.exit !== 'none') bulk('exit', 'Spacesuits', 0.15 * N);
  if (b.fire !== 'none') piece('fire', 'Fire kit', b.fire === 'hard' ? 0.35 : 0.1);
  if (b.med !== 'none') piece('med', b.med === 'bay' ? 'Medical bay' : 'First aid and exercise', b.med === 'bay' ? 1.8 : 0.3);
  if (b.comms !== 'none') piece('comms', b.comms === 'relay' ? 'Antenna and relay' : 'Earth antenna', b.comms === 'relay' ? 0.6 : 0.1);
  if (b.o2isru) piece('isru', 'Oxygen plant', 1.5);
  if (p.ice) piece('isru', 'Ice mining plant', 2);
  const total = Object.keys(m).reduce((t, k) => t + m[k], 0);
  return { by: m, total: total, pieces: pieces };
}

// The mission, day by day.
sim(site, N, D, b, off) {
  off = off || {};
  const mars = site === 'mars', p = this.plan(site, N, b), f = (n) => this.fmt(n);
  const k = Math.min(1, D / (mars ? 240 : 180));
  const at = (d) => Math.max(1, Math.round(d * k));
  let fail = null;
  const warn = [], notes = {};
  const die = (fn, day, why, fix) => { if (!fail || day < fail.day) fail = { fn: fn, day: day, why: why, fix: fix }; };
  const addWarn = (t) => { if (warn.indexOf(t) < 0) warn.push(t); };

  // What happens, and when
  const events = [];
  const ev = (id, day, text, dur) => { if (day < D) events.push({ id: id, day: day, text: text, dur: dur || 0 }); };
  const darks = [];
  if (site === 'pole') for (let c = 0; c < 4; c++) { darks.push([at(20) + 180 * c, 96]); darks.push([at(88) + 180 * c, 120]); }
  if (site === 'equator') for (let d = 15; d < D; d += 29.5) darks.push([Math.round(d), 354]);
  darks.filter((x) => x[0] < D).forEach((x, i) => { if (site === 'equator' ? i === 0 : true) ev('dark', x[0], site === 'equator' ? 'Night, 354 h (then monthly)' : 'Shadow, ' + x[1] + ' h', x[1]); });
  if (mars) ev('dark', 1, 'Night, 12 h (every day)', 12.3);
  ev('fire', at(40), 'A fire starts in an equipment rack');
  ev('spe', at(55), 'Solar storm');
  ev('air', at(60), 'Oxygen system fault', at(20));
  ev('meteor', at(75), 'Micrometeoroid hits a radiator');
  ev('water', at(100), 'Water recycler breaks', at(20));
  ev('medical', at(120), 'A crew member needs surgery');
  ev('blight', at(150), 'Disease kills the crops', at(60));
  if (mars) ev('storm', at(200), 'Dust storm, ' + at(60) + ' days', at(60));
  events.push({ id: 'home', day: D, text: 'Go home', dur: 0 });
  events.sort((a, c) => a.day - c.day);
  const E = (id) => events.find((x) => x.id === id && !off[id]);
  const inWindow = (id, d) => { const e = E(id); return !!e && d >= e.day && d < e.day + e.dur; };

  if (b.shell === 'none') die('shell', 0, 'There is no pressure shell. Nobody can live outside it.', 'Add a rigid or inflatable shell.');
  if (b.air === 'none') die('air', 0, 'Nothing removes CO₂. The air turns toxic within a day.', 'Add tanks with canisters, or regenerating racks.');

  // A normal day: power and cooling
  if (p.supply < p.ess - 0.001) die('power', Math.floor(p.E / ((p.ess - p.supply) * 24)), 'Life support needs ' + p.ess.toFixed(1) + ' kW. Your sources give ' + p.supply.toFixed(0) + ' kW.', 'Add solar masts or a fission unit.');
  else if (p.supply < p.total - 0.001) addWarn('Not enough power for everything: ' + (p.cropOn ? 'the ground-resource plant is' : 'crops and ground-resource plants are') + ' switched off.');
  if (p.Q > p.cap + 0.001) die('heat', Math.min(2, D), 'The base makes ' + p.Q.toFixed(1) + ' kW of heat. ' + (b.area ? 'Your radiators shed ' + p.cap.toFixed(1) + ' kW.' : 'It has no radiators.'), 'Add ' + Math.ceil((p.Q - p.cap) / p.rej / 10) * 10 + ' m² of radiator.');

  // Darkness
  const dips = [];
  let nightCrops = true;
  const night = (day, H) => {
    const need = p.run + p.heater - p.fis;
    if (need <= 0) return;
    let low = p.E - need * H;
    if (low < 0) {
      const needE = Math.max(0, p.ess + p.heater - p.fis);
      if (needE * H <= p.E + 0.001) {
        low = p.E - needE * H;
        if (p.cropOn && p.area) { nightCrops = false; addWarn('Crops went dark: the batteries could only run life support.'); }
        else if (p.run > p.ess) addWarn('Ground-resource plants stop in the dark.');
      } else {
        low = 0;
        die('power', day + Math.floor(p.E / needE / 24), 'Darkness lasted ' + H + ' h. Life support needs ' + needE.toFixed(1) + ' kW × ' + H + ' h = ' + f(needE * H) + ' kWh. Your batteries hold ' + f(p.E) + ' kWh.', H > 48 && needE * H > 2500 ? 'A 40 kW fission unit beats ' + Math.ceil((needE * H - p.E) / 250) + ' more battery units.' : 'Add ' + Math.ceil((needE * H - p.E) / 250) + ' battery units, or a fission unit.');
      }
    }
    dips.push([day, day + Math.max(1, Math.round(H / 24)), Math.max(0, low)]);
  };
  let marsNight = true;
  if (mars && !off.dark && p.supply >= p.ess) night(1, 12.3);
  else marsNight = false;

  let o2 = b.air === 'none' ? 0 : b.airDays * N * 0.84, can = b.airDays, tank = b.waterT * 1000, food = b.foodDays, dose = 0, soc = p.E;
  let cropDown = 0, hurt = false, shelterTime = 0;
  const dayDose = (mars ? { 0: 0.64, 7: 0.46, 30: 0.49, 60: 0.42 } : { 0: 0.84, 7: 0.6, 30: 0.65, 60: 0.55 })[b.mobile ? 0 : b.cover];
  const S = { o2: [o2], water: [tank], food: [food], batt: [p.E], cool: [p.cap - p.Q], dose: [0] };
  const o2Start = o2, waterStart = tank, foodStart = food;
  for (let d = 1; d <= D; d++) {
    if (!mars && !off.dark) darks.forEach((x) => { if (x[0] === d && x[0] < D) night(x[0], x[1]); });
    let batt = p.E;
    dips.forEach((w) => { if (d >= w[0] && d <= w[1]) batt = mars && d === 1 ? p.E : w[2]; });
    if (mars && marsNight && dips.length) batt = dips[0][2];
    let stormOff = false;
    if (mars && inWindow('storm', d)) {
      const sup = p.solar * 0.25 + p.fis;
      if (sup < p.ess - 0.001) {
        soc -= (p.ess - sup) * 24;
        if (soc < 0) die('power', d, 'The dust storm cut solar power to ' + sup.toFixed(0) + ' kW. Life support needs ' + p.ess.toFixed(1) + ' kW and the batteries ran flat.', 'Add a fission unit. It works through storms.');
        batt = Math.max(0, soc);
      }
      if (sup < p.run - 0.001) { stormOff = true; addWarn('The dust storm switched off crops and ground-resource plants.'); }
    }
    const today = events.filter((x) => x.day === d && !off[x.id]);
    today.forEach((x) => {
      if (x.id === 'fire') {
        if (b.fire === 'none') die('fire', d, 'A rack caught fire and there was nothing to detect or fight it.', 'Add detectors, extinguishers and masks.');
        else if (b.fire === 'kit' && b.atm === 'low') die('fire', d, 'At 34% oxygen the flames spread through ordinary materials faster than the crew could fight them.', 'Add the flame-resistant fit-out, or use Earth-like air.');
        else notes.fire = 'Detected and put out';
      }
      if (x.id === 'spe') {
        if (b.cover >= 7 && !b.mobile) notes.spe = 'The soil roof stopped it';
        else if (b.shelter && b.comms !== 'none') { notes.spe = 'Warned by radio, crew used the shelter'; shelterTime = 1; }
        else die('rad', d, b.shelter ? 'The shelter was there, but no radio warning reached the crew in time.' : 'A solar storm hit with no shelter. Dose to the body’s organs passed the 30-day limit.', b.shelter ? 'Add an antenna to Earth.' : 'Add a water shelter (with an antenna), or at least 7 cm of soil.');
      }
      if (x.id === 'air' && b.air === 'stored') o2 *= 0.85;
      if (x.id === 'meteor') {
        if (b.exit === 'none') { hurt = true; notes.meteor = 'No way out to repair it'; }
        else notes.meteor = b.atm === 'earth' && b.exit === 'suitport' ? 'Repaired after 4 h of prebreathing' : 'Repaired on a spacewalk';
        if (hurt && p.Q > p.cap * 0.7) die('heat', d, 'A damaged radiator stayed broken. Cooling fell to ' + (p.cap * 0.7).toFixed(1) + ' kW against ' + p.Q.toFixed(1) + ' kW of heat.', 'Add an airlock or suitport so it can be repaired, or add spare radiator area.');
      }
      if (x.id === 'medical') {
        if (b.med === 'bay') notes.medical = 'Operated on in the medical bay';
        else if (b.med === 'first' && !mars) { notes.medical = 'Flown home for care'; addWarn('One crew member was flown home for surgery.'); }
        else die('med', d, b.med === 'first' ? 'Home is months away and first aid cannot operate.' : 'There was no medical kit at all.', 'Add a medical bay that can do surgery.');
      }
      if (x.id === 'blight') { if (p.area) { cropDown = Math.max(cropDown, d + x.dur); notes.blight = 'Crew lived on packaged food'; } else notes.blight = 'No crops to lose'; }
    });
    const fault = inWindow('air', d), broken = inWindow('water', d);
    const cropLive = p.cropOn && nightCrops && !stormOff && d > cropDown;
    const grown = cropLive ? Math.min(N, p.area / 22.5) * 0.84 : 0;
    const isruLive = p.isruOn && !stormOff;
    const need = Math.max(0, 0.84 * N - grown - (b.o2isru && isruLive && !fault ? 0.84 * N : 0));
    const racked = b.air === 'regen' && !fault ? Math.min(need, 2.5 * p.racks) : 0;
    if (b.air !== 'none') {
      o2 -= need - racked;
      if (b.air === 'stored') can -= Math.max(0, 1 - grown / (0.84 * N));
      if (o2 < -0.01) die('air', d, b.air === 'regen' ? 'The racks stopped and the reserve oxygen ran out.' : 'The oxygen you carried ran out.', b.air === 'regen' ? 'Carry at least ' + Math.ceil(((E('air') ? E('air').dur : 0) + 10) / 30) * 30 + ' days of reserve.' : 'Carry ' + Math.ceil((D + 30) / 30) * 30 + ' days, or use regenerating racks.');
      else if (b.air === 'stored' && can < -0.01) die('air', d, 'The CO₂ canisters ran out.', 'Carry ' + Math.ceil((D + 30) / 30) * 30 + ' days of canisters.');
    }
    const draw = p.ice && isruLive ? 0 : 2.9 * N * (1 - (broken ? 0 : p.rec)) + racked * this.airWater(b) * 1.125;
    tank = Math.min(waterStart, tank - draw);
    if (tank < -0.01) die('water', d, broken && p.rec ? 'The recycler broke and the stored water ran out.' : 'The water ran out. ' + (p.rec ? '' : 'Nothing was recycled.'), p.rec ? 'Store about ' + (Math.ceil((draw * D + 2.9 * N * 20) / 500) / 2) + ' t of water.' : 'Add a water recycler.');
    food -= 1 - (cropLive ? p.grow : 0);
    if (food < -0.01) die('food', d, 'The food ran out on day ' + d + '.', 'Carry ' + Math.ceil((D * (1 - p.grow) + 60 * p.grow) / 30) * 30 + ' days of packaged food.');
    dose += shelterTime ? dayDose + 5 : dayDose;
    shelterTime = 0;
    if (dose > 600) die('rad', d, 'The dose passed the 600 mSv career limit.', 'Add more soil on the roof, or shorten the stay.');
    S.o2.push(Math.max(0, o2)); S.water.push(Math.max(0, tank)); S.food.push(Math.max(0, food)); S.batt.push(Math.max(0, batt)); S.cool.push((hurt ? p.cap * 0.7 : p.cap) - p.Q); S.dose.push(dose);
  }

  // Things that do not end the mission but a designer should know
  if (b.shell !== 'none' && (b.design ? this.modSpec(N, b).per : b.hv) < 28.5) addWarn('Cramped: under NASA’s minimum of 29 m³ per person.');
  if (b.atm === 'earth' && b.exit === 'suitport') addWarn('With Earth-like air, every spacewalk starts with about 4 h of pure-oxygen breathing.');
  if (mars) addWarn('The flights there and back add about ' + this.fmt(this.flightDose(D)) + ' mSv' + (this.flightDose(D) > 600 ? ', more than the 600 mSv limit on their own' : '') + '. This simulator counts surface days only.');
  if (!b.mli && b.shell !== 'none') addWarn('No insulation: more heat leaks in by day, and heaters run in the dark.');
  if (fail) fail.day = Math.max(0, Math.min(fail.day, D));
  return { plan: p, D: D, fail: fail, warn: warn, events: events, notes: notes, series: S, max: { o2: Math.max(o2Start, 50), water: Math.max(waterStart, 500), food: Math.max(foodStart, 30) }, dose: dose };
}

// A design that gets through, sized for this crew and stay.
sample(site, N, D) {
  const mars = site === 'mars';
  const b = Object.assign(this.empty(), { shell: 'inflatable', hv: 29, atm: 'low', shelter: true, cover: 30, mli: true, masts: mars ? 4 : 2, batt: mars ? 1 : 2, fission: 1, air: 'regen', airDays: 60, rec: 'r98', crop: 'salad', exit: 'suitport', fire: 'hard', med: 'bay', comms: 'relay' });
  let p = this.plan(site, N, b);
  b.fission = Math.max(1, Math.ceil((p.total + p.heater) / 40));
  p = this.plan(site, N, b);
  b.area = Math.ceil(p.Q * 1.15 / p.rej / 10) * 10;
  b.airDays = Math.ceil((N > 6 ? 90 : 60) / 30) * 30;
  const draw = 2.9 * N * (1 - p.rec) + 0.5 * N;
  b.waterT = Math.ceil((draw * D + 2.9 * N * 20) / 500) / 2;
  b.foodDays = Math.ceil((D * (1 - p.grow) + 60 * p.grow) / 30) * 30;
  return b;
}
presets(site, N, D) {
  const good = this.sample(site, N, D);
  return {
    empty: this.empty(),
    half: Object.assign(this.empty(), { shell: 'inflatable', hv: 29, masts: 3, batt: 2, area: 90, mli: true, air: 'regen', airDays: 60, rec: 'r93', waterT: 1.5 }),
    flawed: Object.assign({}, good, { fission: 0, masts: 3, batt: 2 }),
    good: good
  };
}

// ---------------- the twelve functions ----------------
FNS() {
  return [
    ['shell', 'Pressure shell', '#D0E3FF'], ['rad', 'Radiation shield', '#FF6B8A'], ['heat', 'Heat shield and cooling', '#FF8A65'], ['power', 'Power', '#FFD45C'],
    ['air', 'Air', '#7FC8C0'], ['water', 'Water and waste', '#6FA0E0'], ['food', 'Food', '#A9D18E'], ['exit', 'Exit and dust', '#C9A57A'],
    ['fire', 'Fire safety', '#FFB86B'], ['med', 'Medical and exercise', '#E6A0C4'], ['comms', 'Communications', '#B39DFF'], ['isru', 'Local resources', '#E0A84E']
  ].map((x) => ({ id: x[0], name: x[1], color: x[2] }));
}

status(id, site, N, D, b, R) {
  const p = R.plan, miss = { k: 'miss', label: '○ Missing', color: '#FF6B8A' }, short = { k: 'short', label: '! Short', color: '#FFB86B' }, ok = { k: 'ok', label: '✓ OK', color: '#A9D18E' };
  const fails = R.fail && R.fail.fn === id;
  const pick = (have, good, sum) => Object.assign({ sum: sum }, !have ? miss : good && !fails ? ok : short);
  const word = { none: 'None', rigid: 'Rigid', inflatable: 'Inflatable', telescopic: 'Telescoping', stored: 'Tanks', regen: 'Regen racks', r93: '93%', r98: '98%', salad: 'Salad', half: 'Half diet', full: 'Full diet', airlock: 'Airlock', suitport: 'Suitport', kit: 'Basic kit', hard: 'Full kit', first: 'First aid', bay: 'Medical bay', earth: 'Antenna', relay: 'With relay' };
  if (id === 'shell') { const each = b.shell === 'none' ? 0 : b.design ? Math.round(this.modSpec(N, b).per) : b.hv; return pick(b.shell !== 'none', each >= 28.5, b.shell === 'none' ? '' : word[b.shell] + ' · ' + each + ' m³ each'); }
  if (id === 'rad') return pick(b.shelter || b.cover > 0, b.cover >= 7 || (b.shelter && b.comms !== 'none'), (b.shelter ? 'Shelter' : '') + (b.shelter && b.cover ? ' + ' : '') + (b.cover ? b.cover + ' cm soil' : ''));
  // Enough cooling, but no blankets: heat still leaks in by day and out in the dark. Only the word changes, not the simulation.
  if (id === 'heat' && b.area > 0 && !b.mli && p.Q <= p.cap && !fails) return { sum: b.area + ' m²', k: 'part', label: '! Partly covered', why: 'no insulation blankets', color: '#FFB86B' };
  if (id === 'heat') return pick(b.area > 0, p.Q <= p.cap, b.area ? b.area + ' m²' + (b.mli ? ' · insulated' : '') : '');
  if (id === 'power') return pick(b.masts || b.fission || b.batt, p.supply >= p.total - 0.001, b.masts || b.fission || b.batt ? p.supply.toFixed(0) + ' kW · ' + this.fmt(p.E) + ' kWh' : '');
  if (id === 'air') return pick(b.air !== 'none', b.air === 'stored' ? b.airDays >= D + 30 : b.airDays >= 30, b.air === 'none' ? '' : word[b.air] + ' · ' + b.airDays + ' d');
  if (id === 'water') return pick(b.rec !== 'none' || b.waterT > 0 || p.ice, b.waterT > 0 || p.ice, b.rec !== 'none' || b.waterT > 0 ? (b.rec === 'none' ? 'No recycling' : word[b.rec]) + ' · ' + b.waterT + ' t' : '');
  if (id === 'food') return pick(b.foodDays > 0 || p.area > 0, b.foodDays >= D * (1 - p.grow) + 60 * p.grow - 0.5, b.foodDays > 0 || p.area > 0 ? (p.area ? word[b.crop] + ' · ' : '') + b.foodDays + ' d packed' : '');
  if (id === 'exit') return pick(b.exit !== 'none', true, b.exit === 'none' ? '' : word[b.exit]);
  if (id === 'fire') return pick(b.fire !== 'none', !(b.fire === 'kit' && b.atm === 'low'), b.fire === 'none' ? '' : word[b.fire]);
  if (id === 'med') return pick(b.med !== 'none', !(b.med === 'first' && site === 'mars'), b.med === 'none' ? '' : word[b.med]);
  if (id === 'comms') return pick(b.comms !== 'none', true, b.comms === 'none' ? '' : word[b.comms]);
  if (!b.o2isru && !p.ice) return { k: 'opt', label: 'Optional', color: '#9AA6B8', sum: '' };
  return pick(true, p.isruOn, (b.o2isru ? 'Oxygen' : '') + (b.o2isru && p.ice ? ' + ' : '') + (p.ice ? 'Water' : ''));
}

// The choices and the figures behind them, for one function.


// How each function works: numbered steps that sit on the 3D model.
makeCode(site, N, D, b) {
  const data = { v: 2, s: site, c: N, d: D, b: b, n: this.state.name, t: this.state.note };
  return btoa(unescape(encodeURIComponent(JSON.stringify(data))));
}
loadData(d) {
  if (!d || d.v !== 2 || typeof d.s !== 'string' || !Object.prototype.hasOwnProperty.call(this.sites(), d.s) || !d.b) return false;
  const b = this.empty();
  const allowed = { shell: ['none', 'rigid', 'inflatable', 'telescopic'], orient: ['lying', 'standing'], pattern: ['line', 'cross', 'triangle', 'racetrack', 'raft'], link: ['tunnel', 'node'], capture: ['sieve', 'amine'], reduce: ['none', 'sabatier', 'bosch'], cooling: ['pumped', 'passive'], atm: ['earth', 'low'], cover: [0, 7, 30, 60], air: ['none', 'stored', 'regen'], rec: ['none', 'r93', 'r98'], crop: ['none', 'salad', 'half', 'full'], exit: ['none', 'airlock', 'suitport'], fire: ['none', 'kit', 'hard'], med: ['none', 'first', 'bay'], comms: ['none', 'earth', 'relay'] };
  const min = { hv: 10, dia: 2.5, len: 3 };
  const max = { hv: 80, dia: 10, len: 18, extra: 8, rfc: 20, rtg: 40, area: 800, masts: 30, batt: 40, fission: 8, airDays: 540, waterT: 60, foodDays: 540 };
  Object.keys(b).forEach((k) => {
    const v = d.b[k];
    if (allowed[k]) { if (allowed[k].indexOf(v) >= 0) b[k] = v; }
    else if (k in max) { if (typeof v === 'number' && isFinite(v)) b[k] = Math.max(min[k] || 0, Math.min(max[k], v)); }
    else if (k === 'design') b.design = this.cleanDesign(v);
    else b[k] = v === true;
  });
  this.stop();
  this.setState({ site: d.s, crew: Math.max(2, Math.min(8, Math.round(+d.c) || 4)), days: [30, 90, 180, 365, 500].indexOf(d.d) >= 0 ? d.d : null, build: b, name: String(d.n || 'My habitat').slice(0, 40), note: String(d.t || '').slice(0, 140), mission: this.cleanMission(d.mission), step: this.state.step === 'launch' ? 'launch' : 'build', tab: 'choose', day: 0, png: null, test: null, sel: null, selIt: null, fsel: null, codeIn: '', codeMsg: '' });
  return true;
}
vehicles() {
  return {
    starship: { rocket: 'Super Heavy + Starship', who: 'USA · SpaceX', name: 'Starship HLS', h: '124 m', eng: '33 × Raptor 3', thrust: '80 MN', fuel: 'methane + oxygen', lander: 'Starship HLS, 52 m', leng: '6 × Raptor', lthrust: '15 MN', lfuel: 'methane + oxygen', cargo: 15, tag: 'P', src: 'hls', claim: 'The company claims up to 100 t. It needs refuelling in orbit.', status: 'Rocket still in test flights. Lander not flown yet.', us: true, art: 'starship' },
    bm2: { rocket: 'New Glenn', who: 'USA · Blue Origin', name: 'Blue Moon Mk2 cargo', h: '98 m', eng: '7 × BE-4', thrust: '17 MN', fuel: 'methane + oxygen', lander: 'Blue Moon Mk2', leng: 'BE-7 engines', lthrust: '—', lfuel: 'hydrogen + oxygen', cargo: 30, tag: 'M', src: 'blue', claim: '30 t one way, as stated by the maker.', status: 'Not flown. The rocket exploded on the pad in May 2026.', us: true, art: 'bluemoon' },
    bm1: { rocket: 'New Glenn', who: 'USA · Blue Origin', name: 'Blue Moon Mk1', h: '98 m', eng: '7 × BE-4', thrust: '17 MN', fuel: 'methane + oxygen', lander: 'Blue Moon Mk1, 8 m', leng: '1 × BE-7', lthrust: '44 kN', lfuel: 'hydrogen + oxygen', cargo: 3, tag: 'M', src: 'blue', claim: '3 t, as stated by the maker.', status: 'Not flown yet. The rocket exploded on the pad in May 2026.', us: true, art: 'bluemoon' },
    argonaut: { rocket: 'Ariane 64', who: 'Europe · ESA', name: 'Argonaut', h: '62 m', eng: 'Vulcain 2.1 + 4 solid', thrust: '15 MN', fuel: 'solid + hydrogen, oxygen', lander: 'Argonaut, 6 m', leng: '3 × Reliance', lthrust: '18 kN', lfuel: 'storable propellant', cargo: 1.5, tag: 'P', src: 'argo', claim: 'ESA design figure.', status: 'Ariane 64 has flown. First Argonaut planned for 2030.', art: 'argonaut' },
    lupex: { rocket: 'H3', who: 'Japan + India', name: 'LUPEX', h: '63 m', eng: '2 × LE-9 + 4 solid', thrust: '12 MN', fuel: 'solid + hydrogen, oxygen', lander: 'ISRO lander', leng: 'ISRO engines', lthrust: '10 kN (estimate)', lfuel: 'estimate', cargo: 0.35, tag: 'E', src: 'est', claim: 'Carries a 350 kg rover.', status: 'Planned for 2028.', art: 'lupex' },
    vikram: { rocket: 'LVM3', who: 'India · ISRO', name: 'Vikram class', h: '43.5 m', eng: '2 × S200 solid', thrust: '10 MN', fuel: 'solid', lander: 'Vikram class, about 2 m', leng: '4 × 800 N', lthrust: '3.2 kN', lfuel: 'storable propellant', cargo: 0.026, tag: 'P', src: 'est', claim: 'It flew with a 26 kg rover.', status: 'Landed near the south pole in August 2023.', art: 'vikram' },
    sls: { rocket: 'SLS Block 1', who: 'USA · NASA with Europe', name: 'SLS + Orion', h: '98 m', eng: '4 × RS-25 + 2 solid', thrust: '39 MN', fuel: 'solid + hydrogen, oxygen', lander: 'None: Starship HLS takes the crew down', leng: '1 × AJ10 (Orion)', lthrust: '27 kN', lfuel: 'storable propellant', cargo: 0, claim: 'Carries 4 crew to lunar orbit.', status: 'Flown in 2022, and with crew in 2026. Europe builds Orion’s service module.', art: 'sls' },
    china: { rocket: 'Long March 10', who: 'China · CNSA', name: 'Mengzhou + Lanyue', h: '92 m', eng: '21 × YF-100K', thrust: '26 MN', fuel: 'kerosene + oxygen', lander: 'Lanyue', leng: '4 × 7.5 kN', lthrust: '30 kN', lfuel: 'storable propellant', cargo: 0, claim: 'Lands 2 crew.', status: 'Uncrewed lander test planned for 2027. Crew landing by 2030.', art: 'china' },
    angara: { rocket: 'Angara A5', who: 'Russia · Roscosmos', name: 'Angara + Luna', h: '55 m', eng: '5 × RD-191', thrust: '9.6 MN', fuel: 'kerosene + oxygen', lander: 'Science lander only', leng: '—', lthrust: '—', lfuel: '—', cargo: 0, claim: 'No cargo or crew lander.', status: 'The rocket has flown. Russia’s last lander, Luna-25, crashed in 2023.', art: 'angara' }
  };
}
}
const Component = Sim;

// ================= Design tools: modules, base plan, interior, loop, flight paths, test, video, report =================
const LANDERS = [['Starship HLS', 15, 8, 17], ['Blue Moon Mk2', 30, 6.3, 14], ['Blue Moon Mk1', 3, 6.3, 14], ['Argonaut', 1.5, 4.6, 11], ['LUPEX class', 0.35, 4.6, 9]];
const PATTERNS = [['line', 'Line', 1], ['cross', 'Cross', 3], ['triangle', 'Triangle', 3], ['racetrack', 'Racetrack', 4], ['raft', 'Raft', 4]];
const FLIGHTS = [{ id: 30, name: 'Short stay (opposition)', out: 220, back: 280 }, { id: 180, name: 'Middle stay (low-thrust)', out: 365, back: 365 }, { id: 500, name: 'Long stay (conjunction)', out: 180, back: 180 }];

Object.assign(Component.prototype, {
  // Share of electrolysis water the CO2 reactor does not give back.
  airWater(b) { return b.capture === 'amine' ? 1 : ({ none: 1, sabatier: 0.53, bosch: 0.13 })[b.reduce || 'sabatier']; },

  flightDose(D) { const f = FLIGHTS.find((x) => x.id === D); return Math.round((f ? f.out + f.back : 360) * 1.84); },

  // Take one thing away at a time and fly the mission again.
  failureTest(site, N, D, b) {
    const run = (x) => this.sim(site, N, D, x, this.state.off);
    const base = run(b), rows = [];
    const test = (when, name, patch) => {
      if (!when) return;
      const R = run(Object.assign({}, b, patch));
      const ok = !R.fail, high = R.dose > 600 && base.dose <= 600;
      rows.push({ name: name, ok: ok && !high, result: !ok ? 'Crew lost on day ' + R.fail.day + '. ' + R.fail.why : high ? 'Survived, but dose rises to ' + this.fmt(R.dose) + ' mSv.' : R.warn.length > base.warn.length ? 'Survived with a new warning: ' + R.warn[R.warn.length - 1] : 'Survived.' });
    };
    test(b.fission > 0, 'One fission unit fails', { fission: b.fission - 1 });
    test(b.masts > 0, 'One solar mast fails', { masts: b.masts - 1 });
    test(b.batt > 0, 'One battery unit fails', { batt: b.batt - 1 });
    test(b.rfc > 0, 'One fuel cell fails', { rfc: b.rfc - 1 });
    test(b.area >= 10, 'One radiator panel (10 m²) fails', { area: b.area - 10 });
    test(b.cooling !== 'passive' && b.area > 0, 'Coolant pumps fail: heat pipes only', { cooling: 'passive' });
    test(b.rec !== 'none', 'Water recycler fails for good', { rec: 'none' });
    test(b.air === 'regen', 'CO₂ reactor fails', { reduce: 'none' });
    test(b.air === 'regen', 'Air racks fail: stored reserve only', { air: 'stored' });
    test(b.crop !== 'none', 'All crops die', { crop: 'none' });
    test(b.shelter, 'Storm shelter water lost', { shelter: false });
    test(b.comms !== 'none', 'Link to Earth lost', { comms: 'none' });
    test(b.exit !== 'none' && this.layoutBase(N, b).ways < 2, 'The only way out jams', { exit: 'none' });
    test(b.fire !== 'none', 'Fire gear unusable', { fire: 'none' });
    test(b.med !== 'none', 'Medical equipment unusable', { med: 'none' });
    const e = this.egress(N, b);
    rows.push({ name: 'One module sealed after a fire', ok: e.ok, result: e.why });
    return { base: base, rows: rows, passed: rows.filter((r) => r.ok).length };
  },

  review(site, N, D, b, R) {
    const p = R.plan, m = this.modSpec(N, b), rec = D > 180 ? 50 : 29, lay = this.layoutScore(N, b), e = this.egress(N, b);
    const row = (ok, name, detail) => ({ ok: ok, name: name, detail: detail });
    return [
      row(!R.fail, 'Crew survives the mission', R.fail ? 'Lost on day ' + R.fail.day + ': ' + R.fail.why : 'All ' + N + ' home after ' + D + ' days'),
      row(R.dose <= 600, 'Radiation under the 600 mSv career limit', this.fmt(R.dose) + ' mSv on the surface'),
      row(b.shell !== 'none' && m.per >= rec - 0.5, 'Room per person (suggested ' + rec + ' m³)', m.per.toFixed(0) + ' m³'),
      row(b.shell !== 'none' && m.fits.length > 0, 'Each module fits a cargo lander', m.fits.length ? m.fits.join(', ') : (m.hull + m.chassis).toFixed(1) + ' t at ' + m.packD.toFixed(1) + ' m wide fits none'),
      row(e.ok, 'Two ways out', e.why),
      row(lay.score >= 70, 'Interior layout 70 or better', lay.score + ' of 100'),
      row(p.supply >= p.total - 0.001, 'Power for every load', p.supply.toFixed(0) + ' kW made, ' + p.total.toFixed(1) + ' kW needed'),
      row(p.Q <= p.cap + 0.001, 'Cooling for all heat', p.cap.toFixed(1) + ' kW shed, ' + p.Q.toFixed(1) + ' kW made'),
      row(b.fire !== 'none' && b.med !== 'none', 'Fire and medical cover', (b.fire === 'none' ? 'No fire gear. ' : '') + (b.med === 'none' ? 'No medical care.' : 'Fitted.'))
    ];
  },

  loopData(N, b, p) {
    const regen = b.air === 'regen', o2 = 0.84 * N, co2 = 1.01 * N, elec = regen ? 1.125 * o2 : 0, back = elec * (1 - this.airWater(b));
    const reduce = regen && b.capture !== 'amine' ? b.reduce || 'sabatier' : 'none';
    const use = 2.9 * N, got = use * p.rec, f = (v) => v.toFixed(v < 10 ? 2 : 1) + ' kg/day';
    const node = (x, y, title, val, color, off) => ({ x: x, y: y, tx: x + 75, t1: y + 22, t2: y + 40, title: title, val: val, color: off ? '#5A647C' : color, dash: off ? '5 4' : 'none', ink: off ? '#9AA3B8' : '#F6F6F6' });
    const arrow = (d, label, lx, ly, color, off) => ({ d: d, label: off ? '' : label, lx: lx, ly: ly, color: off ? '#3B4459' : color });
    const nodes = [
      node(285, 140, 'Crew of ' + N, 'breathe, drink', '#D0E3FF'),
      node(40, 30, b.air === 'stored' ? 'LiOH canisters' : b.capture === 'amine' ? 'Amine swing bed' : 'Molecular sieve', 'takes CO₂', '#7FC8C0', b.air === 'none'),
      node(40, 250, reduce === 'none' ? 'No CO₂ reactor' : reduce === 'bosch' ? 'Bosch reactor' : 'Sabatier reactor', reduce === 'none' ? '' : 'CO₂ + H₂', '#C9A57A', reduce === 'none'),
      node(285, 250, 'Water tank', (b.waterT || 0) + ' t stored', '#6FA0E0'),
      node(530, 250, 'Water recycler', p.rec ? Math.round(p.rec * 100) + '% back' : 'none', '#6FA0E0', !p.rec),
      node(530, 30, regen ? 'Electrolysis' : 'Oxygen tanks', regen ? 'water → O₂ + H₂' : (b.airDays || 0) + ' days', '#8FC1FF', b.air === 'none')
    ];
    const arrows = [
      arrow('M285 150 L190 80', 'CO₂ ' + f(co2), 215, 120, '#7FC8C0', b.air === 'none'),
      arrow('M530 70 L435 140', 'O₂ ' + f(o2), 505, 120, '#8FC1FF', b.air === 'none'),
      arrow('M115 90 L115 250', regen && reduce === 'none' ? '' : 'CO₂', 134, 175, '#7FC8C0', reduce === 'none'),
      arrow('M190 280 L285 280', 'water ' + f(back), 238, 270, '#6FA0E0', reduce === 'none'),
      arrow('M560 90 L560 130 L140 130 L140 250', 'H₂ ' + f(elec * 2 / 18), 350, 123, '#C3B5FF', reduce === 'none'),
      arrow('M330 250 L330 200', 'water ' + f(use), 290, 228, '#6FA0E0'),
      arrow('M435 190 L560 250', 'used water', 520, 208, '#C9A57A', !p.rec),
      arrow('M530 280 L435 280', f(got), 482, 270, '#6FA0E0', !p.rec),
      arrow('M410 250 L590 90', f(elec), 494, 172, '#6FA0E0', !regen)
    ];
    const out = [];
    if (regen && reduce === 'none') out.push(['CO₂ vented to space', f(co2)]);
    if (reduce === 'sabatier') { out.push(['Methane vented', f(0.21 * N)]); out.push(['CO₂ left over, vented', f(0.43 * N)]); }
    if (reduce === 'bosch') out.push(['Solid carbon to store', f(0.27 * N)]);
    if (b.air === 'stored') out.push(['Oxygen carried and used up', f(o2)]);
    const lost = use - got + (elec - back);
    out.push(['Water to make up from stores', f(p.ice ? 0 : lost)]);
    return { nodes: nodes, arrows: arrows, out: out.map((o) => ({ k: o[0], v: o[1] })) };
  },

  flightArt(days) {
    const cx = 160, cy = 120, pt = (r, deg) => [cx + r * Math.cos(deg * Math.PI / 180), cy - r * Math.sin(deg * Math.PI / 180)];
    const path = (fn) => 'M' + Array.from({ length: 49 }, (_, i) => { const t = i / 48, q = fn(t); return pt(q[0], q[1]).map((v) => v.toFixed(1)).join(' '); }).join('L');
    const ease = (t) => (1 - Math.cos(Math.PI * t)) / 2;
    let out, back;
    if (days === 30) { out = path((t) => [55 + 40 * ease(t), 200 * t]); back = path((t) => [95 - 40 * t - 22 * Math.sin(Math.PI * t), 215 + 285 * t]); }
    else if (days === 180) { out = path((t) => [55 + 40 * t, 420 * t]); back = path((t) => [95 - 40 * t, 500 + 420 * t]); }
    else { out = path((t) => [55 + 40 * ease(t), 180 * t]); back = path((t) => [95 - 40 * ease(t), 360 + 180 * t]); }
    const end = days === 30 ? 200 : days === 180 ? 420 : 180;
    const m = pt(95, end);
    return { out: out, back: back, mx: m[0].toFixed(1), my: m[1].toFixed(1) };
  },

  // ---------- PDF report ----------
  safeText(s) {
    return String(s).replace(/[₂]/g, '2').replace(/[→]/g, '->').replace(/[−–—]/g, '-').replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/≈/g, '~').replace(/✓/g, 'OK').replace(/✗/g, 'X').replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
  },

  makePdf(blocks, jpeg) {
    const pages = [], used = [], W = 595, H = 842, M = 48;
    let cur = '', y = H - M;
    const esc = (s) => this.safeText(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
    const page = () => { if (cur) pages.push(cur); cur = ''; y = H - M; };
    const text = (s, size, bold, indent, grey) => {
      const max = Math.floor((W - M * 2 - (indent || 0)) / (size * 0.51));
      const words = String(s).split(' ');
      let line = '';
      const flush = () => { if (!line) return; if (y - size < M) page(); y -= size * 1.35; cur += 'BT /F' + (bold ? 2 : 1) + ' ' + size + ' Tf ' + (grey ? '0.35' : '0') + ' g ' + (M + (indent || 0)) + ' ' + y.toFixed(1) + ' Td (' + esc(line) + ') Tj ET\n'; line = ''; };
      words.forEach((w) => { if ((line + ' ' + w).length > max) flush(); line = line ? line + ' ' + w : w; });
      flush();
    };
    blocks.forEach((k) => {
      if (k.t === 'title') text(k.s, 20, true);
      if (k.t === 'sub') text(k.s, 10, false, 0, true);
      if (k.t === 'head') { if (y < M + 90) page(); y -= 10; text(k.s, 13, true); y -= 2; }
      if (k.t === 'text') text(k.s, 10, false, k.i || 0);
      if (k.t === 'note') text(k.s, 8.5, false, 0, true);
      const im = k.t === 'image' ? k.img || jpeg : null;
      if (im) {
        let w = W - M * 2, h = w * im.h / im.w;
        if (h > H - M * 2 - 10) { h = H - M * 2 - 10; w = h * im.w / im.h; }
        if (y - h - 8 < M) page();
        y -= h + 8; used.push(im); cur += 'q ' + w.toFixed(1) + ' 0 0 ' + h.toFixed(1) + ' ' + M + ' ' + y.toFixed(1) + ' cm /Im' + used.length + ' Do Q\n';
      }
    });
    page();
    const objs = [];
    const add = (s) => { objs.push(s); return objs.length; };
    add(''); add('');
    add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const imgs = used.map((im) => add('<< /Type /XObject /Subtype /Image /Width ' + im.w + ' /Height ' + im.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + im.data.length + ' >>\nstream\n' + im.data + '\nendstream'));
    const xo = imgs.length ? ' /XObject << ' + imgs.map((n, i) => '/Im' + (i + 1) + ' ' + n + ' 0 R').join(' ') + ' >>' : '';
    const kids = pages.map((c) => {
      const stream = add('<< /Length ' + c.length + ' >>\nstream\n' + c + '\nendstream');
      return add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>' + xo + ' >> /Contents ' + stream + ' 0 R >>');
    });
    objs[0] = '<< /Type /Catalog /Pages 2 0 R >>';
    objs[1] = '<< /Type /Pages /Count ' + kids.length + ' /Kids [' + kids.map((k) => k + ' 0 R').join(' ') + '] >>';
    let out = '%PDF-1.4\n';
    const at = objs.map((o, i) => { const off = out.length; out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; return off; });
    const xref = out.length;
    out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + at.map((o) => ('000000000' + o).slice(-10) + ' 00000 n \n').join('');
    out += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF';
    return out;
  },

  // Hand a file to the viewer: the download service on a published page, a plain link anywhere else.




});

// ================= Component library (from version 1): data, drawings and sizing =================
const LIB = (() => {
const P = 'published', C = 'maker claim', R = 'reported', E = 'estimate', G = 'game value', K = 'calculated';
const W = 'https://en.wikipedia.org/wiki/';
const NT = 'https://ntrs.nasa.gov/api/citations/';
const TT = 'https://ttu-ir.tdl.org/';

const CATS = [
  ['core', 'Core', 'Core modules', 'M9 9H23a7 7 0 0 1 0 14H9a7 7 0 0 1 0-14ZM11 16h.1M21 16h.1'],
  ['inflatable', 'Inflatable', 'Inflatables', 'M3 16c0-7 6-10 13-10s13 3 13 10-6 10-13 10S3 23 3 16ZM11 7v18M21 7v18'],
  ['airlock', 'Airlock', 'Airlocks', 'M7 5h18v22H7ZM16 11a5 5 0 1 0 0 10a5 5 0 1 0 0-10'],
  ['air', 'Air', 'Air systems', 'M4 11h16a4 4 0 1 0-4-4M4 17h22a4 4 0 1 1-4 4M4 23h10'],
  ['water', 'Recycler', 'Water recyclers', 'M16 5c5 7 8 10 8 14a8 8 0 0 1-16 0c0-4 3-7 8-14Z'],
  ['o2', 'Oxygen', 'Oxygen tanks', 'M11 10a5 5 0 0 1 10 0v15a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3ZM14 4h4'],
  ['n2', 'Nitrogen', 'Nitrogen tanks', 'M16 6a10 10 0 1 0 0 20a10 10 0 1 0 0-20M12 20v-8l8 8v-8'],
  ['wtank', 'Water tank', 'Water tanks', 'M8 6h16v20H8ZM8 14c4-3 8 3 16 0'],
  ['food', 'Food', 'Food', 'M5 12h22v14H5ZM5 19h22M12 6h8v6'],
  ['solar', 'Solar', 'Solar arrays', 'M9 4h14v18H9ZM9 10h14M9 16h14M16 22v7M11 29h10'],
  ['battery', 'Battery', 'Batteries and fuel cells', 'M4 10h22v12H4ZM26 14h3v4h-3M8 14v4M13 14v4'],
  ['radiator', 'Radiator', 'Radiators', 'M5 5v22M11 5v22M17 5v22M23 5v22M5 16h22'],
  ['fission', 'Fission', 'Fission power', 'M16 13a3 3 0 1 0 0 6a3 3 0 1 0 0-6M16 4v5M16 23v5M5 10l4 3M23 19l4 3M5 22l4-3M23 13l4-3'],
  ['suit', 'Spacesuit', 'Spacesuits', 'M16 4a5 5 0 1 0 0 10a5 5 0 1 0 0-10M9 16h14v8H9ZM12 24v5M20 24v5'],
  ['rover', 'Rover', 'Rovers', 'M5 12h22v8H5ZM9 22a3 3 0 1 0 0 6a3 3 0 1 0 0-6M23 22a3 3 0 1 0 0 6a3 3 0 1 0 0-6'],
  ['lander', 'Lander', 'Landers', 'M11 6h10v15H11ZM11 17l-6 10M21 17l6 10M13 21l-1 4h8l-1-4'],
  ['isru', 'Regolith', 'Regolith and local resources', 'M3 26a13 13 0 0 1 26 0ZM8 26a8 8 0 0 1 16 0']
];

const tech = (id, cats, kind, shape, name, maker, status, key, b, facts, src, srcName) => ({ id, cats: cats.split(' '), kind, shape, name, maker, status, key, b, facts, src, srcName });

const TECH = [
  tech('destiny', 'core', 'module', 'cyl', 'Destiny lab', 'Boeing · NASA', 'Flown', '104.8 m³ · 14.5 t', { L: 8.5, D: 4.3, mass: 14.5, mt: P, vol: 104.8, vt: P, type: 'cyl' }, [['Launched', '2001', P], ['Size', '8.5 × 4.3 m', P]], W + 'Destiny_(ISS_module)', 'Wikipedia'),
  tech('zarya', 'core', 'module', 'cyl', 'Zarya (FGB)', 'Khrunichev · Russia', 'Flown', '71.5 m³ · 25 t', { L: 13, D: 4.1, mass: 25, mt: P, vol: 71.5, vt: P, type: 'cyl' }, [['Launched', '1998 on Proton', P], ['Size', '13.0 × 4.1 m', P]], 'https://nss.org/wp-content/uploads/2017/07/ISS-International-Space-Station-03-Elements.pdf', 'NSS ISS elements'),
  tech('haven1', 'core', 'module', 'cyl', 'Haven-1', 'Vast · USA', 'In development', '80 m³ · 14 t', { L: 10.1, D: 4.4, mass: 14, mt: R, vol: 80, vt: C, type: 'cyl' }, [['Launch', '2027 target', C], ['Habitable', '45 m³', C], ['Size', '10.1 × 4.4 m', R]], 'https://vastspace.com/roadmap', 'Vast roadmap'),
  tech('mph', 'core', 'module', 'cyl', 'Surface habitat (MPH)', 'Thales Alenia Space · Italy', 'In development', '6 × 3 m · 15 t', { L: 6, D: 3, mass: 15, mt: R, vol: 42, vt: E, type: 'cyl' }, [['Built for', 'Italian Space Agency', R], ['Where', 'Lunar surface', R], ['Volume', 'from outer size', E]], 'https://europeanspaceflight.com/thales-program-manager-shares-italian-lunar-habitat-details/', 'European Spaceflight'),
  tech('ihab', 'core', 'module', 'cyl', 'Lunar I-Hab', 'Thales Alenia · ESA + JAXA', 'Paused', '36 m³ · ≤10 t', { L: 6, D: 3.2, mass: 10, mt: P, vol: 36, vt: P, type: 'cyl' }, [['Habitable', '10 m³', P], ['Plan', 'Gateway paused 2026', P], ['Size', 'assumed for drawing', E]], W + 'Lunar_I-Hab', 'Wikipedia'),
  tech('halo', 'core', 'module', 'cyl', 'HALO', 'Northrop Grumman', 'Paused', '41.1 m³ · 8–9 t', { L: 6.1, D: 3, mass: 8.5, mt: R, vol: 41.1, vt: P, type: 'cyl' }, [['Size', '6.1 × 3.0 m', P], ['Mass', '8 to 9 t', R], ['Plan', 'Gateway paused 2026', P]], W + 'Habitation_and_Logistics_Outpost', 'Wikipedia'),
  tech('tiangong', 'core', 'module', 'cyl', 'Tiangong module', 'CAST · China', 'Flown', '≈113 m³ each', { L: 15, D: 4.2, mass: 33, mt: E, vol: 113, vt: E, type: 'cyl' }, [['Station', '3 modules, about 100 t', P], ['Station volume', '340 m³ (122 habitable)', P], ['Per module', 'station ÷ 3', E]], 'https://www.wikipedia.org/wiki/China_Space_Station', 'Wikipedia'),
  tech('starlab', 'core', 'module', 'cyl', 'Starlab', 'Voyager + Airbus', 'In development', '≈400 m³ · 8 m wide', { L: 8, D: 8, mass: null, mt: E, vol: 400, vt: C, type: 'cyl' }, [['Launch', '2029 on Starship', C], ['Diameter', '8 m', C], ['Mass', 'not published', '']], 'https://www.aol.com/articles/private-space-station-companies-offer-102600732.html', 'AOL'),
  tech('lunark', 'core', 'origami', 'origami', 'LUNARK origami', 'SAGA Space Architects', 'Concept', '2.8 → 17 m³ · 1.7 t', { type: 'origami' }, [['Prototype', 'Tested in Greenland 2020', R], ['Unfolds', '2.8 to 17 m³', R], ['Mass', '1.7 t', R]], 'https://www.sciencetimes.com', 'sciencetimes.com (site)'),

  tech('beam', 'inflatable core', 'inflatable', 'inflat', 'BEAM', 'Bigelow Aerospace', 'Flown', '16 m³ · 1.4 t', { L: 4.01, D: 3.23, mass: 1.413, mt: P, vol: 16, vt: P, type: 'inflatable' }, [['On ISS since', '2016', P], ['Size', '4.0 × 3.2 m', P]], W + 'Bigelow_Expandable_Activity_Module', 'Wikipedia'),
  tech('life285', 'inflatable core', 'inflatable', 'inflat', 'LIFE 285', 'Sierra Space', 'In development', '285 m³', { L: 6, D: 9, mass: null, vol: 285, vt: C, type: 'inflatable' }, [['Size', '6 × 9 m', C], ['Rocket fairing', '5 m', C], ['Mass', 'not published', '']], 'https://www.sierraspace.com/commercial-space-stations/life-space-habitat/', 'Sierra Space'),
  tech('life1400', 'inflatable', 'inflatable', 'inflat', 'LIFE 1400', 'Sierra Space', 'Concept', '1,400 m³', { L: 16.2, D: 11, mass: null, vol: 1400, vt: C, type: 'inflatable' }, [['Size', '16.2 × 11 m', C], ['Rocket fairing', '7 m', C], ['Mass', 'not published', '']], 'https://www.sierraspace.com/commercial-space-stations/life-space-habitat/', 'Sierra Space'),
  tech('b330', 'inflatable', 'inflatable', 'inflat', 'B330', 'Bigelow Aerospace', 'Cancelled', '330 m³ · 23 t', { L: 13.7, D: 6.7, mass: 23, mt: C, vol: 330, vt: C, type: 'inflatable' }, [['Status', 'Never flown', P], ['Size', 'assumed for drawing', E]], W + 'B330', 'Wikipedia'),
  tech('transhab', 'inflatable', 'inflatable', 'inflat', 'TransHab', 'NASA', 'Cancelled', '340 m³ · 13.2 t', { L: 11, D: 8, mass: 13.2, mt: P, vol: 340, vt: P, type: 'inflatable' }, [['Ended', '2000', P], ['Length', '11 m', P], ['Width', 'assumed for drawing', E]], 'https://www.eoportal.org', 'eoportal.org (site)'),
  tech('maxspace', 'inflatable', 'inflatable', 'inflat', 'Max Space family', 'Max Space · USA', 'In development', '20 to 1,000 m³', { L: 5, D: 4, mass: null, vol: 50, vt: E, type: 'inflatable' }, [['Range planned', '20 to 1,000 m³', C], ['Shown here', 'a 50 m³ size', E]], 'https://www.space.com/max-space-expandable-habitats-moon-mars', 'Space.com'),

  tech('quest', 'airlock', 'airlock', 'lock', 'Quest airlock', 'Boeing · NASA', 'Flown', '34 m³ · 6.1 t', { L: 5.5, D: 4, mass: 6.064, mt: P, vol: 34, vt: P }, [['Launched', '2001', P], ['Size', '5.5 × 4.0 m', P], ['Mass conflict', 'NASA page says 9.9 t', P], ['Suits', 'US and Russian Orlan', P]], W + 'Quest_Joint_Airlock', 'Wikipedia'),
  tech('bishop', 'airlock', 'airlock', 'lock', 'Bishop airlock', 'Voyager · Thales · Boeing', 'Flown', '≈4 m³ · 1.06 t', { L: 1.8, D: 2, mass: 1.059, mt: P, vol: 4, vt: P }, [['Use', 'Equipment only, no crew', P], ['Max payload', '322 kg', C], ['Envelope', '112 × 112 × 127 cm', C]], 'https://voyagertechnologies.com/space-solutions/bishop-airlock/', 'Voyager'),
  tech('hlslock', 'airlock', 'airlock', 'lock', 'Starship airlocks', 'SpaceX', 'In development', '2 airlocks', { L: 3, D: 3, mass: null, vol: 0, pair: true }, [['Where', 'Built into the lander', P], ['Cabin', 'over 600 m³', P], ['Size', 'assumed for drawing', E]], NT + '20260008717/downloads/HLS%20IAC%202026%20FINAL.pdf', 'NASA paper, IAC 2026'),

  tech('acls', 'air', 'airsys', 'rack', 'ACLS', 'Airbus · ESA', 'Flown', '2.5 kg O₂/day', { o2: 2.5, kw: 2.1, water: 3, mass: null }, [['CO₂ removed', '3 kg a day', P], ['Water made', '1.2 kg a day', P], ['Peak power', 'under 4.5 kW', P]], 'https://www.dglr.de/publikationen/2018/480090.pdf', 'DGLR paper'),
  tech('oga', 'air', 'airsys', 'rack', 'Oxygen generator (OGA)', 'Collins · NASA', 'Flown', '5.4 kg O₂/day', { o2: 5.4, kw: null, water: null, mass: 0.5, mt: E }, [['Method', 'Splits water', P], ['Range', '2.3 to 9.2 kg a day', R], ['Mass', '360 to 676 kg', R], ['Made 2007–2023', '11,903 kg of O₂', P]], 'https://ntrs.nasa.gov/citations/20230008013', 'NASA NTRS'),

  tech('wpa', 'water', 'water', 'rack', 'Urine + water processors', 'NASA · Collins', 'Flown', '75–90% from urine', { rec: 90, mass: null }, [['Method', 'Vapour distillation', P], ['Urine recovery', '75 to 90%', P]], 'https://ttu-ir.tdl.org', 'ICES-2017-225 (library site)'),
  tech('bpa', 'water', 'water', 'rack', 'Brine processor', 'Paragon SDC', 'Flown', 'Loop up to 98%', { rec: 98, mass: 0.12, mt: E }, [['Batch', '22.5 L brine in 26 days', P], ['Recovered', '741 kg of water', P], ['Mass', 'from “6× own mass”', E]], TT + 'items/49679f60-2ebc-48d7-913e-4e828d0defe6', 'ICES paper'),

  tech('hpgt', 'o2', 'tank', 'tank', 'ISS gas tank (HPGT)', 'NASA', 'Flown', '94 kg O₂', { gas: 94.3, empty: null, v: 0.43, o2: true, n: 3 }, [['Volume', '0.43 m³', P], ['On ISS', '3 oxygen tanks', P], ['Empty mass', 'not checked', '']], NT + '20200001084/downloads/20200001084.pdf', 'NASA NTRS'),
  tech('nors', 'o2', 'tank', 'tank', 'NORS recharge tank', 'NASA · Orbital ATK', 'Flown', '38 kg O₂', { gas: 38.1, empty: 55.5, v: 0.076, o2: true, n: 4 }, [['Empty mass', '55.5 kg', P], ['Volume', '0.076 m³', P], ['Max pressure', '7,000 psi', P]], NT + '20200001084/downloads/20200001084.pdf', 'NASA NTRS'),
  tech('gametank', 'o2', 'tank', 'tank', 'Training gas tank', 'Game part', 'Game', '100 kg O₂ · $1M', { gas: 100, empty: 40, v: 0.45, o2: true, n: 2, game: true }, [['Filled mass', '0.14 t', G], ['Cost', '$1M each', G]], '', ''),
  tech('hpgtn', 'n2', 'tank', 'tank', 'ISS gas tank (HPGT)', 'NASA', 'Flown', '84 kg N₂', { gas: 84.4, empty: null, v: 0.43, o2: false, n: 2 }, [['Volume', '0.43 m³', P], ['On ISS', '2 nitrogen tanks', P], ['Empty mass', 'not checked', '']], NT + '20200001084/downloads/20200001084.pdf', 'NASA NTRS'),
  tech('norsn', 'n2', 'tank', 'tank', 'NORS recharge tank', 'NASA · Orbital ATK', 'Flown', '28.6 kg N₂', { gas: 28.6, empty: 55.5, v: 0.076, o2: false, n: 4 }, [['Empty mass', '55.5 kg', P], ['Volume', '0.076 m³', P], ['Max pressure', '7,000 psi', P]], NT + '20200001084/downloads/20200001084.pdf', 'NASA NTRS'),

  tech('isswater', 'wtank', 'wtank', 'wtank', 'ISS water reserve', 'NASA', 'Flown', '818 L kept spare', { litres: 818 }, [['Stored in', 'Bags and resupply tanks', P], ['Minimum held', '818 L', P]], TT + 'bitstream/handle/2346/84720/ICES-2019-36.pdf', 'ICES 2019'),
  tech('rodnik', 'wtank', 'unit', 'wtank', 'Rodnik tank', 'Russia · ISS', 'Flown', '35 kg tank', { mass: 0.035, mt: P, litres: 200, n: 4 }, [['Tank mass', '35 kg', P], ['Capacity', 'not checked', ''], ['Drawn as', '200 L', E]], NT + '20150003005/downloads/20150003005.pdf', 'NASA NTRS'),
  tech('wall', 'wtank', 'wtank', 'wtank', 'Water wall', 'Game part', 'Game', 'Water as shielding', { litres: 2000 }, [['Idea', 'Tanks around the bunks', G], ['Tank shell', '+10% mass', E]], '', ''),

  tech('food', 'food', 'food', 'crates', 'Packaged crew food', 'NASA', 'Flown', '1.83 kg a day', {}, [['Planning value', '1.83 kg, with packaging', P]], NT + '20150003005/downloads/20150003005.pdf', 'NASA NTRS'),
  tech('plants', 'food', 'plants', 'plants', 'Plant growth racks', 'NASA · CNSA', 'In development', 'Fresh crops', {}, [['Flown', 'Veggie and APH on ISS', P], ['Planned', 'Chang’e 8 mini ecosystem', P], ['Full diet', 'about 45 m² a person', E]], W + 'Chang%27e_8', 'Wikipedia'),

  tech('irosa', 'solar', 'solar', 'rosa', 'iROSA roll-out wing', 'Redwire', 'Flown', '20 kW · 340 kg', { kw: 20, kt: R, mass: 0.34, mt: R }, [['On ISS since', '2021', R], ['Wing size', 'assumed for drawing', E]], 'https://alistairschofield.substack.com', 'alistairschofield.substack.com (site)'),
  tech('vsat', 'solar', 'solar', 'mast', 'Upright solar mast (VSAT)', 'Astrobotic', 'In development', '10 kW', { kw: 10, kt: C, mass: 0.4, mt: R }, [['Type', 'Upright, sun-tracking', C], ['Mass', '120 to 400 kg', R]], 'https://www.astrobotic.com/astrobotic-awarded-lunar-power-study-with-vsat-xl/', 'Astrobotic'),
  tech('vsat2', 'solar', 'solar', 'mast', 'Lunar mast prototypes', 'Lockheed Martin · Honeybee (Blue Origin)', 'In development', '10 kW', { kw: 10, kt: P, mass: null }, [['Tested', 'Vacuum chamber, 2024', P], ['Mass', 'not published', '']], 'https://ntrs.nasa.gov/citations/20230012849', 'NASA VSAT review'),
  tech('vsatxl', 'solar', 'solar', 'mast', 'VSAT-XL', 'Astrobotic', 'Concept', '50 kW · 34 m tall', { kw: 50, kt: C, mass: null, tall: 34, wide: 12.5 }, [['Size', '34 × 12.5 m', C], ['Mass', 'not published', '']], 'https://www.astrobotic.com/astrobotic-awarded-lunar-power-study-with-vsat-xl/', 'Astrobotic'),

  tech('lion', 'battery', 'battery', 'batt', 'ISS lithium-ion battery', 'NASA · Boeing', 'Flown', '≈15 kWh each', { kwh: 15, kg: 200 }, [['Energy', 'about 15 kWh', P], ['Mass', 'about 200 kg', E]], NT + '20170004112/downloads/20170004112.pdf', 'NASA NTRS'),
  tech('rfc', 'battery', 'rfc', 'rack', 'Regenerative fuel cell', 'NASA', 'In development', 'H₂ + O₂ storage', {}, [['How', 'Recharged by solar', P], ['With VSAT', '10 kW into shadow', P], ['Mass', 'not published', '']], 'https://www.nasa.gov/lunar-surface-technology/', 'NASA'),

  tech('hrs', 'radiator', 'radiator', 'radiator', 'ISS radiator wing', 'NASA', 'Flown', '≈11.7 kW each', { kw: 11.7, area: 79, kg: 10 }, [['Size', '23.3 × 3.4 m', R], ['Six wings', '70 kW in total', R], ['Mass per m²', '10 kg (you can edit)', E]], 'https://www.vlsi.kr/en/odc-03-vacuum-thermal-radiators-en/', 'vlsi.kr'),
  tech('fsprad', 'radiator', 'reactorRad', 'radiator', 'Reactor radiator', 'NASA design study', 'Concept', '140–180 m²', { area: 160, kg: 10 }, [['For', 'A surface reactor', P], ['Area', '140 to 180 m²', P], ['Mass per m²', '10 kg (you can edit)', E]], 'https://ntrs.nasa.gov/citations/20250000841', 'NASA NETS 2025'),

  tech('fsp40', 'fission', 'reactor', 'reactor', 'Fission unit, 40 kW', 'Lockheed · Westinghouse · IX', 'Concept', '40 kW · under 6 t', { kw: 40, kt: P, mass: 6, mt: P }, [['IX is', 'Intuitive Machines + X-energy', P], ['Design life', '10 years', P]], 'https://arxiv.org/pdf/2408.05823', 'arXiv review'),
  tech('fsp100', 'fission', 'reactor', 'reactor', 'Moon reactor, 100 kW', 'NASA + US Energy Dept', 'In development', '100 kW by 2030', { kw: 100, kt: P, mass: 15, mt: E }, [['Target', 'Ready to launch by 2030', P], ['Fits', 'a 15 t class lander', R], ['Mass', '15 t upper bound', E]], 'https://www.neimagazine.com/news/nasa-act-mandates-moon-reactor/', 'NEI Magazine'),
  tech('lmfsp', 'fission', 'reactor', 'reactor', 'Small reactor', 'Lockheed Martin', 'Concept', '5–10 kW', { kw: 10, kt: C, mass: null }, [['Start', '5 to 10 kW', C], ['Mass', 'not published', '']], 'https://newspaceeconomy.ca/2026/04/07/nasas-fission-surface-power-project/', 'New Space Economy'),
  tech('sr1', 'fission', 'reactor', 'reactor', 'SR-1 Freedom', 'NASA · reuses Gateway power module', 'In development', 'over 20 kW, in space', { kw: 20, kt: P, mass: null }, [['Use', 'Deep space, not surface', P], ['Announced', 'March 2026', P]], W + 'Space_Reactor%E2%80%911_Freedom', 'Wikipedia'),

  tech('axemu', 'suit', 'suit', 'suit', 'AxEMU', 'Axiom Space', 'In development', 'Up to 8 h outside', { hrs: 8 }, [['First Moon use', 'about 2028', R], ['Weight', '9 kg lighter than Apollo', C], ['Walk length', 'up to 8 h', C]], 'https://www.digitaltrends.com/space/next-gen-lunar-spacesuit-redefines-mobility/', 'Digital Trends'),
  tech('wangyu', 'suit', 'suit', 'suit', 'Wangyu', 'CMSA · China', 'In development', 'China’s Moon suit', { hrs: 8 }, [['Named', 'February 2025', R], ['Specs', 'not published', '']], 'https://www.space.com/china-names-spacesuit-moon-rover-wangyu-tansuo', 'Space.com'),
  tech('orlan', 'suit', 'suit', 'suit', 'Orlan', 'Zvezda · Russia', 'Flown', 'Orbit only', { hrs: 6 }, [['Used with', 'Quest and Russian airlocks', P], ['Specs', 'not checked', '']], 'https://www.nasa.gov/international-space-station/quest-airlock/', 'NASA'),

  tech('cruiser', 'rover', 'rover', 'rover', 'Lunar Cruiser', 'Toyota · JAXA', 'In development', 'Pressurised · 2 crew', { mass: 15, mt: P, speed: 15, seats: 2, L: 6, H: 3.8 }, [['Size', '6 m long, 5 m wide', P], ['Height', '3.8 to 5 m, sources differ', R], ['Mass', '15 t or more', P], ['Top speed', '15 km/h', P]], 'https://toyotatimes.jp/en/toyota_news/1039.html', 'Toyota Times'),
  tech('clv1', 'rover', 'rover', 'ltv', 'CLV-1 (FLEX)', 'Astrolab · Axiom', 'In development', 'Open · ≈0.9 t', { mass: 0.9, mt: R, speed: 10, seats: 2, L: 3.5, H: 2 }, [['NASA award', '$219M', R], ['Speed', 'over 6 mph', R], ['Size', 'assumed for drawing', E]], 'https://shuttertothestars.com', 'shuttertothestars.com (site)'),
  tech('outpost', 'rover', 'rover', 'ltv', 'Lunar Outpost rover', 'Lunar Outpost · USA', 'In development', 'Open terrain vehicle', { mass: null, speed: null, seats: 2, L: 3.5, H: 2 }, [['NASA award', '$220M', R], ['Specs', 'not published', '']], 'https://shuttertothestars.com', 'shuttertothestars.com (site)'),
  tech('tansuo', 'rover', 'rover', 'ltv', 'Tansuo', 'CMSA · China', 'In development', 'Open · 200 kg', { mass: 0.2, mt: R, speed: null, seats: 2, L: 3, H: 1.7 }, [['Range', '10 km', R], ['Mass', '200 kg', R]], 'https://space.com/china-moon-lander-rover-spacesuit-astronauts', 'Space.com'),

  tech('mk1', 'lander', 'lander', 'lander', 'Blue Moon Mk1', 'Blue Origin', 'In development', '3 t to the Moon', { cap: 3, ct: C, H: 8 }, [['Rocket', 'New Glenn', C], ['Height', 'assumed for drawing', E]], 'https://www.blueorigin.com/blue-moon', 'Blue Origin'),
  tech('mk2', 'lander', 'lander', 'lander', 'Blue Moon Mk2 cargo', 'Blue Origin', 'In development', '30 t one way', { cap: 30, ct: C, H: 16 }, [['Reusable', '20 t', C], ['One way', '30 t', C], ['Height', 'assumed for drawing', E]], 'https://www.blueorigin.com/blue-moon', 'Blue Origin'),
  tech('hls', 'lander', 'lander', 'lander', 'Starship HLS cargo', 'SpaceX', 'In development', '15 t contract', { cap: 15, ct: P, H: 50, alt: 100, altTag: C }, [['NASA cargo need', '15 t', P], ['SpaceX figure', 'up to 100 t', C], ['Height', 'assumed for drawing', E]], NT + '20260008717/downloads/HLS%20IAC%202026%20FINAL.pdf', 'NASA paper, IAC 2026'),
  tech('argonaut', 'lander', 'lander', 'lander', 'Argonaut', 'Thales Alenia · ESA', 'In development', '1.5 t to the Moon', { cap: 1.5, ct: P, H: 6 }, [['Launch mass', '9.9 t', P], ['Height', 'assumed for drawing', E]], W + 'Argonaut_(lunar_lander)', 'Wikipedia'),
  tech('ghost', 'lander', 'lander', 'lander', 'Blue Ghost', 'Firefly Aerospace', 'Flown', '150 kg', { cap: 0.15, ct: P, H: 2 }, [['Payload', '150 kg', P], ['Height', 'assumed for drawing', E]], W + 'Firefly_Aerospace_Blue_Ghost', 'Wikipedia'),
  tech('lanyue', 'lander', 'crewlander', 'lander', 'Lanyue', 'CAST · China', 'In development', '2 crew · 26 t', { mass: 26, H: 7 }, [['Crew', '2', R], ['Launch mass', '26 t', R], ['Height', 'assumed for drawing', E]], W + 'Lanyue', 'Wikipedia'),

  tech('olympus', 'isru core', 'shield', 'dome', 'Olympus printed shell', 'ICON', 'In development', 'Laser-melted regolith', { type: 'regolith' }, [['How', 'Lasers melt the soil', R], ['NASA contract', '$57.2M', R]], 'https://www.spaceinvestments.io', 'spaceinvestments.io (site)'),
  tech('dshape', 'isru core', 'shield', 'dome', 'Printed dome', 'ESA · Foster + Partners', 'Concept', '1.5 t test block', { type: 'regolith' }, [['Study', '2013', P], ['Built', '1.5 t demo block', P]], 'https://orbitcodex.com', 'orbitcodex.com (site)'),
  tech('carbo', 'isru', 'isru', 'isru', 'Carbothermal reactor', 'Sierra Space · NASA', 'In development', 'O₂ from soil', { y: 20, yt: R }, [['Heat', 'Concentrated sunlight', P], ['Yield', 'over 20% of soil mass', R], ['Readiness', 'TRL 6', R]], 'https://www.lyon-industries.no', 'lyon-industries.no (site)'),
  tech('alchemist', 'isru', 'isru', 'isru', 'Blue Alchemist', 'Blue Origin', 'In development', 'O₂, metal, solar cells', { y: 20, yt: E }, [['How', 'Molten regolith electrolysis', P], ['Makes', 'Oxygen, metals, solar cells', C], ['Design review', 'passed 2025', C]], 'https://phys.org/news/2025-09-blue-alchemist-closer-sustainable-infrastructure.html', 'Phys.org'),
  tech('moxie', 'isru air', 'unit', 'rack', 'MOXIE (Mars)', 'MIT · NASA', 'Flown', '122 g of O₂', { mass: null, n: 1 }, [['Where', 'On Mars, on a rover', P], ['Made in total', '122 g of oxygen', R]], 'https://stateofthefuture.io', 'stateofthefuture.io (site)')
];

/* Rough estimates for figures nobody has published, so every part can be totalled. Masses in tonnes. */
const FILL = {
  starlab: { mass: 70, mt: E },
  hlslock: { mass: 5, mt: E, vol: 24, vt: E },
  acls: { mass: 0.75, mt: E },
  oga: { kw: 1.5, water: 6.1, kwEst: true, waterEst: true },
  wpa: { mass: 1.4, mt: E },
  hpgt: { empty: 240, emptyEst: true },
  hpgtn: { empty: 240, emptyEst: true },
  vsat2: { mass: 0.4, mt: E },
  vsatxl: { mass: 2, mt: E },
  lmfsp: { mass: 3, mt: E },
  sr1: { mass: 8, mt: E },
  axemu: { kg: 150 }, wangyu: { kg: 130 }, orlan: { kg: 120 },
  outpost: { mass: 1, mt: E, speed: 12, speedEst: true },
  tansuo: { speed: 10, speedEst: true },
  moxie: { mass: 0.017, mt: E }
};
const GUESS = {
  starlab: '≈70 t', life285: '≈17 t', life1400: '≈84 t', hpgt: '≈240 kg', hpgtn: '≈240 kg', rodnik: '≈200 L',
  vsat2: '≈400 kg', vsatxl: '≈2 t', rfc: '≈2.5 kg per kWh', lmfsp: '≈3 t', wangyu: '≈130 kg, 8 h walks',
  orlan: '≈120 kg, 6 h walks', outpost: '≈1 t, 12 km/h'
};
TECH.forEach((t) => {
  Object.assign(t.b, FILL[t.id] || {});
  t.facts = t.facts.map((f) => /^not (published|checked)$/.test(f[1]) && GUESS[t.id] ? [f[0], GUESS[t.id], E] : f);
});

const TONE = { 'Flown': '#A9D18E', 'In development': '#D0E3FF', 'Concept': '#8E99AE', 'Paused': '#FFB86B', 'Cancelled': '#FFB86B', 'Game': '#F6F6F6' };
const TAGTONE = { 'published': '#A9D18E', 'maker claim': '#D0E3FF', 'reported': '#D0E3FF', 'estimate': '#FFB86B', 'game value': '#C9D3D6', 'calculated': '#C9D3D6' };

const num = (n, d) => Number(n.toFixed(d === undefined ? 1 : d)).toLocaleString('en-US');
const tn = (t) => t >= 1 ? num(t, 1) + ' t' : num(t * 1000, 0) + ' kg';
const r2 = (n) => Math.round(n * 100) / 100;

/* ---------- drawings: units are metres, ground at y = 0 ---------- */
const box = (x, y, w, h) => 'M' + r2(x) + ' ' + r2(y) + 'h' + r2(w) + 'v' + r2(h) + 'h' + r2(-w) + 'Z';
const circ = (x, y, r) => 'M' + r2(x - r) + ' ' + r2(y) + 'a' + r2(r) + ' ' + r2(r) + ' 0 1 0 ' + r2(2 * r) + ' 0a' + r2(r) + ' ' + r2(r) + ' 0 1 0 ' + r2(-2 * r) + ' 0Z';
const seg = (x1, y1, x2, y2) => 'M' + r2(x1) + ' ' + r2(y1) + 'L' + r2(x2) + ' ' + r2(y2);
const rbox = (x, y, w, h, r) => 'M' + r2(x + r) + ' ' + r2(y) + 'h' + r2(w - 2 * r) + 'a' + r2(r) + ' ' + r2(r) + ' 0 0 1 ' + r2(r) + ' ' + r2(r) + 'v' + r2(h - 2 * r) + 'a' + r2(r) + ' ' + r2(r) + ' 0 0 1 ' + r2(-r) + ' ' + r2(r) + 'h' + r2(2 * r - w) + 'a' + r2(r) + ' ' + r2(r) + ' 0 0 1 ' + r2(-r) + ' ' + r2(-r) + 'v' + r2(2 * r - h) + 'a' + r2(r) + ' ' + r2(r) + ' 0 0 1 ' + r2(r) + ' ' + r2(-r) + 'Z';
const many = (n, max) => Math.max(1, Math.min(n, max));

function draw(t, v) {
  const b = t.b;
  let body = '', lines = '', acc = '', w = 1, h = 1;
  const s = t.shape;
  if (s === 'cyl') {
    const L = v.len || b.L, D = v.dia || b.D, q = many(v.qty || 1, 6), g = 0.5, r = Math.min(D * 0.28, L * 0.2);
    for (let i = 0; i < q; i++) {
      const x = i * (L + g), y = -D - 0.35;
      body += rbox(x, y, L, D, r);
      for (let k = 1; k < 4; k++) lines += seg(x + L * k / 4, y, x + L * k / 4, y + D);
      lines += seg(x + L * 0.2, -0.35, x + L * 0.16, 0) + seg(x + L * 0.8, -0.35, x + L * 0.84, 0) + circ(x + L * 0.12, y + D / 2, Math.min(0.65, D * 0.18));
      acc += circ(x + L * 0.62, y + D * 0.4, Math.min(0.3, D * 0.08));
    }
    w = q * (L + g) - g; h = D + 0.35;
  } else if (s === 'inflat') {
    const L = b.L, D = b.D, q = many(v.qty || 1, 6), g = 0.6;
    for (let i = 0; i < q; i++) {
      const x = i * (L + g);
      body += 'M' + r2(x) + ' ' + r2(-D / 2) + 'C' + r2(x) + ' ' + r2(-D * 0.92) + ' ' + r2(x + L * 0.18) + ' ' + r2(-D) + ' ' + r2(x + L / 2) + ' ' + r2(-D) + 'S' + r2(x + L) + ' ' + r2(-D * 0.92) + ' ' + r2(x + L) + ' ' + r2(-D / 2) + 'S' + r2(x + L * 0.82) + ' 0 ' + r2(x + L / 2) + ' 0S' + r2(x) + ' ' + r2(-D * 0.08) + ' ' + r2(x) + ' ' + r2(-D / 2) + 'Z';
      [0.22, 0.4, 0.6, 0.78].forEach((f) => { lines += 'M' + r2(x + L * f) + ' ' + r2(-D * 0.97) + 'Q' + r2(x + L * (f + (f - 0.5) * 0.25)) + ' ' + r2(-D / 2) + ' ' + r2(x + L * f) + ' ' + r2(-D * 0.03); });
      lines += seg(x, -D / 2, x + L, -D / 2);
      acc += circ(x + L / 2, -D * 0.68, Math.min(0.4, D * 0.07));
    }
    w = q * (L + g) - g; h = D;
  } else if (s === 'origami') {
    const o = (v.open === undefined ? 100 : v.open) / 100, q = many(v.qty || 1, 6), wd = 1.2 + 2 * o, ht = 3.3;
    for (let i = 0; i < q; i++) {
      const x = i * (3.8), c = x + 1.6;
      const pts = [[c - wd * 0.28, -0.4], [c - wd / 2, -1.4], [c - wd * 0.4, -2.6], [c, -ht - 0.4], [c + wd * 0.4, -2.6], [c + wd / 2, -1.4], [c + wd * 0.28, -0.4]];
      body += 'M' + pts.map((p) => r2(p[0]) + ' ' + r2(p[1])).join('L') + 'Z';
      lines += seg(pts[1][0], pts[1][1], pts[5][0], pts[5][1]) + seg(pts[2][0], pts[2][1], pts[4][0], pts[4][1]) + seg(pts[0][0], -0.4, c, -1.4) + seg(c, -1.4, pts[6][0], -0.4) + seg(pts[1][0], -1.4, c, -2.6) + seg(c, -2.6, pts[5][0], -1.4) + seg(pts[2][0], -2.6, c, -ht - 0.4) + seg(c, -ht - 0.4, pts[4][0], -2.6) + seg(c, -0.4, c, -ht - 0.4) + seg(pts[0][0], -0.4, pts[0][0] - 0.2, 0) + seg(pts[6][0], -0.4, pts[6][0] + 0.2, 0);
      acc += box(c - 0.25, -2.2, 0.5, 0.35);
    }
    w = q * 3.8 - 0.6; h = 3.7;
  } else if (s === 'lock') {
    const L = b.L, D = b.D, q = many(b.pair ? 2 * (v.qty || 1) : (v.qty || 1), 8), g = 0.6;
    for (let i = 0; i < q; i++) {
      const x = i * (L + g);
      body += rbox(x, -D - 0.2, L, D, D * 0.18);
      lines += seg(x + L * 0.62, -D - 0.2, x + L * 0.62, -0.2) + circ(x + L * 0.3, -D / 2 - 0.2, Math.min(D * 0.3, L * 0.22));
      acc += circ(x + L * 0.3, -D / 2 - 0.2, Math.min(0.14, D * 0.08));
    }
    w = q * (L + g) - g; h = D + 0.2;
  } else if (s === 'tank') {
    const n = many(v.count || b.n, 20), r = Math.cbrt(3 * b.v / (4 * Math.PI)), per = 7, f = Math.sqrt((v.fill || 100) / 100);
    for (let i = 0; i < n; i++) {
      const x = (i % per) * r * 2.4, row = Math.floor(i / per), y = -row * r * 3.2;
      body += rbox(x, y - r * 2.8, r * 2, r * 2.8, r * 0.95);
      acc += circ(x + r, y - r * 1.4, r * 0.55 * f);
      lines += seg(x + r, y - r * 2.8, x + r, y - r * 3.05);
    }
    w = Math.min(n, per) * r * 2.4; h = Math.ceil(n / per) * r * 3.2;
  } else if (s === 'wtank') {
    if (t.kind === 'unit') {
      const n = many(v.qty || b.n, 12);
      for (let i = 0; i < n; i++) { const x = (i % 6) * 0.7, y = -Math.floor(i / 6) * 0.75; body += rbox(x, y - 0.65, 0.6, 0.65, 0.2); acc += box(x + 0.08, y - 0.3, 0.44, 0.22); }
      w = Math.min(n, 6) * 0.7; h = Math.ceil(n / 6) * 0.75;
    } else {
      const lit = v.litres || b.litres, d = Math.cbrt(4 * (lit / 1000) / Math.PI);
      body = rbox(0, -d * 1.08, d, d * 1.08, d * 0.15);
      acc = box(d * 0.08, -d * 0.82, d * 0.84, d * 0.74);
      lines = 'M' + r2(d * 0.08) + ' ' + r2(-d * 0.82) + 'q' + r2(d * 0.21) + ' ' + r2(-d * 0.1) + ' ' + r2(d * 0.42) + ' 0t' + r2(d * 0.42) + ' 0';
      w = d; h = d * 1.08;
    }
  } else if (s === 'crates') {
    const kg = (v.crew || 4) * (v.days || 90) * 1.83, n = many(Math.ceil(kg / 80), 48), cols = 12;
    for (let i = 0; i < n; i++) { const x = (i % cols) * 0.55, y = -Math.floor(i / cols) * 0.45; body += box(x, y - 0.4, 0.5, 0.4); lines += seg(x, y - 0.24, x + 0.5, y - 0.24); if (i % 5 === 0) acc += box(x + 0.18, y - 0.16, 0.14, 0.1); }
    w = Math.min(n, cols) * 0.55; h = Math.ceil(n / cols) * 0.45;
  } else if (s === 'plants') {
    const area = v.area || 20, n = many(Math.ceil(area / 4), 12);
    for (let i = 0; i < n; i++) {
      const x = i * 1.3;
      lines += seg(x, 0, x, -2.1) + seg(x + 1.1, 0, x + 1.1, -2.1);
      [0.3, 0.9, 1.5].forEach((y) => { body += box(x, -y, 1.1, 0.12); for (let k = 0; k < 4; k++) acc += 'M' + r2(x + 0.15 + k * 0.26) + ' ' + r2(-y - 0.12) + 'q-0.14 -0.28 0.04 -0.36q0.2 0.1 -0.04 0.36Z'; });
      lines += seg(x, -2.1, x + 1.1, -2.1);
    }
    w = n * 1.3 - 0.2; h = 2.1;
  } else if (s === 'rack') {
    let n = v.qty || 1;
    if (t.kind === 'airsys') n = Math.ceil((v.crew || 4) * 0.84 / b.o2) + (v.spare === undefined ? 1 : v.spare);
    if (t.kind === 'rfc') n = 2;
    n = many(n, 10);
    for (let i = 0; i < n; i++) {
      const x = i * 1.25;
      body += rbox(x, -2.0, 1.05, 2.0, 0.08);
      lines += seg(x, -1.35, x + 1.05, -1.35) + seg(x, -0.7, x + 1.05, -0.7) + circ(x + 0.3, -1.02, 0.18) + circ(x + 0.75, -1.02, 0.18) + seg(x + 0.3, -1.2, x + 0.75, -1.2);
      acc += box(x + 0.12, -1.85, 0.5, 0.14) + circ(x + 0.85, -1.78, 0.07);
    }
    w = n * 1.25 - 0.2; h = 2;
  } else if (s === 'mast') {
    const n = many(v.count || 1, 8), tall = b.tall || 14, wide = b.wide || 5, g = wide * 0.35;
    for (let i = 0; i < n; i++) {
      const x = i * (wide + g), c = x + wide / 2;
      body += box(x, -tall - 3, wide, tall);
      for (let k = 1; k < 8; k++) lines += seg(x, -tall - 3 + tall * k / 8, x + wide, -tall - 3 + tall * k / 8);
      lines += seg(c, 0, c, -tall - 3) + seg(c, -1.6, c - 1.4, 0) + seg(c, -1.6, c + 1.4, 0);
      acc += box(c - 0.3, -2, 0.6, 0.5);
    }
    w = n * (wide + g) - g; h = tall + 3;
  } else if (s === 'rosa') {
    const n = many(v.count || 1, 8);
    for (let i = 0; i < n; i++) {
      const x = i * 7.4;
      body += box(x, -21, 6, 19);
      for (let k = 1; k < 10; k++) lines += seg(x, -21 + k * 1.9, x + 6, -21 + k * 1.9);
      lines += seg(x + 3, 0, x + 3, -21);
      acc += circ(x + 3, -1.6, 0.6);
    }
    w = n * 7.4 - 1.4; h = 21;
  } else if (s === 'batt') {
    const n = many(Math.ceil((v.load || 10) * (v.hours || 100) / (b.kwh * 0.8)), 96), cols = 16;
    for (let i = 0; i < n; i++) { const x = (i % cols) * 1.05, y = -Math.floor(i / cols) * 0.55; body += box(x, y - 0.5, 0.95, 0.5); acc += box(x + 0.1, y - 0.4, 0.3, 0.1); lines += seg(x + 0.55, y - 0.35, x + 0.82, y - 0.35); }
    w = Math.min(n, cols) * 1.05; h = Math.ceil(n / cols) * 0.55;
  } else if (s === 'radiator') {
    const n = t.kind === 'reactorRad' ? many((v.qty || 1) * 2, 8) : many(Math.ceil((v.heat || 25) / b.kw), 26);
    const tall = t.kind === 'reactorRad' ? 11.4 : 23.3, wide = t.kind === 'reactorRad' ? 7 : 3.4;
    for (let i = 0; i < n; i++) {
      const x = i * (wide + 1);
      body += box(x, -tall - 1, wide, tall);
      for (let k = 1; k < 8; k++) lines += seg(x, -1 - tall * k / 8, x + wide, -1 - tall * k / 8);
      lines += seg(x + wide / 2, 0, x + wide / 2, -1);
      acc += box(x + wide * 0.45, -tall - 1, wide * 0.1, tall);
    }
    lines += seg(wide / 2, -0.5, (n - 1) * (wide + 1) + wide / 2, -0.5);
    w = n * (wide + 1) - 1; h = tall + 1;
  } else if (s === 'reactor') {
    const q = many(v.qty || 1, 4), wing = Math.sqrt(b.kw * 4.5 / 2), one = wing * 2 + 3;
    for (let i = 0; i < q; i++) {
      const x = i * (one + 2), c = x + one / 2, wh = wing;
      body += box(c - 1.5 - wing, -wh - 1.5, wing, wh) + box(c + 1.5, -wh - 1.5, wing, wh) + rbox(c - 0.9, -3.4, 1.8, 3.4, 0.4);
      for (let k = 1; k < 4; k++) lines += seg(c - 1.5 - wing, -1.5 - wh * k / 4, c - 1.5, -1.5 - wh * k / 4) + seg(c + 1.5, -1.5 - wh * k / 4, c + 1.5 + wing, -1.5 - wh * k / 4);
      lines += seg(c - 1.5, -2, c - 0.9, -2) + seg(c + 0.9, -2, c + 1.5, -2);
      acc += circ(c, -1.3, 0.5);
    }
    w = q * (one + 2) - 2; h = Math.max(wing + 1.5, 3.4);
  } else if (s === 'suit') {
    const n = many(v.suits || 2, 8);
    for (let i = 0; i < n; i++) {
      const c = i * 1.4 + 0.6;
      body += circ(c, -1.72, 0.27) + rbox(c - 0.36, -1.45, 0.72, 0.72, 0.16) + rbox(c - 0.3, -0.73, 0.25, 0.73, 0.08) + rbox(c + 0.05, -0.73, 0.25, 0.73, 0.08) + rbox(c - 0.58, -1.38, 0.2, 0.75, 0.08) + rbox(c + 0.38, -1.38, 0.2, 0.75, 0.08);
      lines += box(c + 0.2, -1.55, 0.3, 0.8);
      acc += rbox(c - 0.17, -1.84, 0.34, 0.2, 0.08) + box(c - 0.2, -1.25, 0.4, 0.22);
    }
    w = n * 1.4; h = 2;
  } else if (s === 'rover') {
    const q = many(v.qty || 1, 4), L = b.L, H = b.H;
    for (let i = 0; i < q; i++) {
      const x = i * (L + 1);
      body += rbox(x, -H, L, H - 1.0, 0.8);
      [0.14, 0.5, 0.86].forEach((f) => { body += circ(x + L * f, -0.6, 0.6); lines += circ(x + L * f, -0.6, 0.22); });
      lines += seg(x + L * 0.3, -H, x + L * 0.3, -1) + seg(x + L * 0.55, -H - 0.1, x + L * 0.95, -H - 0.1);
      acc += box(x + 0.4, -H + 0.5, L * 0.18, 0.7);
    }
    w = q * (L + 1) - 1; h = H + 0.2;
  } else if (s === 'ltv') {
    const q = many(v.qty || 1, 4), L = b.L, H = b.H;
    for (let i = 0; i < q; i++) {
      const x = i * (L + 1);
      body += box(x + 0.1, -0.95, L - 0.2, 0.3) + circ(x + 0.45, -0.45, 0.45) + circ(x + L - 0.45, -0.45, 0.45);
      lines += seg(x + L * 0.42, -0.95, x + L * 0.36, -1.55) + seg(x + L * 0.62, -0.95, x + L * 0.56, -1.55) + seg(x + L * 0.85, -0.95, x + L * 0.85, -H) + circ(x + 0.45, -0.45, 0.14) + circ(x + L - 0.45, -0.45, 0.14);
      acc += box(x + L * 0.85 - 0.25, -H - 0.12, 0.5, 0.25) + box(x + L * 0.08, -1.3, L * 0.2, 0.3);
    }
    w = q * (L + 1) - 1; h = H + 0.2;
  } else if (s === 'lander') {
    const H = b.H, tall = H > 30, wd = tall ? 9 : H * 0.55, c = wd;
    if (tall) {
      body = 'M' + r2(c - 4.5) + ' -3V' + r2(-H + 10) + 'Q' + r2(c - 4.5) + ' ' + r2(-H + 2) + ' ' + r2(c) + ' ' + r2(-H) + 'Q' + r2(c + 4.5) + ' ' + r2(-H + 2) + ' ' + r2(c + 4.5) + ' ' + r2(-H + 10) + 'V-3Z';
      lines = seg(c - 4.5, -6, c - 7, 0) + seg(c + 4.5, -6, c + 7, 0) + seg(c - 4.5, -H * 0.45, c + 4.5, -H * 0.45) + seg(c - 4.5, -H * 0.7, c + 4.5, -H * 0.7);
      acc = circ(c, -H * 0.8, 1) + box(c - 1, -H * 0.66, 2, 3);
    } else {
      body = rbox(c - wd / 2, -H, wd, H * 0.68, H * 0.1) + 'M' + r2(c - wd * 0.14) + ' ' + r2(-H * 0.32) + 'L' + r2(c - wd * 0.24) + ' ' + r2(-H * 0.14) + 'h' + r2(wd * 0.48) + 'L' + r2(c + wd * 0.14) + ' ' + r2(-H * 0.32) + 'Z';
      lines = seg(c - wd / 2, -H * 0.5, c - wd * 0.8, 0) + seg(c + wd / 2, -H * 0.5, c + wd * 0.8, 0) + seg(c - wd * 0.95, 0, c - wd * 0.65, 0) + seg(c + wd * 0.65, 0, c + wd * 0.95, 0) + seg(c - wd / 2, -H * 0.68, c + wd / 2, -H * 0.68);
      acc = circ(c, -H * 0.84, H * 0.06);
    }
    w = wd * 2; h = H;
  } else if (s === 'dome') {
    const th = v.thick || 2, D = v.dia || 4.3, R0 = D / 2, R1 = R0 + th;
    body = 'M0 0A' + r2(R1) + ' ' + r2(R1) + ' 0 0 1 ' + r2(2 * R1) + ' 0L' + r2(R1 + R0) + ' 0A' + r2(R0) + ' ' + r2(R0) + ' 0 0 0 ' + r2(th) + ' 0Z';
    [0.33, 0.66].forEach((f) => { const r = R0 + th * f; lines += 'M' + r2(R1 - r) + ' 0A' + r2(r) + ' ' + r2(r) + ' 0 0 1 ' + r2(R1 + r) + ' 0'; });
    lines += circ(R1, -R0 * 0.55, R0 * 0.55);
    acc = circ(R1, -R0 * 0.55, R0 * 0.16);
    w = 2 * R1; h = R1;
  } else if (s === 'isru') {
    body = rbox(2.4, -3.2, 2, 2.6, 0.5) + 'M0.2 -3.6h1.6l-0.5 0.9h-0.6Z' + 'M5.6 -4.6q1.8 1.2 0 2.8Z';
    lines = seg(1, -2.7, 2.4, -2.2) + seg(2.7, -0.6, 2.5, 0) + seg(4.1, -0.6, 4.3, 0) + seg(6.1, -3.2, 4.4, -2.6) + seg(6.1, -3.2, 6.3, 0) + seg(1, -2.7, 1, 0) + box(6.8, -1.6, 0.9, 1.6);
    acc = circ(3.4, -1.9, 0.45) + box(6.95, -1.2, 0.6, 1.05);
    w = 7.7; h = 4.6;
  }
  return { body: body, lines: lines, acc: acc, w: w, h: h };
}

const person = (x) => circ(x, -1.63, 0.16) + seg(x, -1.47, x, -0.75) + seg(x, -0.75, x - 0.27, 0) + seg(x, -0.75, x + 0.27, 0) + seg(x - 0.35, -0.95, x, -1.32) + seg(x, -1.32, x + 0.35, -0.95);

/* ---------- parameters and results ---------- */
const prm = (key, label, def, min, max, step, show) => ({ key, label, def, min, max, step, show: show || ((x) => String(x)) });
const units = (u) => (x) => num(x, 1) + ' ' + u;

function paramsFor(t) {
  const b = t.b, crew = (d) => prm('crew', 'Crew', d, 1, 12, 1);
  const qty = (label, d) => prm('qty', label || 'How many', d || 1, 1, label ? 12 : 6, 1);
  switch (t.kind) {
    case 'module': return [qty(), prm('len', 'Length', b.L, Math.max(1, r2(b.L - 4)), r2(b.L + 8), 0.5, units('m')), prm('dia', 'Diameter', b.D, 2, 10, 0.2, units('m')), crew(4)];
    case 'inflatable': return [qty(), crew(4)].concat(b.mass === null ? [prm('dens', 'Guess: kg per m³', 60, 30, 100, 5, units('kg'))] : []);
    case 'origami': return [qty(), prm('open', 'Unfolded', 100, 0, 100, 25, units('%')), crew(2)];
    case 'airlock': return [prm('qty', 'How many', 1, 1, 4, 1)];
    case 'airsys': return [crew(4), prm('spare', 'Spare units', 1, 0, 3, 1)];
    case 'water': return [crew(4), prm('use', 'Water per person a day', 3.5, 1, 30, 0.5, units('L')), prm('rec', 'Recovered', b.rec, 0, 98, 2, units('%'))];
    case 'tank': return [prm('count', 'Tanks', b.n, 1, 20, 1), prm('fill', 'Fill', 100, 10, 100, 10, units('%'))].concat(b.o2 ? [crew(2)] : []);
    case 'wtank': return [prm('litres', 'Water', b.litres, 100, 6000, 100, units('L')), crew(4), prm('use', 'Water per person a day', 3.5, 1, 30, 0.5, units('L'))];
    case 'unit': return [prm('qty', 'How many', b.n, 1, 12, 1)];
    case 'food': return [crew(4), prm('days', 'Days', 90, 10, 1000, 10)];
    case 'plants': return [prm('area', 'Growing area', 20, 4, 200, 4, units('m²')), crew(4)];
    case 'solar': return [prm('count', 'Arrays', 1, 1, 8, 1), prm('sun', 'Time in sunlight', 80, 0, 100, 5, units('%'))];
    case 'battery':
    case 'rfc': return [prm('load', 'Power to keep on', 10, 1, 100, 1, units('kW')), prm('hours', 'Hours in the dark', 100, 10, 360, 10, units('h'))];
    case 'radiator': return [prm('heat', 'Heat to dump', 25, 5, 300, 5, units('kW')), prm('kgm2', 'Guess: kg per m²', b.kg, 5, 20, 1, units('kg'))];
    case 'reactorRad': return [prm('qty', 'Reactors', 1, 1, 4, 1), prm('kgm2', 'Guess: kg per m²', b.kg, 5, 20, 1, units('kg'))];
    case 'reactor': return [prm('qty', 'Reactors', 1, 1, 4, 1)];
    case 'suit': return [prm('suits', 'Suits', 2, 1, 8, 1), prm('hrs', 'Hours per walk', Math.min(6, b.hrs), 1, b.hrs, 1, units('h')), prm('walks', 'Walks a week', 3, 1, 6, 1)];
    case 'rover': return [prm('qty', 'Rovers', 1, 1, 4, 1), prm('km', 'Trip out and back', 20, 2, 200, 2, units('km'))];
    case 'lander': return [prm('cargo', 'Cargo to deliver', 30, 1, 300, 1, units('t'))].concat(b.alt ? [prm('big', 'Capacity used', 0, 0, 1, 1, (x) => x ? b.alt + ' t' : b.cap + ' t')] : []);
    case 'crewlander': return [prm('qty', 'How many', 1, 1, 4, 1)];
    case 'shield': return [prm('thick', 'Soil thickness', 2, 0.5, 4, 0.5, units('m')), prm('len', 'Habitat length', 8.5, 4, 30, 0.5, units('m')), prm('dia', 'Habitat diameter', 4.3, 2, 10, 0.2, units('m'))];
    case 'isru': return [prm('soil', 'Soil processed a day', 200, 50, 5000, 50, units('kg')), prm('yield', 'Oxygen yield', b.y, 5, 40, 1, units('%'))];
    default: return [];
  }
}

function solve(t, v) {
  const b = t.b, out = [], o = (label, value, tag) => out.push([label, value, tag]);
  let mass = null, vol = 0, kw = 0, count = v.qty || v.count || 1;
  if (t.kind === 'module') {
    const same = v.len === b.L && v.dia === b.D;
    const v1 = b.vol * Math.pow(v.dia / b.D, 2) * (v.len / b.L);
    vol = v1 * v.qty;
    mass = b.mass === null ? null : b.mass * (v.dia * v.len) / (b.D * b.L) * v.qty;
    o('Mass', mass === null ? 'not published' : tn(mass), mass === null ? '' : same ? b.mt : E);
    o('Pressurised volume', num(vol, 0) + ' m³', same ? b.vt : E);
    o('Volume per person', num(vol / v.crew, 1) + ' m³', K);
    o('Air to fill it', tn(vol * 1.18 / 1000), K);
  } else if (t.kind === 'inflatable') {
    vol = b.vol * v.qty;
    mass = (b.mass === null ? b.vol * v.dens / 1000 : b.mass) * v.qty;
    o('Mass', tn(mass), b.mass === null ? E : b.mt);
    o('Pressurised volume', num(vol, 0) + ' m³', b.vt);
    o('Volume per person', num(vol / v.crew, 1) + ' m³', K);
    o('Air to fill it', tn(vol * 1.18 / 1000), K);
  } else if (t.kind === 'origami') {
    vol = (2.8 + 14.2 * v.open / 100) * v.qty;
    mass = 1.7 * v.qty;
    o('Mass', tn(mass), R);
    o('Volume', num(vol, 1) + ' m³', v.open === 0 || v.open === 100 ? R : E);
    o('Volume per person', num(vol / v.crew, 1) + ' m³', K);
    o('Grows by', num(vol / (2.8 * v.qty), 1) + ' ×', K);
  } else if (t.kind === 'airlock') {
    vol = b.vol * v.qty;
    mass = b.mass === null ? null : b.mass * v.qty;
    o('Mass', mass === null ? 'not published' : tn(mass), mass === null ? '' : b.mt);
    o('Volume', b.vol ? num(vol, 0) + ' m³' : 'not published', b.vol ? b.vt : '');
    count = v.qty;
  } else if (t.kind === 'airsys') {
    const need = v.crew * 0.84, run = Math.ceil(need / b.o2);
    count = run + v.spare;
    mass = b.mass === null ? null : b.mass * count;
    o('Units to fly', run + ' running + ' + v.spare + ' spare', K);
    o('Oxygen made a day', num(run * b.o2, 1) + ' kg', K);
    o('Crew needs a day', num(need, 2) + ' kg', K);
    o('Power drawn', num(run * b.kw, 1) + ' kW', b.kwEst ? E : K);
    o('Water fed in a day', num(run * b.water, 1) + ' kg', b.waterEst ? E : K);
    o('Mass', mass === null ? 'not checked' : tn(mass), mass === null ? '' : b.mt);
  } else if (t.kind === 'water') {
    const used = v.crew * v.use, lost = used * (1 - v.rec / 100);
    mass = b.mass === null ? null : b.mass;
    o('Water used a day', num(used, 1) + ' L', K);
    o('Lost a day', num(lost, 2) + ' L', K);
    o('Resupply, 90 days', tn(lost * 90 / 1000), K);
    o('With no recycling', tn(used * 90 / 1000), K);
  } else if (t.kind === 'tank') {
    const gas = v.count * b.gas * v.fill / 100;
    mass = (gas + (b.empty === null ? 0 : v.count * b.empty)) / 1000;
    o('Gas carried', num(gas, 0) + ' kg', b.game ? G : K);
    o('Fills cabin', num(gas / (b.o2 ? 0.28 : 0.9), 0) + ' m³', K);
    if (b.o2) o('Crew breathes for', num(Math.floor(gas / (v.crew * 0.84)), 0) + ' days', K);
    o('Mass with tanks', tn(mass), b.game ? G : b.emptyEst ? E : K);
    count = v.count;
  } else if (t.kind === 'wtank') {
    mass = v.litres * 1.1 / 1000;
    o('Mass', tn(mass), E);
    o('Lasts, no recycling', num(Math.floor(v.litres / (v.crew * v.use)), 0) + ' days', K);
    o('Lasts at 98% recycling', num(Math.floor(v.litres / (v.crew * v.use * 0.02)), 0) + ' days', K);
    o('10 cm wall covers', num(v.litres / 100, 1) + ' m²', K);
    count = 1;
  } else if (t.kind === 'unit') {
    mass = b.mass === null ? null : b.mass * v.qty;
    o('Units', String(v.qty), K);
    o('Mass (empty)', mass === null ? 'not published' : tn(mass), mass === null ? '' : b.mt);
  } else if (t.kind === 'food') {
    const kg = v.crew * v.days * 1.83;
    mass = kg / 1000;
    o('Food to carry', tn(mass), K);
    o('Per person', num(kg / v.crew, 0) + ' kg', K);
    count = 1;
  } else if (t.kind === 'plants') {
    o('Feeds about', num(v.area / 45, 1) + ' of ' + v.crew + ' people', E);
    o('Racks drawn', String(many(Math.ceil(v.area / 4), 12)), K);
    mass = v.area * 0.05;
    o('Mass', tn(mass), E);
    count = 1;
  } else if (t.kind === 'solar') {
    const rated = v.count * b.kw;
    kw = rated * v.sun / 100;
    mass = b.mass === null ? null : b.mass * v.count;
    o('Rated power', num(rated, 0) + ' kW', b.kt);
    o('Average power', num(kw, 1) + ' kW', K);
    o('Mass', mass === null ? 'not published' : tn(mass), mass === null ? '' : b.mt);
    o('Covers ACLS units', num(Math.floor(kw / 2.1), 0), K);
    count = v.count;
  } else if (t.kind === 'battery') {
    const need = v.load * v.hours;
    count = Math.ceil(need / (b.kwh * 0.8));
    mass = count * b.kg / 1000;
    o('Energy needed', num(need, 0) + ' kWh', K);
    o('Batteries', num(count, 0), E);
    o('Mass', tn(mass), E);
    o('Usable per battery', num(b.kwh * 0.8, 0) + ' kWh', E);
  } else if (t.kind === 'rfc') {
    o('Energy to store', num(v.load * v.hours, 0) + ' kWh', K);
    o('Same in ISS batteries', num(Math.ceil(v.load * v.hours / 12), 0), E);
    mass = v.load * v.hours * 2.5 / 1000;
    o('Mass', tn(mass), E);
    count = 1;
  } else if (t.kind === 'radiator') {
    count = Math.ceil(v.heat / b.kw);
    const area = count * b.area;
    mass = area * v.kgm2 / 1000;
    o('Wings', num(count, 0), K);
    o('Area', num(area, 0) + ' m²', K);
    o('Mass', tn(mass), E);
  } else if (t.kind === 'reactorRad') {
    const area = v.qty * b.area;
    mass = area * v.kgm2 / 1000;
    o('Area', num(area, 0) + ' m²', P);
    o('Mass', tn(mass), E);
  } else if (t.kind === 'reactor') {
    kw = v.qty * b.kw;
    mass = b.mass === null ? null : b.mass * v.qty;
    o('Power, day and night', num(kw, 0) + ' kW', b.kt);
    o('Mass', mass === null ? 'not published' : tn(mass), mass === null ? '' : b.mt);
    o('Radiator area', num(kw * 4.5, 0) + ' m²', E);
    if (t.id === 'sr1') kw = 0;
  } else if (t.kind === 'suit') {
    const each = v.hrs * v.walks * 90 / 7;
    o('Outside per person, 90 days', num(each, 0) + ' h', K);
    o('All suits together', num(each * v.suits, 0) + ' h', K);
    mass = b.kg * v.suits / 1000;
    o('Mass', tn(mass), E);
    count = v.suits;
  } else if (t.kind === 'rover') {
    mass = b.mass === null ? null : b.mass * v.qty;
    o('Drive time', b.speed === null ? 'speed not published' : num(v.km / b.speed, 1) + ' h', b.speedEst ? E : K);
    o('Seats', String(b.seats * v.qty), K);
    o('Mass', mass === null ? 'not published' : tn(mass), mass === null ? '' : b.mt);
  } else if (t.kind === 'lander') {
    const cap = v.big ? b.alt : b.cap;
    o('Flights needed', num(Math.ceil(v.cargo / cap - 1e-9), 0), K);
    o('Per flight', tn(cap), v.big ? b.altTag : b.ct);
  } else if (t.kind === 'crewlander') {
    o('Seats', String(2 * v.qty), R);
    o('Launch mass', tn(b.mass * v.qty), R);
  } else if (t.kind === 'shield') {
    const R0 = v.dia / 2, R1 = R0 + v.thick;
    const soil = (Math.PI / 2 * (R1 * R1 - R0 * R0) * v.len + Math.PI * R1 * R1 * v.thick) * 1.5;
    o('Soil to move', num(soil, 0) + ' t', E);
    o('Soil volume', num(soil / 1.5, 0) + ' m³', K);
    o('Launched from Earth', 'none of the soil', K);
    mass = 2;
    o('Mass of printer', tn(mass), E);
    count = 1;
  } else if (t.kind === 'isru') {
    const oxy = v.soil * v.yield / 100;
    o('Oxygen a day', num(oxy, 0) + ' kg', v.yield === b.y ? b.yt : E);
    o('People it supplies', num(Math.floor(oxy / 0.84), 0), K);
    mass = 1.5;
    o('Mass of plant', tn(mass), E);
    count = 1;
  }
  return { out: out, mass: mass, vol: vol, kw: kw, count: count };
}

return { CATS: CATS, TECH: TECH, draw: draw, paramsFor: paramsFor, solve: solve, TONE: TONE, TAGTONE: TAGTONE, person: person, tn: tn, num: num, r2: r2, seg: seg };
})();

// ================= The design: pressure shells, connectors and everything inside =================
const SHELLS = { rigid: ['Rigid', 66.7], inflatable: ['Inflatable', 28.1], telescopic: ['Telescoping', 55], airlock: ['Airlock', 88] };
const CONNS = { tunnel: ['Soft tunnel', 0.3, 2], node: ['Rigid node', 1.5, 3.5], airlock: ['Airlock node', 6.064, 3.5] };
// id, name, width, depth (m), colour, kind
const INTS = [['sleep', 'Crew quarters', 2.1, 1.1, '#8FA0FF'], ['galley', 'Galley', 2, 0.9, '#C9A57A'], ['ward', 'Wardroom table', 1.8, 1.4, '#E6D08A'], ['rec', 'Recreation', 1.9, 1.3, '#D6A3E0'],
  ['exercise', 'Exercise', 2.4, 1.1, '#FFB86B'], ['hygiene', 'Hygiene', 1.2, 1, '#6FA0E0'], ['toilet', 'Toilet', 1, 1, '#4F7FC0'], ['medical', 'Medical', 2.2, 1.1, '#FF6B8A'], ['lab', 'Lab bench', 1.8, 0.8, '#7FC8C0'],
  ['command', 'Command desk', 1.6, 0.9, '#C3B5FF'], ['shelter', 'Storm shelter', 2.4, 1.6, '#5C8FD6'], ['airlock', 'Suit lock', 1.6, 1.2, '#C9D3D6'], ['o2', 'Oxygen rack', 1.05, 0.86, '#8FC1FF'],
  ['co2', 'CO₂ removal rack', 1.05, 0.86, '#9BD3B0'], ['water', 'Water rack', 1.05, 0.86, '#5AA0F0'], ['power', 'Power rack', 1.05, 0.86, '#FFD45C'], ['fire', 'Fire station', 0.6, 0.4, '#FF7A59'],
  ['store', 'Stowage rack', 1.05, 0.86, '#9AA6B8'], ['crop', 'Crop rack', 1.05, 0.6, '#A9D18E']];
const RACKS = ['o2', 'co2', 'water', 'power', 'fire', 'store', 'crop'];
const INT_OF = {};
INTS.forEach((x) => { INT_OF[x[0]] = { id: x[0], name: x[1], w: x[2], h: x[3], color: x[4], rgb: [1, 3, 5].map((i) => parseInt(x[4].slice(i, i + 2), 16)) }; });
// The interior structure. is: way (between decks), wall, door or window (in the outer hull). Of a way: the usual size of the deck opening along and across (m), and least and most of each. Of a door or window: width and height. Of a wall: its thickness. kg: for each square metre. All masses are estimates.
const STRUCTS = {
  ladder: { id: 'ladder', is: 'way', name: 'Ladder', w: 1.52, h: 1.02, low: [0.8, 0.8], high: [2.4, 1.6] },
  stair: { id: 'stair', is: 'way', name: 'Straight stair', w: 2.4, h: 1.02, low: [1.5, 0.8], high: [4, 1.6] },
  spiral: { id: 'spiral', is: 'way', name: 'Spiral stair', w: 1.8, h: 1.8, low: [1.4, 1.4], high: [2.6, 2.6] },
  lift: { id: 'lift', is: 'way', name: 'Elevator', w: 1.52, h: 1.02, low: [0.9, 0.9], high: [2.4, 2] },
  panel: { id: 'panel', is: 'wall', name: 'Rigid panel wall', thick: 0.05, kg: 9 },
  fabric: { id: 'fabric', is: 'wall', name: 'Soft fabric wall', thick: 0.03, kg: 1.5 },
  waterwall: { id: 'waterwall', is: 'wall', name: 'Water wall', thick: 0.12, kg: 105 }, // 0.1 m of water in a bag and a frame
  hinged: { id: 'hinged', is: 'door', name: 'Hinged metal door', w: 0.9, h: 2, low: [0.7, 1.2], high: [1.4, 2.1], kg: 20 },
  sliding: { id: 'sliding', is: 'door', name: 'Sliding door', w: 0.9, h: 2, low: [0.7, 1.2], high: [1.4, 2.1], kg: 17 },
  hatch: { id: 'hatch', is: 'door', name: 'Pressure hatch', w: 1.02, h: 1.52, low: [0.7, 1.2], high: [1.4, 2.1], kg: 60, seals: true },
  zip: { id: 'zip', is: 'door', name: 'Zip-up fabric door', w: 0.9, h: 1.9, low: [0.7, 1.2], high: [1.4, 2.1], kg: 2 },
  curtain: { id: 'curtain', is: 'door', name: 'Curtain', w: 0.9, h: 2, low: [0.7, 1.2], high: [1.4, 2.1], kg: 1 },
  round: { id: 'round', is: 'window', name: 'Round window', w: 0.51, h: 0.51, low: [0.2, 0.2], high: [1.2, 1.2], kg: 110 }, // several panes, frame and outer cover
  pane: { id: 'pane', is: 'window', name: 'Rectangular window', w: 0.9, h: 0.6, low: [0.3, 0.3], high: [1.8, 1.4], kg: 110 }
};
const SHORTEST = 0.3; // metres of wall
const KITFN = { air: 'air', water: 'water', o2: 'air', n2: 'shell', wtank: 'water', food: 'food', solar: 'power', battery: 'power', radiator: 'heat', fission: 'power', suit: 'exit', rover: 'isru', isru: 'isru' };
const CORE_MASS = Component.prototype.masses;
const KITDECK = ['air', 'o2', 'n2', 'water', 'wtank', 'food', 'suit']; // library equipment that stands on a deck; the rest stands outside
const libOf = (id) => LIB.TECH.find((t) => t.id === id);
// True only for a key the table itself holds, never one inherited from Object.
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const overlapRect = (a, c) => Math.abs(a.x - c.x) < (a.w + c.w) / 2 - 0.02 && Math.abs(a.y - c.y) < (a.h + c.h) / 2 - 0.02;
const gapRect = (a, c) => Math.hypot(Math.max(0, Math.abs(a.x - c.x) - (a.w + c.w) / 2), Math.max(0, Math.abs(a.y - c.y) - (a.h + c.h) / 2));

Object.assign(Component.prototype, {
  INT(id) { return INT_OF[id] || INT_OF.store; },
  shellName(t) { return (SHELLS[t] || SHELLS.rigid)[0]; },

  // ---------- the design in force: the user's own, or one worked out from the Systems choices ----------
  autoDesign(N, b) {
    const d = b.dia || 6, len = b.len || 10, standing = b.orient === 'standing', vol = Math.PI * d * d / 4 * len;
    const n = Math.min(16, Math.max(1, Math.ceil(N * b.hv / 0.6 / vol - 0.02)) + (b.extra || 0));
    const L = standing ? d : len, W = d, gap = b.link === 'node' ? 3.5 : 2;
    const want = PATTERNS.find((p) => p[0] === b.pattern) || PATTERNS[0], pat = n >= want[2] ? want[0] : 'line';
    const at = [], links = [], put = (x, y, a) => at.push({ x: x, y: y, a: standing ? 0 : a });
    if (pat === 'line') for (let i = 0; i < n; i++) { put((i - (n - 1) / 2) * (L + gap), 0, 0); if (i) links.push([i - 1, i]); }
    if (pat === 'cross') {
      put(0, 0, 0);
      for (let i = 1; i < n; i++) {
        const arm = (i - 1) % 4, ring = Math.floor((i - 1) / 4), dir = [0, 180, 90, 270][arm], rad = dir * Math.PI / 180;
        const r = (arm < 2 ? L : W / 2 + L / 2) + gap + ring * (L + gap);
        put(Math.cos(rad) * r, Math.sin(rad) * r, dir % 180);
        links.push([i > 4 ? i - 4 : 0, i]);
      }
    }
    if (pat === 'triangle') {
      const s = Math.ceil(n / 3), side = s * (L + gap) + W + gap, hgt = side * Math.sqrt(3) / 2;
      const v = [[0, -hgt * 2 / 3], [side / 2, hgt / 3], [-side / 2, hgt / 3]], order = [];
      for (let i = 0; i < n; i++) {
        const k = i % 3, j = Math.floor(i / 3), on = Math.floor(n / 3) + (k < n % 3 ? 1 : 0), t = (j + 0.5) / on, a = v[k], c = v[(k + 1) % 3];
        put(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, Math.atan2(c[1] - a[1], c[0] - a[0]) * 180 / Math.PI);
        order.push([k * 100 + j, i]);
      }
      order.sort((p, q) => p[0] - q[0]);
      order.forEach((o, i) => links.push([o[1], order[(i + 1) % n][1]]));
    }
    if (pat === 'racetrack') {
      const top = Math.ceil(n / 2), y = W / 2 + gap * 2;
      for (let i = 0; i < n; i++) { const up = i < top, j = up ? i : i - top; put((j - (top - 1) / 2) * (L + gap), up ? -y : y, 0); }
      for (let i = 1; i < n; i++) if (i !== top) links.push([i - 1, i]);
      links.push([0, top], [top - 1, n - 1]);
    }
    if (pat === 'raft') {
      const cols = Math.ceil(n / 2);
      for (let i = 0; i < n; i++) { const r = i < cols ? 0 : 1, c = r ? i - cols : i; put((c - (cols - 1) / 2) * (W + gap), (r - 0.5) * (L + gap), 90); if (c) links.push([i - 1, i]); if (r) links.push([c, i]); }
    }
    const mods = at.map((p, i) => ({ id: 'M' + (i + 1), type: b.shell, o: b.orient || 'lying', d: d, len: len, x: +p.x.toFixed(1), y: +p.y.toFixed(1), a: +p.a.toFixed(0), mob: !!b.mobile, hatch: false }));
    // Hatches: one on module 1, the second on the module farthest from it.
    const dist = [0], q = [0];
    while (q.length) { const i = q.shift(); links.forEach((l) => { const j = l[0] === i ? l[1] : l[1] === i ? l[0] : -1; if (j >= 0 && dist[j] === undefined) { dist[j] = dist[i] + 1; q.push(j); } }); }
    let far = 0; for (let i = 1; i < n; i++) if ((dist[i] || 0) >= (dist[far] || 0)) far = i;
    if (b.exit !== 'none') { mods[0].hatch = true; if (b.exit2) mods[far].hatch = true; }
    return { v: 1, mods: mods, links: links.map((l) => ({ a: 'M' + (l[0] + 1), b: 'M' + (l[1] + 1), t: b.link === 'node' ? 'node' : 'tunnel' })), items: [], kit: [], pos: {}, pat: pat, asked: want };
  },

  design(N, b) {
    const own = b.design, none = b.shell === 'none';
    if (!own) return none ? { v: 1, mods: [], links: [], items: [], structure: [], kit: [], pos: {}, auto: true } : Object.assign(this.autoDesign(N, b), { auto: true });
    // Changing the shell type under Systems changes every plain module.
    const mods = none ? [] : own.mods.map((m) => (own.sync && own.sync !== b.shell && !m.part && m.type !== 'airlock' ? Object.assign({}, m, { type: b.shell }) : m));
    return { v: 1, mods: mods, links: none ? [] : own.links, items: none ? [] : own.items, structure: none ? [] : own.structure || [], kit: own.kit || [], pos: own.pos || {}, auto: false };
  },

  modOne(m) {
    const d = m.d, len = m.len, standing = m.o === 'standing', part = m.part && libOf(m.part);
    const cylinder = Math.PI * d * d / 4 * len, k = m.d0 ? (d * d * len) / (m.d0 * m.d0 * m.len0) : 1;
    const vol = m.vol0 ? m.vol0 * k : cylinder;
    const hull = m.mass0 ? m.mass0 * (d * len) / (m.d0 * m.len0) : (part && part.kind === 'inflatable' ? vol * 60 : vol * (SHELLS[m.type] || SHELLS.rigid)[1]) / 1000;
    const chassis = m.mob ? 0.4 + 0.15 * hull : 0;
    const packD = m.type === 'inflatable' ? d * 0.55 : d, packL = m.type === 'telescopic' ? len * 0.6 : len;
    const decks = m.type === 'airlock' ? 0 : standing ? Math.max(1, Math.floor(len / 2.7)) : d >= 5.5 ? 2 : 1;
    const head = standing ? len / Math.max(1, decks) : decks === 2 ? d * 0.42 : d * 0.75;
    const fits = LANDERS.filter((l) => hull + chassis <= l[1] && packD <= l[2] + 0.01 && packL <= l[3] + 0.01).map((l) => l[0]);
    return { vol: vol, hull: hull, chassis: chassis, packD: packD, packL: packL, decks: decks, head: head, fits: fits };
  },

  // Figures for the whole set of modules.
  modSpec(N, b) {
    const own = this.design(N, b).mods;
    const mods = own.length ? own : [{ id: 'M1', type: b.shell === 'none' ? 'rigid' : b.shell, o: b.orient || 'lying', d: b.dia || 6, len: b.len || 10 }];
    const all = mods.map((m) => this.modOne(m)), sum = (k) => all.reduce((t, x) => t + x[k], 0);
    const living = all.filter((x, i) => mods[i].type !== 'airlock'), PV = sum('vol'), m0 = mods[0];
    const types = mods.map((m) => m.type).filter((t, i, a) => a.indexOf(t) === i);
    return { d: m0.d, len: m0.len, standing: m0.o === 'standing', count: mods.length, need: N * b.hv / 0.6, PV: PV, per: PV * 0.6 / N, vol: all[0].vol, hull: sum('hull'), chassis: sum('chassis'),
      packD: Math.max(...all.map((x) => x.packD)), packL: Math.max(...all.map((x) => x.packL)), head: living.length ? Math.min(...living.map((x) => x.head)) : 0,
      fits: LANDERS.map((l) => l[0]).filter((n) => all.every((x) => x.fits.indexOf(n) >= 0)), name: types.length === 1 ? this.shellName(types[0]) : 'Mixed', all: all };
  },

  layoutBase(N, b) {
    const d = this.design(N, b), idx = {};
    d.mods.forEach((m, i) => { idx[m.id] = i; });
    const links = d.links.filter((l) => idx[l.a] !== undefined && idx[l.b] !== undefined && l.a !== l.b).map((l) => [idx[l.a], idx[l.b], l.t]);
    const hatches = b.exit === 'none' ? [] : d.mods.map((m, i) => (m.hatch ? i : -1)).filter((i) => i >= 0);
    // Every way to the outside, and the modules that can reach it directly.
    const ways = hatches.map((i) => [i]);
    d.mods.forEach((m, i) => { if (m.type === 'airlock') ways.push([i]); });
    links.forEach((l) => { if (l[2] === 'airlock') ways.push([l[0], l[1]]); });
    const exits = [].concat(...ways).filter((v, i, a) => a.indexOf(v) === i);
    return { mods: d.mods, links: links, exits: exits, ways: ways.length, hatches: hatches, items: d.items.filter((it) => idx[it.m] !== undefined), structure: (d.structure || []).filter((p) => idx[p.m] !== undefined && (!p.link || links.some((l) => (l[0] === idx[p.m] && l[1] === idx[p.link]) || (l[1] === idx[p.m] && l[0] === idx[p.link])))), kit: d.kit, pos: d.pos, pat: d.pat, asked: d.asked, auto: d.auto, m: this.modSpec(N, b) };
  },

  egress(N, b) {
    const g = this.layoutBase(N, b), n = g.mods.length;
    if (!g.ways) return { ok: false, kind: 'none', why: 'No way outside yet. Add a hatch or an airlock.' };
    if (g.ways < 2) return { ok: false, kind: 'one', why: 'Only one way out. A fire beside it traps the crew.' };
    for (let k = 0; k < n && n > 1; k++) {
      const seen = {}, q = g.exits.filter((e) => e !== k);
      q.forEach((e) => { seen[e] = true; });
      while (q.length) { const i = q.shift(); g.links.forEach((l) => { const j = l[0] === i ? l[1] : l[1] === i ? l[0] : -1; if (j >= 0 && j !== k && !seen[j]) { seen[j] = true; q.push(j); } }); }
      if (Object.keys(seen).length < n - 1) return { ok: false, kind: 'cut', sealed: g.mods[k].id, cut: g.mods.filter((m, i) => i !== k && !seen[i]).map((m) => m.id), why: 'Sealing ' + g.mods[k].id + ' cuts others off from a way out. Add a connector to make a loop, or move a hatch.' };
    }
    return { ok: true, why: 'Any one module can be sealed and everyone still reaches a way out.' };
  },

  kitList(kit) {
    return (kit || []).map((k) => {
      const t = libOf(k.id);
      if (!t) return null;
      const v = {};
      LIB.paramsFor(t).forEach((p) => { v[p.key] = p.def; });
      if (v.qty !== undefined) v.qty = k.n;
      if (v.count !== undefined) v.count = k.n;
      const r = LIB.solve(t, v);
      return { id: k.id, n: k.n, part: t, mass: r.mass || 0, known: r.mass !== null && r.mass !== undefined, kw: r.kw || 0, fn: KITFN[t.cats[0]] || 'shell', counted: v.qty !== undefined || v.count !== undefined, count: Math.max(1, Math.round(r.count || 1)), at: k.at };
    }).filter(Boolean);
  },
  // Every single piece of the library equipment and its place. at: [x, y, angle] outside, { m, dk, x, y, r } on a deck, or nothing.
  // whole: the base counts the set once, so its pieces come and go together. each: how many stand together as one bank. step: its line in buildSteps.
  kitUnits(kit) {
    let spare = 0;
    return this.kitList(kit).reduce((out, k) => {
      const c = k.part.cats[0], each = !k.counted && k.count > 12 ? k.count : 1, units = k.counted ? k.n : each > 1 ? 1 : k.count;
      const step = c !== 'lander' && ['air', 'water', 'o2', 'n2', 'suit'].indexOf(c) < 0 ? 'kit' + spare++ : null;
      for (let i = 0; i < units; i++) out.push({ key: 'lib-' + k.id + '-' + i, id: k.id, name: k.part.name, i: i, units: units, each: each, whole: !k.counted, deck: KITDECK.indexOf(c) >= 0, step: step, at: (Array.isArray(k.at) && k.at[i]) || null });
      return out;
    }, []);
  },

  masses(site, N, D, b) {
    const r = CORE_MASS.call(this, site, N, D, b);
    const g = this.layoutBase(N, b), kit = this.kitList(g.kit);
    if (b.shell === 'none' && !kit.length) return r;
    const pieces = r.pieces.filter((p) => !(p.fn === 'shell' && ['Rigid module', 'Inflatable shell', 'Cabin gas'].indexOf(p.name) >= 0));
    const add = (fn, name, t, ref) => pieces.push({ fn: fn, name: name, t: t, bulk: false, ref: ref });
    if (b.shell !== 'none') {
      g.mods.forEach((m, i) => { const s = g.m.all[i]; add('shell', 'Module M' + (i + 1), s.hull, m.id); if (s.chassis) add('shell', 'Chassis for M' + (i + 1), s.chassis); });
      g.links.forEach((l) => add('shell', CONNS[l[2]] ? CONNS[l[2]][0] : 'Connector', (CONNS[l[2]] || CONNS.tunnel)[1]));
      for (let i = 1; i < g.hatches.length; i++) add('exit', b.exit === 'airlock' ? 'Second airlock' : 'Second suitport', b.exit === 'airlock' ? 6.064 : 1.5);
      for (let left = g.m.PV * (b.atm === 'earth' ? 1.2 : 0.67) / 1000; left > 0.0005; left -= 0.5) pieces.push({ fn: 'shell', name: 'Cabin gas', t: Math.min(0.5, left), bulk: true });
    }
    kit.forEach((k) => { if (k.mass > 0.0005) add(k.fn, k.part.name, k.mass); });
    for (let left = g.structure.reduce((t, p) => t + this.structMass(p, g.mods.find((m) => m.id === p.m), g.structure), 0); left > 0.0005; left -= 0.5) pieces.push({ fn: 'shell', name: 'Interior structure', t: Math.min(0.5, left), bulk: true });
    const by = {};
    pieces.forEach((p) => { by[p.fn] = (by[p.fn] || 0) + p.t; });
    return { by: by, total: pieces.reduce((t, p) => t + p.t, 0), pieces: pieces };
  },

  // ---------- floors and fitting out ----------
  floorOf(m) {
    const decks = this.modOne(m).decks;
    if (m.o === 'standing') return { round: true, r: m.d / 2 - 0.2, L: m.d - 0.4, W: m.d - 0.4, decks: decks };
    return { round: false, L: +(m.len - Math.max(0.4, m.d * 0.16)).toFixed(2), W: +(m.d * (m.d >= 5.5 ? 0.86 : 0.8)).toFixed(2), decks: decks };
  },
  // Height from one deck to the next, as in deckFloor.
  deckStep(m) { return m.o !== 'standing' && m.d >= 5.5 ? m.d * 0.4 : 2.7; },
  // Height of an interior wall: up to the deck above, or as high as a round hull lying on its side leaves room over most of the floor.
  wallHeight(m) { return +(Math.min(this.deckStep(m), m.o === 'standing' ? 9 : m.d * 0.84) - 0.15).toFixed(2); },
  // Estimated mass (t) of one part. A way between decks: the way itself, and 5 kg for each metre of frame and guard rail round each opening. A door: its leaf, and 2 kg for each metre of frame. A wall: without the doors in it, which are in `all`. A window: panes, frame and cover; the piece of hull that it replaces is not taken off.
  structMass(p, m, all) {
    const s = STRUCTS[p.t];
    if (s.is === 'door') return (s.kg * p.w * p.h + 2 * (p.w + 2 * p.h)) / 1000;
    if (s.is === 'window') return s.kg * p.w * p.h * (p.t === 'round' ? Math.PI / 4 : 1) / 1000;
    if (s.is === 'wall') {
      const open = (all || []).filter((d) => d.on === p.id).reduce((t, d) => t + d.w * d.h, 0);
      return s.kg * Math.max(0, Math.hypot(p.x2 - p.x, p.y2 - p.y) * this.wallHeight(m) - open) / 1000;
    }
    const step = this.deckStep(m), n = p.t === 'lift' ? Math.max(1, (p.to || 0) - p.dk) : 1, rise = step * n, round = p.t === 'spiral';
    const rail = 5 * n * (round ? Math.PI * p.w : 2 * (p.w + p.h));
    const own = p.t === 'ladder' ? 5 * rise : p.t === 'stair' ? 25 * Math.hypot(step, p.w) * p.h : round ? 20 * rise * p.w : 120 + 40 * p.w * p.h + 12 * rise;
    return (own + rail) / 1000;
  },
  deckFloor(m, dk) {
    const H = this.axisHeight(m);
    if (m.o === 'standing') return H - m.d / 2 + 0.3 + dk * 2.7;
    return m.d >= 5.5 ? H - m.d * 0.36 + dk * m.d * 0.4 : H - m.d * 0.34;
  },
  rectOf(it) { const k = this.INT(it.t); return { x: it.x, y: it.y, w: it.r ? k.h : k.w, h: it.r ? k.w : k.h }; },
  fitsFloor(f, q) {
    if (!f.round) return Math.abs(q.x) + q.w / 2 <= f.L / 2 + 0.02 && Math.abs(q.y) + q.h / 2 <= f.W / 2 + 0.02;
    return Math.hypot(Math.abs(q.x) + q.w / 2, Math.abs(q.y) + q.h / 2) <= f.r + 0.12;
  },
  inAisle(f, q) {
    if (f.round) return Math.hypot(Math.max(0, Math.abs(q.x) - q.w / 2), Math.max(0, Math.abs(q.y) - q.h / 2)) < 0.4;
    return f.W >= 3 && Math.abs(q.y) - q.h / 2 < 0.38;
  },

  needs(N, b, g) {
    const living = g.mods.filter((m) => m.type !== 'airlock').length, out = [['airlock', 1], ['toilet', Math.ceil(N / 6)], ['hygiene', 1], ['medical', 1], ['sleep', N], ['shelter', 1], ['galley', 1], ['ward', 1], ['exercise', 1], ['command', 1], ['lab', 1]];
    if (b.air === 'regen') out.push(['o2', 1], ['co2', 1]);
    if (b.rec !== 'none') out.push(['water', 1]);
    out.push(['power', 1]);
    if (b.fire !== 'none') out.push(['fire', living]);
    return out;
  },

  layoutScore(N, b) {
    const g = this.layoutBase(N, b), items = g.items, of = {}, R = items.map((it) => this.rectOf(it)), byId = {};
    g.mods.forEach((m) => { byId[m.id] = { m: m, f: this.floorOf(m) }; });
    items.forEach((it, i) => { (of[it.t] = of[it.t] || []).push(i); });
    const list = (t) => of[t] || [], same = (i, j) => items[i].m === items[j].m && items[i].dk === items[j].dk;
    const rows = [], rule = (ok, max, text, part) => rows.push({ ok: ok, max: max, pts: ok ? max : Math.round(max * (part || 0)), text: text });
    const bad = {};
    items.forEach((it, i) => {
      const h = byId[it.m];
      if (!h || it.dk >= h.f.decks || !this.fitsFloor(h.f, R[i])) bad[i] = 'out';
      items.forEach((o, j) => { if (j > i && same(i, j) && it.t !== 'shelter' && o.t !== 'shelter' && overlapRect(R[i], R[j])) { bad[i] = 'over'; bad[j] = 'over'; } });
    });
    const n = list('sleep').length;
    rule(n >= N, 15, 'A berth for everyone (' + Math.min(n, N) + ' of ' + N + ')', n / N);
    const live = ['galley', 'ward', 'exercise', 'hygiene', 'toilet', 'medical', 'command'], got = live.filter((t) => list(t).length || (t === 'ward' && list('rec').length)).length;
    rule(got === live.length, 15, 'Galley, table, exercise, hygiene, toilet, medical and command placed (' + got + ' of ' + live.length + ')', got / live.length);
    const racks = this.needs(N, b, g).filter((x) => RACKS.indexOf(x[0]) >= 0), have = racks.reduce((t, x) => t + Math.min(x[1], list(x[0]).length), 0), need = racks.reduce((t, x) => t + x[1], 0);
    rule(have >= need, 10, 'Racks match the Systems choices (' + have + ' of ' + need + ')', need ? have / need : 0);
    const nb = Object.keys(bad).length, any = items.length > 0;
    rule(any && !nb, 15, nb ? nb + (nb === 1 ? ' item overlaps or sticks out' : ' items overlap or stick out') : 'Nothing overlaps or sticks out', any ? Math.max(0, 1 - nb / 5) : 0);
    const blocked = items.filter((it, i) => it.t !== 'shelter' && byId[it.m] && this.inAisle(byId[it.m].f, R[i])).length;
    rule(any && !blocked, 10, blocked ? 'Walkway blocked by ' + blocked : 'Clear walkway (0.8 m)', any ? Math.max(0, 1 - blocked / 4) : 0);
    const near = (t, others, d) => list(t).some((i) => others.some((o) => list(o).some((j) => same(i, j) && gapRect(R[i], R[j]) < d)));
    rule(n > 0 && !near('sleep', ['exercise', 'toilet', 'galley', 'airlock'], 1.4), 10, 'Sleep 1.4 m or more from exercise, toilet, galley and suit lock');
    rule(list('galley').length > 0 && !near('galley', ['toilet', 'airlock'], 1.4), 5, 'Galley kept clear of toilet and suit dust');
    const covered = list('sleep').filter((i) => list('shelter').some((j) => items[i].m === items[j].m)).length;
    rule(n > 0 && covered === n, 10, 'Storm shelter in the same module as the berths', n ? covered / n : 0);
    rule(list('medical').some((i) => list('hygiene').some((j) => items[i].m === items[j].m)), 5, 'Medical shares a module with water (hygiene)');
    rule(this.egress(N, b).ok, 5, 'Two ways out of the base');
    return { score: rows.reduce((t, r) => t + r.pts, 0), rows: rows, bad: bad };
  },

  // Place everything the base needs, keeping noisy and dirty things away from beds and food.
  autoArrange(N, b) {
    const g = this.layoutBase(N, b), mods = g.mods.filter((m) => m.type !== 'airlock');
    const decks = [];
    mods.forEach((m) => { const f = this.floorOf(m); for (let dk = 0; dk < f.decks; dk++) decks.push({ m: m, f: f, dk: dk, items: [] }); });
    const out = [], left = [];
    const NOISY = { sleep: ['exercise', 'toilet', 'galley', 'airlock'], galley: ['toilet', 'airlock', 'hygiene'], exercise: ['sleep', 'lab', 'command'], lab: ['exercise'], command: ['exercise'], toilet: ['sleep', 'galley'], airlock: ['sleep', 'galley', 'medical'], medical: ['airlock'] };
    const LIKES = { sleep: ['sleep'], galley: ['ward'], ward: ['galley', 'rec'], medical: ['hygiene'], toilet: ['hygiene'], lab: ['command'], o2: ['co2'], co2: ['water', 'o2'], water: ['hygiene', 'co2'], rec: ['ward'] };
    const inModule = (t, m) => out.some((o) => o.t === t && o.m === m.id);
    const order = [];
    this.needs(N, b, g).concat([['rec', 1], ['store', 2]]).forEach((x) => { for (let i = 0; i < x[1]; i++) order.push([x[0], x[0] === 'fire' ? i : null]); });
    order.forEach((job) => {
      const t = job[0], kind = this.INT(t);
      let best = null, low = 1e9;
      decks.forEach((dk) => {
        if (job[1] !== null && dk.m !== mods[job[1]]) return;
        if (t === 'shelter' && !inModule('sleep', dk.m)) return;
        for (let r = 0; r < 2; r++) {
          const w = r ? kind.h : kind.w, h = r ? kind.w : kind.h, spots = [];
          if (dk.f.round) {
            for (let a = 0; a < 36; a++) for (let rr = dk.f.r; rr > 0.3; rr -= 0.15) { const q = { x: +(Math.cos(a * Math.PI / 18) * rr).toFixed(2), y: +(Math.sin(a * Math.PI / 18) * rr).toFixed(2), w: w, h: h }; if (this.fitsFloor(dk.f, q)) { spots.push(q); break; } }
          } else {
            const ys = dk.f.W >= 3 ? [-(dk.f.W - h) / 2, (dk.f.W - h) / 2] : [-(dk.f.W - h) / 2, (dk.f.W - h) / 2, 0];
            ys.forEach((y) => { for (let x = -(dk.f.L - w) / 2; x <= (dk.f.L - w) / 2 + 0.001; x += 0.1) spots.push({ x: +x.toFixed(2), y: +y.toFixed(2), w: w, h: h }); });
          }
          spots.forEach((q) => {
            if (!this.fitsFloor(dk.f, q) || (t !== 'shelter' && this.inAisle(dk.f, q))) return;
            if (t !== 'shelter' && dk.items.some((o) => o.t !== 'shelter' && overlapRect(q, o.q))) return;
            let cost = t === 'shelter' ? 0 : dk.items.reduce((s, o) => s + (o.t === 'shelter' ? 0 : o.q.w * o.q.h), 0) * 0.55;
            dk.items.forEach((o) => {
              const gap = gapRect(q, o.q);
              if ((NOISY[t] || []).indexOf(o.t) >= 0 || (NOISY[o.t] || []).indexOf(t) >= 0) cost += Math.max(0, 1.6 - gap) * 40 + Math.max(0, 6 - gap) * 0.8;
              if ((LIKES[t] || []).indexOf(o.t) >= 0) cost += Math.min(6, gap) * 1.5 - 4;
            });
            if (t === 'sleep' && !inModule('sleep', dk.m) && out.some((o) => o.t === 'sleep')) cost += 6;
            if (t === 'medical' && !inModule('hygiene', dk.m)) cost += 30;
            if (t === 'airlock') cost += (dk.m.hatch ? 0 : 25) + (dk.dk ? 8 : 0) + (dk.f.round ? 0 : (dk.f.L / 2 - q.x - q.w / 2) * 4);
            if (t === 'sleep' && dk.m.hatch && mods.length > 1) cost += 9;
            if (t === 'shelter') { const beds = dk.items.filter((o) => o.t === 'sleep'); cost += beds.length ? beds.reduce((s, o) => s + Math.hypot(q.x - o.q.x, q.y - o.q.y), 0) / beds.length * 6 : 80; }
            else if (!dk.f.round) cost += (dk.f.L / 2 - Math.abs(q.x) - q.w / 2) * 0.4;
            cost += r * 0.3;
            if (cost < low) { low = cost; best = { dk: dk, q: q, r: r }; }
          });
        }
      });
      if (best) { best.dk.items.push({ t: t, q: best.q }); out.push({ id: 'I' + (out.length + 1), t: t, m: best.dk.m.id, dk: best.dk.dk, x: best.q.x, y: best.q.y, r: best.r }); }
      else left.push(kind.name);
    });
    return { items: out, left: left };
  },

  // ---------- where the things outside go ----------
  bounds(mods) {
    const q = [1e9, 1e9, -1e9, -1e9];
    mods.forEach((m) => {
      const a = m.a * Math.PI / 180, L = m.o === 'standing' ? m.d : m.len;
      const hx = Math.abs(Math.cos(a)) * L / 2 + Math.abs(Math.sin(a)) * m.d / 2, hy = Math.abs(Math.sin(a)) * L / 2 + Math.abs(Math.cos(a)) * m.d / 2;
      q[0] = Math.min(q[0], m.x - hx); q[1] = Math.min(q[1], m.y - hy); q[2] = Math.max(q[2], m.x + hx); q[3] = Math.max(q[3], m.y + hy);
    });
    return mods.length ? q : [-5, -3, 5, 3];
  },

  externals(N, b, site) {
    const g = this.layoutBase(N, b), [x0, y0, x1, y1] = this.bounds(g.mods), cx = (x0 + x1) / 2, out = [];
    const add = (key, kind, x, y, label, n, top) => { const p = g.pos[key]; out.push({ key: key, kind: kind, x: p ? p[0] : +x.toFixed(1), y: p ? p[1] : +y.toFixed(1), label: label, n: n, top: top }); };
    const masts = Math.min(b.masts || 0, 10);
    for (let i = 0; i < masts; i++) add('mast' + i, 'mast', cx + (i - (masts - 1) / 2) * 7, y1 + 17, i === 0 ? 'Solar masts' : '', 1, site === 'mars' ? 5.6 : 11.6);
    for (let i = 0; i < Math.min(b.fission || 0, 4); i++) add('fission' + i, 'fission', x1 + 22 + i * 4, y0 - 12 - i * 7, 'Fission ' + (i + 1), 1, 6);
    if (b.batt) add('batt', 'battery', x0 - 8, y1 + 9, 'Batteries', Math.min(b.batt, 16), 2.4);
    if (b.rfc) add('rfc', 'rfc', x0 - 8, y1 + 1, 'Fuel cells', Math.min(b.rfc, 12), 3.2);
    if (b.rtg) add('rtg', 'rtg', x1 + 9, y1 + 8, 'RTGs', b.rtg, 2);
    if (b.area) add('radiator', 'radiator', cx, y0 - 12, 'Radiators ' + b.area + ' m²', Math.min(9, Math.ceil(b.area / 30)), 4.2);
    if (b.comms !== 'none') add('comms', 'comms', x0 - 10, y0 - 7, 'Earth antenna', 1, 6);
    if (b.crop !== 'none') add('crop', 'crop', x0 - 14, (y0 + y1) / 2 + 3, 'Greenhouse', ({ salad: 6, half: 12, full: 18 })[b.crop] || 6, 3.6);
    if (b.o2isru || b.ice) add('isru', 'isru', x0 - 20, y0 - 16, 'Resource plant', 1, 4);
    if (b.exit !== 'none') add('rover', 'rover', x1 + 9, y1 - 1, 'Rover', 1, 3);
    if (g.mods.length) add('lander', 'lander', x1 + 17, y1 + 15, 'Cargo lander', 1, 5.6);
    let spare = 0;
    this.kitUnits(g.kit).forEach((u) => {
      if (u.deck) return;
      const p = u.at || [+(cx - 12 + spare * 8).toFixed(1), +(y0 - 24).toFixed(1), 0];
      out.push({ key: u.key, kind: 'library', part: u.id, step: u.step || 'lib-' + u.id, x: p[0], y: p[1], a: p[2] || 0, label: u.i ? '' : u.name + (u.units * u.each > 1 ? ' × ' + u.units * u.each : ''), n: u.each, i: u.i, units: u.units, each: u.each, whole: u.whole, top: 4 });
      if (!u.at) spare++;
    });
    return out;
  },

  // The order a crew could put it up. Days and spacewalk hours are estimates.
  buildSteps(N, b) {
    const g = this.layoutBase(N, b), out = [], ext = this.externals(N, b, this.mission().siteId);
    const add = (key, label, days, eva) => out.push({ key: key, label: label, days: days, eva: eva });
    const has = (k) => ext.some((e) => e.key === k);
    for (let i = 0; i < Math.min(b.fission, 4); i++) add('fission' + i, 'Fission unit ' + (i + 1) + ' set down and started', 4, 8);
    for (let i = 0; i < Math.min(b.masts, 10); i++) add('mast' + i, 'Solar mast ' + (i + 1) + ' raised', 1, 4);
    if (has('batt')) add('batt', 'Batteries connected', 2, 6);
    if (has('rfc')) add('rfc', 'Fuel cells connected', 2, 6);
    if (has('rtg')) add('rtg', 'Radioisotope units set out', 1, 3);
    if (b.area) add('radiator', 'Radiators unfolded', 3, 12);
    g.mods.forEach((m, i) => {
      add('mod' + i, i === 0 ? 'M1 landed and levelled' : 'M' + (i + 1) + (m.type === 'inflatable' ? ' brought alongside and inflated' : m.mob ? ' driven into place' : ' brought alongside'), i ? 3 : 5, m.mob ? 4 : i ? 8 : 12);
      g.links.forEach((l, k) => { if (Math.max(l[0], l[1]) === i) add('link' + k, 'M' + (l[0] + 1) + ' and M' + (l[1] + 1) + ' joined by ' + (CONNS[l[2]] || CONNS.tunnel)[0].toLowerCase(), 1, 6); });
    });
    g.hatches.forEach((_, k) => add(k ? 'exit1' : 'exit0', k ? 'Second way out fitted' : 'First way outside fitted', 2, 8));
    if (g.mods.length) add('crew', 'Crew arrives and moves in', 1, 0);
    if (b.comms !== 'none') add('comms', 'Antenna pointed at Earth', 1, 4);
    if (b.crop !== 'none') add('crop', 'Greenhouse inflated and planted', 4, 8);
    if (b.o2isru || b.ice) add('isru', 'Resource plant started', 6, 16);
    this.kitUnits(g.kit).filter((u) => u.step && !u.i).forEach((u) => add(u.step, u.name + ' set out', 2, 6));
    if (b.cover && !b.mobile && g.mods.some((m) => !m.mob)) add('cover', 'Soil pushed over the roof, ' + b.cover + ' cm', Math.max(5, Math.round(b.cover / 2)), 10);
    if (g.items.length) add('fit', 'Inside: rooms and racks fitted out', 6, 0);
    return out;
  }
});

// key, name, colour, what it can do
const FLEET = {
  starship: { name: 'Starship HLS', color: '#8FC1FF', cap: 15, marsCap: 100, need: 10, crew: 4, land: true, ascend: true, ret: false, us: true, fits: 'Starship HLS', info: 'starship' },
  bm2: { name: 'Blue Moon Mk2', color: '#6FA0E0', cap: 30, need: 3, crew: 4, land: true, ascend: true, ret: false, us: true, fits: 'Blue Moon Mk2', info: 'bm2' },
  bm1: { name: 'Blue Moon Mk1', color: '#9BD3B0', cap: 3, need: 0, crew: 0, land: true, ascend: false, ret: false, us: true, fits: 'Blue Moon Mk1', info: 'bm1' },
  argonaut: { name: 'Argonaut', color: '#FFD45C', cap: 1.5, need: 0, crew: 0, land: true, ascend: false, ret: false, fits: 'Argonaut', info: 'argonaut' },
  lupex: { name: 'LUPEX', color: '#E6A0C4', cap: 0.35, need: 0, crew: 0, land: true, ascend: false, ret: false, fits: 'LUPEX class', info: 'lupex' },
  vikram: { name: 'Vikram class', color: '#C9A57A', cap: 0.026, need: 0, crew: 0, land: true, ascend: false, ret: false, info: 'vikram' },
  sls: { name: 'SLS + Orion', color: '#FF8A65', cap: 0, need: 0, crew: 4, land: false, ascend: false, ret: true, us: true, info: 'sls' },
  china: { name: 'Mengzhou + Lanyue', color: '#FF6B8A', cap: 0, need: 0, crew: 2, land: true, ascend: true, ret: true, china: true, info: 'china' },
  tanker: { name: 'Starship tankers', color: '#AEB8CC', tank: 'starship', info: 'starship' },
  gtank: { name: 'New Glenn tankers', color: '#8C96AC', tank: 'bm2', info: 'bm2' }
};
const STOPS = { leo: ['Low Earth orbit', 2], refuel: ['Refuel', 2], orbit: ['Go to orbit', 1], dock: ['Dock, move crew', 1], land: ['Land', 0], unload: ['Unload', 0], ascend: ['Lift off', 1], earth: ['Return to Earth', 3] };
const BATROW = [70, 170, 285, 400];


Object.assign(Component.prototype, {
  cleanDesign(v) {
    if (!v || typeof v !== 'object' || !Array.isArray(v.mods)) return null;
    const num = (x, lo, hi, d) => (typeof x === 'number' && isFinite(x) ? Math.max(lo, Math.min(hi, x)) : d), seen = {};
    const mods = v.mods.slice(0, 30).filter((m) => m && /^M\d{1,3}$/.test(m.id) && !seen[m.id] && (seen[m.id] = true)).map((m) => {
      const out = { id: m.id, type: has(SHELLS, m.type) ? m.type : 'rigid', o: m.o === 'standing' ? 'standing' : 'lying', d: num(m.d, 1.5, 12, 6), len: num(m.len, 1.5, 18, 10), x: num(m.x, -300, 300, 0), y: num(m.y, -300, 300, 0), a: num(m.a, -360, 360, 0), mob: m.mob === true, hatch: m.hatch === true };
      const part = typeof m.part === 'string' && libOf(m.part);
      if (part) Object.assign(out, { part: part.id, name: part.name, d0: num(m.d0, 0.5, 30, out.d), len0: num(m.len0, 0.5, 40, out.len) }, typeof m.mass0 === 'number' ? { mass0: num(m.mass0, 0, 500, 1) } : {}, typeof m.vol0 === 'number' ? { vol0: num(m.vol0, 0, 3000, 50) } : {});
      return out;
    });
    const list = (a, n) => (Array.isArray(a) ? a.slice(0, n) : []);
    const links = list(v.links, 80).filter((l) => l && has(seen, l.a) && has(seen, l.b) && l.a !== l.b).map((l) => ({ a: l.a, b: l.b, t: has(CONNS, l.t) ? l.t : 'tunnel' }));
    const items = list(v.items, 500).filter((i) => i && has(INT_OF, i.t) && has(seen, i.m)).map((i, k) => ({ id: 'F' + k, t: i.t, m: i.m, dk: Math.round(num(i.dk, 0, 7, 0)), x: num(i.x, -20, 20, 0), y: num(i.y, -20, 20, 0), r: i.r ? 1 : 0 }));
    // Walls first, because a door belongs to a wall or to a connector. A door in a wall gets its module and deck from the wall.
    const raw = list(v.structure, 200).filter((p) => p && has(STRUCTS, p.t)), walls = new Map(), gates = new Set(), joined = (a, b) => links.some((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a));
    raw.filter((p) => STRUCTS[p.t].is === 'wall' && has(seen, p.m)).forEach((p) => {
      if (walls.has(p.id)) return;
      const at = { x: num(p.x, -20, 20, 0), y: num(p.y, -20, 20, 0), x2: num(p.x2, -20, 20, 0), y2: num(p.y2, -20, 20, 0) }, len = Math.hypot(at.x2 - at.x, at.y2 - at.y);
      if (len >= SHORTEST) walls.set(p.id, { raw: p, len: len, part: Object.assign({ t: p.t, m: p.m, dk: Math.round(num(p.dk, 0, 7, 0)) }, at) });
    });
    const structure = raw.map((p) => {
      const s = STRUCTS[p.t], wall = walls.get(s.is === 'wall' ? p.id : p.on), turn = Math.round(num(p.r, 0, 3, 0));
      if (s.is === 'wall') return wall && wall.raw === p ? { old: p.id, part: wall.part } : null;
      if (s.is === 'door') {
        const size = { w: num(p.w, s.low[0], s.high[0], s.w), h: num(p.h, s.low[1], s.high[1], s.h), r: turn };
        if (p.link !== undefined) {
          if (!has(seen, p.m) || !has(seen, p.link) || !joined(p.m, p.link) || gates.has(p.m + '-' + p.link)) return null;
          gates.add(p.m + '-' + p.link);
          return { part: Object.assign({ t: p.t, m: p.m, link: p.link }, size) };
        }
        if (!wall) return null;
        const half = Math.min(size.w, wall.len) / 2;
        return { part: Object.assign({ t: p.t, m: wall.part.m, dk: wall.part.dk, on: p.on, at: num(p.at, half, wall.len - half, wall.len / 2) }, size) };
      }
      if (!has(seen, p.m)) return null;
      if (s.is === 'window') { // x and y: its place on the edge of the floor plan; up: from the floor to its middle
        const w = num(p.w, s.low[0], s.high[0], s.w);
        return { part: { t: p.t, m: p.m, dk: Math.round(num(p.dk, 0, 7, 0)), x: num(p.x, -20, 20, 0), y: num(p.y, -20, 20, 0), up: num(p.up, 0.3, 2.4, 1.5), w: w, h: p.t === 'round' ? w : num(p.h, s.low[1], s.high[1], s.h) } };
      }
      const dk = Math.round(num(p.dk, 0, 6, 0)), w = num(p.w, s.low[0], s.high[0], s.w);
      return { part: Object.assign({ t: p.t, m: p.m, dk: dk, x: num(p.x, -20, 20, 0), y: num(p.y, -20, 20, 0), r: turn, w: w, h: p.t === 'spiral' ? w : num(p.h, s.low[1], s.high[1], s.h) }, p.t === 'lift' ? { to: Math.round(num(p.to, dk + 1, 7, dk + 1)) } : {}) };
    }).filter(Boolean).map((x, k) => { x.id = 'S' + (k + 1); return x; }).map((x, k, all) => Object.assign({ id: x.id }, x.part, x.part.on !== undefined ? { on: all.find((w) => w.part.x2 !== undefined && w.old === x.part.on).id } : {}));
    const place = (id, p) => {
      if (KITDECK.indexOf(libOf(id).cats[0]) < 0) return Array.isArray(p) ? [num(p[0], -300, 300, 0), num(p[1], -300, 300, 0), num(p[2], -360, 360, 0)] : null;
      return p && has(seen, p.m) ? { m: p.m, dk: Math.round(num(p.dk, 0, 7, 0)), x: num(p.x, -20, 20, 0), y: num(p.y, -20, 20, 0), r: p.r ? 1 : 0 } : null;
    };
    const kit = list(v.kit, 80).filter((k) => k && libOf(k.id)).map((k) => Object.assign({ id: k.id, n: Math.round(num(k.n, 1, 40, 1)) }, Array.isArray(k.at) ? { at: k.at.slice(0, 40).map((p) => place(k.id, p)) } : {}));
    const pos = {};
    Object.keys(v.pos || {}).slice(0, 120).forEach((key) => { const p = v.pos[key]; if (/^[a-z]+\d{0,2}$/.test(key) && Array.isArray(p)) pos[key] = [num(p[0], -300, 300, 0), num(p[1], -300, 300, 0)]; });
    return { v: 1, sync: has(SHELLS, v.sync) ? v.sync : 'rigid', mods: mods, links: links, items: items, structure: structure, kit: kit, pos: pos, seq: Math.round(num(v.seq, 100, 100000, 100)) };
  },
  isMars() { return this.mission().siteId === 'mars'; },
  mission2() { const m = this.state.mission; return m && Array.isArray(m.flights) ? m : { flights: [] }; },
  nextStops(f, mars) {
    const v = FLEET[f.v], at = f.route.length ? f.route[f.route.length - 1] : 'start', ret = v.ret || (mars && f.v === 'starship');
    if (v.tank) return [];
    const list = { start: ['leo'], leo: (v.need ? ['refuel'] : []).concat(['orbit'], ret ? ['earth'] : []), refuel: ['orbit'], orbit: ['dock'].concat(v.land ? ['land'] : [], ret ? ['earth'] : []), dock: (v.land ? ['land'] : []).concat(ret ? ['earth'] : [], ['orbit']), land: ['unload'].concat(v.ascend ? ['ascend'] : []), unload: v.ascend ? ['ascend'] : [], ascend: ['dock'].concat(ret ? ['earth'] : []), earth: [] };
    return list[at] || [];
  },
  usualRoute(key, crewed, mars) {
    const v = FLEET[key];
    if (v.tank) return ['leo', 'refuel', 'earth'];
    if (key === 'sls') return ['leo', 'orbit', 'dock', 'earth'];
    if (key === 'china') return ['leo', 'orbit', 'land', 'ascend', 'earth'];
    const out = ['leo'].concat(v.need ? ['refuel'] : [], ['orbit']);
    if (!crewed) return out.concat(['land', 'unload']);
    if (mars) return out.concat(['land', 'ascend', 'earth']);
    return out.concat(['dock', 'land', 'ascend', 'dock']);
  },
  cargoList(c) {
    const pieces = this.masses(c.site, c.N, c.D, c.b).pieces, g = this.layoutBase(c.N, c.b), groups = [], by = {};
    pieces.forEach((p) => {
      let name = p.name, extra = false;
      if (name.indexOf('Chassis for ') === 0) { name = 'Module ' + name.slice(12); extra = true; }
      if (p.bulk) { const q = by[name] || (by[name] = { name: name, fn: p.fn, bulk: true, units: [] }); if (q.units.length === 0) groups.push(q); q.units.push(p.t); return; }
      if (extra && by[name]) { by[name].units[0] += p.t; return; }
      let q = by[name];
      if (!q) { q = by[name] = { name: name, fn: p.fn, bulk: false, units: [] }; groups.push(q); }
      q.units.push(p.t);
      const place = /^Module M(\d+)$/.exec(name); // the pieces are numbered by their place in the list, which differs from the id once a module was removed
      if (place && g.mods[place[1] - 1]) q.module = place[1] - 1;
    });
    groups.forEach((q) => {
      q.t = q.units.reduce((a, b) => a + b, 0);
      if (q.bulk) { const n = Math.ceil(q.t / 0.5 - 0.0001) || 1; q.units = Array(n).fill(q.t / n); } else q.units.sort((a, b) => b - a);
    });
    return { groups: groups, by: by, g: g, total: groups.reduce((a, q) => a + q.t, 0) };
  },
  load(f, list) { return Object.keys(f.cargo || {}).reduce((t, k) => { const q = list.by[k]; return t + (q ? q.units.slice(0, f.cargo[k]).reduce((a, b) => a + b, 0) : 0); }, 0); },
  // Tanker launches one flight of this vehicle needs before it leaves Earth orbit.
  needOf(key, mars) { const v = FLEET[key]; return v.need ? (mars ? 12 : v.need) : 0; },
  capOf(key, mars) { const v = FLEET[key]; return mars && v.marsCap ? v.marsCap : v.cap || 0; },
  waiting(flights, list) {
    const used = {};
    flights.forEach((f) => Object.keys(f.cargo || {}).forEach((k) => { used[k] = (used[k] || 0) + f.cargo[k]; }));
    const out = {};
    list.groups.forEach((q) => { out[q.name] = q.units.length - (used[q.name] || 0); });
    return out;
  },
  setFlights(flights, more) { this.setState(Object.assign({ mission: { flights: flights }, saveMsg: '', pdfUrl: null }, more || {})); },
  newId(flights) { return 1 + flights.reduce((t, f) => Math.max(t, f.id), 0); },
  addFlight(key) {
    const flights = this.mission2().flights.slice(), mars = this.isMars(), v = FLEET[key];
    const crewed = key === 'sls' || key === 'china'; // the others carry cargo until someone puts a crew on board
    const f = { id: this.newId(flights), v: key, route: this.usualRoute(key, crewed, mars), cargo: {}, crew: crewed ? Math.min(v.crew, this.mission().N) : 0, n: v.tank ? this.needOf(v.tank, mars) : 1 };
    flights.push(f);
    this.setFlights(flights, { fsel: f.id });
  },
  editFlight(id, fn) {
    const flights = this.mission2().flights.map((f) => (f.id === id ? Object.assign({}, f, { cargo: Object.assign({}, f.cargo), route: f.route.slice() }) : f));
    const f = flights.find((x) => x.id === id);
    if (!f) return;
    fn(f, flights);
    this.setFlights(flights);
  },
  // first(unit): these go on before the rest. Without it the heaviest go first.
  fill(f, left, list, mars, c, first) {
    const cap = this.capOf(f.v, mars);
    let t = this.load(f, list);
    const units = [];
    list.groups.forEach((q) => { for (let i = q.units.length - left[q.name]; i < q.units.length; i++) units.push({ q: q, t: q.units[i] }); });
    units.sort((a, b) => (first ? first(b) - first(a) : 0) || b.t - a.t);
    units.forEach((u) => {
      if (t + u.t > cap + 0.0005 || !this.lifts(f.v, u, list, mars)) return;
      f.cargo[u.q.name] = (f.cargo[u.q.name] || 0) + 1; left[u.q.name]--; t += u.t;
    });
  },
  takes(key, i, list, mars) {
    const one = list.g.m.all[i];
    if (mars) return one.packD <= 8 && one.hull + one.chassis <= 100;
    return one.fits.indexOf(FLEET[key].fits) >= 0;
  },
  // Can this vehicle land one unit { q: its group, t: tonnes } when nothing else is on board?
  lifts(key, u, list, mars) { return u.t <= this.capOf(key, mars) + 0.0005 && (u.q.module === undefined || this.takes(key, u.q.module, list, mars)); },
  // The units that no lander can bring down, each with the reason: { name, id (of a module), why }.
  stranded(list, mars) {
    const ships = Object.keys(FLEET).filter((k) => FLEET[k].land && this.capOf(k, mars) > 0 && (!mars || k === 'starship'));
    const big = ships.filter((k) => this.capOf(k, mars) >= 15), out = [];
    list.groups.forEach((q) => {
      if (ships.some((k) => this.lifts(k, { q: q, t: q.units[0] }, list, mars))) return;
      const one = q.module === undefined ? null : list.g.m.all[q.module], id = one ? list.g.mods[q.module].id : null, size = (v) => +v.toFixed(1) + ' m';
      const no = big.map((k) => {
        const [, , wide, long] = LANDERS.find((l) => l[0] === FLEET[k].fits), cap = this.capOf(k, mars), reasons = [];
        if (q.units[0] > cap + 0.0005) reasons.push('lands ' + cap + ' t at most');
        if (one && one.packD > wide + (mars ? 0 : 0.01)) reasons.push('takes ' + wide + ' m across at most');
        if (one && !mars && one.packL > long + 0.01) reasons.push('takes ' + long + ' m in length at most');
        return FLEET[k].name + ' ' + reasons.join(' and ');
      });
      out.push({ name: q.name + (id && q.name !== 'Module ' + id ? ' (' + id + ' on the site plan)' : ''), id: id, why: (one ? 'It is ' + this.tonnes(q.units[0]) + ', ' + size(one.packD) + ' across and ' + size(one.packL) + ' long when packed. ' : 'It is ' + this.tonnes(q.units[0]) + '. ') + no.join('; ') + '.' });
    });
    return out;
  },
  template(kind) {
    const c = this.current(), mars = c.site === 'mars', list = this.cargoList(c), flights = [];
    const add = (key, crewed, extra) => { const v = FLEET[key], f = Object.assign({ id: flights.length + 1, v: key, route: this.usualRoute(key, crewed, mars), cargo: {}, crew: 0, n: 1 }, extra); flights.push(f); return f; };
    const left = this.waiting([], list);
    const remaining = () => Object.keys(left).reduce((t, k) => t + left[k], 0);
    const cargoRun = (key, first) => {
      const v = FLEET[key], f = { id: 0, v: key, route: this.usualRoute(key, false, mars), cargo: {}, crew: 0, n: 1 };
      this.fill(f, left, list, mars, c, first);
      if (!Object.keys(f.cargo).length) return false;
      if (v.need) add(key === 'bm2' ? 'gtank' : 'tanker', false, { n: this.needOf(key, mars) });
      f.id = flights.length + 1; flights.push(f);
      return true;
    };
    const big = kind === 'commercial' ? 'bm2' : 'starship';
    if (kind === 'blank') return this.setFlights([], { fsel: null });
    if (kind === 'mixed' && !mars) ['lupex', 'argonaut', 'bm1'].forEach((k) => cargoRun(k));
    // What the lander of this plan cannot carry goes on the other large one, together with whatever else fits on that flight.
    const other = big === 'bm2' ? 'starship' : 'bm2', odd = (u) => Number(!this.lifts(big, u, list, mars) && this.lifts(other, u, list, mars));
    const oddLeft = () => list.groups.some((q) => left[q.name] > 0 && odd({ q: q, t: q.units[q.units.length - left[q.name]] }));
    if (!mars) for (let i = 0; i < 40 && oddLeft(); i++) if (!cargoRun(other, odd)) break;
    for (let i = 0; i < 40 && remaining(); i++) if (!cargoRun(big)) break;
    if (mars) {
      add('tanker', false, { n: 12 });
      add('starship', true, { crew: c.N });
    } else {
      for (let landed = 0; landed < c.N; landed += 4) {
        const n = Math.min(4, c.N - landed);
        add(big === 'bm2' ? 'gtank' : 'tanker', false, { n: FLEET[big].need });
        add(big, true, { crew: n });
        add('sls', true, { crew: n });
      }
    }
    this.setFlights(flights, { fsel: flights.length ? flights[0].id : null });
  },
  checks(c, flights, list) {
    const mars = c.site === 'mars', rows = [], row = (ok, name, detail) => rows.push({ ok: ok, name: name, detail: detail });
    const lands = (f) => f.route.indexOf('land') >= 0;
    const on = {};
    flights.forEach((f) => { if (lands(f)) Object.keys(f.cargo).forEach((k) => { on[k] = (on[k] || 0) + f.cargo[k]; }); });
    const landedT = list.groups.reduce((t, q) => t + q.units.slice(0, on[q.name] || 0).reduce((a, b) => a + b, 0), 0);
    const missing = list.groups.filter((q) => (on[q.name] || 0) < q.units.length).map((q) => q.name);
    row(!missing.length, 'Everything reaches the surface', missing.length ? this.tonnes(list.total - landedT) + ' still waiting: ' + missing.slice(0, 4).join(', ') + (missing.length > 4 ? ' and ' + (missing.length - 4) + ' more' : '') + '.' + this.stranded(list, mars).map((x) => ' ' + x.name + ' fits no lander. ' + x.why).join('') : this.tonnes(list.total) + ' landed.');
    const over = flights.filter((f) => !FLEET[f.v].tank && this.load(f, list) > this.capOf(f.v, mars) + 0.0005);
    row(!over.length, 'No lander is overloaded', over.length ? over.map((f) => 'Flight ' + (flights.indexOf(f) + 1) + ' (' + FLEET[f.v].name + ')').join(', ') + ' carries more than it can.' : 'All within capacity.');
    const tight = [];
    flights.forEach((f, i) => list.groups.forEach((q) => { if (q.module !== undefined && f.cargo[q.name] && !this.takes(f.v, q.module, list, mars)) tight.push(q.name + ' on flight ' + (i + 1)); }));
    row(!tight.length, 'Modules fit their cargo bays', tight.length ? tight.join(', ') + ': too heavy or too wide for that lander.' : 'Sizes checked against each lander (fairing sizes are estimates).');
    const pool = { starship: 0, bm2: 0 }, dry = [];
    flights.forEach((f, i) => {
      const v = FLEET[f.v];
      if (v.tank) { pool[v.tank] += f.n; return; }
      if (v.need && (f.route.indexOf('orbit') >= 0)) {
        const need = this.needOf(f.v, mars);
        if (f.route.indexOf('refuel') < 0 || pool[f.v] < need) dry.push('flight ' + (i + 1) + ' needs ' + need + ' tanker launches before it (' + (f.route.indexOf('refuel') < 0 ? 'and a Refuel step' : pool[f.v] + ' waiting') + ')');
        pool[f.v] = Math.max(0, pool[f.v] - need);
      }
    });
    row(!dry.length, 'Refuelled before leaving Earth orbit', dry.length ? dry[0].charAt(0).toUpperCase() + dry[0].slice(1) + (dry.length > 1 ? ', and ' + (dry.length - 1) + ' more.' : '.') : 'Tanker counts are estimates.');
    const usa = flights.some((f) => FLEET[f.v].us), cn = flights.some((f) => FLEET[f.v].china);
    row(!(usa && cn), 'Partners can legally work together', usa && cn ? 'US law (the Wolf Amendment) bars NASA from working with China. Pick one side.' : 'No barred pairing.');
    if (mars) {
      const other = flights.some((f) => f.v !== 'starship' && f.v !== 'tanker');
      row(!other, 'Vehicles that can reach Mars', other ? 'Only Starship is proposed for landing this much on Mars.' : 'Starship only. It has not flown to Mars.');
    }
    const crewLanders = flights.filter((f) => f.crew > 0 && lands(f)), down = crewLanders.reduce((t, f) => t + f.crew, 0);
    const carriers = flights.filter((f) => f.v === 'sls' && f.crew > 0 && f.route.indexOf('dock') >= 0), carried = carriers.reduce((t, f) => t + f.crew, 0);
    const problems = [];
    if (down < c.N) problems.push(down + ' of ' + c.N + ' reach the surface.');
    if (!mars) {
      const us = crewLanders.filter((f) => f.v !== 'china'), needRide = us.reduce((t, f) => t + f.crew, 0);
      if (needRide > carried) problems.push('Put ' + needRide + ' crew on SLS + Orion flights that dock in lunar orbit; ' + carried + ' are booked.');
      if (us.some((f) => f.route.indexOf('dock') < 0 || f.route.indexOf('dock') > f.route.indexOf('land'))) problems.push('The crew lander must dock with Orion before landing.');
      us.forEach((f) => { const at = flights.indexOf(f); if (carriers.length && !carriers.some((x) => flights.indexOf(x) > at)) problems.push('Launch the crew lander before Orion, so it is waiting in orbit.'); });
    }
    row(!problems.length, 'Crew reach the base', problems.length ? problems[0] : down + ' crew land.');
    const stuck = crewLanders.filter((f) => f.route.indexOf('ascend') < 0 || (mars && f.route.indexOf('earth') < 0) || (f.v === 'china' && f.route.indexOf('earth') < 0));
    const orionHome = carriers.every((f) => f.route[f.route.length - 1] === 'earth');
    const fuel = !mars || c.b.o2isru || c.b.ice;
    row(down > 0 && !stuck.length && orionHome && fuel, 'Crew can get home', !down ? 'No crew has landed yet.' : stuck.length ? 'The crew lander needs a way up' + (mars ? ' and back to Earth' : '') + ': add Lift off' + (mars || stuck[0].v === 'china' ? ' then Return to Earth' : '') + '.' : !orionHome ? 'Orion needs a Return to Earth step.' : !fuel ? 'Mars lift-off needs oxygen made on site: switch on a resource plant under Local resources.' : 'A way up and a way back are planned.');
    const firstCrew = flights.findIndex((f) => f.crew > 0 && lands(f)), late = flights.findIndex((f, i) => i > firstCrew && firstCrew >= 0 && lands(f) && Object.keys(f.cargo).length);
    row(firstCrew >= 0 && late < 0, 'Base is on the ground before the crew', firstCrew < 0 ? 'No crew landing yet.' : late >= 0 ? 'Flight ' + (late + 1) + ' lands cargo after the crew. Move it earlier.' : 'All cargo lands first.');
    const launches = flights.reduce((t, f) => t + (FLEET[f.v].tank ? f.n : f.v === 'china' ? 2 : 1), 0);
    return { rows: rows, passed: rows.filter((r) => r.ok).length, launches: launches, landed: landedT, total: list.total };
  },
  cleanMission(m) {
    if (!m || !Array.isArray(m.flights)) return null;
    const seen = {};
    return { flights: m.flights.slice(0, 80).filter((f) => f && has(FLEET, f.v)).map((f, i) => {
      const cargo = {};
      Object.keys(f.cargo || {}).slice(0, 80).forEach((k) => { if (typeof k === 'string' && k.length < 80 && !(k in Object.prototype) && typeof f.cargo[k] === 'number') cargo[k] = Math.max(0, Math.min(500, Math.round(f.cargo[k]))); });
      let id = Math.round(+f.id) || i + 1; while (seen[id]) id++; seen[id] = true;
      return { id: id, v: f.v, route: (Array.isArray(f.route) ? f.route : []).slice(0, 12).filter((x) => Object.prototype.hasOwnProperty.call(STOPS, x)), cargo: cargo, crew: Math.max(0, Math.min(8, Math.round(+f.crew) || 0)), n: Math.max(1, Math.min(30, Math.round(+f.n) || 1)) };
    }) };
  }
});
Component.prototype.current = function () { const s = this.state; return { site: s.site, N: s.crew, D: s.days, b: s.build }; };

// ================= Public functions. c = { site, crew, days, design, off } =================
const S = new Sim();
const use = (c) => { S.state = Object.assign(S.state, { site: c.site, crew: c.crew, days: c.days, build: c.design, off: c.off || {}, mission: { flights: c.flights || [] } }); return c; };
const cur = (c) => { use(c); return { site: c.site, N: c.crew, D: c.days, b: c.design }; };
const plain = (v) => JSON.parse(JSON.stringify(v));

export const SITES = S.sites();
export const SOURCES = S.sources();
export const FUNCTIONS = S.FNS();
export const VEHICLES = S.vehicles();
export const SHELL_TYPES = SHELLS;
export const CONNECTORS = CONNS;
export const INTERIOR = INT_OF;
export const STRUCTURE = STRUCTS;
export const BASE_PATTERNS = PATTERNS;
export const MARS_FLIGHTS = FLIGHTS;
export { LANDERS, FLEET, STOPS };
export const LIBRARY = { categories: LIB.CATS, tech: LIB.TECH, draw: LIB.draw, params: LIB.paramsFor, size: LIB.solve, tone: LIB.TONE, tagTone: LIB.TAGTONE };
export const format = { tonnes: (t) => S.tonnes(t), number: (n) => S.fmt(n) };

export const emptyDesign = () => S.empty();
export const presets = (site, crew, days) => S.presets(site, crew, days);
export const simulate = (c) => { use(c); return S.sim(c.site, c.crew, c.days, c.design, c.off || {}); };
export const mass = (c) => { use(c); return S.masses(c.site, c.crew, c.days, c.design); };
export const status = (fnId, c, result) => S.status(fnId, c.site, c.crew, c.days, c.design, result);
export const review = (c, result) => { use(c); return S.review(c.site, c.crew, c.days, c.design, result); };
export const failureTest = (c) => { use(c); return S.failureTest(c.site, c.crew, c.days, c.design); };
export const lifeSupportLoop = (c, result) => S.loopData(c.crew, c.design, result.plan);
export const marsFlightDose = (days) => S.flightDose(days);

// The layout: every module, link, outside item and interior item, with positions in metres.
export const layout = (c) => S.layoutBase(c.crew, c.design);
export const moduleSpec = (c) => S.modSpec(c.crew, c.design);
export const oneModule = (m) => S.modOne(m);
export const exits = (c) => S.egress(c.crew, c.design);
export const outsideItems = (c) => { use(c); return S.externals(c.crew, c.design, c.site); };
// Every piece of the library equipment in a kit list: [{key,id,name,i,units,each,whole,deck,step,at}].
export const libraryUnits = (kit) => S.kitUnits(kit);
export const interiorNeeds = (c) => S.needs(c.crew, c.design, S.layoutBase(c.crew, c.design));
export const autoArrange = (c) => S.autoArrange(c.crew, c.design);
export const layoutScore = (c) => S.layoutScore(c.crew, c.design);
// Height from one deck of a module to the next (m), and the estimated mass (t) of one part of the interior structure.
export const deckStep = (m) => S.deckStep(m);
// structure: the whole list, so that a wall is counted without the doors in it.
export const structureMass = (part, m, structure) => S.structMass(part, m, structure);
export const wallHeight = (m) => S.wallHeight(m);
export const floorOf = (m) => S.floorOf(m);
export const itemRect = (item) => S.rectOf(item);
export const fitsFloor = (floor, item) => S.fitsFloor(floor, S.rectOf(item));
export const inWalkway = (floor, item) => S.inAisle(floor, S.rectOf(item));
export const buildSteps = (c) => { use(c); return S.buildSteps(c.crew, c.design); };
// An editable copy of the automatic layout, to store in design.design before the user moves things.
export const editableLayout = (c) => {
  const g = S.layoutBase(c.crew, c.design);
  return plain({ v: 1, sync: c.design.shell, mods: g.mods, links: g.links, items: g.items, structure: g.structure, kit: g.kit || [], pos: g.pos || {}, seq: 100 });
};

// Mission (bat chart).
export const nextStops = (flight, site) => S.nextStops(flight, site === 'mars');
export const usualRoute = (vehicle, crewed, site) => S.usualRoute(vehicle, crewed, site === 'mars');
export const tankersNeeded = (vehicle, site) => S.needOf(vehicle, site === 'mars');
export const capacity = (vehicle, site) => S.capOf(vehicle, site === 'mars');
export const cargo = (c) => S.cargoList(cur(c));
export const flightLoad = (flight, cargoList) => S.load(flight, cargoList);
export const stillWaiting = (flights, cargoList) => S.waiting(flights, cargoList);
export const missionTemplate = (c, kind) => { use(c); S.template(kind); return S.state.mission.flights; };
export const addFlight = (c, flights, vehicle) => { use(Object.assign({}, c, { flights: flights })); S.addFlight(vehicle); return S.state.mission.flights; };
export const fillFlight = (c, flights, id) => {
  const list = cargo(c), copy = plain(flights), f = copy.find((x) => x.id === id);
  if (f) S.fill(f, S.waiting(copy, list), list, c.site === 'mars', cur(c));
  return copy;
};
// The pieces of the base that no lander can bring down: [{ name, id (the module on the site plan, or null), why }].
export const stranded = (c) => S.stranded(cargo(c), c.site === 'mars');
export const missionChecks = (c, flights) => S.checks(cur(c), flights, cargo(c));

// Save and open. No accounts: the whole design is one JSON file.
export const saveData = (c, name, note) => ({ v: 2, s: c.site, c: c.crew, d: c.days, b: c.design, n: name || 'My habitat', t: note || '', m: { flights: c.flights || [] } });
export const openData = (data) => {
  const one = new Sim();
  if (!one.loadData(data)) return null;
  const s = one.state, m = one.cleanMission(data.m || data.mission); // the first version of the app called it mission
  return { site: s.site, crew: s.crew, days: s.days || one.sites()[s.site].days, design: s.build, name: s.name, note: s.note, flights: m ? m.flights : [] };
};

// A small PDF writer. blocks: [{t:'title'|'sub'|'head'|'text'|'note', s}, {t:'image', img:{w,h,data}}]; data is a JPEG as a binary string.
export const makePdf = (blocks, jpeg) => S.makePdf(blocks, jpeg);
