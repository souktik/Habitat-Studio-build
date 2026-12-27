class Component extends DCLogic {
state = { step: null, site: null, crew: null, days: null, build: null, fn: null, tab: null, seen: {}, answers: {}, src: null, ang: 45, zoom: 1, px: 0, py: 0, day: null, playing: false, off: {}, name: 'My habitat', note: '', png: null, codeIn: '', codeMsg: '', veh: 'starship', fleet: null, ride: 'us' };

componentWillUnmount() { this.stop(); if (this.watch) this.watch.disconnect(); }
svgRef = (el) => {
  if (this.watch) { this.watch.disconnect(); this.watch = null; }
  if (!el || typeof ResizeObserver !== 'function') return;
  this.watch = new ResizeObserver((list) => {
    const r = list[0].contentRect, old = this.state.size;
    if (r.width > 50 && r.height > 50 && (!old || Math.abs(old.w - r.width) > 6 || Math.abs(old.h - r.height) > 6)) this.setState({ size: { w: r.width, h: r.height } });
  });
  this.watch.observe(el);
};
stop() { if (this.timer) { clearInterval(this.timer); this.timer = null; } }
zoomBy(k) { this.setState((s) => ({ zoom: Math.min(4, Math.max(0.6, s.zoom * k)) })); }
fmt(n) { return Math.round(n).toLocaleString('en-US'); }
tonnes(n) { return n >= 100 ? this.fmt(n) + ' t' : n >= 1 ? n.toFixed(1) + ' t' : Math.round(n * 1000) + ' kg'; }

sites() {
  return {
    pole: { name: 'Moon south pole', line: 'Low Sun. Shadows last days.', coords: '89.5° S, 223° E', img: '/_blob/b71ce2f8be5391a7b3053b202256be3c', alt: 'Orbital image of the sunlit ridge beside Shackleton crater', credit: 'LROC QuickMap (NASA/GSFC/Intuitive Machines)', days: 180, soil: '#141A29', grid: '#2A3346', edge: '#39435A' },
    equator: { name: 'Moon equator', line: 'Flat ground. Night lasts 354 hours.', coords: '0.7° N, 23.4° E', img: '/_blob/507c0a18aeb67c2dd837b6be27cadead', alt: 'Orbital image of a flat dark plain with small craters', credit: 'LROC QuickMap (NASA/GSFC/Intuitive Machines)', days: 180, soil: '#1A1C22', grid: '#353842', edge: '#484C58' },
    mars: { name: 'Mars plain', line: 'Long stay. Dust storms. Thin CO₂ air.', coords: '4.5° N, 135.7° E', img: '/_blob/3f0c0f47b9e8fbeb55849d2a0143bb26', alt: 'Orbital image of a smooth Martian plain with a winding ridge', credit: 'Mars QuickMap (NASA/JPL/MSSS/Esri)', days: 500, soil: '#2A1712', grid: '#4A2C22', edge: '#66402F' }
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
panel(id, site, N, D, b, R, edit) {
  const p = R.plan, mars = site === 'mars', f = (n) => this.fmt(n), on = (c) => c ? 'on' : '';
  const list = (title, key, opts, sub) => ({ isList: true, title: title, sub: sub || '', options: opts.map((o) => ({ label: o[1], sub: o[2] || '', cls: on(b[key] === o[0]), pressed: b[key] === o[0] ? 'true' : 'false', pick: () => edit(id, { [key]: o[0] }) })) });
  const row = (title, key, opts, sub) => Object.assign(list(title, key, opts, sub), { isList: false, isRow: true });
  const step = (title, key, inc, max, unit, sub, big) => ({ isStep: true, title: title, sub: sub, value: Number.isInteger(b[key]) ? f(b[key]) : b[key].toFixed(1), unit: unit, hasBig: !!big,
    down: () => edit(id, { [key]: Math.max(0, +(b[key] - inc).toFixed(2)) }), up: () => edit(id, { [key]: Math.min(max, +(b[key] + inc).toFixed(2)) }),
    down2: () => edit(id, { [key]: Math.max(0, b[key] - (big || 0)) }), up2: () => edit(id, { [key]: Math.min(max, b[key] + (big || 0)) }), bigDown: '−' + big, bigUp: '+' + big });
  const fig = (text, value, tag, src) => ({ text: text, value: value, tag: this.tagName(tag), tcls: tag, key: src, t: tag });
  const note = (t) => ({ isNote: true, title: t });
  let c = [], g = [];
  if (id === 'shell') {
    c = [list('Type of shell', 'shell', [['rigid', 'Rigid modules', 'Metal and proven. Heavier.'], ['inflatable', 'Inflatable', 'Packs small. Lighter per room.'], ['telescopic', 'Telescoping', 'Slides open. Shorter to launch.']]),
      step('Room per person', 'hv', 1, 80, 'm³', 'Your choice. Suggested: ' + (D > 180 ? '50 m³ or more for a stay this long' : 'at least 29 m³'), 10),
      note('Add, move and join modules in the Design studio tab, above the model.'),
      list('Air inside', 'atm', [['earth', '101 kPa · 21% oxygen', 'Like home. Long wait before spacewalks.'], ['low', '57 kPa · 34% oxygen', 'Quick spacewalks. Higher fire risk.']])];
    g = [fig('Rigid shell', '66.7 kg/m³', 'P', 'bvad'), fig('Inflatable shell', '28.1 kg/m³', 'P', 'bvad'), fig('Minimum room, crew of 4', '29 m³ each', 'P', 'bvad'), fig('Pressurised vs free room', '÷ 0.6', 'E', 'est'), fig('Exploration air', '57 kPa · 34%', 'P', 'atm')];
  }
  if (id === 'rad') {
    c = [list('Storm shelter', 'shelter', [[false, 'None'], [true, 'Water wall around the bunks', this.tonnes(2.304 * N / 4) + ' of water']]),
      row('Soil on the roof', 'cover', [[0, 'None'], [7, '7 cm'], [30, '30 cm'], [60, '60 cm']]),
      note('Steady dose now: ' + (mars ? { 0: 0.64, 7: 0.46, 30: 0.49, 60: 0.42 } : { 0: 0.84, 7: 0.6, 30: 0.65, 60: 0.55 })[b.cover] + ' mSv a day, about ' + f(R.dose) + ' mSv over ' + D + ' days.')];
    g = mars ? [fig('Mars surface, no cover', '0.64 mSv/day', 'P', 'rad'), fig('With soil cover (Moon ratios)', '0.42–0.49', 'E', 'est'), fig('Career limit', '600 mSv', 'P', 'limit'), fig('Shelter water, crew of 4', '2.3 t', 'P', 'bvad')]
      : [fig('No cover', '0.84 mSv/day', 'P', 'gcr'), fig('7 / 30 / 60 cm of soil', '0.60 / 0.65 / 0.55', 'P', 'gcr'), fig('Soil that stops storms', 'over 1.3 cm', 'P', 'gcr'), fig('Career limit', '600 mSv', 'P', 'limit'), fig('Shelter water, crew of 4', '2.3 t', 'P', 'bvad'), fig('Measured on the Moon (another unit)', '1.37 mSv/day', 'P', 'change')];
  }
  if (id === 'heat') {
    c = [step('Radiator area', 'area', 10, 800, 'm²', 'Needs ' + Math.ceil(p.Q / p.rej / 10) * 10 + ' m² or more here', 50),
      list('Cooling', 'cooling', [['pumped', 'Pumped fluid loop', 'Full radiator output. Pumps draw 0.5 kW and can fail.'], ['passive', 'Passive: heat pipes', 'No pumps. Sheds about 60% as much (estimate).']]),
      list('Insulation blankets (heat shield)', 'mli', [[false, 'Off'], [true, 'On', 'Keeps the Sun out and warmth in']]),
      note('Heat now: ' + p.Q.toFixed(1) + ' kW. Radiators shed ' + p.cap.toFixed(1) + ' kW.')];
    g = [fig('Radiator sheds here', Math.round(p.rej * 1000) + ' W/m²', 'E', 'est'), fig('Radiator mass', '10 kg/m²', 'E', 'est'), fig('Body heat per person', '137 W', 'K', 'calc'), fig('Every watt you use', 'becomes heat', 'K', 'calc')];
  }
  if (id === 'power') {
    c = [step('Solar masts', 'masts', 1, 30, '', mars ? 'About 2 kW each, averaged over day and night' : '10 kW each, when the Sun is up', 0),
      step('Battery units', 'batt', 1, 40, '', '250 kWh each, about 2.2 t', 5),
      step('Fission units', 'fission', 1, 8, '', '40 kW each, under 6 t. Works in the dark.', 0),
      step('Regenerative fuel cells', 'rfc', 1, 20, '', '500 kWh each, about 2.4 t (estimate). Stores sunlight as hydrogen and oxygen; returns about half.', 0),
      step('Radioisotope generators', 'rtg', 1, 40, '', '0.11 kW each, 45 kg. Steady, day and night.', 0),
      note('Everything draws ' + p.total.toFixed(1) + ' kW. Life support alone: ' + p.ess.toFixed(1) + ' kW.')];
    g = [fig('Solar mast, 10 kW', '0.4 t', 'R', 'vsat'), fig('Fission unit', '40 kW', 'P', 'fsp'), fig('Fission unit mass', 'under 6 t', 'P', 'fspm'), fig('Battery cells', '100–150 Wh/kg', 'P', 'bvad'), fig('Longest dark here', mars ? '12 h + storms' : site === 'pole' ? '3–5 days' : '354 h', 'P', site === 'pole' ? 'light' : 'night'), fig('Base loads', p.ess.toFixed(1) + ' kW', 'E', 'est')];
    if (mars) g.push(fig('Mars mast output', '2 kW average', 'E', 'est'));
  }
  if (id === 'air') {
    c = [list('How the air is cleaned and refilled', 'air', [['none', 'None'], ['stored', 'Tanks and CO₂ canisters', 'Simple. Everything is carried.'], ['regen', 'Regenerating racks', p.racks ? p.racks + ' racks, ' + (2.1 * p.racks).toFixed(1) + ' kW' : 'Make oxygen from water and CO₂']]),
      ...(b.air === 'regen' ? [list('CO₂ capture', 'capture', [['sieve', 'Molecular sieve', 'Keeps CO₂ for a reactor. 2.1 kW a rack.'], ['amine', 'Amine swing bed', 'Lighter, 1.6 kW (estimate). Vents CO₂ and water.']]),
        ...(b.capture === 'amine' ? [] : [list('CO₂ reactor', 'reduce', [['none', 'None', 'All electrolysis water is lost'], ['sabatier', 'Sabatier', 'Gets back about half. Vents methane.'], ['bosch', 'Bosch', 'Gets back most. Makes carbon. Not flown.']])])] : []),
      step(b.air === 'regen' ? 'Reserve oxygen' : 'Oxygen and canisters carried', 'airDays', 30, 540, 'days', b.air === 'regen' ? 'For when the racks stop: 30 or more' : 'Needs ' + (D + 30) + ' or more (stay + margin)', 90)];
    g = [fig('Oxygen breathed', '0.84 kg/person/day', 'P', 'bvad'), fig('CO₂ breathed out', '1.01 kg/person/day', 'P', 'bvad'), fig('One rack makes', '2.5 kg O₂/day, 2.1 kW', 'P', 'acls'), fig('Oxygen won back from CO₂', 'about 47%', 'P', 'o2rec'), fig('Canisters, per person', '1.5 kg/day', 'E', 'est'), fig('Rack mass', '0.75 t', 'E', 'est')];
  }
  if (id === 'water') {
    const draw = p.ice ? 0 : 2.9 * N * (1 - p.rec) + (b.air === 'regen' ? 0.5 * N : 0);
    c = [list('Recycling', 'rec', [['none', 'None', 'Use once'], ['r93', '93%', 'Distiller and filters'], ['r98', '98%', 'Adds a brine processor']]),
      step('Water stored', 'waterT', 0.5, 60, 't', p.ice ? 'The ice plant covers daily use' : 'Needs about ' + Math.ceil((draw * D + 2.9 * N * 20) / 500) / 2 + ' t (with a 20-day breakdown)', 5),
      note('Net use now: ' + f(draw) + ' kg a day.' + (b.air === 'regen' ? ' The air racks split some of it into oxygen.' : ''))];
    g = [fig('Water used', '2.9 kg/person/day', 'P', 'logi'), fig('Station recovery', '93–94%, then 98%', 'P', 'water'), fig('Hygiene supplies', '0.59 kg/person/day', 'P', 'logi'), fig('Recycler mass', '1.4 t', 'E', 'est')];
  }
  if (id === 'food') {
    c = [list('Grow food (area per person)', 'crop', [['none', 'No crops'], ['salad', 'Salad bed, 2 m²', 'Fresh greens. About 4% of food.'], ['half', 'Half your food, 25 m²'], ['full', 'Nearly all your food, 50 m²']]),
      step('Packaged food carried', 'foodDays', 30, 540, 'days', 'Needs ' + Math.ceil((D * (1 - p.grow) + 60 * p.grow) / 30) * 30 + (p.area ? ' (with a crop failure)' : ' for this stay'), 90),
      note(p.area ? p.area + ' m² of crops draws ' + (p.area * 0.69).toFixed(0) + ' kW and weighs ' + this.tonnes(p.area * 0.1015) + '.' : 'Packaged food for this stay weighs ' + this.tonnes(2.36 * N * D / 1000) + '.')];
    g = [fig('Packaged food as shipped', '2.36 kg/person/day', 'P', 'logi'), fig('Area for one person’s oxygen', '20–25 m²', 'P', 'wheeler'), fig('Area for one person’s food', 'about 50 m²', 'P', 'wheeler'), fig('Lights and pumps', '0.69 kW/m²', 'K', 'dlr'), fig('Growing hardware', '101.5 kg/m²', 'P', 'bvad')];
  }
  if (id === 'exit') {
    c = [list('Way outside', 'exit', [['none', 'None'], ['airlock', 'Airlock', '6.1 t. Some dust comes in.'], ['suitport', 'Suitport', 'About 1.5 t. Suits stay outside.']])];
    g = [fig('Station airlock', '6,064 kg · 34 m³', 'P', 'quest'), fig('Suitport mass', '1.5 t', 'E', 'est'), fig('Spacesuit', '150 kg each', 'E', 'est'), fig('Prebreathe from Earth air', 'about 4 h', 'P', 'preb')];
  }
  if (id === 'fire') {
    c = [list('Fire protection', 'fire', [['none', 'None'], ['kit', 'Detectors, extinguishers, masks'], ['hard', 'The kit plus flame-resistant fit-out', 'Needed with 34% oxygen']])];
    g = [fig('Exploration air', '34% oxygen', 'P', 'atm'), fig('Subsystems needing new materials', 'about 70%', 'P', 'flam'), fig('Kit / full fit-out mass', '0.1 / 0.35 t', 'E', 'est')];
  }
  if (id === 'med') {
    c = [list('Medical care', 'med', [['none', 'None'], ['first', 'First aid and exercise machines', mars ? 'Cannot operate' : 'Serious cases fly home'], ['bay', 'Medical bay that can do surgery', '1.8 t and 0.8 kW']])];
    g = [fig('Exercise a day', '0.5 h cardio + 1 h strength', 'P', 'bvad'), fig('Kit / medical bay mass', '0.3 / 1.8 t', 'E', 'est'), fig('Signal delay to Earth', mars ? '3–22 minutes' : '1.3 seconds', 'K', 'calc')];
  }
  if (id === 'comms') {
    c = [list('Link to Earth', 'comms', [['none', 'None'], ['earth', 'Antenna to Earth', 'Storm warnings and doctors'], ['relay', 'Antenna plus relay satellite', 'Covers times Earth is hidden']])];
    g = [fig('One-way delay', mars ? '3–22 minutes' : '1.3 seconds', 'K', 'calc'), fig('Antenna / with relay', '0.1 / 0.6 t', 'E', 'est')];
  }
  if (id === 'isru') {
    c = [list(mars ? 'Oxygen from Mars air' : 'Oxygen from Moon soil', 'o2isru', [[false, 'Off'], [true, 'On', '1.5 t, ' + (25 * 0.84 * N / 24).toFixed(1) + ' kW']]),
      site === 'equator' ? note('No water ice has been found to mine at this equator site.') : list('Water from ice', 'ice', [[false, 'Off'], [true, 'On', '2 t, 5 kW']])];
    g = mars ? [fig('MOXIE test on Mars', '122 g O₂', 'R', 'moxie'), fig('Plant mass and power', '1.5–2 t', 'E', 'est')] : [fig('Oxygen in lunar soil', 'about 45%', 'P', 'rego'), fig('Water in one polar crater', '5.6 ± 2.9%', 'P', 'lcross'), fig('Plant power', '25 kWh per kg O₂', 'E', 'est'), fig('Plant mass', '1.5–2 t', 'E', 'est')];
  }
  return { controls: c, figs: g };
}

// How each function works: numbered steps that sit on the 3D model.
lesson(id, site, b, p) {
  const mars = site === 'mars';
  const L = {
    shell: { lead: 'Inside is 57–101 kPa of air pressure. Outside is almost nothing, so every wall is pushed outward.',
      steps: ['A pressure wall holds the air: metal in rigid modules, layers of strong fabric in inflatables.', 'An outer bumper breaks up tiny meteoroids before they reach the wall.', 'Insulation sits between the two.', 'Rounded ends spread the push evenly, so no corner takes it all.'],
      nodes: [[0, 40, 48], [36, 0, 90], [-36, 24, 78], [86, 0, 48]], real: 'Rigid: space station modules. Inflatable: the BEAM room on the station since 2016.', key: 'beam',
      q: 'Why are habitats rounded?', options: ['They look modern', 'Pressure spreads evenly', 'They block radiation'], right: 1, explain: 'A curved wall carries pressure without weak corners.' },
    rad: { lead: 'Two kinds of radiation: a steady drizzle of cosmic rays, and sudden floods from solar storms.',
      steps: ['Cosmic rays arrive all the time and are hard to stop.', 'Solar storms arrive suddenly and last hours to days.', 'A water wall around the bunks makes a storm shelter.', 'Soil on the roof cuts both, up to a point.'],
      nodes: [[-70, -10, 184], [50, -20, 184], [53, 31, 52], [-20, 0, 116]], real: mars ? 'The surface dose was measured by NASA’s Curiosity rover.' : 'The surface dose was measured by China’s Chang’e 4 lander.', key: mars ? 'rad' : 'change',
      q: 'Why can a little more soil sometimes raise the dose?', options: ['Soil is radioactive', 'Cosmic rays make new particles inside it', 'Soil reflects sunlight'], right: 1, explain: 'Fast particles break atoms in the soil and throw out more particles.' },
    heat: { lead: 'Every watt you use ends up as heat, and it can only leave as infrared light.',
      steps: ['A water loop picks up heat indoors.', 'It passes the heat to a second loop outside.', 'Radiator panels shine the heat away.', 'Insulation blankets keep the Sun’s heat out and cabin warmth in.'],
      nodes: [[-34, -16, 62], [0, -36, 92], [12, -100, 62], [0, 40, 78]], real: 'The space station uses ammonia loops and large radiator wings.', key: 'calc',
      q: 'Why do crop lights make cooling hard?', options: ['They make dust', 'Nearly all their power ends up as heat', 'They block the radiators'], right: 1, explain: 'Light absorbed by leaves and walls becomes heat.' },
    power: { lead: 'Stored energy (kWh) ÷ power drawn (kW) = how many hours you last.',
      steps: [mars ? 'Solar panels make power by day. Dust storms dim them for weeks.' : 'A tall mast catches the low Sun.', 'Spare power charges the batteries.', 'In the dark, life support runs off the batteries.', 'A fission reactor makes power day and night.'],
      nodes: [[-140, -55, 98], [-30, 0, 16], [-34, -16, 66], [-205, 90, 84]], real: 'Tall lunar masts and a 40 kW surface reactor are designs in development.', key: 'fsp',
      q: 'You store 500 kWh and draw 10 kW. How long do you last?', options: ['5 hours', '50 hours', '500 hours'], right: 1, explain: '500 kWh ÷ 10 kW = 50 h.' },
    air: { lead: 'Each person breathes about 0.84 kg of oxygen and gives out 1.01 kg of CO₂ a day.',
      steps: ['The crew breathe out CO₂.', 'Beds trap the CO₂ (racks reuse the beds; canisters are thrown away).', 'A Sabatier reactor joins CO₂ with hydrogen to make water and methane.', 'Electricity splits water into oxygen to breathe and hydrogen to reuse.'],
      nodes: [[53, 18, 46], [-57, -16, 66], [-34, -16, 62], [-35, 18, 58]], real: 'ESA’s closed-loop rack and NASA’s oxygen generator, both on the station.', key: 'acls',
      q: 'What limits how much oxygen comes back from CO₂ today?', options: ['Hydrogen is lost as methane', 'CO₂ is too hot', 'The filters are too small'], right: 0, explain: 'Vented methane takes hydrogen with it, so only about half returns.' },
    water: { lead: 'Each person uses about 2.9 kg of water a day for drinking, food and washing.',
      steps: ['Moisture from the air and urine are collected.', 'A still boils the water off at low pressure, then filters clean it.', 'A brine processor gets more water from what is left.', 'Clean water waits in tanks.'],
      nodes: [[53, 18, 46], [-8, -16, 64], [12, -17, 60], [22, 19, 58]], real: 'The station’s water recovery system.', key: 'water',
      q: 'What does the brine processor add?', options: ['More water from the leftovers', 'Oxygen', 'A spare tank'], right: 0, explain: 'It lifts recovery from about 94% to 98%.' },
    food: { lead: 'Packaged food is heavy. Plants are hungry for light.',
      steps: ['LED lamps give the light.', 'Roots get water and nutrients.', 'Plants give food and oxygen and take in CO₂.', 'Packaged food covers the rest.'],
      nodes: [[118, 0, 62], [136, 0, 14], [158, 0, 38], [44, -17, 52]], real: 'Salad plants grow on the station; Germany’s EDEN greenhouse ran in Antarctica.', key: 'wheeler',
      q: 'Why not grow all the food?', options: ['Plants cannot grow in space', 'Light and cooling power get very large', 'It breaks the water recycler'], right: 1, explain: 'About 35 kW per person just for the lamps and pumps.' },
    exit: { lead: 'Every trip outside risks losing air and bringing dust in.',
      steps: ['The crew suit up.', 'An airlock pumps its air back inside before the outer door opens.', 'A suitport leaves the suit outside: you climb out through its back.', 'Filters catch the dust that gets in.'],
      nodes: [[-140, 24, 40], [-124, 0, 88], [-108, -24, 70], [-57, -16, 66]], real: 'Apollo crews found Moon dust wearing suit joints and seals.', key: 'quest',
      q: 'Why leave spacesuits outside on a suitport?', options: ['To charge them', 'To keep dust out of the cabin', 'To save water'], right: 1, explain: 'The dusty side never comes indoors.' },
    fire: { lead: 'In a sealed cabin, smoke has nowhere to go.',
      steps: ['Smoke detectors raise the alarm.', 'The crew put on masks.', 'Cut the power to the rack and use an extinguisher.', 'Filters scrub the smoke out of the air.'],
      nodes: [[-12, 0, 82], [53, 18, 56], [-8, -16, 66], [-57, -16, 66]], real: 'NASA is re-testing materials for 34% oxygen cabins.', key: 'flam',
      q: 'Why is fire riskier at 34% oxygen?', options: ['Flames spread faster', 'Smoke is thicker', 'Water stops working'], right: 0, explain: 'More oxygen in the mix lets ordinary materials burn more readily.' },
    med: { lead: mars ? 'From Mars, home is months away. Care has to happen here.' : 'From the Moon, home is days away. Some care can wait for Earth, some cannot.',
      steps: ['Regular checks with ultrasound and monitors.', 'Treat on site, with advice from doctors on Earth.', 'Exercise every day to protect muscle and bone.', mars ? 'Surgery needs its own space, power and sterile kit.' : 'In an emergency: operate here, or fly home.'],
      nodes: [[4, 12, 60], [18, 12, 64], [44, 18, 44], [62, 18, 44]], real: 'Station crews exercise daily; surgery has not yet been done on a crew in space.', key: 'bvad',
      q: 'Why can’t doctors on Earth steer surgery on Mars live?', options: ['Signals take minutes each way', 'They cannot see Mars', 'Radio stops at night'], right: 0, explain: 'A 3–22 minute delay each way rules out real-time control.' },
    comms: { lead: 'Storm warnings and medical advice arrive by radio.',
      steps: ['A dish points at Earth.', 'A relay satellite covers the times Earth is hidden.', 'Solar observers send a warning when a storm starts.', 'Signals take time: seconds from the Moon, minutes from Mars.'],
      nodes: [[176, -96, 78], [60, -60, 196], [120, -80, 150], [20, -20, 92]], real: 'Deep space antennas on Earth, and relay orbiters at the Moon and Mars.', key: 'calc',
      q: 'About how long does a signal take from the Moon to Earth?', options: ['1.3 seconds', '13 minutes', '13 hours'], right: 0, explain: 'Light covers the 384,000 km in about 1.3 s.' },
    isru: { lead: 'Making things from local material means launching less.',
      steps: mars ? ['A plant takes in the thin CO₂ air.', 'Electricity splits CO₂ into oxygen.', 'Buried ice is dug up and heated.', 'The vapour is collected as water.'] : ['A rover digs up soil.', 'A reactor pulls the oxygen out of the minerals.', 'Ice from shadowed craters is heated.', 'The vapour is collected as water.'],
      nodes: [[-232, -40, 12], [-196, -40, 40], [-176, -112, 10], [-196, -40, 62]], real: mars ? 'NASA’s MOXIE made oxygen on Mars in tests.' : 'Tested in labs; not yet done on the Moon.', key: mars ? 'moxie' : 'rego',
      q: 'Where could you find water on the Moon?', options: ['Ice in shadowed polar craters', 'On sunlit ridges', 'In every rock'], right: 0, explain: 'Cold craters that never see the Sun can trap ice.' }
  }[id];
  const has = { shell: [1, 1, b.mli, 1], rad: [1, 1, b.shelter, b.cover > 0], heat: [b.area > 0, b.area > 0, b.area > 0, b.mli], power: [b.masts > 0, b.batt > 0, b.batt > 0, b.fission > 0], air: [b.air !== 'none', b.air !== 'none', b.air === 'regen', b.air === 'regen'], water: [b.rec !== 'none', b.rec !== 'none', b.rec === 'r98', b.waterT > 0], food: [p.area > 0, p.area > 0, p.area > 0, b.foodDays > 0], exit: [b.exit !== 'none', b.exit === 'airlock', b.exit === 'suitport', b.exit !== 'none'], fire: [b.fire !== 'none', b.fire !== 'none', b.fire !== 'none', b.fire !== 'none'], med: [b.med !== 'none', b.med !== 'none', b.med !== 'none', b.med === 'bay'], comms: [b.comms !== 'none', b.comms === 'relay', b.comms !== 'none', b.comms !== 'none'], isru: [b.o2isru, b.o2isru, p.ice, p.ice] }[id];
  const paths = {
    shell: [], rad: [[[-70, -10, 184], [-58, 0, 108]], [[-30, -20, 196], [-24, -6, 110]], [[50, -20, 184], [53, 16, 56]], [[80, 0, 190], [68, 16, 56]]],
    heat: [[[-34, -16, 62], [0, -36, 92], [12, -100, 58]], [[-24, -100, 60], [-24, -100, 130]], [[12, -100, 60], [12, -100, 134]], [[48, -100, 60], [48, -100, 130]]],
    power: [[[-140, -55, 98], [-90, -30, 14], [-30, 0, 16]], [[-30, 0, 16], [-34, -16, 66]]].concat(b.fission ? [[[-205, 90, 60], [-110, 60, 8], [-30, 0, 16]]] : []),
    air: [[[53, 18, 46], [30, 0, 84], [-57, -16, 66]], [[-57, -16, 66], [-34, -16, 62]], [[-34, -16, 62], [-35, 18, 58]], [[-35, 18, 58], [10, 22, 78], [53, 18, 46]]],
    water: [[[53, 18, 46], [30, -4, 84], [-8, -16, 64]], [[-8, -16, 64], [12, -17, 60]], [[12, -17, 60], [22, 19, 58]], [[22, 19, 58], [38, 22, 70], [53, 18, 46]]],
    food: [[[136, 0, 14], [136, 0, 44]], [[158, 0, 38], [110, 0, 60], [44, -17, 52]]],
    exit: [[[-164, 56, 6], [-140, 24, 40], [-124, 0, 60], [-94, 0, 50], [-57, -16, 50]]],
    fire: [[[-8, -16, 66], [-12, 0, 82], [53, 18, 56]], [[-12, 0, 82], [-57, -16, 66]]],
    med: [[[18, 12, 64], [36, 16, 80], [62, 18, 44]]],
    comms: [[[176, -96, 78], [60, -60, 196]], [[60, -60, 196], [-40, -120, 230]], [[176, -96, 78], [20, -20, 92]]],
    isru: [[[-232, -40, 12], [-196, -40, 40]], [[-176, -112, 10], [-196, -40, 40]], [[-196, -40, 40], [-100, -30, 20], [-57, -16, 50]]]
  }[id];
  return Object.assign({ have: has.map((x) => !!x), paths: paths }, L);
}
