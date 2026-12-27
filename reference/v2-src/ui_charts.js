// ================= Simulate: large graphs =================
const CHART_PAGE = Component.prototype.renderVals;
// Round steps for an axis: 1, 2, 2.5 or 5 times a power of ten.
const niceStep = (span, n) => {
  const raw = span / n, p = Math.pow(10, Math.floor(Math.log10(raw))), k = raw / p;
  return (k <= 1 ? 1 : k <= 2 ? 2 : k <= 2.5 ? 2.5 : k <= 5 ? 5 : 10) * p;
};
const CHART = { w: 560, h: 260, l: 58, r: 14, t: 14, b: 34 };

Object.assign(Component.prototype, {
  lineChart(o) {
    const C = CHART, data = o.data, D = o.D, n = data.length - 1;
    const lo = Math.min(0, ...data), hiData = Math.max(...data, o.limit || 0, o.floorTop || 0);
    const step = niceStep((hiData - lo) || 1, 4), bottom = Math.floor(lo / step) * step, top = Math.max(bottom + step, Math.ceil(hiData * 1.02 / step) * step);
    const X = (d) => C.l + d / D * (C.w - C.l - C.r), Y = (v) => C.t + (top - v) / (top - bottom) * (C.h - C.t - C.b);
    const r = (v) => +v.toFixed(1);
    const num = (v) => (Math.abs(v) >= 1000 ? this.fmt(v) : Math.abs(v) >= 10 || Number.isInteger(v) ? String(Math.round(v)) : v.toFixed(1));
    let line = '';
    data.forEach((v, i) => { line += (i ? 'L' : 'M') + r(X(i / n * D)) + ' ' + r(Y(v)); });
    const grid = [], ylab = [], xlab = [];
    for (let v = bottom; v <= top + step / 2; v += step) { grid.push({ d: 'M' + C.l + ' ' + r(Y(v)) + 'H' + (C.w - C.r), c: Math.abs(v) < step / 100 ? 'rgba(208,227,255,0.55)' : 'rgba(208,227,255,0.13)' }); ylab.push({ x: C.l - 8, y: r(Y(v) + 4), text: num(v) }); }
    const xs = niceStep(D, 6);
    for (let d = 0; d <= D + 0.001; d += xs) xlab.push({ x: r(X(d)), y: C.h - 16, text: String(Math.round(d)) });
    const at = Math.min(n, Math.max(0, Math.round(o.day / D * n))), v = data[at];
    const marks = (o.events || []).map((e) => ({ x: r(X(e.day)), d: 'M' + r(X(e.day)) + ' ' + C.t + 'V' + (C.h - C.b), tx: r(Math.min(C.w - C.r - 34, Math.max(C.l + 34, X(e.day)))), text: e.label, ty: C.t + 10 }));
    marks.forEach((m, i) => { if (i && m.tx - marks[i - 1].tx < 70) m.ty = marks[i - 1].ty + 13; });
    return {
      title: o.title, unit: o.unit, headline: o.headline, hc: o.bad ? '#FFB86B' : '#A9D18E', now: 'Day ' + o.day + ': ' + num(v) + ' ' + o.unit,
      grid: grid, ylab: ylab, xlab: xlab, line: line, area: line + 'L' + r(X(D)) + ' ' + r(Y(bottom)) + 'L' + r(X(0)) + ' ' + r(Y(bottom)) + 'Z', stroke: o.stroke,
      hasLimit: o.limit !== undefined, limitD: o.limit !== undefined ? 'M' + C.l + ' ' + r(Y(o.limit)) + 'H' + (C.w - C.r) : '', limitText: o.limitText || '', limitY: o.limit !== undefined ? r(Y(o.limit) - 5) : 0, limitX: C.w - C.r - 4,
      marks: marks, cursor: 'M' + r(X(o.day)) + ' ' + C.t + 'V' + (C.h - C.b), dotX: r(X(o.day)), dotY: r(Y(v)), aria: o.title + '. ' + o.headline,
      shade: o.fail !== undefined ? { x: r(X(o.fail)), w: r(Math.max(2, C.w - C.r - X(o.fail))), y: C.t, h: C.h - C.t - C.b } : { x: 0, w: 0, y: 0, h: 0 },
      pick: (e) => {
        const el = e.currentTarget, m = el.getScreenCTM && el.getScreenCTM();
        if (!m) return;
        const d = Math.round(((e.clientX - m.e) / m.a - C.l) / (C.w - C.l - C.r) * D);
        this.stop(); this.setState({ day: Math.max(0, Math.min(D, d)), playing: false });
      }
    };
  },

  bigCharts(c, R, day) {
    const p = R.plan, D = c.D, f = (v) => this.fmt(v), S = R.series, b = c.b;
    const lowest = (a) => { let i = 0; a.forEach((v, k) => { if (v < a[i]) i = k; }); return { v: a[i], d: i }; };
    const ranOut = (a) => { const i = a.findIndex((v) => v <= 0.001); return i; };
    const failed = (k) => !!R.fail && R.fail.fn === k;
    const evs = (ids) => R.events.filter((e) => ids[e.id] && !this.state.off[e.id]).map((e) => ({ day: e.day, label: ids[e.id] }));
    const mk = (o) => this.lineChart(Object.assign({ D: D, day: day, fail: failed(o.fn) ? R.fail.day : undefined, bad: failed(o.fn) }, o));
    const o2 = lowest(S.o2), w = lowest(S.water), food = lowest(S.food), batt = lowest(S.batt), cool = lowest(S.cool), dose = S.dose[S.dose.length - 1];
    return [
      mk({ title: 'Oxygen in reserve', unit: 'kg', fn: 'air', data: S.o2, stroke: '#7FC8C0', limit: 0, limitText: 'empty', events: evs({ air: 'fault', blight: 'blight' }),
        headline: b.air === 'none' ? 'No air system.' : ranOut(S.o2) >= 0 ? 'Runs out on day ' + ranOut(S.o2) + '.' : 'Never runs out. Lowest ' + f(o2.v) + ' kg, about ' + Math.floor(o2.v / (0.84 * c.N)) + ' days for this crew.' }),
      mk({ title: 'Water in the tanks', unit: 'kg', fn: 'water', data: S.water, stroke: '#6FA0E0', limit: 0, limitText: 'empty', events: evs({ water: 'recycler breaks' }),
        headline: ranOut(S.water) >= 0 && S.water[0] > 0 ? 'Runs out on day ' + ranOut(S.water) + '.' : S.water[0] <= 0 ? (p.ice ? 'No tank: the ice plant supplies the water.' : 'No water stored.') : 'Lowest ' + f(w.v) + ' kg on day ' + w.d + '.' }),
      mk({ title: 'Packaged food left', unit: 'days', fn: 'food', data: S.food, stroke: '#A9D18E', limit: 0, limitText: 'empty', events: evs({ blight: 'blight' }),
        headline: ranOut(S.food) >= 0 ? 'Runs out on day ' + ranOut(S.food) + '.' : f(food.v) + ' days of food spare at the end.' }),
      mk({ title: 'Stored energy at its lowest', unit: 'kWh', fn: 'power', data: S.batt, stroke: '#FFD45C', limit: 0, limitText: 'flat', floorTop: p.E, events: evs({ dark: c.site === 'mars' ? 'nights' : 'dark', storm: 'dust storm' }),
        headline: p.E <= 0 ? (p.fis >= p.ess ? 'No batteries: fission carries the base through the dark.' : 'No stored energy for the dark.') : 'Lowest ' + f(batt.v) + ' of ' + f(p.E) + ' kWh (' + Math.round(batt.v / p.E * 100) + '%).' }),
      mk({ title: 'Cooling to spare', unit: 'kW', fn: 'heat', data: S.cool, stroke: '#FF8A65', limit: 0, limitText: 'overheats below', events: evs({ meteor: 'radiator hit' }),
        headline: cool.v < -0.001 ? 'Short by ' + (-cool.v).toFixed(1) + ' kW.' : cool.v.toFixed(1) + ' kW to spare at the tightest point.', bad: cool.v < -0.001 }),
      mk({ title: 'Radiation dose so far', unit: 'mSv', fn: 'rad', data: S.dose, stroke: '#FF6B8A', limit: 600, limitText: 'career limit 600', events: evs({ spe: 'solar storm' }),
        headline: f(dose) + ' mSv on the surface, ' + Math.round(dose / 6) + '% of the career limit.', bad: dose > 600 })
    ];
  },

  barCharts(c, R) {
    const p = R.plan, mass = this.masses(c.site, c.N, c.D, c.b), FNS = this.FNS();
    const rows = FNS.filter((x) => mass.by[x.id] > 0.0005).map((x) => ({ name: x.name, color: x.color, v: mass.by[x.id] })).sort((a, b) => b.v - a.v);
    const top = rows.length ? rows[0].v : 1;
    const P = p.P;
    const made = [['Solar masts', p.solar, '#FFD45C'], ['Fission', (c.b.fission || 0) * 40, '#FFB86B'], ['Radioisotope', (c.b.rtg || 0) * 0.11, '#C9A57A']];
    const used = [['Base loads', P.base, '#D0E3FF'], ['Air', P.air, '#7FC8C0'], ['Water', P.water, '#6FA0E0'], ['Medical', P.med, '#E6A0C4'], ['Radio', P.comms, '#B39DFF'], ['Crop lights', P.crop, '#A9D18E'], ['Resource plants', P.isru, '#E0A84E']];
    const max = Math.max(p.supply, p.total, 1);
    const stack = (list) => list.filter((x) => x[1] > 0.001).map((x) => ({ name: x[0], v: x[1].toFixed(1) + ' kW', color: x[2], w: (x[1] / max * 100).toFixed(2) + '%' }));
    return {
      mass: rows.map((x) => ({ name: x.name, color: x.color, v: this.tonnes(x.v), w: Math.max(1, x.v / top * 100).toFixed(1) + '%', share: Math.round(x.v / mass.total * 100) + '%' })), total: this.tonnes(mass.total),
      made: stack(made), used: stack(used), madeText: p.supply.toFixed(0) + ' kW', usedText: p.total.toFixed(1) + ' kW',
      power: p.total > p.supply + 0.001 ? 'Short by ' + (p.total - p.supply).toFixed(1) + ' kW.' : (p.supply - p.total).toFixed(1) + ' kW spare when the Sun is up.', pc: p.total > p.supply + 0.001 ? '#FFB86B' : '#A9D18E'
    };
  },

  renderVals() {
    const v = CHART_PAGE.call(this);
    const s = this.state, step = s.step || this.props.start || 'site';
    if (step !== 'simulate') return v;
    const c = this.current(), view = s.simView || 'cut', on = (x) => (x ? 'on' : ''), noGl = typeof document === 'undefined' || !GL3.renderer();
    const simTabs = [['cut', 'Cutaway'], ['base', 'Whole base'], ['graphs', 'Graphs']].map((t) => ({ text: t[1], cls: on(view === t[0]), pick: () => this.setState({ simView: t[0] }) }));
    const out = { hasSimTabs: true, simTabs: simTabs, isGraphs: view === 'graphs', isSimBase: view === 'base', toGraphs: () => this.setState({ simView: 'graphs' }) };
    if (view !== 'cut') out.showScene = false;
    if (view === 'graphs') {
      const R = this.sim(c.site, c.N, c.D, c.b, s.off);
      out.gridCls = 'graphs';
      out.big = this.bigCharts(c, R, v.day);
      out.bars = this.barCharts(c, R);
    }
    if (view === 'base') {
      out.noGlHere = noGl; out.hasGl = !noGl;
      if (!noGl) {
        const cam = this.view3('base', 'orbit');
        this.feed(cam, JSON.stringify([c.site, c.N, c.D, c.b, !!s.roofOff]), () => this.baseScene(c.site, c.N, c.D, c.b, { roof: !s.roofOff }));
        out.baseRef = cam.ref;
        out.show3d = true;
        out.spinL = () => cam.spin(-0.4); out.spinR = () => cam.spin(0.4); out.nearer = () => cam.zoomBy(1 / 1.25); out.further = () => cam.zoomBy(1.25);
      }
    }
    return Object.assign(v, out);
  }
});
