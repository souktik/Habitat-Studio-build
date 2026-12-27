// ================= Launch: the player's own mission, drawn as a bat chart =================
const BAT_PAGE = Component.prototype.renderVals;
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

  // What has to reach the surface, grouped so it can be loaded by hand.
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
      if (name.indexOf('Module ') === 0) { const i = g.mods.findIndex((m) => 'Module ' + m.id === name); if (i >= 0) q.module = i; }
    });
    groups.forEach((q) => {
      q.t = q.units.reduce((a, b) => a + b, 0);
      if (q.bulk) { const n = Math.ceil(q.t / 0.5 - 0.0001) || 1; q.units = Array(n).fill(q.t / n); } else q.units.sort((a, b) => b - a);
    });
    return { groups: groups, by: by, g: g, total: groups.reduce((a, q) => a + q.t, 0) };
  },

  load(f, list) { return Object.keys(f.cargo || {}).reduce((t, k) => { const q = list.by[k]; return t + (q ? q.units.slice(0, f.cargo[k]).reduce((a, b) => a + b, 0) : 0); }, 0); },
  capOf(key, mars) { const v = FLEET[key]; return mars && v.marsCap ? v.marsCap : v.cap || 0; },
  // Units of each item still waiting, counting the flights in order.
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
    const crewed = !!v.crew && (key === 'sls' || key === 'china' || flights.some((f) => f.v === 'sls'));
    const f = { id: this.newId(flights), v: key, route: this.usualRoute(key, crewed, mars), cargo: {}, crew: crewed ? Math.min(v.crew, this.mission().N) : 0, n: v.tank ? (mars ? 12 : FLEET[v.tank].need) : 1 };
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

  // Fill one flight with whatever is still waiting, heaviest first.
  fill(f, left, list, mars, c) {
    const cap = this.capOf(f.v, mars);
    let t = this.load(f, list);
    const units = [];
    list.groups.forEach((q) => { for (let i = q.units.length - left[q.name]; i < q.units.length; i++) units.push({ q: q, t: q.units[i] }); });
    units.sort((a, b) => b.t - a.t);
    units.forEach((u) => {
      if (t + u.t > cap + 0.0005) return;
      if (u.q.module !== undefined && !this.takes(f.v, u.q.module, list, mars)) return;
      f.cargo[u.q.name] = (f.cargo[u.q.name] || 0) + 1; left[u.q.name]--; t += u.t;
    });
  },
  takes(key, i, list, mars) {
    const one = list.g.m.all[i];
    if (mars) return one.packD <= 8 && one.hull + one.chassis <= 100;
    return one.fits.indexOf(FLEET[key].fits) >= 0;
  },

  // A ready-made strategy the player can then change.
  template(kind) {
    const c = this.current(), mars = c.site === 'mars', list = this.cargoList(c), flights = [];
    const add = (key, crewed, extra) => { const v = FLEET[key], f = Object.assign({ id: flights.length + 1, v: key, route: this.usualRoute(key, crewed, mars), cargo: {}, crew: 0, n: 1 }, extra); flights.push(f); return f; };
    const left = this.waiting([], list);
    const remaining = () => Object.keys(left).reduce((t, k) => t + left[k], 0);
    const cargoRun = (key) => {
      const v = FLEET[key], f = { id: 0, v: key, route: this.usualRoute(key, false, mars), cargo: {}, crew: 0, n: 1 };
      this.fill(f, left, list, mars, c);
      if (!Object.keys(f.cargo).length) return false;
      if (v.need) add(key === 'bm2' ? 'gtank' : 'tanker', false, { n: mars ? 12 : v.need });
      f.id = flights.length + 1; flights.push(f);
      return true;
    };
    const big = kind === 'commercial' ? 'bm2' : 'starship';
    if (kind === 'blank') return this.setFlights([], { fsel: null });
    if (kind === 'mixed' && !mars) ['lupex', 'argonaut', 'bm1'].forEach((k) => cargoRun(k));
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
    row(!missing.length, 'Everything reaches the surface', missing.length ? this.tonnes(list.total - landedT) + ' still waiting: ' + missing.slice(0, 4).join(', ') + (missing.length > 4 ? ' and ' + (missing.length - 4) + ' more' : '') + '.' : this.tonnes(list.total) + ' landed.');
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
        const need = mars ? 12 : v.need;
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

  // Everything the chart shows, as plain shapes, so the screen and the picture file match.
  batShapes(c, flights, list, sel, offset) {
    const mars = c.site === 'mars', colW = 132, left = 150, W = Math.max(900, left + flights.length * colW + 30), H = 480;
    const names = mars ? ['Mars surface', 'Mars orbit', 'Low Earth orbit', 'Earth'] : ['Moon surface', 'Lunar orbit (NRHO)', 'Low Earth orbit', 'Earth'];
    const bands = names.map((name, i) => ({ y: BATROW[i], ly: BATROW[i] + 4, name: name, d: 'M' + (left - 16) + ' ' + BATROW[i] + 'H' + (W - 10), fill: ['rgba(201,165,122,0.10)', 'rgba(143,193,255,0.07)', 'rgba(111,160,224,0.09)', 'rgba(127,200,192,0.10)'][i], ry: BATROW[i] - 36, rh: 72 }));
    const paths = [], dots = [], texts = [], hits = [], docks = [];
    flights.forEach((f, i) => {
      const v = FLEET[f.v], x0 = left + i * colW, n = f.route.length, step = Math.min(24, (colW - 30) / Math.max(1, n)), on = f.id === sel;
      let x = x0, y = BATROW[3], d = 'M' + x + ' ' + y;
      f.route.forEach((s, k) => {
        const ny = BATROW[STOPS[s][1]], nx = x0 + (k + 1) * step;
        d += ny === y ? 'L' + nx + ' ' + ny : 'C' + (x + step * 0.6) + ' ' + y + ' ' + (x + step * 0.2) + ' ' + ny + ' ' + nx + ' ' + ny;
        x = nx; y = ny;
        if (s === 'refuel') dots.push({ d: 'M' + x + ' ' + (y - 7) + 'l7 7l-7 7l-7 -7Z', fill: v.color });
        if (s === 'dock') { dots.push({ d: 'M' + (x - 6) + ' ' + y + 'a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Z', fill: '#FFFFFF' }); docks.push({ i: i, x: x, y: y, v: f.v, crew: f.crew }); }
        if (s === 'land') dots.push({ d: 'M' + (x - 5) + ' ' + (y - 5) + 'h10v10h-10Z', fill: v.color });
        if (s === 'unload') dots.push({ d: 'M' + (x - 6) + ' ' + (y - 14) + 'h12l-6 8Z', fill: '#A9D18E' });
      });
      paths.push({ d: d, color: v.color, sw: on ? 5 : 2.6, op: on ? 1 : 0.82, dash: v.tank ? '7 5' : 'none' });
      const t = this.load(f, list);
      texts.push({ x: x0 - 4, y: 432, text: ((offset || 0) + i + 1) + '. ' + v.name, c: on ? '#FFFFFF' : v.color, fs: 12 });
      texts.push({ x: x0 - 4, y: 449, text: v.tank ? '× ' + f.n + ' launches' : [t > 0.0005 ? this.tonnes(t) : '', f.crew ? f.crew + ' crew' : ''].filter(Boolean).join(' · ') || 'empty', c: '#C9D3D6', fs: 11.5 });
      hits.push({ id: f.id, x: x0 - 10, w: colW - 4, fill: on ? 'rgba(208,227,255,0.10)' : 'rgba(0,0,0,0)' });
    });
    // Join each Orion docking to the lander waiting in orbit for it.
    const used = {};
    docks.filter((a) => a.v === 'sls').forEach((a) => {
      const b = docks.filter((o) => o.v !== 'sls' && o.crew > 0 && o.i < a.i && !used[o.i]).pop();
      if (b) { used[b.i] = true; paths.push({ d: 'M' + b.x + ' ' + b.y + 'C' + b.x + ' ' + (b.y - 34) + ' ' + a.x + ' ' + (a.y - 34) + ' ' + a.x + ' ' + a.y, color: '#FFFFFF', sw: 1.4, op: 0.8, dash: '3 4' }); }
    });
    return { w: W, h: H, bands: bands, paths: paths, dots: dots, texts: texts, hits: hits };
  },

  batSvg(c, sh) {
    const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
    const W = sh.w, H = sh.h + 70;
    return { w: W, h: H, svg: '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" font-family="Arial, sans-serif"><rect width="' + W + '" height="' + H + '" fill="#0D1322"/>' +
      '<text x="20" y="30" fill="#F6F6F6" font-size="19" font-weight="700">' + esc((this.state.name || 'My habitat') + ': mission bat chart') + '</text><text x="20" y="50" fill="#C9D3D6" font-size="13">' + esc(this.sites()[c.site].name + ' · crew of ' + c.N + ' · ' + c.D + ' days · LASAR LAB concept study') + '</text><g transform="translate(0 56)">' +
      sh.bands.map((b) => '<rect x="0" y="' + b.ry + '" width="' + W + '" height="' + b.rh + '" fill="' + b.fill + '"/><path d="' + b.d + '" stroke="rgba(208,227,255,0.25)" fill="none"/><text x="10" y="' + b.ly + '" fill="#D0E3FF" font-size="12" font-weight="700">' + esc(b.name) + '</text>').join('') +
      sh.paths.map((p) => '<path d="' + p.d + '" fill="none" stroke="' + p.color + '" stroke-width="' + p.sw + '" stroke-dasharray="' + p.dash + '" opacity="' + p.op + '" stroke-linecap="round"/>').join('') +
      sh.dots.map((d) => '<path d="' + d.d + '" fill="' + d.fill + '"/>').join('') +
      sh.texts.map((t) => '<text x="' + t.x + '" y="' + t.y + '" fill="' + t.c + '" font-size="' + t.fs + '">' + esc(t.text) + '</text>').join('') +
      '</g><text x="20" y="' + (H - 8) + '" fill="#9AA3B8" font-size="11">Diamond: refuel. White dot: docking. Square: landing. Triangle: unloading. Tanker counts are estimates.</text></svg>' };
  },

  // Draw an SVG string onto a canvas and hand back the data URL.
  raster(pic, type, done) {
    if (typeof document === 'undefined' || typeof Image === 'undefined') return done(null);
    const k = Math.min(2, 4000 / pic.w), img = new Image();
    img.onload = () => {
      try {
        const cv = document.createElement('canvas'); cv.width = Math.round(pic.w * k); cv.height = Math.round(pic.h * k);
        const x = cv.getContext('2d'); x.fillStyle = '#0D1322'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(img, 0, 0, cv.width, cv.height);
        done({ url: cv.toDataURL(type, 0.9), w: cv.width, h: cv.height });
      } catch (e) { done(null); }
    };
    img.onerror = () => done(null);
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(pic.svg);
  },

  renderVals() {
    const v = BAT_PAGE.call(this);
    const s = this.state, step = s.step || this.props.start || 'site';
    if (step !== 'launch') return v;
    const c = this.current(), mars = c.site === 'mars', flights = this.mission2().flights, list = this.cargoList(c), on = (x) => (x ? 'on' : '');
    const f = flights.find((x) => x.id === s.fsel) || null, at = f ? flights.indexOf(f) : -1;
    const sh = this.batShapes(c, flights, list, f ? f.id : null), res = this.checks(c, flights, list), planned = flights.length > 0;
    sh.hits.forEach((h) => { h.pick = () => this.setState({ fsel: h.id, veh: FLEET[flights.find((x) => x.id === h.id).v].info }); });
    const keys = mars ? ['starship', 'tanker'] : ['starship', 'bm2', 'bm1', 'argonaut', 'lupex', 'vikram', 'sls', 'china', 'tanker', 'gtank'];
    const bat = {
      w: sh.w, h: sh.h, vb: '0 0 ' + sh.w + ' ' + sh.h, style: sh.w + 'px', bands: sh.bands, paths: sh.paths, dots: sh.dots, texts: sh.texts, hits: sh.hits, empty: !flights.length,
      templates: (mars ? [['artemis', 'Starship plan'], ['blank', 'Clear']] : [['artemis', 'Artemis style'], ['commercial', 'Blue Origin cargo'], ['mixed', 'International'], ['blank', 'Clear']]).map((t) => ({ text: t[1], pick: () => this.template(t[0]) })),
      adds: keys.map((k) => { const q = FLEET[k]; return { name: q.name, color: q.color, sub: q.tank ? 'refuels ' + FLEET[q.tank].name + ' in orbit' : [this.capOf(k, mars) ? this.tonnes(this.capOf(k, mars)) + ' cargo' : '', q.crew ? (mars ? 'crew' : q.crew + ' crew') : ''].filter(Boolean).join(' · '), add: () => this.addFlight(k) }; }),
      launches: res.launches + (res.launches === 1 ? ' launch' : ' launches'), score: planned ? res.passed + ' of ' + res.rows.length + ' checks met' : 'no flights yet', scoreColor: !planned ? '#C9D3D6' : res.passed === res.rows.length ? '#A9D18E' : '#FFB86B',
      landedText: this.tonnes(res.landed) + ' of ' + this.tonnes(res.total) + ' on the surface', pct: (res.total ? res.landed / res.total * 100 : 0).toFixed(0) + '%',
      checks: res.rows.map((r) => (planned ? { mark: r.ok ? '✓' : '✗', name: r.name, detail: r.detail, c: r.ok ? '#A9D18E' : '#FFB86B' } : { mark: '·', name: r.name, detail: 'Add flights to check this.', c: '#9AA3B8' })),
      has: !!f, none: !f, picture: () => this.raster(this.batSvg(c, sh), 'image/png', (p) => (p ? this.saveFile(this.fileName(' bat chart.png'), 'image/png', p.url.split(',')[1], 'Bat chart') : this.setState({ saveMsg: 'The picture could not be made in this browser.' }))),
      report: () => this.missionReport(c, flights, list, res)
    };
    if (f) {
      const q = FLEET[f.v], cap = this.capOf(f.v, mars), t = this.load(f, list), left = this.waiting(flights, list);
      const move = (d) => () => { const next = flights.slice(), j = at + d; if (j < 0 || j >= next.length) return; next[at] = next[j]; next[j] = f; this.setFlights(next); };
      Object.assign(bat, {
        title: 'Flight ' + (at + 1) + ': ' + q.name, color: q.color, tank: !!q.tank, notTank: !q.tank, earlier: move(-1), later: move(1),
        remove: () => this.setFlights(flights.filter((x) => x.id !== f.id), { fsel: flights.length > 1 ? flights[at ? at - 1 : 1].id : null }),
        route: f.route.map((x, i) => ({ text: STOPS[x][0], sep: i ? '›' : '' })),
        next: this.nextStops(f, mars).map((x) => ({ text: '+ ' + STOPS[x][0], add: () => this.editFlight(f.id, (g) => { g.route.push(x); }) })),
        undo: () => this.editFlight(f.id, (g) => { g.route.pop(); }), usual: () => this.editFlight(f.id, (g) => { g.route = this.usualRoute(g.v, g.crew > 0, mars); }),
        count: f.n, fewer: () => this.editFlight(f.id, (g) => { g.n = Math.max(1, g.n - 1); }), more: () => this.editFlight(f.id, (g) => { g.n = Math.min(30, g.n + 1); }),
        hasCrew: !!q.crew, crew: f.crew, crewMax: mars ? c.N : q.crew,
        crewDown: () => this.editFlight(f.id, (g) => { g.crew = Math.max(0, g.crew - 1); }),
        crewUp: () => this.editFlight(f.id, (g) => { g.crew = Math.min(mars ? c.N : q.crew, g.crew + 1); if (g.crew === 1 && (g.route.join() === this.usualRoute(g.v, false, mars).join())) g.route = this.usualRoute(g.v, true, mars); }),
        hasCargo: !q.tank && cap > 0, loadText: this.tonnes(t) + ' of ' + this.tonnes(cap), loadPct: Math.min(100, cap ? t / cap * 100 : 0).toFixed(0) + '%', loadColor: t > cap + 0.0005 ? '#FFB86B' : '#A9D18E',
        fill: () => this.editFlight(f.id, (g, all) => this.fill(g, this.waiting(all, list), list, mars, c)), empty2: () => this.editFlight(f.id, (g) => { g.cargo = {}; }),
        // What this flight carries or could carry comes first; the rest is greyed below.
        rows: list.groups.slice().sort((a, b) => ((f.cargo[a.name] || left[a.name] > 0) ? 0 : 1) - ((f.cargo[b.name] || left[b.name] > 0) ? 0 : 1)).map((x) => {
          const here = Math.min(f.cargo[x.name] || 0, x.units.length), wait = Math.max(0, left[x.name]);
          return { name: x.name, sub: x.bulk ? this.tonnes(x.t) + ' in all · ' + this.tonnes(wait * 0.5 > x.t ? x.t : x.units.slice(x.units.length - wait).reduce((a, u) => a + u, 0)) + ' waiting' : (x.units.length > 1 ? x.units.length + ' × ' : '') + this.tonnes(x.units[0]) + ' · ' + wait + ' waiting',
            here: x.bulk ? this.tonnes(x.units.slice(0, here).reduce((a, u) => a + u, 0)) : String(here), dim: here || wait ? 1 : 0.45, got: here ? '#A9D18E' : '#9AA3B8',
            less: () => this.editFlight(f.id, (g) => { if ((g.cargo[x.name] || 0) > 1) g.cargo[x.name]--; else delete g.cargo[x.name]; }),
            more: () => this.editFlight(f.id, (g, all) => { if (this.waiting(all, list)[x.name] > 0) g.cargo[x.name] = (g.cargo[x.name] || 0) + 1; }) };
        })
      });
    }
    return Object.assign(v, { bat: bat, showScene: false });
  },

  // A mission file from a code, keeping only what the chart understands.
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
