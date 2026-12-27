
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
  saveFile(name, type, data64, what) {
    const raw = atob(data64), bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i) & 255;
    return this.saveBlob(name, new Blob([bytes], { type: type }), what);
  },

  async saveBlob(name, blob, what) {
    // A link the viewer can press, for places with no download service.
    const link = (msg) => {
      if (typeof FileReader === 'undefined') return this.setState({ saveMsg: msg });
      const rd = new FileReader();
      rd.onload = () => this.setState({ saveMsg: msg, pdfUrl: rd.result, pdfName: name });
      rd.readAsDataURL(blob);
    };
    try {
      const host = typeof window !== 'undefined' && window.claude && window.claude.use ? await window.claude.use('downloads') : null;
      if (host) { await host.save({ filename: name, data: blob }); this.setState({ saveMsg: what + ' saved.', pdfUrl: null }); return; }
    } catch (e) {
      if (e && e.code === 'declined') return this.setState({ saveMsg: 'Download cancelled.' });
      return link('The download did not work here. Try the link below.');
    }
    link(what + ' ready. Use the link below.');
  },

});
