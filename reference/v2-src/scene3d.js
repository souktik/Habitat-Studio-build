// ================= What the 3D views draw: the whole base and one deck inside =================
const ENV = {
  pole: { mars: false, sun: [0.72, -0.62, 0.3], sunColor: [2.9, 2.75, 2.5], sky: [0.11, 0.14, 0.21], bounce: [0.2, 0.19, 0.18], ground: [122, 122, 124], fog: [0, 0, 0], fogD: 0 },
  equator: { mars: false, sun: [0.35, -0.4, 0.85], sunColor: [2.5, 2.4, 2.25], sky: [0.07, 0.09, 0.15], bounce: [0.13, 0.12, 0.11], ground: [112, 108, 104], fog: [0, 0, 0], fogD: 0 },
  mars: { mars: true, sun: [0.55, -0.5, 0.62], sunColor: [2.1, 1.8, 1.45], sky: [0.4, 0.27, 0.2], bounce: [0.22, 0.12, 0.08], ground: [170, 96, 60], fog: [196, 140, 100], fogD: 0.0028 }
};

// Collects parts for the renderer. k = the build step that brings the part in.
const painter = (parts) => {
  const G = GL3;
  const add = (g, m, c, o) => parts.push(Object.assign({ g: g, m: m, c: c }, o || {}));
  const box = (at, size, c, o, rz) => add('box', G.chain(G.T(at[0], at[1], at[2]), G.RZ(rz || 0), G.S(size[0], size[1], size[2])), c, o);
  const within = (base) => ({
    box: (p, size, c, o, rz) => add('box', G.chain(base, G.T(p[0], p[1], p[2]), G.RZ(rz || 0), G.S(size[0], size[1], size[2])), c, o),
    // cylinder lying along the local x axis, with end caps
    tube: (p, len, r, c, o, rz, noCaps) => {
      const at = G.chain(base, G.T(p[0], p[1], p[2]), G.RZ(rz || 0));
      add('cyl', G.chain(at, G.S(len, r, r)), c, o);
      if (!noCaps) [-1, 1].forEach((s) => add('disc', G.chain(at, G.T(s * len / 2, 0, 0), G.RZ(s < 0 ? Math.PI : 0), G.S(1, r, r)), c, o));
    },
    post: (p, h, r, c, o) => {
      add('cyl', G.chain(base, G.T(p[0], p[1], p[2] + h / 2), G.RY(-Math.PI / 2), G.S(h, r, r)), c, o);
      add('disc', G.chain(base, G.T(p[0], p[1], p[2] + h), G.RY(-Math.PI / 2), G.S(1, r, r)), c, o);
    },
    // ring around the x axis (rz turns it) or, with flat, around the z axis
    ring: (p, r, c, o, rz, flat, thick) => add('torus', G.chain(base, G.T(p[0], p[1], p[2]), flat ? G.RY(-Math.PI / 2) : G.RZ(rz || 0), G.S(thick || r, r, r)), c, o),
    ball: (p, r, c, o, squash) => add('sphere', G.chain(base, G.T(p[0], p[1], p[2]), G.S(r, r, r * (squash || 1))), c, o),
    cap: (p, depth, r, c, o, rz) => add('dome', G.chain(base, G.T(p[0], p[1], p[2]), G.RZ(rz || 0), G.S(depth, r, r)), c, o),
    capUp: (p, depth, r, c, o) => add('dome', G.chain(base, G.T(p[0], p[1], p[2]), G.RY(-Math.PI / 2), G.S(depth, r, r)), c, o),
    plate: (p, r, c, o, rz) => add('disc', G.chain(base, G.T(p[0], p[1], p[2]), G.RZ(rz || 0), G.S(1, r, r)), c, o),
    // a strut between two local points
    strut: (a, c2, w, c, o) => {
      const dx = c2[0] - a[0], dy = c2[1] - a[1], dz = c2[2] - a[2], L = Math.hypot(dx, dy, dz);
      add('box', G.chain(base, G.T((a[0] + c2[0]) / 2, (a[1] + c2[1]) / 2, (a[2] + c2[2]) / 2), G.RZ(Math.atan2(dy, dx)), G.RY(-Math.atan2(dz, Math.hypot(dx, dy))), G.S(L, w, w)), c, o);
    }
  });
  const person = (x, y, z, o, turn, s) => {
    const p = within(G.chain(G.T(x, y, z), G.RZ(turn || 0), G.S(s || 1, s || 1, s || 1)));
    [-0.16, 0.16].forEach((dy) => { p.box([0, dy, 0.42], [0.24, 0.22, 0.84], [232, 232, 228], o); p.box([0.05, dy, 0.07], [0.36, 0.24, 0.14], [120, 126, 138], o); });
    p.box([0, 0, 1.12], [0.36, 0.6, 0.62], [240, 240, 236], o);
    [-0.4, 0.4].forEach((dy) => p.box([0.02, dy, 1.1], [0.18, 0.17, 0.66], [226, 226, 222], o));
    p.box([-0.29, 0, 1.18], [0.24, 0.5, 0.66], [200, 204, 212], o);
    p.ball([0, 0, 1.63], 0.24, [244, 244, 240], o);
    p.ball([0.09, 0, 1.64], 0.18, [255, 186, 74], Object.assign({ s: 1, e: 0.12 }, o));
  };
  return { add: add, box: box, within: within, person: person };
};

Object.assign(Component.prototype, {
  axisHeight(mod) { return mod.d / 2 + (mod.mob ? 1.35 : 0.75); },

  drawModule(P, mod, k, shade) {
    const G = GL3, base = G.chain(G.T(mod.x, mod.y, 0), G.RZ(mod.a * Math.PI / 180)), q = P.within(base);
    const r = mod.d / 2, len = mod.len, H = this.axisHeight(mod), soft = mod.type === 'inflatable';
    const anim = soft ? 'inflate' : 'drop';
    const hull = { k: k, anim: anim, o: [mod.x, mod.y, H], fade: 1, s: soft ? 0.08 : 0.5 };
    const trim = { k: k, anim: anim, o: [mod.x, mod.y, H], fade: 1, s: 0.3 };
    const gear = { k: k, anim: soft ? 'inflate' : 'drop', o: [mod.x, mod.y, H] };
    const col = mod.type === 'inflatable' ? [224, 212, 186] : mod.type === 'telescopic' ? [196, 204, 218] : mod.type === 'airlock' ? [206, 208, 214] : [222, 226, 233];
    const dark = [104, 112, 128], accent = [86, 138, 222], lamp = { k: k, anim: anim, o: [mod.x, mod.y, H], e: 1.0, fade: 1 };
    const window_ = (x, y, z, rz, size) => {
      q.ring([x, y, z], size * 1.12, dark, gear, rz, false, size * 3);
      q.plate([x + Math.cos(rz) * 0.02, y + Math.sin(rz) * 0.02, z], size, [255, 208, 140], lamp, rz);
    };
    const hatch = (x, y, z, rz, size) => {
      q.ring([x, y, z], size, [150, 158, 176], gear, rz, false, size * 2.4);
      q.plate([x + Math.cos(rz) * 0.015, y + Math.sin(rz) * 0.015, z], size * 0.96, [62, 70, 88], gear, rz);
    };
    if (mod.o === 'standing') {
      const z0 = H - r + 0.1, dd = Math.min(len * 0.22, r * (soft ? 0.75 : 0.55));
      q.post([0, 0, z0], len - dd, r, col, hull);
      q.capUp([0, 0, z0 + len - dd], dd, r, col, hull);
      const rings = soft ? 7 : 3;
      for (let i = 0; i < rings; i++) q.ring([0, 0, z0 + 0.15 + (len - dd - 0.3) * i / Math.max(1, rings - 1)], r * 1.012, soft ? [172, 152, 118] : dark, trim, 0, true, r * (soft ? 1.6 : 1));
      q.post([0, 0, z0 + (len - dd) * 0.52], 0.28, r * 1.008, accent, trim);
      for (let dk = 0; dk < Math.max(1, Math.floor(len / 2.7)); dk++) [0.7, 2.3, 3.9, 5.5].forEach((a) => window_(Math.cos(a) * r * 1.004, Math.sin(a) * r * 1.004, z0 + 1.6 + dk * 2.7, a, 0.26));
      hatch(r * 1.008, 0, z0 + 1.15, 0, 0.62);
      for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; q.strut([Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9, z0 + 0.7], [Math.cos(a) * (r + 1), Math.sin(a) * (r + 1), 0.08], 0.2, dark, gear); q.box([Math.cos(a) * (r + 1), Math.sin(a) * (r + 1), 0.06], [0.8, 0.8, 0.12], dark, gear); }
    } else {
      const dd = Math.min(len * 0.2, mod.d * (soft ? 0.34 : 0.2)), body = len - 2 * dd;
      if (mod.type === 'telescopic') {
        [[-body / 3, 0.9], [0, 1], [body / 3, 0.82]].forEach(([x, k2]) => q.tube([x, 0, H], body / 3 + 0.12, r * k2, col, hull, 0, true));
        [-body / 2, -body / 6, body / 6, body / 2].forEach((x) => q.ring([x, 0, H], r * 1.0, dark, trim, 0, false, r * 2));
        q.cap([body / 2, 0, H], dd, r * 0.82, col, hull); q.cap([-body / 2, 0, H], dd, r * 0.9, col, hull, Math.PI);
      } else {
        q.tube([0, 0, H], body, r, col, hull, 0, true);
        q.cap([body / 2, 0, H], dd, r, col, hull); q.cap([-body / 2, 0, H], dd, r, col, hull, Math.PI);
      }
      if (soft) {
        const n = Math.max(3, Math.round(body / 1.3));
        for (let i = 0; i <= n; i++) q.ring([-body / 2 + body * i / n, 0, H], r * 1.01, [176, 156, 122], trim, 0, false, r * 1.7);
        for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + 0.13; q.box([0, Math.cos(a) * r * 1.008, H + Math.sin(a) * r * 1.008], [body, 0.08, 0.08], [184, 164, 130], trim); }
      } else if (mod.type !== 'telescopic') {
        const n = Math.max(2, Math.round(body / 2.2));
        for (let i = 0; i <= n; i++) q.tube([-body / 2 + body * i / n, 0, H], 0.16, r * 1.022, dark, trim, 0, true);
        for (let i = 0; i < n; i++) if (i % 2 === 0) q.tube([-body / 2 + body * (i + 0.5) / n, 0, H], body / n * 0.82, r * 1.008, [203, 208, 218], trim, 0, true);
      }
      q.tube([0, 0, H], 0.34, r * 1.035, mod.type === 'airlock' ? [240, 190, 60] : accent, trim, 0, true);
      const nw = Math.max(1, Math.min(3, Math.floor(len / 3.6)));
      for (let i = 0; i < nw; i++) { const x = (i - (nw - 1) / 2) * body / nw; [1, -1].forEach((s) => window_(x + 0.7, s * r * 1.02, H + r * 0.12, s * Math.PI / 2, Math.min(0.32, r * 0.16))); }
      hatch(len / 2 + 0.01, 0, H, 0, Math.min(0.66, r * 0.42));
      hatch(-len / 2 - 0.01, 0, H, Math.PI, Math.min(0.66, r * 0.42));
      if (mod.mob) {
        q.box([0, 0, H - r - 0.12], [len * 0.88, mod.d * 0.86, 0.3], dark, gear);
        const axles = Math.max(2, Math.round(len / 3.2));
        for (let i = 0; i < axles; i++) {
          const x = (i / (axles - 1) - 0.5) * len * 0.72;
          [-1, 1].forEach((s) => { q.tube([x, s * r * 0.98, 0.62], 0.46, 0.62, [44, 48, 56], gear, Math.PI / 2); q.tube([x, s * r * 0.98, 0.62], 0.5, 0.24, [180, 186, 196], gear, Math.PI / 2); q.strut([x, s * r * 0.75, 0.62], [x, s * r * 0.45, H - r - 0.1], 0.16, dark, gear); });
        }
        q.box([len * 0.46, 0, H - r + 0.05], [0.2, mod.d * 0.5, 0.22], [255, 224, 150], lamp);
      } else {
        [-0.3, 0.3].forEach((fx) => [-1, 1].forEach((s) => {
          q.strut([fx * len, s * r * 0.62, H - r * 0.74], [fx * len, s * r * 0.95, 0.08], 0.2, dark, gear);
          q.box([fx * len, s * r * 0.95, 0.06], [0.7, 0.7, 0.12], dark, gear);
        }));
      }
    }
  },

  // One connector between two modules.
  drawLink(P, a, c, type, k) {
    const G = GL3, th = Math.atan2(c.y - a.y, c.x - a.x);
    const reach = (mod, dir) => {
      if (mod.o === 'standing') return mod.d / 2;
      const t = dir - mod.a * Math.PI / 180, cs = Math.abs(Math.cos(t)), sn = Math.abs(Math.sin(t));
      return Math.min(cs > 0.001 ? mod.len / 2 / cs : 1e9, sn > 0.001 ? mod.d / 2 / sn : 1e9) - 0.25;
    };
    const D = Math.hypot(c.x - a.x, c.y - a.y), r1 = reach(a, th), r2 = reach(c, th + Math.PI);
    const L = Math.max(0.4, D - r1 - r2), mid = r1 + L / 2;
    const z = Math.min(this.axisHeight(a), this.axisHeight(c)) - 0.25;
    const q = P.within(G.chain(G.T(a.x, a.y, 0), G.RZ(th))), o = { k: k, anim: 'drop', fade: 1, s: 0.3 };
    q.tube([mid, 0, z], L + 0.5, 0.78, type === 'tunnel' ? [156, 162, 176] : [204, 209, 219], o, 0, true);
    if (type === 'tunnel') for (let x = r1 + 0.15; x < r1 + L; x += 0.42) q.ring([x, 0, z], 0.82, [118, 124, 140], o, 0, false, 1.4);
    else {
      q.ball([mid, 0, z], 1.25, type === 'airlock' ? [214, 206, 180] : [214, 219, 228], Object.assign({}, o, { s: 0.5 }));
      q.ring([mid, 0, z], 1.27, [96, 104, 122], o, Math.PI / 2, false, 1.6);
      if (type === 'airlock') {
        q.ring([mid, 0, z], 1.27, [240, 190, 60], o, 0, false, 2.6);
        q.plate([mid, 1.25, z], 0.66, [60, 68, 86], o, Math.PI / 2);
        q.ring([mid, 1.26, z], 0.68, [240, 190, 60], o, Math.PI / 2, false, 1.5);
      }
    }
    [r1 + 0.1, r1 + L - 0.1].forEach((x) => q.ring([x, 0, z], 0.86, [88, 96, 112], o, 0, false, 2.2));
  },

  // Things outside the modules. e = { kind, x, y, key, n }.
  drawExternal(P, e, site) {
    const G = GL3, q = P.within(G.T(e.x, e.y, 0)), mars = site === 'mars';
    const o = { k: e.key, anim: 'drop' }, grow = { k: e.key, anim: 'grow', o: [e.x, e.y, 0] }, dark = [96, 104, 120], white = [228, 231, 236], gold = [198, 160, 92];
    const sunA = Math.atan2(ENV[site].sun[1], ENV[site].sun[0]);
    if (e.kind === 'mast') {
      const h = mars ? 5 : 11;
      q.box([0, 0, 0.15], [1.6, 1.6, 0.3], dark, grow);
      q.post([0, 0, 0], h, 0.14, white, grow);
      const p = P.within(G.chain(G.T(e.x, e.y, 0), G.RZ(sunA)));
      const hi = mars ? 3 : 7, wd = mars ? 4.4 : 3.6, zc = h - hi / 2;
      p.box([0.18, 0, zc], [0.06, wd, hi], [34, 52, 118], Object.assign({ s: 1, e: 0.05 }, grow));
      for (let i = -2; i <= 2; i++) p.box([0.22, i * wd / 5, zc], [0.04, 0.035, hi], [150, 170, 215], grow);
      for (let i = 0; i <= 4; i++) p.box([0.22, 0, zc - hi / 2 + hi * i / 4], [0.04, wd, 0.045], [150, 170, 215], grow);
    } else if (e.kind === 'fission') {
      q.post([0, 0, 0], 0.5, 1.5, dark, o);
      q.post([0, 0, 0.5], 1.9, 0.75, [120, 126, 138], Object.assign({ s: 0.8 }, o));
      q.post([0, 0, 2.4], 0.3, 1.05, [70, 76, 90], o);
      q.post([0, 0, 2.7], 2.4, 0.22, white, o);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; q.box([Math.cos(a) * 1.9, Math.sin(a) * 1.9, 3.9], [2.9, 0.07, 2.2], [214, 218, 226], Object.assign({ s: 0.6 }, o), a); }
      q.ball([0, 0, 5.2], 0.18, [255, 90, 70], Object.assign({ e: 1 }, o));
    } else if (e.kind === 'battery') {
      for (let i = 0; i < e.n; i++) { const x = (i % 4) * 1.5 - 2.2, y = Math.floor(i / 4) * 1.5; q.box([x, y, 0.65], [1.2, 1.1, 1.2], [82, 94, 116], Object.assign({ s: 0.4 }, o)); q.box([x, y - 0.56, 0.9], [0.8, 0.04, 0.12], [130, 235, 140], Object.assign({ e: 1 }, o)); }
    } else if (e.kind === 'rfc') {
      for (let i = 0; i < e.n; i++) { const x = (i % 4) * 1.7 - 2.5, y = Math.floor(i / 4) * 2; q.post([x, y, 0.2], 1.7, 0.62, white, Object.assign({ s: 0.7 }, o)); q.capUp([x, y, 1.9], 0.4, 0.62, white, o); q.post([x, y, 0.9], 0.2, 0.64, [86, 138, 222], o); }
    } else if (e.kind === 'rtg') {
      for (let i = 0; i < Math.min(e.n, 12); i++) { const x = (i % 4) * 1.1 - 1.6, y = Math.floor(i / 4) * 1.1; q.post([x, y, 0], 0.9, 0.24, [70, 74, 86], o); for (let f = 0; f < 6; f++) q.box([x + Math.cos(f * 1.047) * 0.34, y + Math.sin(f * 1.047) * 0.34, 0.45], [0.26, 0.03, 0.8], [110, 116, 130], o, f * 1.047); }
    } else if (e.kind === 'radiator') {
      const n = e.n, op = { k: e.key, anim: 'open', o: [e.x, e.y, 0], s: 0.9 };
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 3.6;
        q.box([x, 0, 2.1], [3.3, 0.09, 2.8], [240, 243, 248], op);
        for (let j = 1; j < 6; j++) q.box([x - 1.65 + j * 0.55, -0.06, 2.1], [0.04, 0.02, 2.7], [150, 160, 180], op);
        q.post([x - 1.2, 0, 0], 0.8, 0.09, dark, o); q.post([x + 1.2, 0, 0], 0.8, 0.09, dark, o);
      }
    } else if (e.kind === 'comms') {
      q.box([0, 0, 0.2], [1.4, 1.4, 0.4], dark, grow);
      q.post([0, 0, 0], 4.2, 0.13, white, grow);
      const face = P.within(G.chain(G.T(e.x, e.y, 4.5), G.RZ(Math.atan2(0.52, -0.78)), G.RY(Math.PI / 2 - 0.22)));
      P.add('frustum', G.chain(G.T(e.x, e.y, 4.5), G.RZ(Math.atan2(0.52, -0.78)), G.RY(Math.PI / 2 - 0.22), G.S(1.7, 1.7, -0.5)), white, Object.assign({ s: 0.8 }, grow));
      face.strut([0, 0, -0.45], [0, 0, 0.7], 0.07, dark, grow);
      face.ball([0, 0, 0.75], 0.16, [255, 90, 70], Object.assign({ e: 1 }, grow));
    } else if (e.kind === 'crop') {
      const L = e.n, R = 2.4, q2 = P.within(G.T(e.x, e.y, 0));
      q2.box([0, 0, 0.12], [L, R * 2, 0.24], dark, grow);
      for (let j = -1; j <= 1; j++) { q2.box([0, j * 1.25, 0.55], [L - 1, 0.8, 0.6], [96, 190, 92], Object.assign({ e: 0.25 }, grow)); q2.box([0, j * 1.25, 1.75], [L - 1, 0.12, 0.1], [214, 120, 255], Object.assign({ e: 1 }, grow)); }
      P.add('half', G.chain(G.T(e.x, e.y, 0.2), G.RX(Math.PI), G.S(L, R, R)), [168, 210, 235], Object.assign({ a: 0.24, noShadow: true, s: 1, two: true }, grow));
      for (let x = -L / 2; x <= L / 2 + 0.01; x += L / 4) P.add('torus', G.chain(G.T(e.x + x, e.y, 0.2), G.S(R, R, R)), white, Object.assign({}, grow));
    } else if (e.kind === 'isru') {
      q.box([0, 0, 0.2], [6, 4, 0.4], dark, o);
      q.tube([-0.8, 0, 1.7], 3, 1.05, gold, Object.assign({ s: 0.7 }, o), Math.PI / 2);
      q.ball([1.7, -0.9, 1.3], 0.95, white, Object.assign({ s: 0.8 }, o)); q.ball([1.7, 1.1, 1.3], 0.95, white, Object.assign({ s: 0.8 }, o));
      q.strut([-5, 0, 0.2], [-1.2, 0, 2.6], 0.55, [130, 136, 150], o);
      P.add('mound', G.chain(G.T(e.x - 5.6, e.y, 0), G.S(1.8, 1.8, 0.9)), ENV[site].ground, { k: e.key, anim: 'grow', o: [e.x - 5.6, e.y, 0], grain: 0.6, s: 0.02 });
    } else if (e.kind === 'lander') {
      q.post([0, 0, 2], 2.2, 2.3, gold, Object.assign({ s: 0.8 }, o));
      q.post([0, 0, 4.2], 0.25, 2.5, [210, 214, 222], o);
      P.add('frustum', G.chain(G.T(e.x, e.y, 0.9), G.S(1.1, 1.1, 1.1)), [70, 74, 86], Object.assign({ s: 0.9 }, o));
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; q.strut([Math.cos(a) * 2.1, Math.sin(a) * 2.1, 3.4], [Math.cos(a) * 3.7, Math.sin(a) * 3.7, 0.15], 0.24, [200, 204, 214], o); q.box([Math.cos(a) * 3.7, Math.sin(a) * 3.7, 0.1], [1, 1, 0.2], dark, o); }
    } else if (e.kind === 'rover') {
      const p = P.within(G.chain(G.T(e.x, e.y, 0), G.RZ(0.5)));
      p.box([0, 0, 1], [3.4, 1.9, 0.45], white, o); p.box([0.9, 0, 1.75], [1.4, 1.6, 1.1], [216, 220, 230], o); p.box([1.62, 0, 1.9], [0.06, 1.35, 0.6], [80, 160, 230], Object.assign({ e: 0.5 }, o));
      [-1.2, 0, 1.2].forEach((x) => [-1.1, 1.1].forEach((y) => p.tube([x, y, 0.55], 0.4, 0.55, [46, 50, 58], o, Math.PI / 2)));
    } else {
      q.box([0, 0, 0.6], [1.8, 1.4, 1.2], [170, 176, 190], o); q.box([0, -0.72, 0.8], [1.2, 0.04, 0.5], [86, 138, 222], Object.assign({ e: 0.4 }, o));
    }
  },

  // The whole base, ready for the renderer. opt: { roof, film, title }
  baseScene(site, N, D, b, opt) {
    const G = GL3, g = this.layoutBase(N, b), mods = g.mods, parts = [], P = painter(parts), labels = [];
    const ext = this.externals(N, b, site), b2 = this.bounds(mods);
    const cx = (b2[0] + b2[2]) / 2, cy = (b2[1] + b2[3]) / 2;
    const shift = (o) => Object.assign({}, o, { x: o.x - cx, y: o.y - cy });
    const M = mods.map(shift), E = ext.map(shift), focus = {};
    const see = (key, x, y, z, near) => { const f = focus[key] || (focus[key] = { x: 0, y: 0, z: 0, n: 0, near: 0 }); f.x += x; f.y += y; f.z += z; f.n++; f.near = Math.max(f.near, near); };
    M.forEach((m, i) => {
      this.drawModule(P, m, 'mod' + i);
      see('mod' + i, m.x, m.y, this.axisHeight(m), Math.max(m.len, m.d) * 2.6);
      labels.push({ p: [m.x, m.y, this.axisHeight(m) + (m.o === 'standing' ? m.len - m.d / 2 : m.d / 2) + 0.6], text: 'M' + (i + 1) + ' · ' + (m.name || this.shellName(m.type)) });
    });
    g.links.forEach((l, k) => { this.drawLink(P, M[l[0]], M[l[1]], l[2], 'link' + k); see('link' + k, (M[l[0]].x + M[l[1]].x) / 2, (M[l[0]].y + M[l[1]].y) / 2, 3, 26); });
    E.forEach((e) => {
      this.drawExternal(P, e, site);
      see(e.key, e.x, e.y, 2, e.kind === 'mast' ? 46 : 30);
      if (e.label) labels.push({ p: [e.x, e.y, e.top || 3.4], text: e.label, color: '#C9D3D6' });
    });
    // Ways out, fitted to the modules that carry a hatch.
    g.hatches.forEach((i, n) => {
      const m = M[i], q = P.within(G.chain(G.T(m.x, m.y, 0), G.RZ(m.a * Math.PI / 180))), H = this.axisHeight(m), r = m.d / 2, key = n ? 'exit1' : 'exit0';
      const o = { k: key, anim: 'drop' }, x = m.o === 'standing' ? 0 : m.len * 0.3;
      if (b.exit === 'suitport') {
        [-0.75, 0.75].forEach((dx) => {
          const s = P.within(G.chain(G.T(m.x, m.y, 0), G.RZ(m.a * Math.PI / 180), G.T(x + dx, r + 0.42, H - 1.05)));
          s.box([0, 0, 0.9], [0.62, 0.4, 0.66], [240, 240, 236], o); s.ball([0, 0.02, 1.42], 0.25, [244, 244, 240], o); s.ball([0, 0.12, 1.43], 0.18, [255, 186, 74], Object.assign({ s: 1, e: 0.15 }, o));
          [-0.17, 0.17].forEach((dy) => s.box([dy, 0, 0.3], [0.24, 0.28, 0.66], [230, 230, 226], o));
          s.box([0, -0.22, 0.95], [0.84, 0.1, 1.1], [240, 190, 60], o);
        });
      } else {
        const w = P.within(G.chain(G.T(m.x, m.y, 0), G.RZ(m.a * Math.PI / 180), G.T(x, r + 0.9, 0), G.RZ(Math.PI / 2)));
        w.tube([0, 0, H - 0.3], 2.2, 1.05, [212, 216, 226], Object.assign({ s: 0.5 }, o), 0, true);
        w.plate([1.1, 0, H - 0.3], 1.05, [190, 196, 208], o); w.plate([1.12, 0, H - 0.3], 0.62, [56, 64, 82], o); w.ring([1.13, 0, H - 0.3], 0.66, [240, 190, 60], o, 0, false, 1.8);
        for (let st = 0; st < 4; st++) w.box([1.5 + st * 0.42, 0, Math.max(0.1, H - 1.5 - st * 0.36)], [0.44, 1.2, 0.12], [120, 128, 146], o);
      }
      see(key, m.x, m.y, H, 24);
      labels.push({ p: [m.x - Math.sin(m.a * Math.PI / 180) * (r + 1.4), m.y + Math.cos(m.a * Math.PI / 180) * (r + 1.4), 1], text: b.exit === 'suitport' ? 'Suitport' : 'Airlock', color: '#FFD45C' });
    });
    // Crew by the first hatch.
    const home = M[g.hatches[0] || 0];
    if (home) {
      for (let i = 0; i < Math.min(N, 8); i++) {
        const a = home.a * Math.PI / 180, lx = (i % 4) * 1.3 - 2, ly = home.d / 2 + 4.2 + Math.floor(i / 4) * 1.4;
        P.person(home.x + Math.cos(a) * lx - Math.sin(a) * ly, home.y + Math.sin(a) * lx + Math.cos(a) * ly, 0, { k: 'crew', anim: 'drop' }, a + Math.PI / 2 + (i % 3 - 1) * 0.5);
      }
      see('crew', home.x, home.y + home.d / 2 + 3, 1.2, 20);
    }
    // Soil roof over modules that stay put: an arch over a lying module, a wall and cap round a standing one.
    const cover = b.cover && !b.mobile && opt.roof !== false ? b.cover : 0;
    if (cover) M.forEach((m, i) => {
      if (m.mob || m.type === 'airlock') return;
      const H = this.axisHeight(m), r = m.d / 2, soil = ENV[site].ground.map((v) => Math.round(v * 0.92));
      const base = G.chain(G.T(m.x, m.y, 0), G.RZ(m.a * Math.PI / 180)), o = { k: 'cover', anim: 'grow', o: [m.x, m.y, 0], grain: 0.55, s: 0.02, fade: 1 };
      const put = (name, local) => P.add(name, G.chain(base, local), soil, o);
      if (m.o === 'standing') {
        const z0 = H - r + 0.1, dd = Math.min(m.len * 0.22, r * (m.type === 'inflatable' ? 0.75 : 0.55)), R = r + 1.2 + cover / 100;
        put('sleeve', G.S(R, R, z0 + m.len * 0.5));
        put('mound', G.chain(G.T(0, 0, z0 + m.len - dd * 0.6), G.S(r * 0.92, r * 0.92, dd * 0.6 + cover / 100 + 0.15)));
      } else {
        const dd = Math.min(m.len * 0.2, m.d * (m.type === 'inflatable' ? 0.34 : 0.2)), body = m.len - 2 * dd, R = r + 0.45 + cover / 100;
        // Stop short of a way out in the side wall, so that it stays usable.
        const x0 = -body * 0.46, x1 = g.hatches.indexOf(i) >= 0 ? Math.min(body * 0.46, m.len * 0.3 - 1.5) : body * 0.46, L = x1 - x0;
        if (L < 0.5) return;
        put('vault', G.chain(G.T((x0 + x1) / 2, 0, H), G.S(L, R, R)));
        [-1, 1].forEach((side) => put('box', G.chain(G.T((x0 + x1) / 2, side * R * 0.95, H / 2), G.S(L, R * 0.1, H))));
      }
      see('cover', m.x, m.y, 3, 34);
    });
    // Rooms and racks inside: hidden by the hull until the film opens the roof.
    g.items.forEach((it) => {
      const i = mods.findIndex((m) => m.id === it.m), m = M[i];
      if (!m) return;
      const z = this.deckFloor(m, it.dk);
      this.drawItem(P.within(G.chain(G.T(m.x, m.y, z), G.RZ(m.a * Math.PI / 180))), it, { k: 'fit', anim: 'grow', o: [m.x, m.y, z] }, true);
    });
    if (g.items.length && M.length) { see('fit', M[0].x, M[0].y, this.axisHeight(M[0]), Math.max(M[0].len, M[0].d) * 2.4); }

    let radius = 14;
    M.forEach((m) => { radius = Math.max(radius, Math.hypot(m.x, m.y) + Math.max(m.len, m.d) / 2 + 2); });
    let far = radius;
    E.forEach((e) => { far = Math.max(far, Math.hypot(e.x, e.y) + 4); });
    const steps = this.buildSteps(N, b);
    let day = 0, eva = 0;
    const film = [];
    steps.forEach((s) => {
      day += s.days; eva += s.eva;
      const f = focus[s.key];
      film.push({ key: s.key, label: s.label, day: day, eva: eva, reveal: s.key === 'fit', focus: f ? [f.x / f.n, f.y / f.n, f.z / f.n] : [0, 0, 2], near: f ? f.near + (f.n > 1 ? radius : 0) : radius * 3 });
    });
    const view = Math.min(far, radius * 1.55);
    return { env: ENV[site], parts: parts, centre: [0, 0, 2.5], radius: view, dist: 2.55, flat: Math.round(far + 6), labels: labels, steps: film,
      pitch: 0.46, yaw: -1.1, origin: [cx, cy] };
  },

  // ---------- inside one deck ----------
  drawItem(q, it, o, inBase) {
    const kind = this.INT(it.t), w = it.r ? kind.h : kind.w, h = it.r ? kind.w : kind.h, x = it.x, y = it.y, c = kind.rgb, white = [226, 230, 236], dark = [84, 92, 110];
    const lit = (e) => Object.assign({ e: e }, o);
    const at = (dx, dy, z) => (it.r ? [x - dy, y + dx, z] : [x + dx, y + dy, z]);
    const bx = (dx, dy, z, sx, sy, sz, col, opt) => q.box(at(dx, dy, z), it.r ? [sy, sx, sz] : [sx, sy, sz], col, opt || o);
    const W = kind.w, H = kind.h, side = y > 0 ? 1 : -1;
    q.box([x, y, 0.025], [w - 0.04, h - 0.04, 0.05], c, lit(0.25));
    if (it.t === 'sleep') {
      bx(0, 0, 0.42, W * 0.94, H * 0.78, 0.3, white); bx(0, 0, 0.6, W * 0.66, H * 0.72, 0.08, c); bx(-W * 0.36, 0, 0.63, W * 0.16, H * 0.55, 0.14, [250, 250, 250]);
      [-1, 1].forEach((s) => bx(s * (W / 2 - 0.04), 0, 0.85, 0.06, H * 0.9, 1.6, dark)); bx(0, side * (it.r ? 0 : H / 2 - 0.04), 0.85, W, 0.05, 1.6, [110, 120, 156]);
    } else if (it.t === 'galley') {
      bx(0, 0, 0.45, W * 0.96, H * 0.8, 0.9, white); bx(0, 0, 0.93, W * 0.98, H * 0.84, 0.07, dark); bx(0, side * H * 0.22, 1.6, W * 0.96, H * 0.4, 0.55, c);
      bx(-W * 0.25, 0, 0.98, 0.34, 0.34, 0.04, [150, 160, 180]); bx(W * 0.22, 0, 1.06, 0.3, 0.26, 0.22, [250, 120, 80]);
    } else if (it.t === 'ward') {
      bx(0, 0, 0.74, W * 0.7, H * 0.55, 0.07, c); bx(0, 0, 0.37, 0.12, 0.12, 0.72, dark);
      [-0.55, 0.55].forEach((sx) => [-0.46, 0.46].forEach((sy) => bx(sx, sy, 0.24, 0.32, 0.32, 0.48, [120, 128, 150])));
      bx(0.2, 0, 0.82, 0.16, 0.16, 0.1, white); bx(-0.25, 0.08, 0.8, 0.26, 0.18, 0.03, [90, 200, 230], lit(0.5));
    } else if (it.t === 'rec') {
      bx(0, -H * 0.28, 0.28, W * 0.85, H * 0.3, 0.5, c); bx(0, -H * 0.42, 0.66, W * 0.85, 0.12, 0.5, c); bx(0, H * 0.44, 1.2, W * 0.6, 0.06, 0.7, [70, 180, 255], lit(0.85)); bx(0, 0.05, 0.3, 0.6, 0.4, 0.06, white);
    } else if (it.t === 'exercise') {
      bx(-W * 0.2, 0, 0.16, W * 0.5, H * 0.55, 0.2, dark); bx(-W * 0.2, 0, 0.27, W * 0.46, H * 0.4, 0.03, [30, 32, 40]); bx(W * 0.05, 0, 0.75, 0.07, H * 0.6, 1.1, white); bx(W * 0.05, 0, 1.3, 0.12, H * 0.66, 0.08, c, lit(0.4));
      bx(W * 0.32, 0, 0.5, 0.1, 0.1, 0.7, white); bx(W * 0.3, 0, 0.9, 0.36, 0.22, 0.1, c); bx(W * 0.42, 0, 0.3, 0.1, 0.5, 0.5, dark);
    } else if (it.t === 'hygiene' || it.t === 'toilet') {
      bx(-W / 2 + 0.03, 0, 0.9, 0.06, H, 1.8, c); bx(0, side * (H / 2 - 0.03), 0.9, W, 0.06, 1.8, c);
      if (it.t === 'toilet') { q.post(at(0, 0, 0), 0.44, 0.24, white, o); bx(0, side * 0.22, 0.62, 0.42, 0.18, 0.4, white); }
      else { bx(0.1, 0, 1.75, 0.2, 0.2, 0.08, white); bx(0.2, side * H * 0.2, 0.85, 0.4, 0.3, 0.12, white); bx(0.2, side * H * 0.36, 1.35, 0.4, 0.04, 0.5, [150, 210, 255], lit(0.4)); }
    } else if (it.t === 'medical') {
      bx(-0.1, 0, 0.7, W * 0.82, H * 0.6, 0.12, white); bx(-0.1, 0, 0.35, 0.2, 0.2, 0.68, dark); bx(W * 0.42, side * H * 0.25, 1.35, 0.1, 0.5, 0.4, [90, 230, 150], lit(0.9));
      bx(-0.1, 0, 0.78, 0.5, 0.14, 0.03, [235, 60, 80]); bx(-0.1, 0, 0.782, 0.14, 0.5, 0.03, [235, 60, 80]);
    } else if (it.t === 'lab' || it.t === 'command') {
      bx(0, 0, 0.8, W * 0.96, H * 0.7, 0.07, white); [-1, 1].forEach((s) => bx(s * W * 0.42, 0, 0.4, 0.08, H * 0.6, 0.78, dark));
      if (it.t === 'command') [-0.5, 0, 0.5].forEach((sx) => bx(sx, side * H * 0.2, 1.18, 0.44, 0.05, 0.32, [80, 170, 255], lit(0.9)));
      else { bx(-0.55, 0, 1.0, 0.28, 0.28, 0.34, c); bx(0, 0, 0.93, 0.18, 0.18, 0.2, [255, 196, 90], lit(0.3)); bx(0.55, side * 0.12, 1.08, 0.42, 0.34, 0.48, [170, 200, 220]); }
      bx(0, -side * H * 0.42, 0.28, 0.4, 0.4, 0.55, [120, 128, 150]);
    } else if (it.t === 'shelter') {
      const wall = { a: 0.26, noShadow: true, s: 0.8 };
      if (!inBase) [[0, -H / 2, W, 0.18], [0, H / 2, W, 0.18], [-W / 2, 0, 0.18, H], [W / 2, 0, 0.18, H]].forEach((p) => bx(p[0], p[1], 0.9, p[2], p[3], 1.8, [90, 170, 255], wall));
    } else if (it.t === 'airlock') {
      [-0.45, 0.45].forEach((dx) => { bx(dx, 0, 0.45, 0.3, 0.34, 0.86, [232, 232, 228]); bx(dx, 0, 1.18, 0.44, 0.56, 0.6, [240, 240, 236]); q.ball(at(dx, 0, 1.66), 0.23, [244, 244, 240], o); q.ball(at(dx, -side * 0.1, 1.67), 0.16, [255, 186, 74], lit(0.2)); });
      [-1, 1].forEach((s) => bx(s * (W / 2 - 0.05), 0, 1, 0.1, 0.1, 2, [240, 190, 60]));
    } else {
      const tall = it.t === 'fire' ? 1.2 : 2;
      bx(0, 0, tall / 2, W * 0.94, H * 0.9, tall, it.t === 'fire' ? [200, 70, 56] : [196, 202, 214]);
      bx(0, -side * H * 0.46, tall * 0.62, W * 0.76, 0.03, tall * 0.34, c, lit(0.45));
      bx(0, -side * H * 0.46, tall * 0.28, W * 0.76, 0.03, tall * 0.22, dark);
      for (let i = 0; i < 4; i++) bx(-W * 0.26 + i * W * 0.17, -side * H * 0.48, tall * 0.9, 0.06, 0.02, 0.05, i === 3 ? [255, 190, 80] : [110, 240, 140], lit(1));
      if (it.t === 'crop') for (let i = 1; i < 4; i++) bx(0, -side * H * 0.3, i * 0.45, W * 0.8, H * 0.5, 0.1, [90, 190, 90], lit(0.35));
    }
  },

  interiorScene(site, N, D, b, id, dk) {
    const G = GL3, g = this.layoutBase(N, b), parts = [], P = painter(parts), labels = [];
    const m = g.mods.find((x) => x.id === id) || g.mods[0];
    const f = this.floorOf(m), q = P.within(G.T(0, 0, 0.1));
    const wall = { a: 0.3, noShadow: true, s: 0.6 };
    if (f.round) {
      q.post([0, 0, -0.14], 0.14, f.r + 0.1, [62, 70, 90], {});
      const n = 40;
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; q.box([Math.cos(a) * (f.r + 0.12), Math.sin(a) * (f.r + 0.12), 0.6], [0.08, (f.r + 0.12) * Math.PI * 2 / n, 1.2], [180, 196, 226], wall, a); }
      q.post([0, 0, 0], 0.03, 0.45, [150, 160, 186], {});
      q.post([0, 0, 0], 2.3, 0.05, [200, 206, 220], {});
    } else {
      q.box([0, 0, -0.07], [f.L + 0.2, f.W + 0.2, 0.14], [62, 70, 90], {});
      q.box([0, 0, 0.004], [f.L, Math.min(0.8, f.W * 0.3), 0.008], [120, 132, 164], {});
      [-1, 1].forEach((s) => { q.box([0, s * (f.W / 2 + 0.1), 0.6], [f.L + 0.2, 0.08, 1.2], [180, 196, 226], wall); q.box([s * (f.L / 2 + 0.1), 0, 0.6], [0.08, f.W + 0.2, 1.2], [180, 196, 226], wall); });
      for (let x = -f.L / 2; x <= f.L / 2; x += 1) q.box([x, 0, 0.006], [0.02, f.W, 0.006], [90, 100, 128], {});
    }
    const named = {};
    g.items.filter((it) => it.m === m.id && it.dk === dk).forEach((it) => {
      this.drawItem(q, it, {});
      // One label for each kind, with a count, so that small views stay readable.
      const had = named[it.t];
      if (had) { had.n++; had.label.text = this.INT(it.t).name + ' × ' + had.n; return; }
      const label = { p: [it.x, it.y, it.t === 'shelter' ? 2.2 : 1.9], text: this.INT(it.t).name };
      named[it.t] = { n: 1, label: label };
      labels.push(label);
    });
    const aisle = f.round ? [0.9, 0.3] : [f.L / 2 - 0.9, 0];
    P.person(aisle[0], aisle[1], 0.1, {}, Math.PI, 1);
    const span = f.round ? f.r * 2 : Math.max(f.L, f.W * 1.7);
    const env = Object.assign({}, ENV[site], { sun: [0.3, -0.45, 0.85], sunColor: [2, 1.95, 1.9], sky: [0.34, 0.37, 0.46], bounce: [0.22, 0.2, 0.2], mars: false, fogD: 0, ground: [20, 26, 42] });
    return { env: env, parts: parts, centre: [0, 0, 0.6], radius: span / 2, dist: 3.05, flat: 60, labels: labels, steps: [], pitch: 0.9, yaw: -1.57 };
  }
});
