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
const KITFN = { air: 'air', water: 'water', o2: 'air', n2: 'shell', wtank: 'water', food: 'food', solar: 'power', battery: 'power', radiator: 'heat', fission: 'power', suit: 'exit', rover: 'isru', isru: 'isru' };
const CORE_MASS = Component.prototype.masses;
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
    if (!own) return none ? { v: 1, mods: [], links: [], items: [], kit: [], pos: {}, auto: true } : Object.assign(this.autoDesign(N, b), { auto: true });
    // Changing the shell type under Systems changes every plain module.
    const mods = none ? [] : own.mods.map((m) => (own.sync && own.sync !== b.shell && !m.part && m.type !== 'airlock' ? Object.assign({}, m, { type: b.shell }) : m));
    return { v: 1, mods: mods, links: none ? [] : own.links, items: none ? [] : own.items, kit: own.kit || [], pos: own.pos || {}, auto: false };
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
    return { mods: d.mods, links: links, exits: exits, ways: ways.length, hatches: hatches, items: d.items.filter((it) => idx[it.m] !== undefined), kit: d.kit, pos: d.pos, pat: d.pat, asked: d.asked, auto: d.auto, m: this.modSpec(N, b) };
  },

  egress(N, b) {
    const g = this.layoutBase(N, b), n = g.mods.length;
    if (!g.ways) return { ok: false, why: 'No way outside yet. Add a hatch or an airlock.' };
    if (g.ways < 2) return { ok: false, why: 'Only one way out. A fire beside it traps the crew.' };
    for (let k = 0; k < n && n > 1; k++) {
      const seen = {}, q = g.exits.filter((e) => e !== k);
      q.forEach((e) => { seen[e] = true; });
      while (q.length) { const i = q.shift(); g.links.forEach((l) => { const j = l[0] === i ? l[1] : l[1] === i ? l[0] : -1; if (j >= 0 && j !== k && !seen[j]) { seen[j] = true; q.push(j); } }); }
      if (Object.keys(seen).length < n - 1) return { ok: false, why: 'Sealing M' + (k + 1) + ' cuts others off from a way out. Add a connector to make a loop, or move a hatch.' };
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
      return { id: k.id, n: k.n, part: t, mass: r.mass || 0, known: r.mass !== null && r.mass !== undefined, kw: r.kw || 0, fn: KITFN[t.cats[0]] || 'shell' };
    }).filter(Boolean);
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
    this.kitList(g.kit).forEach((k) => {
      const c = k.part.cats[0];
      if (['air', 'water', 'o2', 'n2', 'suit'].indexOf(c) >= 0) return;
      add('kit' + (spare), c === 'rover' ? 'rover' : c === 'solar' ? 'mast' : c === 'radiator' ? 'radiator' : c === 'battery' ? 'battery' : c === 'isru' ? 'isru' : c === 'fission' ? 'fission' : 'crate', cx - 12 + spare * 8, y0 - 24, k.part.name, c === 'radiator' ? 3 : c === 'battery' ? 3 : 1, 4);
      spare++;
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
    ext.filter((e) => e.key.indexOf('kit') === 0).forEach((e) => add(e.key, e.label + ' set out', 2, 6));
    if (b.cover && !b.mobile && g.mods.some((m) => !m.mob)) add('cover', 'Soil pushed over the roof, ' + b.cover + ' cm', Math.max(5, Math.round(b.cover / 2)), 10);
    if (g.items.length) add('fit', 'Inside: rooms and racks fitted out', 6, 0);
    return out;
  }
});
