// ================= Reports and pictures =================
const xml = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

Object.assign(Component.prototype, {
  jpegOf(url, w, h) { return { data: atob(url.split(',')[1]), w: w, h: h }; },

  planSvg(c) {
    const p = this.planView(c), box = p.box.split(' ').map(Number), W = 1500, H = Math.round(W * box[3] / box[2]);
    const lines = (list, extra) => list.map((l) => '<path d="' + l.d + '"' + extra + '/>').join('');
    return { w: W, h: H, svg: '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="' + p.box + '" font-family="Arial, sans-serif"><rect x="' + box[0] + '" y="' + box[1] + '" width="' + box[2] + '" height="' + box[3] + '" fill="#10182A"/>' +
      lines(p.grid, ' stroke="rgba(208,227,255,0.12)" stroke-width="' + p.sw + '" fill="none"') +
      p.links.map((l) => '<line x1="' + l.x1 + '" y1="' + l.y1 + '" x2="' + l.x2 + '" y2="' + l.y2 + '" stroke="' + l.c + '" stroke-width="' + l.w + '" stroke-dasharray="' + l.dash + '"/>' + (l.node ? '<circle cx="' + l.cx + '" cy="' + l.cy + '" r="1.1" fill="' + l.c + '"/>' : '')).join('') +
      p.mods.map((m) => '<g transform="' + m.tr + '">' + m.wheels.map((q) => '<rect x="' + q.x + '" y="' + q.y + '" width="1.4" height="0.7" fill="#2A3147"/>').join('') + '<rect x="' + m.x + '" y="' + m.y + '" width="' + m.w + '" height="' + m.h + '" rx="' + m.rx + '" fill="' + m.fill + '" stroke="' + m.stroke + '" stroke-width="' + m.sw + '"/>' + (m.hatch ? '<rect x="' + m.hx + '" y="' + m.hy + '" width="0.7" height="1.8" fill="#D9533B"/>' : '') + '</g>').join('') +
      p.ext.map((e) => '<path d="' + e.d + '" fill="' + e.fill + '"/>').join('') +
      p.texts.map((t) => '<text x="' + t.x + '" y="' + t.y + '" font-size="' + t.fs + '" fill="' + t.c + '" text-anchor="middle">' + xml(t.text) + '</text>').join('') + '</svg>' };
  },

  chartSvg(charts) {
    const cw = 560, ch = 320, W = cw * 2 + 30, H = ch * Math.ceil(charts.length / 2) + 10;
    let out = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" font-family="Arial, sans-serif"><rect width="' + W + '" height="' + H + '" fill="#0D1322"/>';
    charts.forEach((c, i) => {
      out += '<g transform="translate(' + (10 + (i % 2) * (cw + 10)) + ' ' + (10 + Math.floor(i / 2) * ch) + ')"><text x="10" y="18" fill="#F6F6F6" font-size="17" font-weight="700">' + xml(c.title + ' (' + c.unit + ')') + '</text><text x="10" y="40" fill="' + c.hc + '" font-size="14">' + xml(c.headline) + '</text><g transform="translate(0 50)">' +
        (c.shade.w ? '<rect x="' + c.shade.x + '" y="' + c.shade.y + '" width="' + c.shade.w + '" height="' + c.shade.h + '" fill="rgba(255,79,109,0.16)"/>' : '') +
        c.grid.map((g) => '<path d="' + g.d + '" stroke="' + g.c + '" fill="none"/>').join('') +
        '<path d="' + c.area + '" fill="' + c.stroke + '" opacity="0.14"/><path d="' + c.line + '" fill="none" stroke="' + c.stroke + '" stroke-width="2.6"/>' +
        (c.hasLimit ? '<path d="' + c.limitD + '" stroke="#FF8A9E" stroke-width="1.4" stroke-dasharray="6 4" fill="none"/><text x="' + c.limitX + '" y="' + c.limitY + '" fill="#FF8A9E" font-size="11" text-anchor="end">' + xml(c.limitText) + '</text>' : '') +
        c.marks.map((m) => '<path d="' + m.d + '" stroke="rgba(246,246,246,0.35)" stroke-dasharray="2 4" fill="none"/><text x="' + m.tx + '" y="' + m.ty + '" fill="#C9D3D6" font-size="11" text-anchor="middle">' + xml(m.text) + '</text>').join('') +
        c.ylab.map((t) => '<text x="' + t.x + '" y="' + t.y + '" fill="#9AA3B8" font-size="11" text-anchor="end">' + xml(t.text) + '</text>').join('') +
        c.xlab.map((t) => '<text x="' + t.x + '" y="' + t.y + '" fill="#9AA3B8" font-size="11" text-anchor="middle">' + t.text + '</text>').join('') +
        '<text x="300" y="258" fill="#9AA3B8" font-size="11" text-anchor="middle">day</text></g></g>';
    });
    return { w: W, h: H, svg: out + '</svg>' };
  },

  // Flights in groups of seven, so each chart stays readable on a page.
  batPictures(c, flights, list) {
    const out = [];
    for (let i = 0; i < flights.length; i += 7) out.push(this.batSvg(c, this.batShapes(c, flights.slice(i, i + 7), list, null, i)));
    return out;
  },

  // Turn a list of SVG drawings into JPEGs, one after another.
  rasterAll(pics, done) {
    const out = [];
    const next = (i) => {
      if (i >= pics.length) return done(out);
      this.raster(pics[i], 'image/jpeg', (r) => { out.push(r ? this.jpegOf(r.url, r.w, r.h) : null); next(i + 1); });
    };
    next(0);
  },

  missionBlocks(c, add, flights, list, res, bats) {
    add('head', 'Mission bat chart: ' + res.launches + ' launches, ' + res.passed + ' of ' + res.rows.length + ' checks met');
    bats.forEach((img) => { if (img) add('image', '', 0, img); });
    flights.forEach((f, i) => {
      const v = FLEET[f.v], cargo = Object.keys(f.cargo).map((k) => { const q = list.by[k]; if (!q) return ''; return q.bulk ? this.tonnes(q.units.slice(0, f.cargo[k]).reduce((a, u) => a + u, 0)) + ' ' + k.toLowerCase() : f.cargo[k] + ' x ' + k.toLowerCase(); }).filter(Boolean);
      add('text', (i + 1) + '. ' + v.name + (v.tank ? ' x ' + f.n + ' launches' : '') + ': ' + f.route.map((x) => STOPS[x][0].toLowerCase()).join(', ') + '.' + (f.crew ? ' Crew: ' + f.crew + '.' : ''), 0);
      if (cargo.length) add('text', 'Carries ' + this.tonnes(this.load(f, list)) + ': ' + cargo.join(', ') + '.', 14);
    });
    res.rows.forEach((r) => add('text', (r.ok ? 'MET      ' : 'MISSED  ') + r.name + ': ' + r.detail));
  },

  reportBlocks(c, pics) {
    const site = c.site, N = c.N, D = c.D, b = c.b;
    const R = this.sim(site, N, D, b, this.state.off), p = R.plan, m = this.modSpec(N, b), g = this.layoutBase(N, b), mass = this.masses(site, N, D, b), lay = this.layoutScore(N, b), test = this.failureTest(site, N, D, b), loop = this.loopData(N, b, p);
    const out = [], add = (t, s, i, img) => out.push({ t: t, s: s, i: i, img: img });
    add('title', this.state.name || 'My habitat');
    add('sub', 'LASAR LAB habitat concept report. ' + this.sites()[site].name + '. Crew of ' + N + ', ' + D + ' days.');
    if (this.state.note) add('text', this.state.note);
    if (pics.base) add('image', '', 0, pics.base);
    add('head', 'Design review');
    this.review(site, N, D, b, R).forEach((r) => add('text', (r.ok ? 'MET      ' : 'MISSED  ') + r.name + ': ' + r.detail));
    add('head', 'Key figures');
    add('text', 'Landed mass ' + mass.total.toFixed(1) + ' t. Surface dose ' + this.fmt(R.dose) + ' mSv. Power ' + p.supply.toFixed(0) + ' kW made, ' + p.total.toFixed(1) + ' kW needed. Heat ' + p.Q.toFixed(1) + ' kW against ' + p.cap.toFixed(1) + ' kW of radiator. Battery and fuel cell energy ' + this.fmt(p.E) + ' kWh.');
    if (site === 'mars') { const f = FLIGHTS.find((x) => x.id === D); if (f) add('text', 'Flight path: ' + f.name + '. Out ' + f.out + ' days, ' + D + ' days on Mars, back ' + f.back + ' days. About ' + this.fmt(this.flightDose(D)) + ' mSv in flight (not counted above).'); }

    add('head', 'Modules and connectors');
    if (!g.mods.length) add('text', 'No pressure shell chosen.');
    g.mods.forEach((q, i) => {
      const one = m.all[i];
      add('text', q.id + ': ' + (q.name || this.shellName(q.type) + ' module') + ', ' + (q.o === 'standing' ? 'standing' : 'lying') + ', ' + q.d + ' m across, ' + q.len + ' m long, ' + (one.hull + one.chassis).toFixed(1) + ' t, ' + one.vol.toFixed(0) + ' m³' + (q.mob ? ', on wheels' : '') + '. ' + (one.fits.length ? 'Fits ' + one.fits.join(', ') : 'Fits no listed lander') + '.', 0);
    });
    g.links.forEach((l) => add('text', g.mods[l[0]].id + ' to ' + g.mods[l[1]].id + ': ' + (CONNS[l[2]] || CONNS.tunnel)[0].toLowerCase(), 10));
    if (g.mods.length) add('text', 'Free room per person ' + m.per.toFixed(0) + ' m³. ' + this.egress(N, b).why + ' ' + (b.mobile ? 'Mobile base: no soil cover.' : b.cover ? b.cover + ' cm soil cover.' : 'No soil cover.'));
    if (pics.plan) { add('head', 'Site plan (5 m grid)'); add('image', '', 0, pics.plan); }

    add('head', 'Interior layout: ' + lay.score + ' of 100');
    g.mods.forEach((q) => {
      for (let d = 0; d < this.floorOf(q).decks; d++) {
        const here = g.items.filter((it) => it.m === q.id && it.dk === d).map((it) => this.INT(it.t).name);
        if (here.length) add('text', q.id + (this.floorOf(q).decks > 1 ? ', deck ' + (d + 1) : '') + ': ' + here.filter((x, i, a) => a.indexOf(x) === i).map((x) => { const n = here.filter((y) => y === x).length; return (n > 1 ? n + ' x ' : '') + x; }).join(', '), 10);
      }
    });
    lay.rows.forEach((r) => add('text', (r.ok ? 'OK ' : 'X  ') + r.text + ' (' + r.pts + '/' + r.max + ')', 10));
    const kit = this.kitList(g.kit);
    if (kit.length) {
      add('head', 'Equipment added from the component library');
      kit.forEach((k) => add('text', k.n + ' x ' + k.part.name + ' (' + k.part.maker + ', ' + k.part.status.toLowerCase() + ')' + (k.known ? ': ' + k.mass.toFixed(2) + ' t' : ': mass not published'), 10));
    }
    add('head', 'Mass by system');
    Object.keys(mass.by).forEach((k) => add('text', (this.FNS().find((x) => x.id === k) || { name: k }).name + ': ' + mass.by[k].toFixed(2) + ' t', 10));
    add('head', 'Life support loop');
    loop.out.forEach((o) => add('text', o.k + ': ' + o.v, 10));
    if (pics.charts) { add('head', 'The mission, day by day'); add('image', '', 0, pics.charts); }
    add('head', 'Failure test: ' + test.passed + ' of ' + test.rows.length + ' passed');
    test.rows.forEach((r) => add('text', (r.ok ? 'PASS  ' : 'FAIL  ') + r.name + '. ' + r.result));
    add('head', 'Build order (estimated)');
    let day = 0, eva = 0;
    this.buildSteps(N, b).forEach((s, i) => { day += s.days; eva += s.eva; add('text', (i + 1) + '. Day ' + day + ': ' + s.label, 10); });
    add('text', 'About ' + day + ' days and ' + eva + ' spacewalk hours in total.');
    const flights = this.mission2().flights;
    if (flights.length) { const list = this.cargoList(c); this.missionBlocks(c, add, flights, list, this.checks(c, flights, list), pics.bats || []); }
    add('head', 'How to read these figures');
    add('note', 'A concept study tool, not a certified analysis. Shell densities, consumables and several hardware figures come from published NASA and industry sources; telescoping shell density, chassis mass, fuel cell, connector, furniture sizes, lander fairing sizes and tanker counts, passive cooling, build times and spacewalk hours are estimates. Check every figure before using it in a design.');
    return out;
  },

  downloadReport() {
    const c = this.current(), flights = this.mission2().flights;
    this.setState({ saveMsg: 'Writing the report…', pdfUrl: null });
    let base = null;
    try {
      const sc = this.baseScene(c.site, c.N, c.D, c.b, { roof: false });
      sc.title = this.state.name || 'My habitat'; sc.subtitle = this.sceneSubtitle(c) + ' · shown without its soil roof';
      const url = c.b.shell === 'none' ? null : this.view3('report', 'orbit').still(sc, 1500, 1000, 'image/jpeg');
      if (url) base = this.jpegOf(url, 1500, 1000);
    } catch (e) { base = null; }
    const R = this.sim(c.site, c.N, c.D, c.b, this.state.off);
    const pics = [this.chartSvg(this.bigCharts(c, R, R.D))].concat(c.b.shell === 'none' ? [] : [this.planSvg(c)], flights.length ? this.batPictures(c, flights, this.cargoList(c)) : []);
    this.rasterAll(pics, (done) => {
      const hasPlan = c.b.shell !== 'none';
      const set = { base: base, charts: done[0], plan: hasPlan ? done[1] : null, bats: done.slice(hasPlan ? 2 : 1) };
      this.saveFile(this.fileName(' report.pdf'), 'application/pdf', btoa(this.makePdf(this.reportBlocks(c, set))), 'Report');
    });
  },

  missionReport(c, flights, list, res) {
    this.setState({ saveMsg: 'Writing the mission report…', pdfUrl: null });
    this.rasterAll(this.batPictures(c, flights, list), (bats) => {
      const out = [], add = (t, s, i, img) => out.push({ t: t, s: s, i: i, img: img });
      add('title', (this.state.name || 'My habitat') + ': mission plan');
      add('sub', 'LASAR LAB concept study. ' + this.sites()[c.site].name + '. Crew of ' + c.N + ', ' + c.D + ' days. ' + this.tonnes(list.total) + ' to land.');
      this.missionBlocks(c, add, flights, list, res, bats);
      add('head', 'How to read these figures');
      add('note', 'A concept study tool, not a certified mission analysis. Lander capacities are maker claims where published; tanker counts, cargo bay sizes and Mars capacity are estimates.');
      this.saveFile(this.fileName(' mission plan.pdf'), 'application/pdf', btoa(this.makePdf(out)), 'Mission report');
    });
  }
});
