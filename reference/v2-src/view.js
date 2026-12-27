
// ---------------- sharing and launch ----------------
makeCode(site, N, D, b) {
  const data = { v: 2, s: site, c: N, d: D, b: b, n: this.state.name, t: this.state.note };
  return btoa(unescape(encodeURIComponent(JSON.stringify(data))));
}
openCode() {
  let d;
  try { d = JSON.parse(decodeURIComponent(escape(atob(this.state.codeIn.trim())))); } catch (e) { d = null; }
  if (!this.loadData(d)) this.setState({ codeMsg: 'That is not a build code from this simulator.' });
}

// One loader for pasted codes and saved files: only values the simulator knows get through.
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
makePicture(site, N, D, b, R) {
  const sc = this.scene(b, site, N, null, null, false, false, null);
  const q = sc.box, pad = 24, W = 1200, H = 800, top = 130, bottom = 90;
  const k = Math.min((W - pad * 2) / (q[2] - q[0]), (H - top - bottom) / (q[3] - q[1]));
  const vw = W / k, vh = H / k, vx = (q[0] + q[2]) / 2 - vw / 2, vy = (q[1] + q[3]) / 2 - (top + (H - top - bottom) / 2) / k;
  const paths = sc.shapes.map((f) => '<path d="' + f.d + '" fill="' + f.fill + '" stroke="' + f.stroke + '" stroke-width="' + f.sw + '" stroke-dasharray="' + f.dash + '" opacity="' + f.op + '" stroke-linejoin="round"/>').join('');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="' + vx + ' ' + vy + ' ' + vw + ' ' + vh + '">' + paths + '</svg>';
  const name = this.state.name || 'My habitat', note = this.state.note, mass = this.masses(site, N, D, b).total;
  const line = this.sites()[site].name + ' · crew of ' + N + ' · ' + D + ' days · ' + mass.toFixed(1) + ' t landed · dose ' + this.fmt(R.dose) + ' mSv';
  const img = new Image();
  img.onload = () => {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d');
    x.fillStyle = '#0D1322'; x.fillRect(0, 0, W, H); x.drawImage(img, 0, 0, W, H);
    x.fillStyle = '#F6F6F6'; x.font = '26px Michroma, sans-serif'; x.fillText('LASAR LAB', 36, 52);
    x.font = '700 34px Raleway, sans-serif'; x.fillText(name, 36, 100);
    x.fillStyle = '#A9D18E'; x.font = '700 24px Raleway, sans-serif'; x.textAlign = 'right'; x.fillText('✓ Survived all ' + D + ' days', W - 36, 52); x.textAlign = 'left';
    x.fillStyle = '#C9D3D6'; x.font = '600 22px Raleway, sans-serif'; x.fillText(line, 36, H - 50);
    x.font = '18px Raleway, sans-serif'; x.fillText(note ? note : 'Concept study in the LASAR LAB habitat simulator. Some figures are estimates.', 36, H - 20);
    this.setState({ png: cv.toDataURL('image/png') });
  };
  img.onerror = () => this.setState({ codeMsg: 'The picture could not be made in this browser.' });
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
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

// Share the pieces between the chosen landers: each smaller partner flies once, the largest takes the rest.
landPlan(pieces, partners, over) {
  const V = this.vehicles(), capOf = (k) => (over && over[k]) || V[k].cargo;
  const order = partners.slice().sort((a, c) => capOf(a) - capOf(c));
  let left = pieces.slice().sort((a, c) => c.t - a.t);
  const flights = [];
  const load = (key) => {
    const cap = capOf(key), fl = { key: key, t: 0, items: [] };
    left = left.filter((x) => { if (fl.t + x.t <= cap + 0.0005) { fl.t += x.t; fl.items.push(x); return false; } return true; });
    return fl;
  };
  order.slice(0, -1).forEach((key) => { const fl = load(key); if (fl.items.length) flights.push(fl); });
  if (order.length) { const big = order[order.length - 1]; for (let n = 0; n < 200 && left.length; n++) { const fl = load(big); if (!fl.items.length) break; flights.push(fl); } }
  return { flights: flights, left: left };
}

// ---------------- what the page shows ----------------
renderVals() {
  const s = this.state;
  const step = s.step || this.props.start || 'site';
  const { siteId, N, D } = this.mission();
  const site = this.sites()[siteId], mars = siteId === 'mars';
  const preset = this.props.preset || 'empty';
  const build = s.build || this.presets(siteId, N, D)[preset];
  const FNS = this.FNS();
  const fn = s.fn || this.props.lesson || 'shell';
  const fnInfo = FNS.find((x) => x.id === fn) || FNS[0];
  const tab = s.tab || (this.props.lesson ? 'learn' : 'choose');
  const R = this.sim(siteId, N, D, build, s.off);
  const p = R.plan, f = (n) => this.fmt(n), on = (c) => c ? 'on' : '';
  const mass = this.masses(siteId, N, D, build);
  const set = (o) => this.setState(o);
  const src = this.sources();
  const openSrc = (key, t) => () => set({ src: key, srcTag: t });
  this.pickFn = (id) => set({ fn: id });

  const ORDER = ['site', 'build', 'simulate', 'share', 'launch'];
  const idx = ORDER.indexOf(step);
  const fresh = { day: 0, playing: false, png: null, test: null, pdfUrl: null, saveMsg: '', vpos: undefined };
  const go = (to) => () => { this.stop(); set({ step: to, playing: false, day: to === 'simulate' ? 0 : s.day }); };
  const newMission = (patch) => { this.stop(); set(Object.assign({}, fresh, patch)); };
  const edit = (id, patch) => {
    this.stop();
    if (patch.hv !== undefined) patch.hv = Math.max(10, patch.hv);
    const added = Object.keys(patch).some((k) => ['hv', 'atm', 'capture', 'reduce', 'cooling'].indexOf(k) < 0 && patch[k] && patch[k] !== 'none');
    const seen = this.state.seen, first = added && !seen[id];
    set(Object.assign({ build: Object.assign({}, build, patch), fn: id, tab: first ? 'learn' : (this.state.tab || tab), seen: first ? Object.assign({}, seen, { [id]: true }) : seen }, fresh));
  };

  const states = FNS.map((x) => this.status(x.id, siteId, N, D, build, R));
  const okCount = states.filter((x) => x.k === 'ok').length;
  const needCount = states.filter((x) => x.k !== 'opt').length;
  const names = ['1 Site', '2 Build', '3 Simulate', '4 Share', '5 Launch'];
  const rail = ORDER.map((id, i) => ({ label: names[i] + (id === 'build' && okCount ? ' · ' + okCount + '/' + needCount : ''), cls: i === idx ? 'on' : i < idx ? 'done' : '', go: go(id) }));

  // ---- Site
  const sites = Object.keys(this.sites()).map((id) => { const x = this.sites()[id]; return { name: x.name, line: x.line, img: x.img, cls: on(id === siteId), pick: () => newMission({ site: id }) }; });
  const req = (k, v, t, key) => ({ k: k, v: v, tag: this.tagName(t), tcls: t, open: openSrc(key, t) });
  const reqs = [
    req('Oxygen, if none is recycled', this.tonnes(0.84 * N * D / 1000), 'K', 'bvad'),
    req('Water, if none is recycled', this.tonnes(2.9 * N * D / 1000), 'K', 'logi'),
    req('Food, all packaged', this.tonnes(2.36 * N * D / 1000), 'K', 'logi'),
    req('Longest dark', siteId === 'pole' ? '3–5 days' : siteId === 'equator' ? '354 hours' : '12 h + dust storms', 'P', siteId === 'pole' ? 'light' : 'night'),
    req('Radiation with no cover', f((mars ? 0.64 : 0.84) * D) + ' mSv', 'K', mars ? 'rad' : 'gcr'),
    req('Career limit', '600 mSv', 'P', 'limit')
  ];
  if (mars) reqs.push(req('Flights there and back', 'about ' + f(this.flightDose(D)) + ' mSv', 'E', 'rad'));
  const dayChoices = [30, 90, 180, 365, 500].map((d) => ({ text: d + ' d', cls: on(d === D), pick: () => newMission({ days: d }) }));

  // ---- Build
  const fns = FNS.map((x, i) => ({ name: x.name, color: x.color, sum: states[i].sum, state: states[i].label, sc: states[i].color, cls: on(x.id === fn), pressed: x.id === fn ? 'true' : 'false', pick: () => set({ fn: x.id, tab: 'choose', zoom: 1, px: 0, py: 0 }) }));
  const tile = (k, v, bad) => ({ k: k, v: v, c: bad ? '#FFB86B' : '#F6F6F6' });
  const tiles = [
    tile('Mass to land', this.tonnes(mass.total), false),
    tile('Power needed / made', p.total.toFixed(0) + ' / ' + p.supply.toFixed(0) + ' kW', p.total > p.supply + 0.001),
    tile('Heat / cooling', p.Q.toFixed(0) + ' / ' + p.cap.toFixed(0) + ' kW', p.Q > p.cap + 0.001),
    tile('Dose in ' + D + ' days', f(R.dose) + ' mSv', R.dose > 600),
    tile('Room per person', build.shell === 'none' ? '—' : this.modSpec(N, build).per.toFixed(0) + ' m³', build.shell !== 'none' && this.modSpec(N, build).per < 28.5)
  ];
  const stat = states[FNS.indexOf(fnInfo)];
  const panel = step === 'build' && tab === 'choose' ? this.panel(fn, siteId, N, D, build, R, edit) : { controls: [], figs: [] };
  const figs = panel.figs.map((g) => Object.assign({ open: openSrc(g.key, g.t) }, g));
  const controls = panel.controls.map((c) => Object.assign({ isList: false, isRow: false, isStep: false, isNote: false }, c));
  const L = this.lesson(fn, siteId, build, p);
  const got = s.answers[fn];
  const lesson = {
    lead: L.lead, real: L.real, q: L.q,
    steps: L.steps.map((t, i) => ({ n: i + 1, text: t, missing: L.have[i] ? '' : 'Not in your base yet.' })),
    options: L.options.map((t, i) => ({ text: t, cls: on(got === i), pick: () => set({ answers: Object.assign({}, this.state.answers, { [fn]: i }) }) })),
    feedback: got === undefined ? '' : got === L.right ? 'Yes. ' + L.explain : 'Not quite. Try again.',
    fbColor: got === L.right ? '#A9D18E' : '#FFB86B',
    openSrc: openSrc(L.key, L.key === 'calc' ? 'K' : L.key === 'moxie' ? 'R' : 'P')
  };
  const lessonFigs = tab === 'learn' && step === 'build' ? this.panel(fn, siteId, N, D, build, R, edit).figs.slice(0, 4).map((g) => Object.assign({ open: openSrc(g.key, g.t) }, g)) : [];
  const missing = FNS.filter((x, i) => states[i].k === 'miss');

  // ---- Simulate
  const defDay = step === 'simulate' && this.props.start === 'simulate' && R.fail ? R.fail.day : 0;
  const day = Math.min(s.day === null ? defDay : s.day, D);
  const failedNow = !!R.fail && day >= R.fail.day;
  const wonNow = !R.fail && day >= D;
  const run = () => {
    if (this.timer) { this.stop(); set({ playing: false }); return; }
    const end = R.fail ? R.fail.day : D;
    const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) { set({ day: end }); return; }
    let d = day >= end ? 0 : day;
    const inc = Math.max(1, Math.round(D / 120));
    set({ day: d, playing: true });
    this.timer = setInterval(() => { d = Math.min(end, d + inc); if (d >= end) { this.stop(); this.setState({ day: d, playing: false }); } else this.setState({ day: d }); }, 80);
  };
  // the event that brought the base down (it may have started a few days before the failure)
  const KIND = { fire: 'fire', spe: 'rad', meteor: 'heat', medical: 'med', air: 'air', water: 'water', dark: 'power', storm: 'power', blight: 'food' };
  let culprit = null;
  if (R.fail) R.events.forEach((e) => { if (!s.off[e.id] && KIND[e.id] === R.fail.fn && e.day <= R.fail.day && R.fail.day <= e.day + (e.id === 'dark' ? (mars ? D : Math.ceil(e.dur / 24)) : e.dur)) culprit = e; });
  const events = R.events.map((e) => {
    const isOff = !!s.off[e.id];
    const past = !isOff && day >= e.day && !(R.fail && e.day > R.fail.day);
    const killed = failedNow && e === culprit;
    let note = '';
    if (isOff) note = 'Switched off';
    else if (past && !killed) note = e.id === 'home' ? 'Everyone is home' : R.notes[e.id] || (e.id === 'dark' ? 'Power held' : e.id === 'air' ? 'Reserve oxygen used' : e.id === 'water' ? 'Stored water used' : e.id === 'storm' ? 'Power held' : '');
    return { day: e.day, text: e.text, note: note, mark: past ? (killed ? '✗' : '✓') : '', color: past ? '#F6F6F6' : '#9AA6B8', weight: past ? '700' : '400',
      jump: () => { this.stop(); set({ day: R.fail ? Math.min(e.day, R.fail.day) : e.day, playing: false }); },
      can: e.id !== 'home', sw: isOff ? 'Off' : 'On', swCls: isOff ? '' : 'on', swPressed: isOff ? 'false' : 'true', swLabel: (isOff ? 'Turn on: ' : 'Turn off: ') + e.text,
      toggle: () => { this.stop(); set({ off: Object.assign({}, s.off, { [e.id]: !isOff }), day: 0, playing: false, png: null }); } };
  });
  const failInfo = R.fail ? FNS.find((x) => x.id === R.fail.fn) : null;
  const fail = R.fail ? { title: (R.fail.day ? 'Day ' + R.fail.day + ': ' : 'Cannot launch: ') + failInfo.name.toLowerCase() + ' failed', why: R.fail.why, fix: R.fail.fix } : { title: '', why: '', fix: '' };
  const chart = (name, key, unit, stroke, limit, bad) => {
    const data = R.series[key], n = data.length - 1;
    const top = R.max[key] || Math.max(1, ...data, limit || 0), low = Math.min(0, ...data);
    const y = (v) => (40 - (Math.max(low, Math.min(top, v)) - low) / (top - low) * 36).toFixed(1);
    let line = '';
    data.forEach((v, i) => { line += (i ? 'L' : 'M') + (i / n * 300).toFixed(1) + ' ' + y(v); });
    const v = data[Math.min(n, day)];
    return { name: name, now: (Math.abs(v) < 10 ? v.toFixed(1) : f(v)) + ' ' + unit, color: bad ? '#FFB86B' : '#F6F6F6', stroke: stroke, line: line, limit: 'M0 ' + y(limit || 0) + 'H300', cursor: 'M' + (day / D * 300).toFixed(1) + ' 2V42', aria: name + ' on day ' + day + ': ' + f(v) + ' ' + unit };
  };
  const failed = (k) => failedNow && R.fail.fn === k;
  if (step === 'simulate') {
    R.max.batt = Math.max(p.E, 100);
    R.max.dose = Math.max(650, R.dose);
  }
  const charts = step === 'simulate' ? [
    chart('Oxygen left', 'o2', 'kg', '#7FC8C0', 0, failed('air')),
    chart('Water left', 'water', 'kg', '#6FA0E0', 0, failed('water')),
    chart('Packaged food left', 'food', 'days', '#A9D18E', 0, failed('food')),
    chart('Battery, lowest in the dark', 'batt', 'kWh', '#FFD45C', 0, failed('power')),
    chart('Cooling to spare', 'cool', 'kW', '#FF8A65', 0, failed('heat') || p.Q > p.cap),
    chart('Radiation dose', 'dose', 'mSv', '#FF6B8A', 600, failed('rad') || R.series.dose[day] > 600)
  ] : [];
  const fixIt = () => { this.stop(); set({ step: 'build', fn: R.fail ? R.fail.fn : fn, tab: 'choose' }); };
  const learnWhy = () => { this.stop(); set({ step: 'build', fn: R.fail ? R.fail.fn : fn, tab: 'learn' }); };

  // ---- Share
  const code = step === 'share' ? this.makeCode(siteId, N, D, build) : '';
  const sheet = FNS.map((x, i) => ({ name: x.name, color: x.color, choice: states[i].sum || (states[i].k === 'opt' ? 'Not used' : 'Missing'), mass: mass.by[x.id] ? this.tonnes(mass.by[x.id]) : '—' }));
  const sourceList = Object.keys(src).filter((k) => src[k].url).map((k) => ({ title: src[k].title, open: openSrc(k, 'P') }));
  const copy = () => {
    const done = () => set({ codeMsg: 'Code copied.' }), no = () => set({ codeMsg: 'Select the code and copy it by hand.' });
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(done, no); else no();
  };

  // ---- Launch
  const V = this.vehicles();
  const ride = s.ride;
  const fleet = mars ? ['starship'] : (s.fleet || ['starship', 'argonaut']).filter((k) => !(ride === 'china' && V[k].us));
  const over = mars ? { starship: 100 } : null;
  const vk = V[s.veh] ? s.veh : 'starship';
  const cargoKeys = ['starship', 'bm2', 'bm1', 'argonaut', 'lupex', 'vikram'];
  const partners = cargoKeys.map((k) => {
    const inIt = fleet.indexOf(k) >= 0, blocked = mars && k !== 'starship';
    return { name: V[k].name, who: V[k].who, cap: mars && k === 'starship' ? '100 t' : this.tonnes(V[k].cargo), cls: on(inIt), pressed: inIt ? 'true' : 'false', box: blocked ? '–' : inIt ? '✓' : '', op: blocked ? 0.4 : 1,
      pick: () => {
        set({ veh: k });
        if (mars) return;
        const next = inIt ? fleet.filter((x) => x !== k) : fleet.concat([k]);
        set({ fleet: next, ride: !inIt && V[k].us && ride === 'china' ? 'us' : ride });
      } };
  });
  const plan = step === 'launch' ? this.landPlan(mass.pieces, fleet, over) : { flights: [], left: [] };
  const by = {};
  plan.flights.forEach((fl) => { (by[fl.key] = by[fl.key] || []).push(fl); });
  const summary = (items) => { const c = {}; items.forEach((x) => { c[x.name] = (c[x.name] || 0) + (x.bulk ? x.t : 1); }); return Object.keys(c).map((k) => { const bulk = items.find((x) => x.name === k).bulk; return bulk ? k + ' ' + this.tonnes(c[k]) : c[k] > 1 ? k + ' × ' + c[k] : k; }).join(', '); };
  const flightRows = Object.keys(by).map((k) => {
    const list = by[k], cap = (over && over[k]) || V[k].cargo, t = list.reduce((a, c) => a + c.t, 0);
    return { name: V[k].name, n: list.length + (list.length > 1 ? ' flights' : ' flight'), t: this.tonnes(t), items: summary([].concat(...list.map((x) => x.items))), pct: Math.min(100, t / (cap * list.length) * 100).toFixed(0) + '%' };
  });
  const tooBig = plan.left.length ? summary(plan.left) : '';
  const crewText = mars ? 'No crewed Mars system is flying. SpaceX proposes Starship for the crew too.'
    : ride === 'us' ? N + ' crew: ' + Math.ceil(N / 4) + ' SLS + Orion launch' + (N > 4 ? 'es' : '') + ' to lunar orbit, then Starship HLS takes them down.'
      : N + ' crew: ' + Math.ceil(N / 2) + ' Mengzhou + Lanyue landing' + (N > 2 ? 's' : '') + ', 2 people each.';
  const veh = V[vk];
  const vehicle = Object.assign({}, veh, { cargoText: vk === 'sls' ? '4 crew' : vk === 'china' ? '2 crew' : mars && vk === 'starship' ? 'up to 100 t' : veh.cargo ? this.tonnes(veh.cargo) : 'none', tagText: veh.src ? this.tagName(mars && vk === 'starship' ? 'M' : veh.tag) : '', hasTag: !!veh.src,
    claim: mars && vk === 'starship' ? 'Company plan for Mars, with refuelling in orbit. The heaviest thing landed on Mars so far is about 1 t.' : veh.claim,
    open: openSrc(mars && vk === 'starship' ? 'shdesign' : vk === 'vikram' ? 'est' : veh.src || 'est', mars && vk === 'starship' ? 'M' : veh.tag || 'E') });
  const rk = {}, pickV = {}, art = veh.art;
  ['starship', 'bluemoon', 'sls', 'china', 'argonaut', 'lupex', 'vikram', 'angara'].forEach((k) => {
    rk[k] = art === k ? 'on' : '';
    pickV[k] = () => set({ veh: k === 'bluemoon' ? 'bm2' : k });
  });

  // ---- 3D view
  const showScene = step !== 'site' && step !== 'launch' && !(step === 'share' && s.png);
  let scene = { shapes: [], labels: [], sx: 1 }, flows = [], nodes = [], labels = [], leads = [];
  const size = s.size || { w: 716, h: 520 };
  let cam = { x: 300, y: 220, k: 1 };
  const inLesson = step === 'build' && tab === 'learn';
  const layer = inLesson ? fn : null;
  if (showScene) {
    const failFn = step === 'simulate' && failedNow ? R.fail.fn : null;
    this.moved = step === 'build' ? this.moved : 0;
    scene = this.scene(build, siteId, N, layer, failFn, !inLesson, step === 'build', step === 'build' ? fn : step === 'share' ? 'all' : null);
    const P3 = scene.P, hx = 86 * scene.sx;
    const area = Math.max(p.area, 2 * N), gl = Math.max(26, Math.min(160, area * 0.6));
    const move = (id, q) => id === 'exit' && q[0] < -86 ? [q[0] - (hx - 86), q[1], q[2]] : id === 'food' && q[0] > 100 ? [hx + 14 + gl * (0.2 + (q[0] - 118) / 40 * 0.6), q[1], q[2]] : q;
    const xy = (id, pts) => pts.map((q) => P3(move(id, q)).map((v) => v.toFixed(1)).join(' '));
    const lnodes = inLesson ? L.nodes.map((q) => move(fn, q)) : [];
    let box = scene.box;
    if (inLesson && isFinite(scene.focus[0])) {
      box = scene.focus.slice();
      lnodes.forEach((q0) => { const q = P3(q0); box = [Math.min(box[0], q[0]), Math.min(box[1], q[1]), Math.max(box[2], q[0]), Math.max(box[3], q[1])]; });
    }
    const top = inLesson ? 40 : 56, bottom = 64, side = 34;
    const k = Math.min((size.w - side * 2) / Math.max(1, box[2] - box[0]), (size.h - top - bottom) / Math.max(1, box[3] - box[1]), size.w / 270);
    cam = { x: (box[0] + box[2]) / 2, y: (box[1] + box[3]) / 2 + (bottom - top) / 2 / k, k: Math.max(0.2, k) };
    const px = 1 / (cam.k * s.zoom);
    const placed = [];
    scene.labels.slice().sort((a, c) => (c.a[1] - c.lift * px) - (a.a[1] - a.lift * px)).forEach((l) => {
      const wide = l.text.length * 6.9 * px, high = 17 * px;
      let x = l.a[0], y = l.a[1] - l.lift * px;
      const hit = () => placed.some((o) => Math.abs(o.x - x) < (o.wide + wide) / 2 + 4 * px && Math.abs(o.y - y) < high);
      for (let n = 0; n < 14 && hit(); n++) y -= high;
      placed.push({ x: x, y: y, wide: wide });
      labels.push({ x: x.toFixed(1), y: y.toFixed(1), text: l.text });
      const from = y < l.a[1] ? y + 4 * px : y - 13 * px;
      if (Math.abs(from - l.a[1]) > 12 * px) leads.push({ d: 'M' + l.a[0].toFixed(1) + ' ' + l.a[1].toFixed(1) + 'L' + x.toFixed(1) + ' ' + from.toFixed(1), sw: (1.2 * px).toFixed(2) });
    });
    if (inLesson) {
      L.paths.forEach((pts) => flows.push({ d: 'M' + xy(fn, pts).join('L'), color: fnInfo.color, sw: (3 * px).toFixed(2) }));
      const seen = [];
      nodes = lnodes.map((q0, i) => {
        const q = P3(q0), has = L.have[i];
        for (let n = 0; n < 6 && seen.some((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) < 25 * px); n++) q[0] += 20 * px;
        seen.push(q);
        return { x: q[0].toFixed(1), y: q[1].toFixed(1), ty: (q[1] + 4.5 * px).toFixed(1), r: (12 * px).toFixed(2), sw: (2 * px).toFixed(2), fs: (13 * px).toFixed(2), n: i + 1, fill: has ? fnInfo.color : '#0D1322', ring: fnInfo.color, ink: has ? '#08111F' : fnInfo.color };
      });
    }
    if (step === 'simulate' && !failedNow && day > 0) {
      ['air', 'water', 'power', 'heat'].forEach((id) => {
        const l = this.lesson(id, siteId, build, p), info = FNS.find((x) => x.id === id);
        l.paths.forEach((pts, i) => { if (l.have[Math.min(i + 1, 3)]) flows.push({ d: 'M' + xy(id, pts).join('L'), color: info.color, sw: (2.5 * px).toFixed(2) }); });
      });
    }
  }

  const titles = { site: 'Where will your crew live?', build: 'Build your base', simulate: 'Will your crew make it home?', share: 'Share your build', launch: 'Plan the mission' };
  const hints = {
    site: 'Pick a place, a crew and a stay.',
    build: missing.length ? 'Still missing: ' + missing.map((x) => x.name.toLowerCase()).join(', ') + '.' : 'Every critical function is covered. Now test it.',
    simulate: 'Press Run, or drag the day. Switch events off to test one thing at a time.',
    share: 'A picture to post and a code that rebuilds your base.',
    launch: 'Plan your own flights: who carries what, in what order, and how the crew get home.'
  };
  const nextLabels = { site: 'Next: build', build: 'Next: simulate', simulate: 'Next: share', share: 'Next: launch', launch: 'Start a new mission' };
  const popup = s.src && src[s.src] ? src[s.src] : null;
  const tagLong = { P: 'Published figure', M: 'Maker claim, not independently checked', R: 'Reported figure', E: 'Estimate', K: 'Calculated from published figures' };
  const ptrs = this.ptrs || (this.ptrs = new Map());

  return {
    rail: rail, title: titles[step], hint: hints[step],
    siteChip: site.name + ' · crew ' + N + ' · ' + D + ' days',
    isSite: step === 'site', isBuild: step === 'build', isSim: step === 'simulate', isShare: step === 'share', isLaunch: step === 'launch', showScene: showScene,
    sites: sites, site: site, reqs: reqs, dayChoices: dayChoices, crew: N,
    crewDown: () => newMission({ crew: Math.max(2, N - 1) }), crewUp: () => newMission({ crew: Math.min(8, N + 1) }),
    fns: fns, tiles: tiles,
    startEmpty: () => { this.stop(); set(Object.assign({ build: this.empty(), seen: {}, answers: {}, fn: 'shell', tab: 'choose' }, fresh)); },
    loadSample: () => { this.stop(); set(Object.assign({ build: this.sample(siteId, N, D), tab: 'choose' }, fresh)); },
    cur: { name: fnInfo.name, color: fnInfo.color, state: stat.label, sc: stat.color },
    tabChoose: on(tab === 'choose'), tabLearn: on(tab === 'learn'), isChoose: tab === 'choose', isLearn: tab === 'learn',
    showChoose: () => set({ tab: 'choose', zoom: 1, px: 0, py: 0 }), showLearn: () => set({ tab: 'learn', zoom: 1, px: 0, py: 0, seen: Object.assign({}, s.seen, { [fn]: true }) }),
    controls: controls, figs: figs, lesson: lesson, lessonFigs: lessonFigs,
    day: day, days: D, setDay: (e) => { this.stop(); set({ day: Number(e.target.value), playing: false }); },
    run: run, runLabel: s.playing ? 'Pause' : (failedNow || wonNow ? 'Run again' : 'Run mission'),
    restart: () => { this.stop(); set({ day: 0, playing: false }); },
    events: events, failedNow: failedNow, wonNow: wonNow, fail: fail, fixIt: fixIt, learnWhy: learnWhy,
    crewHome: 'All ' + N + ' home after ' + D + ' days',
    warns: R.warn.map((t) => ({ text: t })), hasWarn: R.warn.length > 0 && step === 'simulate',
    charts: charts, toShare: go('share'),
    survived: !R.fail, notSurvived: !!R.fail, massText: this.tonnes(mass.total), doseText: f(R.dose) + ' mSv', siteName: site.name,
    name: s.name, setName: (e) => set({ name: e.target.value.slice(0, 40), png: null }),
    note: s.note, setNote: (e) => set({ note: e.target.value.slice(0, 140), png: null }),
    makePic: () => this.makePicture(siteId, N, D, build, R), png: s.png, hasPng: step === 'share' && !!s.png && !R.fail, fileName: (s.name || 'habitat').replace(/[^A-Za-z0-9 _-]/g, '') + '.png', backTo3d: () => set({ png: null }),
    code: code, copy: copy, codeIn: s.codeIn, setCodeIn: (e) => set({ codeIn: e.target.value }), openCode: () => this.openCode(), codeMsg: s.codeMsg,
    sheet: sheet, sourceList: sourceList,
    isMoon: !mars, rideUs: on(ride === 'us'), rideCn: on(ride === 'china'), pickUs: () => set({ ride: 'us', veh: 'sls' }), pickCn: () => set({ ride: 'china', veh: 'china' }),
    partners: partners, flightRows: flightRows, hasTooBig: !!tooBig, tooBig: tooBig, noFlights: flightRows.length === 0, crewText: crewText,
    flightCount: plan.flights.length + (plan.flights.length === 1 ? ' cargo flight' : ' cargo flights') + ' for ' + this.tonnes(mass.total),
    vehicle: vehicle, rk: rk, pickV: pickV, openWolf: openSrc('wolf', 'P'),
    hasSrc: !!popup, pop: popup ? { title: popup.title, says: popup.says, url: popup.url, hasUrl: !!popup.url, tag: tagLong[s.srcTag] || 'Figure' } : { title: '', says: '', url: '', hasUrl: false, tag: '' }, closeSrc: () => set({ src: null }),
    shapes: scene.shapes, labels: labels, leads: leads, flows: flows, nodes: nodes,
    fontSize: (13 / (cam.k * s.zoom)).toFixed(2), halo: (3.5 / (cam.k * s.zoom)).toFixed(2), svgRef: this.svgRef,
    hasGhost: !!scene.ghost,
    sceneTitle: step === 'share' ? (s.name || 'My habitat') : inLesson ? 'How it works: ' + fnInfo.name.toLowerCase() : step === 'simulate' ? 'Your base, day ' + day : 'Your base',
    sceneHint: step === 'build' ? 'Tap a part to select it · drag to move' : 'Drag to move · scroll to zoom',
    sceneAlt: 'Cutaway 3D drawing of the habitat on the ' + site.name,
    viewBox: [cam.x - size.w / cam.k / s.zoom / 2 - s.px, cam.y - size.h / cam.k / s.zoom / 2 - s.py, size.w / cam.k / s.zoom, size.h / cam.k / s.zoom].join(' '),
    zoomIn: () => this.zoomBy(1.25), zoomOut: () => this.zoomBy(0.8),
    rotL: () => this.setState((v) => ({ ang: v.ang - 45 })), rotR: () => this.setState((v) => ({ ang: v.ang + 45 })),
    reset: () => set({ ang: 45, zoom: 1, px: 0, py: 0 }),
    wheel: (e) => this.zoomBy(e.deltaY < 0 ? 1.1 : 0.9),
    down: (e) => { this.moved = 0; ptrs.set(e.pointerId, [e.clientX, e.clientY]); },
    up: (e) => { ptrs.delete(e.pointerId); },
    move: (e) => {
      const old = ptrs.get(e.pointerId);
      if (!old || (e.pointerType === 'mouse' && !(e.buttons & 1))) { ptrs.delete(e.pointerId); return; }
      const x = e.clientX, y = e.clientY;
      const other = Array.from(ptrs.entries()).find((q) => q[0] !== e.pointerId);
      ptrs.set(e.pointerId, [x, y]);
      this.moved = (this.moved || 0) + Math.abs(x - old[0]) + Math.abs(y - old[1]);
      if (other) { const o = other[1], before = Math.hypot(old[0] - o[0], old[1] - o[1]); if (before > 0) this.zoomBy(Math.hypot(x - o[0], y - o[1]) / before); return; }
      const unit = 1 / (cam.k * this.state.zoom);
      this.setState((v) => ({ px: Math.max(-400, Math.min(400, v.px + (x - old[0]) * unit)), py: Math.max(-300, Math.min(300, v.py + (y - old[1]) * unit)) }));
    },
    back: () => go(ORDER[Math.max(0, idx - 1)])(), hasBack: idx > 0, noBack: idx === 0,
    next: step === 'launch' ? () => { this.stop(); set(Object.assign({ step: 'site', build: this.empty(), seen: {}, answers: {}, fn: 'shell', tab: 'choose', off: {}, note: '', fleet: null }, fresh)); } : go(ORDER[idx + 1]), nextLabel: nextLabels[step]
  };
}
}
