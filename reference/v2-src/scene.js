
// ---------------- the 3D cutaway ----------------
scene(build, siteId, N, layer, failFn, labelled, pickable, focusFn) {
  const S = this.sites()[siteId], mars = siteId === 'mars';
  const b = Object.assign({}, build), ghost = {};
  const g = (key, val, flag) => { b[key] = val; ghost[flag || key] = true; };
  // In a lesson, parts that are not in the base yet are drawn dashed.
  if (b.shell === 'none') g('shell', 'rigid');
  if (layer === 'rad') { if (!b.shelter) g('shelter', true); if (!b.cover) g('cover', 30); }
  if (layer === 'heat' && !b.area) g('area', 80);
  if (layer === 'power') { if (!b.masts) g('masts', 2); if (!b.batt) g('batt', 2); if (!b.fission) g('fission', 1); }
  if (layer === 'air') { if (b.air === 'none') g('air', 'regen'); else if (b.air === 'stored') { b.air = 'regen'; ghost.racks = true; } if (!b.airDays) g('airDays', 60); }
  if (layer === 'water') { if (b.rec === 'none') g('rec', 'r98', 'recycler'); else if (b.rec === 'r93') { b.rec = 'r98'; ghost.brine = true; } if (!b.waterT) g('waterT', 1); }
  if (layer === 'food') { if (b.crop === 'none') g('crop', 'salad'); if (!b.foodDays) g('foodDays', 90); }
  if (layer === 'exit' && b.exit === 'none') g('exit', 'airlock');
  if (layer === 'fire' && b.fire === 'none') g('fire', 'kit');
  if (layer === 'med' && b.med === 'none') g('med', 'bay');
  if (layer === 'comms' && b.comms === 'none') g('comms', 'relay');
  if (layer === 'isru') { if (!b.o2isru) g('o2isru', true); if (!b.ice && siteId !== 'equator') g('ice', true); }

  const a = this.state.ang * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a), K = 1.3;
  const rot = (x, y) => [x * c - y * sn, x * sn + y * c];
  const P = (p) => { const r = rot(p[0], p[1]); return [300 + r[0] * K, 232 + (r[1] * 0.5 - p[2] * 0.866) * K]; };
  const path = (pts, open) => 'M' + pts.map((p) => P(p).map((v) => v.toFixed(1)).join(' ')).join('L') + (open ? '' : 'Z');
  const shade = (hex, k) => 'rgb(' + [1, 3, 5].map((i) => Math.round(Math.min(255, parseInt(hex.substr(i, 2), 16) * k))).join(',') + ')';
  let sys = 'ground', gh = false;
  const flat = (d, fill, stroke, sw, clear) => ({ d: d, fill: fill, stroke: stroke || 'none', sw: sw || 0, sys: sys, gh: gh, clear: !!clear });
  const ring = (x, y, rx, ry, z, n) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2; return [x + rx * Math.cos(t), y + ry * Math.sin(t), z]; });
  const out = [];
  for (let v = -320; v <= 320; v += 40) {
    out.push(flat(path([[v, -320, 0], [v, 320, 0]], true), 'none', S.grid, 1));
    out.push(flat(path([[-320, v, 0], [320, v, 0]], true), 'none', S.grid, 1));
  }
  [[-250, 60, 34], [230, -150, 46], [60, 220, 24], [-110, -230, 28]].forEach((k) => out.push(flat(path(ring(k[0], k[1], k[2], k[2], 0, 20)), S.soil, S.edge, 2)));
  const objs = [];
  const normal = (f) => { const u = [0, 1, 2].map((i) => f[1][i] - f[0][i]), w = [0, 1, 2].map((i) => f[2][i] - f[0][i]); return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; };
  const solid = (x, y, faces, color) => {
    const all = [].concat(...faces);
    const mid = [0, 1, 2].map((i) => all.reduce((t, p) => t + p[i], 0) / all.length);
    const list = [];
    faces.forEach((f) => {
      let n = normal(f);
      const dir = n.reduce((t, v, i) => t + v * (f.reduce((s, p) => s + p[i], 0) / f.length - mid[i]), 0);
      const len = (Math.hypot(...n) || 1) * (dir < 0 ? -1 : 1);
      n = n.map((v) => v / len);
      const r = rot(n[0], n[1]);
      if (r[1] * 0.866 + n[2] * 0.5 <= 0.001) return;
      const col = shade(color, 0.62 + 0.38 * Math.max(0, -r[0] * 0.5 + r[1] * 0.3 + n[2] * 0.8));
      list.push(flat(path(f), col, col, 0.6));
    });
    objs.push({ depth: rot(x, y)[1], list: list });
  };
  const prism = (lo, up) => lo.map((p, i) => { const j = (i + 1) % lo.length; return [p, lo[j], up[j], up[i]]; }).concat([up]);
  const box = (x, y, w, d, z, h, color) => { const q = (zz) => [[x - w / 2, y - d / 2, zz], [x + w / 2, y - d / 2, zz], [x + w / 2, y + d / 2, zz], [x - w / 2, y + d / 2, zz]]; solid(x, y, prism(q(z), q(z + h)), color); };
  const can = (x, y, r, z, h, color) => solid(x, y, prism(ring(x, y, r, r, z, 12), ring(x, y, r, r, z + h, 12)), color);
  const grab = (draw) => { const n = objs.length; draw(); return [].concat(...objs.splice(n).sort((p, q) => p.depth - q.depth).map((o) => o.list)); };
  const part = (name, flag, draw) => { const s0 = sys, g0 = gh; sys = name; gh = !!flag; draw(); sys = s0; gh = g0; };

  // Pressure shell
  const PV = N * b.hv / 0.6, sx = Math.max(0.9, Math.min(1.3, Math.cbrt(PV / 193))), soft = b.shell === 'inflatable';
  const prof = soft ? [[-86, 14], [-78, 34], [-58, 45], [58, 45], [78, 34], [86, 14]] : [[-86, 19], [-70, 40], [70, 40], [86, 19]];
  const radius = soft ? 45 : 40, hx = 86 * sx;
  const hoop = (x, r) => Array.from({ length: 20 }, (_, i) => { const t = i / 20 * Math.PI * 2; return [x, r * Math.cos(t), 48 + r * Math.sin(t)]; });
  const rings = prof.map((q) => hoop(q[0] * sx, q[1]));
  const shell = [rings[0], rings[rings.length - 1]];
  for (let l = 0; l < rings.length - 1; l++) shell.push(...prism(rings[l], rings[l + 1]).slice(0, -1));
  const faces = { front: [], back: [] };
  part('shell', ghost.shell, () => shell.forEach((f) => {
    let n = normal(f);
    const m = [0, 1, 2].map((i) => f.reduce((t, p) => t + p[i], 0) / f.length);
    const sign = n[0] * m[0] + n[1] * m[1] + n[2] * (m[2] - 48) < 0 ? -1 : 1;
    const len = (Math.hypot(...n) || 1) * sign;
    n = n.map((v) => v / len);
    const front = rot(n[0], n[1])[1] * 0.866 + n[2] * 0.5 > 0;
    const fill = front ? (soft ? 'rgba(236,226,204,0.13)' : 'rgba(208,227,255,0.09)') : (soft ? 'rgba(196,184,156,0.34)' : 'rgba(138,147,166,0.32)');
    const line = front ? (b.mli ? 'rgba(255,212,92,0.45)' : 'rgba(230,234,240,0.14)') : 'none';
    faces[front ? 'front' : 'back'].push(flat(path(f), fill, line, 0.6, front));
  }));
  const rib = (q, front) => {
    const pts = hoop(q[0] * sx, q[1]);
    const d = pts.map((p, i) => { const n = pts[(i + 1) % pts.length], t = (i + 0.5) / 20 * Math.PI * 2; const seen = rot(0, Math.cos(t))[1] * 0.866 + Math.sin(t) * 0.5 > 0; return seen === front ? path([p, n], true) : ''; }).join('');
    const col = soft ? '216,207,184' : '230,234,240';
    let f;
    part('shell', ghost.shell, () => { f = flat(d, 'none', 'rgba(' + col + (front ? ',0.95)' : ',0.3)'), front ? 2 : 1, true); });
    return f;
  };
  const ribs = soft ? [prof[0], prof[1], prof[2], [-30, 45], [0, 45], [30, 45], prof[3], prof[4], prof[5]] : [prof[0], prof[1], [-35, 40], [0, 40], [35, 40], prof[2], prof[3]];
  let legs, under, deck, inside;
  part('shell', ghost.shell, () => {
    legs = grab(() => [-55, 55].forEach((x) => [-24, 24].forEach((y) => { box(x, y, 6, 6, 0, 20, '#8A93A6'); box(x, y, 14, 14, 0, 3, '#8A93A6'); })));
    deck = flat(path([[-72, -32, 26], [72, -32, 26], [72, 32, 26], [-72, 32, 26]]), 'rgba(138,147,166,0.35)', '#8A93A6', 1);
  });
  under = grab(() => part('power', ghost.batt, () => { for (let i = 0; i < Math.min(b.batt, 8); i++) box(-60 + i * 17, 0, 13, 28, 13, 11, '#FFD45C'); }));
  inside = grab(() => {
    // Air: racks and oxygen tanks
    if (b.air === 'regen') part('air', ghost.air || ghost.racks, () => { box(-57, -16, 20, 18, 26, 36, '#7FC8C0'); box(-34, -16, 20, 18, 26, 30, '#5FA9A0'); });
    if (b.air === 'stored') part('air', false, () => { [0, 1, 2].forEach((i) => box(-60 + i * 12, -17, 10, 14, 26, 14, '#5FA9A0')); });
    if (b.air !== 'none') part('air', ghost.air || ghost.airDays, () => { for (let i = 0; i < Math.min(Math.ceil(b.airDays / (b.air === 'stored' ? 45 : 30)), 8); i++) can(-62 + i * 9, 18, 4.2, 26, 28, '#A9E0D8'); });
    // Water: recycler, brine, tanks
    if (b.rec !== 'none') part('water', ghost.recycler, () => box(-8, -16, 20, 18, 26, 32, '#6FA0E0'));
    if (b.rec === 'r98') part('water', ghost.recycler || ghost.brine, () => can(12, -17, 7, 26, 28, '#4F7FC0'));
    part('water', ghost.waterT, () => { for (let i = 0; i < Math.min(Math.ceil(b.waterT / 0.5), 6); i++) can(i < 3 ? 12 + i * 10 : 12 + (i - 3) * 10, i < 3 ? 20 : 8, 4.6, 26, 26, '#8FC1FF'); });
    // Food crates
    part('food', ghost.foodDays, () => { for (let i = 0; i < Math.min(Math.ceil(b.foodDays / 60), 6); i++) box(30 + (i % 3) * 14, -18, 11, 14, 26 + Math.floor(i / 3) * 17, 15, '#C9A57A'); });
    // Bunks
    part('shell', ghost.shell, () => [44, 62].forEach((x) => box(x, 18, 15, 20, 26, 8, '#E6EAF0')));
    // Storm shelter
    if (b.shelter) part('rad', ghost.shelter, () => [[36, 18, 3, 24], [71, 18, 3, 24], [53.5, 31, 36, 3], [53.5, 5, 36, 3]].forEach((w) => box(w[0], w[1], w[2], w[3], 26, 20, '#5C8FD6')));
    // Medical corner
    if (b.med !== 'none') part('med', ghost.med, () => { if (b.med === 'bay') { box(18, 12, 20, 16, 26, 14, '#F0F2F6'); box(18, 12, 4, 12, 40, 1, '#3D7BD9'); box(18, 12, 12, 4, 40, 1, '#3D7BD9'); box(6, 12, 3, 10, 26, 30, '#E6A0C4'); } else { box(18, 12, 12, 10, 26, 10, '#E6A0C4'); } });
    // Fire kit
    if (b.fire !== 'none') part('fire', ghost.fire, () => { can(-12, 2, 3.4, 26, 18, '#E5533D'); if (b.fire === 'hard') can(-4, 2, 3.4, 26, 18, '#E5533D'); objs.push({ depth: 0.5, list: [flat(path(ring(-12, 0, 6, 6, 82, 10)), '#FFB86B', '#FFB86B', 1)] }); });
  });
  const hull = [].concat(legs, faces.back, ribs.map((q) => rib(q, false)), under, [deck], inside, faces.front, ribs.map((q) => rib(q, true)));
  objs.push({ depth: 0, list: hull });

  // Soil cover: opaque behind, see-through in front so the inside stays visible
  if (b.cover) part('rad', ghost.cover, () => {
    const off = { 7: 5, 30: 13, 60: 22 }[b.cover];
    const arch = (x, r, o) => Array.from({ length: 9 }, (_, i) => { const t = i / 8 * Math.PI; return [x, (r + o) * Math.cos(t), (48 + r * 0.93 + o * 0.3) * Math.pow(Math.max(0, Math.sin(t)), 0.6)]; });
    const layers = [arch(-96 * sx, 30, off), arch(-72 * sx, radius + 10, off), arch(0, radius + 16, off), arch(72 * sx, radius + 10, off), arch(96 * sx, 30, off)];
    const hullObj = objs.find((o) => o.list === hull);
    for (let l = 0; l < layers.length - 1; l++) for (let i = 0; i < 8; i++) {
      const q = [layers[l][i], layers[l + 1][i], layers[l + 1][i + 1], layers[l][i + 1]];
      const t = (i + 0.5) / 8 * Math.PI;
      const front = rot(0, Math.cos(t))[1] * 0.866 + Math.sin(t) * 0.5 > 0.45;
      const fc = flat(path(q), front ? 'rgba(170,148,118,0.16)' : (mars ? 'rgba(150,90,60,0.85)' : 'rgba(128,118,104,0.85)'), 'rgba(190,172,146,0.45)', 0.8, front);
      if (front) hullObj.list.push(fc); else out.push(fc);
    }
  });

  // Way outside
  const suits = Math.min(N, 4);
  const airlock = (x, y) => {
    solid(x, y, prism(ring(x, y, 23, 23, 18, 16), ring(x, y, 23, 23, 70, 16)), '#C9D3D6');
    solid(x, y, prism(ring(x, y, 23, 23, 70, 16), ring(x, y, 10, 10, 80, 16)), '#E6EAF0');
    [-14, 14].forEach((d) => box(x + d, y, 5, 5, 0, 18, '#8A93A6'));
  };
  const suit = (x, y) => { can(x, y, 7, 24, 26, '#F2F2EE'); can(x, y, 5.5, 50, 9, '#C9A57A'); box(x, y, 5, 5, 0, 24, '#8A93A6'); };
  if (b.exit === 'airlock') part('exit', ghost.exit, () => { box(-hx - 8, 0, 18, 26, 34, 28, '#8A93A6'); airlock(-hx - 38, 0); });
  if (b.exit === 'suitport') part('exit', ghost.exit, () => { box(-hx - 8, 0, 12, 56, 20, 48, '#C9D3D6'); for (let i = 0; i < suits; i++) suit(-hx - 22, -21 + i * 14); });
  if (layer === 'exit') part('exit', true, () => { if (b.exit === 'airlock') { box(-30, 52, 56, 10, 20, 48, '#C9D3D6'); [-48, -30, -12].forEach((x) => suit(x, 66)); } else airlock(-30, 76); });

  // Greenhouse
  const area = { none: 0, salad: 2, half: 25, full: 50 }[b.crop] * N;
  if (area) part('food', ghost.crop, () => {
    const L = Math.max(26, Math.min(160, area * 0.6)), x0 = hx + 14, x1 = x0 + L;
    box(hx + 7, 0, 16, 24, 32, 26, '#8A93A6');
    const arc = (x) => Array.from({ length: 11 }, (_, i) => { const t = i / 10 * Math.PI; return [x, 28 * Math.cos(t), 22 + 34 * Math.sin(t)]; });
    const list = [flat(path([[x0, -28, 22], [x1, -28, 22], [x1, 28, 22], [x0, 28, 22]]), 'rgba(138,147,166,0.45)', '#8A93A6', 1)];
    const rows = grab(() => { const n = Math.max(1, Math.floor(L / 16)); for (let i = 0; i < n; i++) [-13, 13].forEach((y) => { const x = x0 + (i + 0.5) * L / n; box(x, y, Math.min(13, L / n - 3), 16, 22, 5, '#8A93A6'); box(x, y, Math.min(11, L / n - 5), 13, 27, 8, '#7FBF5A'); }); });
    list.push(...rows);
    list.push(flat(path([[x0 + 3, 0, 52], [x1 - 3, 0, 52]], true), 'none', '#F0A6FF', 2.4, true));
    for (let l = 0; l <= 4; l++) list.push(flat(path(arc(x0 + l * L / 4), true), 'none', 'rgba(230,234,240,0.7)', 1.4, true));
    const e0 = arc(x0), e1 = arc(x1);
    for (let i = 0; i < 10; i++) list.push(flat(path([e0[i], e1[i], e1[i + 1], e0[i + 1]]), 'rgba(169,209,142,0.10)', 'none', 0, true));
    [x0 + 8, x1 - 8].forEach((x) => [-18, 18].forEach((y) => list.unshift(flat(path([[x, y, 0], [x, y, 22]], true), 'none', '#8A93A6', 4))));
    objs.push({ depth: rot((x0 + x1) / 2, 0)[1], list: list });
  });

  // Solar masts
  const MASTS = [[-140, -70], [150, 88], [-150, 80], [150, -80], [-70, -170], [90, 160], [-235, -110], [250, 10], [-40, 185], [60, -190]];
  if (b.masts) part('power', ghost.masts, () => MASTS.slice(0, Math.min(b.masts, 10)).forEach((p) => {
    box(p[0], p[1], 16, 16, 0, 5, '#8A93A6'); box(p[0], p[1], 4, 4, 5, 25, '#8A93A6'); box(p[0], p[1], 34, 3, 30, 66, '#3F62A8');
    [46, 62, 78].forEach((z) => objs[objs.length - 1].list.push(flat(path([[p[0] - 17, p[1] + (c > 0 ? 1.6 : -1.6), z], [p[0] + 17, p[1] + (c > 0 ? 1.6 : -1.6), z]], true), 'none', '#8FB0E8', 1)));
  }));
  // Extra battery units stand outside
  part('power', ghost.batt, () => { for (let i = 0; i < Math.min(Math.max(0, b.batt - 8), 32); i++) box(-70 + (i % 10) * 16, 74 + Math.floor(i / 10) * 17, 12, 12, 0, 11, '#FFD45C'); });
  // Fission units
  if (b.fission) part('power', ghost.fission, () => [[-215, 90], [-215, 160], [-270, 125]].slice(0, Math.min(b.fission, 3)).forEach((q) => {
    solid(q[0], q[1], prism(ring(q[0], q[1], 16, 16, 0, 14), ring(q[0], q[1], 16, 16, 28, 14)), '#B9A37A');
    solid(q[0], q[1], prism(ring(q[0], q[1], 7, 7, 28, 12), ring(q[0], q[1], 4, 4, 66, 12)), '#C9D3D6');
    solid(q[0], q[1], prism(ring(q[0], q[1], 30, 30, 66, 16), ring(q[0], q[1], 6, 6, 76, 16)), '#E6EAF0');
  }));
  // Radiators
  if (b.area) part('heat', ghost.area, () => { for (let i = 0; i < Math.min(Math.ceil(b.area / 10), 12); i++) { const x = -90 + (i % 6) * 34, y = -100 - Math.floor(i / 6) * 38; box(x, y, 4, 4, 0, 10, '#8A93A6'); box(x, y, 28, 3, 10, 46, '#F4C7B0'); } });
  // Communications
  if (b.comms !== 'none') part('comms', ghost.comms, () => {
    box(176, -96, 12, 12, 0, 6, '#8A93A6'); box(176, -96, 4, 4, 6, 56, '#8A93A6');
    const dish = (r, lift) => Array.from({ length: 16 }, (_, i) => { const t = i / 16 * Math.PI * 2; return [176 + r * Math.cos(t), -96 + r * Math.sin(t) * 0.55, 72 + r * Math.sin(t) * 0.8 + lift]; });
    objs.push({ depth: rot(176, -96)[1] + 1, list: [flat(path(dish(22, 0)), '#C3B5FF', '#E6EAF0', 1.5), flat(path(dish(7, 3)), '#8F7FE0', 'none', 0), flat(path([[176, -96, 72], [176, -112, 96]], true), 'none', '#E6EAF0', 1.5)] });
    if (b.comms === 'relay') { const x = 60, y = -60, z = 196; box(x, y, 14, 12, z, 12, '#E6EAF0'); box(x - 22, y, 24, 2, z + 2, 9, '#3F62A8'); box(x + 22, y, 24, 2, z + 2, 9, '#3F62A8'); }
  });
  // Local resources
  if (b.o2isru) part('isru', ghost.o2isru, () => {
    box(-196, -40, 34, 26, 0, 28, '#E0A84E');
    solid(-196, -40, prism(ring(-196, -40, 7, 7, 28, 12), ring(-196, -40, 14, 14, 46, 12)), '#B9893C');
    if (!mars) solid(-232, -40, prism(ring(-232, -40, 17, 17, 0, 12), ring(-232, -40, 2, 2, 16, 12)), '#8E857A');
    else can(-222, -40, 6, 0, 26, '#8A93A6');
  });
  if (b.ice && siteId !== 'equator') part('isru', ghost.ice, () => {
    objs.push({ depth: rot(-176, -112)[1] - 30, list: [flat(path(ring(-176, -112, 30, 30, 0.5, 18)), '#0A0E18', '#8FC1FF', 1.2)] });
    box(-176, -112, 18, 18, 0, 8, '#8A93A6'); box(-176, -112, 5, 5, 8, 50, '#C9D3D6'); box(-176, -112, 14, 8, 56, 8, '#6FA0E0');
  });

  objs.sort((p, q) => p.depth - q.depth).forEach((o) => out.push(...o.list));

  const tint = {}; this.FNS().forEach((x) => { tint[x.id] = x.color; });
  const shapes = out.map((f) => {
    let op = 1, fill = f.fill, stroke = f.stroke, sw = f.sw, dash = 'none';
    if (f.gh) { if (fill !== 'none') { fill = 'rgba(208,227,255,0.06)'; stroke = tint[f.sys] || '#D0E3FF'; sw = f.sys === 'rad' || f.sys === 'shell' ? 0.6 : 1; } else if (stroke !== 'none') stroke = tint[f.sys] || '#D0E3FF'; dash = '4 3'; }
    if (layer) op = f.sys === layer ? 1 : f.sys === 'ground' ? 0.6 : f.sys === 'shell' ? 0.45 : 0.18;
    if (failFn) {
      if (f.sys === failFn && fill !== 'none') { fill = f.clear ? 'rgba(255,184,107,0.22)' : '#FFB86B'; stroke = '#FFE0B8'; op = 1; }
      else if (f.sys !== 'ground' && f.sys !== 'shell') op = 0.4;
    }
    const can = pickable && f.sys !== 'ground' && !f.clear;
    return { d: f.d, fill: fill, stroke: stroke, sw: sw, dash: dash, op: op, pe: can ? 'auto' : 'none', cur: can ? 'pointer' : 'inherit', pick: can ? () => { if (!(this.moved > 6)) this.pickFn(f.sys); } : () => {} };
  });

  // Labels: exterior parts always, interior ones when their function is selected.
  const labels = [];
  if (labelled) {
    const at = (fn, p, text, lift, inner) => { if (ghost[fn]) return; if (!inner || fn === focusFn || focusFn === 'all') labels.push({ a: P(p), text: text, lift: lift || 0 }); };
    if (b.masts) at('power', [-140, -70, 96], 'Solar masts × ' + b.masts, 10);
    if (b.fission) at('power', [-215, 90, 76], 'Fission × ' + b.fission, 12);
    if (b.exit !== 'none') at('exit', [-hx - 34, 0, 80], b.exit === 'airlock' ? 'Airlock' : 'Suitport', 12);
    if (area) at('food', [hx + 14 + Math.max(26, Math.min(160, area * 0.6)) / 2, 0, 58], 'Crops ' + area + ' m²', 14);
    if (b.area) at('heat', [0, -100, 58], 'Radiators ' + b.area + ' m²', 18);
    if (b.comms !== 'none') at('comms', [176, -96, 96], b.comms === 'relay' ? 'Antenna + relay' : 'Antenna', 10);
    if (b.o2isru) at('isru', [-196, -40, 46], 'Oxygen plant', 10);
    if (b.ice && siteId !== 'equator') at('isru', [-176, -112, 64], 'Ice plant', 10);
    if (b.cover) at('rad', [20, 18, 100], b.cover + ' cm soil roof', 34);
    if (b.shelter) at('rad', [58, 20, 46], 'Storm shelter', 72, true);
    if (b.batt) at('power', [-30, 30, 14], 'Batteries × ' + b.batt, -48, true);
    if (b.air === 'regen') at('air', [-45, -16, 62], 'Air racks', 66, true);
    if (b.air !== 'none' && b.airDays) at('air', [-44, 18, 44], 'Oxygen ' + b.airDays + ' d', -86, true);
    if (b.rec !== 'none') at('water', [-8, -16, 58], 'Water recycler', 96, true);
    if (b.waterT) at('water', [22, 19, 40], 'Water ' + b.waterT + ' t', -106, true);
    if (b.foodDays) at('food', [44, -18, 44], 'Food ' + b.foodDays + ' d', 110, true);
    if (b.med !== 'none') at('med', [18, 12, 42], b.med === 'bay' ? 'Medical bay' : 'First aid', 56, true);
    if (b.fire !== 'none') at('fire', [-12, 0, 82], 'Smoke detector', 30, true);
  }
  const bounds = (test) => {
    const q = [Infinity, Infinity, -Infinity, -Infinity];
    out.filter(test).forEach((f) => { const n = f.d.match(/-?\d+(\.\d+)?/g) || []; for (let i = 0; i + 1 < n.length; i += 2) { const x = +n[i], y = +n[i + 1]; q[0] = Math.min(q[0], x); q[1] = Math.min(q[1], y); q[2] = Math.max(q[2], x); q[3] = Math.max(q[3], y); } });
    return q;
  };
  return { shapes: shapes, labels: labels, P: P, sx: sx, ghost: Object.keys(ghost).length > 0, box: bounds((f) => f.sys !== 'ground'), focus: layer ? bounds((f) => f.sys === layer) : null };
}
