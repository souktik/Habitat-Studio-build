// ================= Screens: design studio, component library, 3D views, report and files =================
const CORE_PAGE = Component.prototype.renderVals;
const MODTINT = { rigid: '#DEE2E9', inflatable: '#E0D4BA', telescopic: '#B9C8DF', airlock: '#F0BE3C' };
const SHAPELY = ['module', 'inflatable', 'origami', 'airlock'];
const STATUSTINT = { Flown: '#A9D18E', 'In development': '#D0E3FF', Concept: '#FFB86B', Paused: '#9AA3B8', Cancelled: '#FF8A9E', Game: '#C9D3D6' };
const snap = (v, k) => +(Math.round(v / k) * k).toFixed(2);
// Four corners of a module's footprint, for overlap checks.
const corners = (m, shrink) => {
  const a = m.a * Math.PI / 180, L = (m.o === 'standing' ? m.d * 0.9 : m.len) / 2 - (shrink || 0), W = m.d / 2 - (shrink || 0), c = Math.cos(a), s = Math.sin(a);
  return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map((k) => [m.x + c * L * k[0] - s * W * k[1], m.y + s * L * k[0] + c * W * k[1]]);
};
const crosses = (p, q) => [p, q].every((poly) => [0, 1].every((i) => {
  const e = [poly[i + 1][0] - poly[i][0], poly[i + 1][1] - poly[i][1]], n = [-e[1], e[0]];
  const span = (pts) => { const v = pts.map((t) => t[0] * n[0] + t[1] * n[1]); return [Math.min(...v), Math.max(...v)]; };
  const a = span(p), b = span(q);
  return a[1] > b[0] && b[1] > a[0];
}));

Object.assign(Component.prototype, {
  current() {
    const s = this.state, m = this.mission(), b = s.build || this.presets(m.siteId, m.N, m.D)[this.props.preset || 'empty'];
    return { site: m.siteId, N: m.N, D: m.D, b: b };
  },
  change(patch) {
    const c = this.current();
    this.stop();
    this.setState({ build: Object.assign({}, c.b, patch), day: 0, playing: false, png: null, test: null, pdfUrl: null, saveMsg: '' });
  },
  // Any hand edit takes a copy of the layout in force and changes that.
  editDesign(fn) {
    const c = this.current(), d = this.design(c.N, c.b), copy = (l) => (l || []).map((x) => Object.assign({}, x));
    const nd = { v: 1, sync: c.b.shell, mods: copy(d.mods), links: copy(d.links), items: copy(d.items), kit: copy(d.kit), pos: Object.assign({}, d.pos), seq: (c.b.design && c.b.design.seq) || 100 };
    const patch = fn(nd, c) || {};
    this.change(Object.assign({ design: nd }, patch));
  },

  addModule(spec) {
    const c = this.current(), shellNone = c.b.shell === 'none';
    const type = spec.type || 'rigid';
    this.editDesign((d) => {
      if (shellNone) { d.mods = []; d.links = []; d.items = []; }
      const n = 1 + d.mods.reduce((t, m) => Math.max(t, +m.id.slice(1) || 0), 0);
      const from = d.mods.find((m) => m.id === this.state.sel) || d.mods[d.mods.length - 1];
      const air = type === 'airlock';
      const mod = Object.assign({ id: 'M' + n, type: type, o: air ? 'lying' : c.b.orient || 'lying', d: air ? 4 : c.b.dia || 6, len: air ? 5.5 : c.b.len || 10, x: 0, y: 0, a: 0, mob: !!c.b.mobile, hatch: false }, spec);
      if (from) {
        const gap = this.state.conn === 'tunnel' ? 2.5 : 3.5, L = (m) => (m.o === 'standing' ? m.d : m.len);
        const tries = [[0, (L(from) + L(mod)) / 2 + gap, 0], [180, (L(from) + L(mod)) / 2 + gap, 0], [90, (from.d + L(mod)) / 2 + gap, 90], [270, (from.d + L(mod)) / 2 + gap, 90]];
        let done = false;
        for (let ring = 0; ring < 6 && !done; ring++) {
          for (let i = 0; i < tries.length && !done; i++) {
            const t = tries[i], r = (from.a + t[0]) * Math.PI / 180, far = t[1] + ring * (L(mod) + gap);
            const q = Object.assign({}, mod, { x: snap(from.x + Math.cos(r) * far, 0.5), y: snap(from.y + Math.sin(r) * far, 0.5), a: (from.a + t[2]) % 360 });
            if (!d.mods.some((o) => crosses(corners(q, -0.6), corners(o)))) { Object.assign(mod, q); done = true; }
          }
        }
        if (!done) mod.y = from.y + 14;
        d.links.push({ a: from.id, b: mod.id, t: this.state.conn || 'tunnel' });
      } else if (c.b.exit !== 'none') mod.hatch = !air;
      d.mods.push(mod);
      setTimeout(() => this.setState({ sel: mod.id }), 0);
      return shellNone ? { shell: air ? 'rigid' : type } : {};
    });
  },

  removeModule(id) {
    this.editDesign((d) => {
      d.mods = d.mods.filter((m) => m.id !== id);
      d.links = d.links.filter((l) => l.a !== id && l.b !== id);
      d.items = d.items.filter((i) => i.m !== id);
      return d.mods.length ? {} : { shell: 'none' };
    });
    this.setState({ sel: null, link: false });
  },

  // First free spot for one item on a deck: clear of others and of the walkway if it can be.
  spotFor(f, others, t) {
    const kind = this.INT(t);
    for (let pass = 0; pass < 3; pass++) {
      for (let r = 0; r < 2; r++) {
        const w = r ? kind.h : kind.w, h = r ? kind.w : kind.h;
        for (let y = f.W / 2; y >= -f.W / 2; y -= 0.1) {
          for (let x = -f.L / 2; x <= f.L / 2; x += 0.1) {
            const q = { x: snap(x, 0.1), y: snap(y, 0.1), w: w, h: h };
            if (!this.fitsFloor(f, q)) continue;
            if (pass < 2 && t !== 'shelter' && others.some((o) => o.t !== 'shelter' && overlapRect(q, this.rectOf(o)))) continue;
            if (pass < 1 && t !== 'shelter' && this.inAisle(f, q)) continue;
            return { x: q.x, y: q.y, r: r };
          }
        }
      }
    }
    return { x: 0, y: 0, r: 0 };
  },

  addItem(mid, dk, t) {
    this.editDesign((d) => {
      const m = d.mods.find((x) => x.id === mid);
      if (!m) return;
      const spot = this.spotFor(this.floorOf(m), d.items.filter((i) => i.m === mid && i.dk === dk), t);
      d.seq += 1;
      const id = 'U' + d.seq;
      d.items.push({ id: id, t: t, m: mid, dk: dk, x: spot.x, y: spot.y, r: spot.r });
      setTimeout(() => this.setState({ selIt: id }), 0);
    });
  },

  arrangeAll() {
    const c = this.current(), got = this.autoArrange(c.N, c.b);
    this.editDesign((d) => { d.items = got.items; });
    this.setState({ selIt: null, fitNote: got.left.length ? 'No room left for: ' + got.left.filter((x, i, a) => a.indexOf(x) === i).join(', ') + '. Add a module or make one bigger.' : 'Everything on the list is placed.' });
  },

  // ---------- pointer drag, shared by the site plan and the floor plan ----------
  svgPoint(e) {
    const el = e.currentTarget.ownerSVGElement || e.currentTarget, m = el.getScreenCTM && el.getScreenCTM();
    return m ? [(e.clientX - m.e) / m.a, -(e.clientY - m.f) / m.d, el] : null;
  },
  grab(e, what) {
    if (e.stopPropagation) e.stopPropagation();
    const q = this.svgPoint(e);
    if (!q) return;
    if (q[2].setPointerCapture) { try { q[2].setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ } }
    this.drag = Object.assign({ from: [q[0], q[1]], to: [what.x, what.y], moved: false }, what);
  },
  drift(e) {
    const g = this.drag;
    if (!g) return;
    const q = this.svgPoint(e);
    if (!q) return;
    const x = snap(g.x + q[0] - g.from[0], g.step), y = snap(g.y + q[1] - g.from[1], g.step);
    if (x === g.to[0] && y === g.to[1]) return;
    g.to = [x, y]; g.moved = true;
    this.setState({ tick: (this.state.tick || 0) + 1 });
  },
  drop() {
    const g = this.drag;
    this.drag = null;
    if (!g) return;
    if (g.moved) g.commit(g.to[0], g.to[1]); else this.setState({ tick: (this.state.tick || 0) + 1 });
  },
  where(kind, id, x, y) { const g = this.drag; return g && g.kind === kind && g.id === id ? g.to : [x, y]; },

  planView(c) {
    const s = this.state, g = this.layoutBase(c.N, c.b), ext = this.externals(c.N, c.b, c.site), on = s.sel;
    const b0 = this.bounds(g.mods), box = [b0[0], b0[1], b0[2], b0[3]];
    ext.forEach((e) => { box[0] = Math.min(box[0], e.x - 5); box[1] = Math.min(box[1], e.y - 4); box[2] = Math.max(box[2], e.x + 5); box[3] = Math.max(box[3], e.y + 4); });
    let view = [box[0] - 5, -box[3] - 5, box[2] - box[0] + 10, box[3] - box[1] + 10];
    const wantW = Math.max(view[2], view[3] * 1.5, 50), wantH = Math.max(view[3], wantW / 1.5);
    view = [view[0] - (wantW - view[2]) / 2, view[1] - (wantH - view[3]) / 2, wantW, wantH];
    if (this.drag && this.drag.box) view = this.drag.box;
    const fs = view[2] / 70, n = (v) => +v.toFixed(2);
    const grid = [];
    for (let x = Math.ceil(view[0] / 5) * 5; x < view[0] + view[2]; x += 5) grid.push({ d: 'M' + x + ' ' + n(view[1]) + 'v' + n(view[3]) });
    for (let y = Math.ceil(view[1] / 5) * 5; y < view[1] + view[3]; y += 5) grid.push({ d: 'M' + n(view[0]) + ' ' + y + 'h' + n(view[2]) });
    const M = g.mods.map((m) => { const p = this.where('mod', m.id, m.x, m.y); return Object.assign({}, m, { x: p[0], y: p[1] }); });
    const hit = {};
    M.forEach((m, i) => M.forEach((o, j) => { if (j > i && crosses(corners(m, 0.05), corners(o, 0.05))) { hit[m.id] = true; hit[o.id] = true; } }));
    const texts = [];
    const links = g.links.map((l) => {
      const a = M[l[0]], q = M[l[1]], t = l[2];
      return { nr: t === 'tunnel' ? 0 : 1.1, x1: n(a.x), y1: n(-a.y), x2: n(q.x), y2: n(-q.y), w: t === 'tunnel' ? 1.5 : 1.8, c: t === 'airlock' ? '#F0BE3C' : t === 'node' ? '#AEB8CC' : '#7C8598', dash: t === 'tunnel' ? '0.6 0.25' : 'none', node: t !== 'tunnel', cx: n((a.x + q.x) / 2), cy: n(-(a.y + q.y) / 2) };
    });
    const mods = M.map((m, i) => {
      const L = m.o === 'standing' ? m.d : m.len, round = m.o === 'standing', sel = on === m.id;
      const hatched = g.hatches.indexOf(i) >= 0;
      texts.push({ x: n(m.x), y: n(-m.y + fs * 0.35), fs: n(fs * 1.15), c: '#08111F', text: m.id });
      return {
        tr: 'translate(' + n(m.x) + ' ' + n(-m.y) + ') rotate(' + n(-m.a) + ')', x: n(-L / 2), y: n(-m.d / 2), w: n(L), h: n(m.d), rx: n(round ? m.d / 2 : m.type === 'inflatable' ? m.d * 0.42 : m.d * 0.18),
        fill: MODTINT[m.type] || MODTINT.rigid, stroke: hit[m.id] ? '#FF4F6D' : sel ? '#4CE06A' : '#3A4560', sw: n(sel || hit[m.id] ? fs * 0.45 : fs * 0.12),
        hatch: hatched, hw: hatched ? 0.7 : 0, hx: n(L / 2 - 0.25), hy: -0.9, wheels: m.mob && !round ? [-0.3, 0.3].reduce((t, k) => t.concat([-1, 1].map((side) => ({ x: n(k * L - 0.7), y: n(side * (m.d / 2) - 0.35) }))), []) : [],
        down: (e) => {
          if (e.stopPropagation) e.stopPropagation();
          if (this.state.link && this.state.sel && this.state.sel !== m.id) {
            const from = this.state.sel, t = this.state.conn || 'tunnel';
            this.editDesign((d) => { d.links = d.links.filter((x) => !((x.a === from && x.b === m.id) || (x.b === from && x.a === m.id))); d.links.push({ a: from, b: m.id, t: t }); });
            this.setState({ link: false });
            return;
          }
          this.setState({ sel: m.id, link: false });
          this.grab(e, { kind: 'mod', id: m.id, x: g.mods[i].x, y: g.mods[i].y, step: 0.5, box: view, commit: (x, y) => this.editDesign((d) => { const q = d.mods.find((z) => z.id === m.id); q.x = x; q.y = y; }) });
        }
      };
    });
    const SIZE = { mast: [2.4, 2.4, '#3F63B8'], fission: [4.4, 4.4, '#FFC45C'], battery: [6, 2.4, '#59688A'], rfc: [6, 3, '#D6DBE6'], rtg: [4, 2, '#8A90A0'], radiator: [0, 1.4, '#F0F3F8'], comms: [3.2, 3.2, '#C3B5FF'], crop: [0, 4.8, '#5FB85A'], isru: [6, 4, '#C9A57A'], lander: [6.6, 6.6, '#C6A05C'], rover: [3.4, 1.9, '#E8EBF0'], crate: [1.8, 1.4, '#8FA0C0'] };
    const items = ext.map((e) => {
      const k = SIZE[e.kind] || SIZE.crate, w = e.kind === 'radiator' ? e.n * 3.6 : e.kind === 'crop' ? e.n : k[0], h = k[1], p = this.where('ext', e.key, e.x, e.y);
      const x = p[0], y = -p[1], round = e.kind === 'fission' || e.kind === 'comms' || e.kind === 'lander';
      const d = round ? 'M' + n(x - w / 2) + ' ' + n(y) + 'a' + n(w / 2) + ' ' + n(w / 2) + ' 0 1 0 ' + n(w) + ' 0a' + n(w / 2) + ' ' + n(w / 2) + ' 0 1 0 ' + n(-w) + ' 0Z'
        : e.kind === 'mast' ? 'M' + n(x) + ' ' + n(y - h / 2) + 'L' + n(x + w / 2) + ' ' + n(y) + 'L' + n(x) + ' ' + n(y + h / 2) + 'L' + n(x - w / 2) + ' ' + n(y) + 'Z'
          : 'M' + n(x - w / 2) + ' ' + n(y - h / 2) + 'h' + n(w) + 'v' + n(h) + 'h' + n(-w) + 'Z';
      if (e.label) texts.push({ x: n(x), y: n(y + h / 2 + fs * 1.15), fs: n(fs), c: '#C9D3D6', text: e.label });
      return { d: d, fill: k[2], down: (ev) => { this.setState({ sel: null, link: false }); this.grab(ev, { kind: 'ext', id: e.key, x: e.x, y: e.y, step: 0.5, box: view, commit: (nx, ny) => this.editDesign((dd) => { dd.pos[e.key] = [nx, ny]; }) }); } };
    });
    const warns = [];
    Object.keys(hit).length && warns.push('Modules outlined red overlap: ' + Object.keys(hit).join(', ') + '.');
    g.links.forEach((l) => {
      const a = M[l[0]], q = M[l[1]], gap = Math.hypot(q.x - a.x, q.y - a.y) - ((a.o === 'standing' ? a.d : a.len) + (q.o === 'standing' ? q.d : q.len)) / 2;
      if (gap > 12) warns.push('The connector from ' + a.id + ' to ' + q.id + ' is about ' + Math.round(gap) + ' m long. Move them closer.');
    });
    const loose = g.mods.filter((m, i) => g.mods.length > 1 && !g.links.some((l) => l[0] === i || l[1] === i)).map((m) => m.id);
    if (loose.length) warns.push(loose.join(', ') + (loose.length === 1 ? ' is' : ' are') + ' not connected to anything.');
    return { box: view.map(n).join(' '), sw: n(fs * 0.08), grid: grid, links: links, mods: mods, ext: items, texts: texts, warns: warns,
      bg: () => this.setState({ sel: null, link: false }), move: (e) => this.drift(e), up: () => this.drop() };
  },

  moduleCard(c) {
    const s = this.state, g = this.layoutBase(c.N, c.b), i = g.mods.findIndex((m) => m.id === s.sel);
    if (i < 0) return null;
    const m = g.mods[i], one = g.m.all[i], on = (x) => (x ? 'on' : '');
    const set = (patch) => this.editDesign((d) => { const q = d.mods.find((z) => z.id === m.id); Object.assign(q, patch); if (patch.type && q.part) { delete q.part; delete q.mass0; delete q.vol0; delete q.d0; delete q.len0; delete q.name; } });
    const seg = (key, opts) => opts.map((o) => ({ text: o[1], cls: on(m[key] === o[0]), pick: () => set({ [key]: o[0] }) }));
    const step = (title, key, inc, lo, hi, unit) => ({ title: title, value: m[key] + ' ' + unit, down: () => set({ [key]: Math.max(lo, +(m[key] - inc).toFixed(2)) }), up: () => set({ [key]: Math.min(hi, +(m[key] + inc).toFixed(2)) }) });
    return {
      title: m.id + ' · ' + (m.name || this.shellName(m.type) + ' module'),
      types: seg('type', [['rigid', 'Rigid'], ['inflatable', 'Inflatable'], ['telescopic', 'Telescoping'], ['airlock', 'Airlock']]),
      orients: seg('o', [['lying', 'Lying down'], ['standing', 'Standing up']]),
      sizes: [step('Diameter', 'd', 0.5, 2, 12, 'm'), step(m.o === 'standing' ? 'Height' : 'Length', 'len', 0.5, 2, 18, 'm'), step('Angle', 'a', 15, -360, 360, '°')],
      mobCls: on(m.mob), mobText: m.mob ? '● On wheels' : '○ On legs', mob: () => set({ mob: !m.mob }),
      hatchCls: on(m.hatch && c.b.exit !== 'none'), hatchText: m.hatch && c.b.exit !== 'none' ? '● Hatch fitted' : '○ Add a hatch',
      hatch: () => { const to = !(m.hatch && c.b.exit !== 'none'); this.editDesign((d) => { d.mods.find((z) => z.id === m.id).hatch = to; return to && c.b.exit === 'none' ? { exit: 'airlock' } : {}; }); },
      facts: [['Mass', (one.hull + one.chassis).toFixed(1) + ' t'], ['Volume', one.vol.toFixed(0) + ' m³'], ['Stowed', one.packD.toFixed(1) + ' × ' + one.packL.toFixed(1) + ' m'], ['Decks', one.decks]].map((x) => ({ k: x[0], v: x[1] })),
      fits: one.fits.length ? 'Fits: ' + one.fits.join(', ') : 'Fits no listed cargo lander.', fitColor: one.fits.length ? '#A9D18E' : '#FFB86B',
      connecting: !!s.link, connCls: on(!!s.link), connText: s.link ? 'Now tap the other module' : 'Connect to…', connect: () => this.setState({ link: !s.link }),
      conns: Object.keys(CONNS).map((k) => ({ text: CONNS[k][0], cls: on((s.conn || 'tunnel') === k), pick: () => this.setState({ conn: k }) })),
      links: g.links.map((l, k) => ({ l: l, k: k })).filter((x) => x.l[0] === i || x.l[1] === i).map((x) => {
        const other = g.mods[x.l[0] === i ? x.l[1] : x.l[0]].id, same = (q) => (q.a === m.id && q.b === other) || (q.b === m.id && q.a === other);
        const names = Object.keys(CONNS), next = names[(names.indexOf(x.l[2]) + 1) % names.length];
        return { text: 'To ' + other + ' · ' + (CONNS[x.l[2]] || CONNS.tunnel)[0], swap: () => this.editDesign((d) => { d.links.filter(same).forEach((q) => { q.t = next; }); }), cut: () => this.editDesign((d) => { d.links = d.links.filter((q) => !same(q)); }) };
      }),
      copy: () => this.addModule({ type: m.type, o: m.o, d: m.d, len: m.len, mob: m.mob, a: m.a, part: m.part, mass0: m.mass0, vol0: m.vol0, d0: m.d0, len0: m.len0, name: m.name }),
      remove: () => this.removeModule(m.id)
    };
  },

  floorView(c, mid, dk) {
    const s = this.state, g = this.layoutBase(c.N, c.b), m = g.mods.find((x) => x.id === mid), f = this.floorOf(m), lay = this.layoutScore(c.N, c.b);
    const here = g.items.filter((it) => it.m === mid && it.dk === dk), bad = lay.bad, n = (v) => +v.toFixed(2);
    const half = [f.L / 2 + 0.5, f.W / 2 + 0.5];
    const grid = [];
    for (let x = -Math.floor(f.L); x <= f.L / 2; x += 0.5) if (x >= -f.L / 2) grid.push({ d: 'M' + n(x) + ' ' + n(-f.W / 2) + 'v' + n(f.W) });
    for (let y = -Math.floor(f.W); y <= f.W / 2; y += 0.5) if (y >= -f.W / 2) grid.push({ d: 'M' + n(-f.L / 2) + ' ' + n(y) + 'h' + n(f.L) });
    const items = here.map((it) => {
      const k = this.INT(it.t), r = this.rectOf(it), p = this.where('item', it.id, it.x, it.y), sel = s.selIt === it.id, at = g.items.indexOf(it);
      const short = k.name.replace(' rack', '').replace('Crew quarters', 'Bunk').replace(' table', '').replace(' station', '').replace(' shelter', ' shelter').replace(' removal', '');
      return {
        x: n(p[0] - r.w / 2), y: n(-p[1] - r.h / 2), w: n(r.w), h: n(r.h), cx: n(p[0]), cy: n(-p[1] + 0.07), fs: n(Math.min(0.24, Math.max(r.w, r.h) / Math.max(5, short.length) * 1.5)),
        fill: it.t === 'shelter' ? 'rgba(92,143,214,0.28)' : k.color, stroke: bad[at] ? '#FF4F6D' : sel ? '#FFFFFF' : 'rgba(5,8,15,0.7)', sw: bad[at] || sel ? 0.09 : 0.03, dash: it.t === 'shelter' ? '0.2 0.1' : 'none',
        ink: it.t === 'shelter' ? '#D0E3FF' : '#08111F', name: short, turn: r.h > r.w * 1.3 ? 'rotate(-90 ' + n(p[0]) + ' ' + n(-p[1]) + ')' : '',
        down: (e) => {
          this.setState({ selIt: it.id });
          this.grab(e, { kind: 'item', id: it.id, x: it.x, y: it.y, step: 0.1, commit: (x, y) => this.editDesign((d) => { const q = d.items.find((z) => z.id === it.id); if (!q) return; const w = this.rectOf(q); q.x = f.round ? x : Math.max(-f.L / 2 + w.w / 2, Math.min(f.L / 2 - w.w / 2, x)); q.y = f.round ? y : Math.max(-f.W / 2 + w.h / 2, Math.min(f.W / 2 - w.h / 2, y)); }) });
        }
      };
    });
    const count = (t) => g.items.filter((it) => it.t === t).length, need = {};
    this.needs(c.N, c.b, g).forEach((x) => { need[x[0]] = x[1]; });
    const sel = here.find((it) => it.id === s.selIt);
    return {
      box: [-half[0], -half[1], half[0] * 2, half[1] * 2].map(n).join(' '), round: f.round, flat: !f.round, r: n(f.r || 0), x: n(-f.L / 2), y: n(-f.W / 2), w: n(f.L), h: n(f.W),
      fw: f.round ? 0 : n(f.L), fh: f.round ? 0 : n(f.W), cr: f.round ? n(f.r) : 0, ay: -0.4, aw: !f.round && f.W >= 3 ? n(f.L) : 0, ah: !f.round && f.W >= 3 ? 0.8 : 0, grid: f.round ? [] : grid, items: items, size: f.round ? (f.r * 2).toFixed(1) + ' m across' : f.L.toFixed(1) + ' × ' + f.W.toFixed(1) + ' m floor',
      bg: () => this.setState({ selIt: null }), move: (e) => this.drift(e), up: () => this.drop(),
      palette: INTS.map((x) => ({ name: x[1], color: x[4], count: count(x[0]) + (need[x[0]] ? ' / ' + need[x[0]] : ''), c: need[x[0]] && count(x[0]) < need[x[0]] ? '#FFB86B' : '#C9D3D6', add: () => this.addItem(mid, dk, x[0]) })),
      hasSel: !!sel, selName: sel ? this.INT(sel.t).name : '', selSize: sel ? this.INT(sel.t).w + ' × ' + this.INT(sel.t).h + ' m' : '',
      turn: () => sel && this.editDesign((d) => { const q = d.items.find((z) => z.id === sel.id); q.r = q.r ? 0 : 1; }),
      drop: () => { if (sel) { this.editDesign((d) => { d.items = d.items.filter((z) => z.id !== sel.id); }); this.setState({ selIt: null }); } },
      clear: () => { this.editDesign((d) => { d.items = d.items.filter((z) => !(z.m === mid && z.dk === dk)); }); this.setState({ selIt: null }); },
      score: lay.score, scoreColor: lay.score >= 70 ? '#A9D18E' : '#FFB86B', rules: lay.rows.map((r) => ({ mark: r.ok ? '✓' : '✗', text: r.text, pts: r.pts + '/' + r.max, c: r.ok ? '#A9D18E' : '#FFB86B' })),
      auto: () => this.arrangeAll(), fitNote: s.fitNote || ''
    };
  },

  scheduleCsv(N, b) {
    const g = this.layoutBase(N, b), rows = [['Module', 'Deck', 'Item', 'x (m)', 'y (m)', 'Width (m)', 'Depth (m)']];
    g.items.slice().sort((a, c) => (a.m + a.dk < c.m + c.dk ? -1 : 1)).forEach((it) => { const r = this.rectOf(it); rows.push([it.m, it.dk + 1, this.INT(it.t).name, it.x, it.y, r.w, r.h]); });
    rows.push([]);
    rows.push(['Module', 'Type', 'Orientation', 'Diameter (m)', 'Length (m)', 'Mass (t)', 'x (m)', 'y (m)', 'Angle (deg)', 'Mobile']);
    g.mods.forEach((m, i) => rows.push([m.id, m.name || this.shellName(m.type), m.o, m.d, m.len, (g.m.all[i].hull + g.m.all[i].chassis).toFixed(2), m.x, m.y, m.a, m.mob ? 'yes' : 'no']));
    return rows.map((r) => r.map((v) => { const t = String(v).replace(/₂/g, '2'); return /[",\n]/.test(t) || /^[=+\-@]\D/.test(t) ? '"' + t.replace(/"/g, '""').replace(/^([=+\-@])/, "'$1") + '"' : t; }).join(',')).join('\r\n');
  },

  fileName(ext) { return ((this.state.name || 'habitat').replace(/[^A-Za-z0-9 _-]/g, '').trim() || 'habitat') + ext; },

  saveDesign() {
    const c = this.current(), data = { v: 2, s: c.site, c: c.N, d: c.D, b: c.b, n: this.state.name, t: this.state.note, mission: this.state.mission || null };
    this.saveBlob(this.fileName(' design.json'), new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }), 'Design file');
  },
  loadDesign(e) {
    const input = e.target, file = input.files && input.files[0];
    if (!file) return;
    const fail = () => this.setState({ saveMsg: 'That is not a design file from this simulator.' });
    if (file.size > 2e6) return fail();
    const rd = new FileReader();
    rd.onload = () => { let d = null; try { d = JSON.parse(rd.result); } catch (err) { d = null; } if (!this.loadData(d)) fail(); else this.setState({ saveMsg: 'Design opened.' }); };
    rd.onerror = fail;
    rd.readAsText(file);
    input.value = '';
  },

  // A design from a code or file, taking only values the simulator knows.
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
    const kit = list(v.kit, 80).filter((k) => k && libOf(k.id)).map((k) => ({ id: k.id, n: Math.round(num(k.n, 1, 40, 1)) }));
    const pos = {};
    Object.keys(v.pos || {}).slice(0, 120).forEach((key) => { const p = v.pos[key]; if (/^[a-z]+\d{0,2}$/.test(key) && Array.isArray(p)) pos[key] = [num(p[0], -300, 300, 0), num(p[1], -300, 300, 0)]; });
    return { v: 1, sync: has(SHELLS, v.sync) ? v.sync : 'rigid', mods: mods, links: links, items: items, kit: kit, pos: pos, seq: Math.round(num(v.seq, 100, 100000, 100)) };
  },

  // ---------- 3D views ----------
  view3(key, mode) { this.v3 = this.v3 || {}; return this.v3[key] || (this.v3[key] = new View3D(mode)); },
  feed(view, key, make) { if (view.key === key) return; const sc = make(); sc.key = key; view.set(sc); },
  sceneSubtitle(c) { return this.sites()[c.site].name + ' · crew of ' + c.N + ' · ' + c.D + ' days'; },
  picture() {
    const c = this.current(), sc = this.baseScene(c.site, c.N, c.D, c.b, { roof: !this.state.roofOff });
    sc.title = this.state.name || 'My habitat'; sc.subtitle = this.sceneSubtitle(c);
    const v = this.view3('base', 'orbit'), url = v.still(sc, 1920, 1280, 'image/png');
    if (!url) return this.setState({ saveMsg: 'This browser cannot draw the 3D picture.' });
    this.saveFile(this.fileName(' 3D view.png'), 'image/png', url.split(',')[1], 'Picture');
  },
  recordFilm() {
    const v = this.v3 && this.v3.film;
    if (!v) return;
    this.setState({ saveMsg: 'Recording: the film plays once, about ' + Math.round(v.duration()) + ' seconds. Keep this tab in front.' });
    v.record((blob, info) => {
      if (!blob) return this.setState({ saveMsg: info });
      this.saveBlob(this.fileName(' build film.' + info), blob, 'Film');
    });
  },

  // ---------- the library ----------
  partValues(t) {
    const v = {};
    LIB.paramsFor(t).forEach((p) => { v[p.key] = p.def; });
    return Object.assign(v, (this.state.pv || {})[t.id]);
  },
  addPart(t) {
    const v = this.partValues(t), r = LIB.solve(t, v);
    if (SHAPELY.indexOf(t.kind) >= 0) {
      const type = t.kind === 'airlock' ? 'airlock' : t.kind === 'module' ? 'rigid' : 'inflatable';
      const d = Math.max(1.5, Math.min(12, +(v.dia || t.b.D || 4))), len = Math.max(1.5, Math.min(18, +(v.len || t.b.L || 5)));
      const spec = { type: type, o: 'lying', d: d, len: len, d0: d, len0: len, part: t.id, name: t.name };
      if (r.mass) spec.mass0 = r.mass / Math.max(1, v.qty || 1);
      if (r.vol) spec.vol0 = r.vol / Math.max(1, v.qty || 1);
      this.addModule(spec);
      this.setState({ partMsg: t.name + ' added to the base as a module.' });
    } else {
      const n = Math.max(1, Math.round(v.qty || v.count || 1));
      this.editDesign((d) => { const k = d.kit.find((x) => x.id === t.id); if (k) k.n = Math.min(40, k.n + n); else d.kit.push({ id: t.id, n: n }); });
      this.setState({ partMsg: t.name + ' added to the base.' });
    }
  },

  libraryView(c) {
    const s = this.state, cat = s.cat || 'all', on = (x) => (x ? 'on' : ''), g = this.layoutBase(c.N, c.b);
    const list = LIB.TECH.filter((t) => cat === 'all' || t.cats.indexOf(cat) >= 0);
    const cur = list.find((t) => t.id === s.part) || list[0];
    const inBase = (id) => g.mods.filter((m) => m.part === id).length + g.kit.filter((k) => k.id === id).reduce((t, k) => t + k.n, 0);
    const view = (d, pad) => [-pad, -(d.h + pad), d.w + pad * 2, d.h + pad * 2].map((x) => x.toFixed(2)).join(' ');
    const v = this.partValues(cur), d = LIB.draw(cur, v), r = LIB.solve(cur, v);
    const set = (key, val) => this.setState({ pv: Object.assign({}, s.pv, { [cur.id]: Object.assign({}, (s.pv || {})[cur.id], { [key]: val }) }), partMsg: '' });
    const lander = cur.kind === 'lander' || cur.kind === 'crewlander';
    const mine = g.mods.filter((m) => m.part).map((m) => ({ name: m.id + ' · ' + m.name, mass: this.tonnes(g.m.all[g.mods.indexOf(m)].hull), cut: () => this.removeModule(m.id) }))
      .concat(this.kitList(g.kit).map((k) => ({ name: k.part.name + (k.n > 1 ? ' × ' + k.n : ''), mass: k.known ? this.tonnes(k.mass) : 'mass not published', cut: () => this.editDesign((dd) => { dd.kit = dd.kit.filter((x) => x.id !== k.id); }) })));
    return {
      cats: [['all', 'All']].concat(LIB.CATS.map((x) => [x[0], x[1]])).map((x) => ({ text: x[1], cls: on(cat === x[0]), pick: () => this.setState({ cat: x[0], part: null, partMsg: '' }) })),
      cards: list.map((t) => { const dd = LIB.draw(t, this.partValues(t)), n = inBase(t.id); return { name: t.name, maker: t.maker, status: t.status, sc: STATUSTINT[t.status] || '#C9D3D6', cls: on(t === cur), box: view(dd, 0.3), body: dd.body, lines: dd.lines, acc: dd.acc, got: n ? '✓ ' + n : '', pick: () => this.setState({ part: t.id, partMsg: '' }) }; }),
      name: cur.name, maker: cur.maker, status: cur.status, sc: STATUSTINT[cur.status] || '#C9D3D6',
      box: [-1.8, -(Math.max(d.h, 2) + 0.4), d.w + 2.4, Math.max(d.h, 2) + 0.7].map((x) => x.toFixed(2)).join(' '), body: d.body, lines: d.lines, acc: d.acc, person: LIB.person(-0.9),
      params: LIB.paramsFor(cur).map((p) => ({ label: p.label, value: p.show(v[p.key]), down: () => set(p.key, Math.max(p.min, +(v[p.key] - p.step).toFixed(3))), up: () => set(p.key, Math.min(p.max, +(v[p.key] + p.step).toFixed(3))) })),
      outs: r.out.map((o) => ({ k: o[0], v: o[1], tag: o[2], c: LIB.TAGTONE[o[2]] || '#C9D3D6' })),
      facts: cur.facts.map((x) => ({ k: x[0], v: x[1], tag: x[2], c: LIB.TAGTONE[x[2]] || '#C9D3D6' })),
      url: cur.src, urlName: cur.srcName || 'Source', hasUrl: !!cur.src,
      canAdd: !lander, lander: lander, add: () => this.addPart(cur), reset: () => this.setState({ pv: Object.assign({}, s.pv, { [cur.id]: {} }) }),
      msg: s.partMsg || '', mine: mine, hasMine: mine.length > 0, count: list.length + ' of ' + LIB.TECH.length + ' technologies'
    };
  },

  renderVals() {
    const v = CORE_PAGE.call(this);
    const s = this.state, step = s.step || this.props.start || 'site', c = this.current(), b = c.b, siteId = c.site, N = c.N, D = c.D;
    const on = (x) => (x ? 'on' : ''), set = (o) => this.setState(o), change = (patch) => this.change(patch);
    const seg = (key, opts) => opts.map((o) => ({ text: o[1], cls: on(b[key] === o[0]), pressed: b[key] === o[0] ? 'true' : 'false', pick: () => change({ [key]: o[0] }) }));
    const tab = step === 'build' ? s.btab || 'sys' : step === 'share' ? s.stab || 'cut' : '';
    const TABS = step === 'build' ? [['sys', 'Systems'], ['design', 'Design studio'], ['lib', 'Component library'], ['loop', 'Air and water loop']] : step === 'share' ? [['cut', 'Cutaway'], ['base', 'Whole base in 3D'], ['video', 'Build film']] : [];
    const btabs = TABS.map((t) => ({ text: t[1], cls: on(tab === t[0]), pick: () => set(step === 'build' ? { btab: t[0] } : { stab: t[0], png: null }) }));
    const shellOn = b.shell !== 'none', noGl = typeof document === 'undefined' || !GL3.renderer();
    const wide = step === 'build' && tab !== 'sys';
    const out = {
      hasSimTabs: false, isGraphs: false, show3d: false, noGlHere: false, hasFilm: false, isSimBase: false,
      gridCls: wide ? 'wide' : '', btabs: btabs, hasTabs: btabs.length > 0, isDesign: tab === 'design', isLib: tab === 'lib', isLoop: tab === 'loop', isBase: tab === 'base', isVideo: tab === 'video',
      needShell: (tab === 'base' || tab === 'video') && !shellOn, noGl: noGl, hasGl: !noGl,
      pickShell: () => set({ build: Object.assign({}, b, { shell: 'rigid' }) }),
      isMarsSite: step === 'site' && siteId === 'mars', notMarsSite: !(step === 'site' && siteId === 'mars'),
      saveDesign: () => this.saveDesign(), loadDesign: (e) => this.loadDesign(e), download: () => this.downloadReport(), saveMsg: s.saveMsg || '', hasPdfUrl: !!s.pdfUrl, pdfUrl: s.pdfUrl || '', pdfName: s.pdfName || 'file'
    };
    if (wide || (step === 'share' && tab !== 'cut')) out.showScene = false;
    if (step === 'share' && tab === 'cut' && !s.png) out.showScene = true;
    if (step === 'build' && b.design && v.cur && s.fn === 'shell' && v.controls) v.controls = v.controls.concat([{ isList: false, isRow: false, isStep: false, isNote: true, title: 'You are designing by hand in the Design studio. Room per person here only sizes the automatic layout.' }]);

    if (out.isMarsSite) {
      out.flights = FLIGHTS.map((f) => Object.assign({ cls: on(D === f.id), name: f.name, sub: f.out + ' out · ' + f.id + ' on Mars · ' + f.back + ' back', pick: () => { this.stop(); set({ days: f.id, day: 0, playing: false, png: null, test: null }); } }));
      const f = FLIGHTS.find((x) => x.id === D);
      out.hasFlight = !!f; out.art = this.flightArt(f ? f.id : 500);
      out.flightNote = f ? 'Trip ' + (f.out + f.back + f.id) + ' days. About ' + this.fmt(this.flightDose(D)) + ' mSv from the flights alone.' : 'Pick a flight path.';
    }

    if (tab === 'design') {
      const mode = s.dmode || 'site', g = this.layoutBase(N, b), m = g.m, e = this.egress(N, b);
      out.modes = [['site', 'Site plan'], ['in', 'Interior'], ['3d', '3D view']].map((x) => ({ text: x[1], cls: on(mode === x[0]), pick: () => set({ dmode: x[0], selIt: null, link: false }) }));
      out.isSitePlan = mode === 'site'; out.isInside = mode === 'in' && g.mods.length > 0; out.is3d = mode === '3d'; out.noModules = mode === 'in' && !g.mods.length;
      out.dsum = g.mods.length ? g.mods.length + (g.mods.length === 1 ? ' module' : ' modules') + ' · ' + g.links.length + (g.links.length === 1 ? ' connector' : ' connectors') + ' · ' + m.PV.toFixed(0) + ' m³' + (g.auto ? ' · automatic layout' : ' · your layout') : 'No modules yet';
      out.egressText = (e.ok ? '✓ ' : '! ') + e.why; out.egressCls = e.ok ? 'ok' : 'why';
      out.adds = [['rigid', 'Rigid'], ['inflatable', 'Inflatable'], ['telescopic', 'Telescoping'], ['airlock', 'Airlock']].map((x) => ({ text: '+ ' + x[1], add: () => this.addModule({ type: x[0] }) }));
      out.canReset = !!b.design;
      out.resetLayout = () => { change({ design: null }); set({ sel: null, selIt: null }); };
      const mass = this.masses(siteId, N, D, b), nofit = g.mods.filter((q, i) => !m.all[i].fits.length).map((q) => q.id);
      out.totals = [['Free room per person', g.mods.length ? m.per.toFixed(0) + ' m³' : '—'], ['Shell and connectors', this.tonnes(mass.by.shell || 0)], ['Everything to land', this.tonnes(mass.total)], ['Fits no lander', g.mods.length ? (nofit.length ? nofit.join(', ') : 'none') : '—']].map((x) => ({ k: x[0], v: x[1] }));
      if (mode === 'site') {
        out.plan = this.planView(c);
        out.warnRows = out.plan.warns.map((t) => ({ text: t }));
        const card = this.moduleCard(c);
        out.hasCard = !!card; out.card = card || {}; out.noCard = !card;
      }
      if (out.isInside) {
        const mid = g.mods.some((q) => q.id === s.sel) ? s.sel : g.mods[0].id, mod = g.mods.find((q) => q.id === mid), f = this.floorOf(mod), dk = Math.min(s.deck || 0, Math.max(0, f.decks - 1));
        out.modChips = g.mods.map((q) => ({ text: q.id, cls: on(q.id === mid), pick: () => set({ sel: q.id, deck: 0, selIt: null }) }));
        out.deckChips = f.decks > 1 ? Array.from({ length: f.decks }, (_, k) => ({ text: 'Deck ' + (k + 1), cls: on(k === dk), pick: () => set({ deck: k, selIt: null }) })) : [];
        out.isAirlockMod = f.decks === 0;
        out.hasFloor = f.decks > 0;
        if (f.decks > 0) {
          out.fl = this.floorView(c, mid, dk);
          out.floorTitle = mid + (f.decks > 1 ? ' · deck ' + (dk + 1) : '') + ' · ' + out.fl.size;
          if (!noGl) {
            const view = this.view3('inner', 'orbit');
            this.feed(view, JSON.stringify(['in', siteId, mid, dk, mod, this.drag && this.drag.kind === 'item' ? null : g.items.filter((it) => it.m === mid && it.dk === dk)]), () => this.interiorScene(siteId, N, D, b, mid, dk));
            out.innerRef = view.ref;
          }
        } else out.fl = { palette: [], rules: [], items: [], grid: [] };
        out.csv = () => this.saveBlob(this.fileName(' schedule.csv'), new Blob([this.scheduleCsv(N, b)], { type: 'text/csv' }), 'Schedule');
      }
      if (mode === '3d') {
        out.roofText = s.roofOff ? '○ Soil roof hidden' : '● Soil roof shown'; out.roofCls = on(!s.roofOff); out.hasRoof = !!b.cover && !b.mobile;
        out.toggleRoof = () => set({ roofOff: !s.roofOff });
      }
    }

    if ((tab === 'design' && (s.dmode || 'site') === '3d') || tab === 'base') {
      if (!noGl) {
        const view = this.view3('base', 'orbit');
        this.feed(view, JSON.stringify([siteId, N, D, b, !!s.roofOff]), () => this.baseScene(siteId, N, D, b, { roof: !s.roofOff }));
        out.baseRef = view.ref;
        out.show3d = tab !== 'base' || shellOn;
        out.spinL = () => view.spin(-0.4); out.spinR = () => view.spin(0.4); out.nearer = () => view.zoomBy(1 / 1.25); out.further = () => view.zoomBy(1.25);
      }
      out.noGlHere = noGl;
      out.picture = () => this.picture();
      out.toFilm = () => set({ step: 'share', stab: 'video' });
      out.roofText = s.roofOff ? '○ Soil roof hidden' : '● Soil roof shown'; out.roofCls = on(!s.roofOff); out.hasRoof = !!b.cover && !b.mobile;
      out.toggleRoof = () => set({ roofOff: !s.roofOff });
    }

    if (tab === 'video' && shellOn && !noGl) {
      const view = this.view3('film', 'video');
      this.feed(view, JSON.stringify(['film', siteId, N, D, b, s.name]), () => {
        const sc = this.baseScene(siteId, N, D, b, { roof: true }), last = sc.steps[sc.steps.length - 1];
        sc.title = s.name || 'My habitat'; sc.subtitle = this.sceneSubtitle(c);
        sc.done = sc.title + ' is ready'; sc.summary = last ? 'About ' + last.day + ' days of building and ' + last.eva + ' spacewalk hours (estimate) · ' + this.tonnes(this.masses(siteId, N, D, b).total) + ' landed' : '';
        return sc;
      });
      out.filmRef = view.ref;
      out.hasFilm = true;
      out.play = () => view.toggle(); out.prevStep = () => view.stepBy(-1); out.nextStep = () => view.stepBy(1); out.record = () => this.recordFilm();
      out.spinL = () => view.spin(-0.4); out.spinR = () => view.spin(0.4); out.nearer = () => view.zoomBy(1 / 1.25); out.further = () => view.zoomBy(1.25);
      let day = 0, eva = 0;
      out.buildRows = this.buildSteps(N, b).map((x, i) => { day += x.days; eva += x.eva; return { n: i + 1, label: x.label, when: 'Day ' + day }; });
    }

    if (tab === 'video' && noGl) out.noGlHere = true;

    if (tab === 'lib') out.lib = this.libraryView(c);

    if (tab === 'loop') {
      const p = this.plan(siteId, N, b), loop = this.loopData(N, b, p);
      out.loopNodes = loop.nodes; out.loopArrows = loop.arrows; out.loopOut = loop.out;
      out.airSeg = seg('air', [['stored', 'Carried oxygen'], ['regen', 'Regenerating']]);
      out.capSeg = seg('capture', [['sieve', 'Molecular sieve'], ['amine', 'Amine bed']]);
      out.redSeg = seg('reduce', [['none', 'No reactor'], ['sabatier', 'Sabatier'], ['bosch', 'Bosch']]);
      out.recSeg = seg('rec', [['none', 'No recycling'], ['r93', '93%'], ['r98', '98%']]);
      out.showCap = b.air === 'regen'; out.showRed = b.air === 'regen' && b.capture !== 'amine';
    }

    out.showTest = step === 'simulate' || step === 'share';
    if (out.showTest) {
      out.startTest = () => set({ test: this.failureTest(siteId, N, D, b) });
      const t = s.test;
      out.hasTest = !!t;
      out.testHead = t ? t.passed + ' of ' + t.rows.length + ' failures survived' : '';
      out.testBase = t && t.base.fail ? 'The base design already loses the crew. Fix that first.' : '';
      out.testRows = t ? t.rows.map((r) => ({ mark: r.ok ? '✓' : '✗', name: r.name, result: r.result, c: r.ok ? '#A9D18E' : '#FFB86B' })) : [];
    }
    if (step !== 'site' && this.layoutBase(N, b).mods.length > 1 && !out.hasTabs) out.sceneHint = 'Cutaway of one module';
    out.isShareStep = step === 'share';
    out.savePic = () => { if (s.png) this.saveFile(v.fileName, 'image/png', s.png.split(',')[1], 'Picture'); };
    if (step === 'share') {
      const R = this.sim(siteId, N, D, b, s.off);
      out.review = this.review(siteId, N, D, b, R).map((r) => ({ mark: r.ok ? 'Met' : 'Missed', name: r.name, detail: r.detail, c: r.ok ? '#A9D18E' : '#FFB86B' }));
    }
    return Object.assign(v, out);
  }
});
