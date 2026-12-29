// The one 3D drawing surface: renderer, camera, orbit and zoom. It is made once and moved between screens.
// Nothing is drawn unless wake() is called, and wake() is called only when the picture has changed.
import { ACESFilmicToneMapping, Box3, PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { makeShade } from './ao.js';
import { fitting } from './budget.js';
import { basePicture, dispose } from './base.js';
import { paint, place, show } from './labels.js';
import { VIEWS, makeLens } from './lens.js';
import { mark } from './mark.js';
import { paintRuler, pointAt, rayTo, showRuler } from './ruler.js';
import { makeSection } from './section.js';
import { makeSwing } from './swing.js';
import { isHigh } from '../detail.js';

// How a picture is seen at first (degrees; least: nearest first distance; rise: free space above) and how near and far the camera may go.
const FRAME = { around: -108, up: 14, least: 24, rise: 0.1, near: 0.5, far: 5000, min: 7, max: 330 };
let viewer; // undefined: not tried yet; null: this browser cannot do it

function canDraw() {
  const probe = document.createElement('canvas').getContext('webgl2');
  if (!probe) return false;
  const lose = probe.getExtension('WEBGL_lose_context');
  if (lose) lose.loseContext();
  return true;
}

function make() {
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }), canvas = renderer.domElement;
  const scene = new Scene(), camera = new PerspectiveCamera(40, 1, FRAME.near, FRAME.far), controls = new OrbitControls(camera, canvas);
  const worlds = new Map(), views = new Map(); // views: camera of each screen, kept while the page is open
  const lens = makeLens(camera, controls), cut = makeSection(() => { renderer.shadowMap.needsUpdate = true; wake(); });
  const render = makeShade(renderer), reach = () => (at.options.deck ? 0.45 : 1.1); // reach: of the shade in corners, in metres
  let over = null; // the point under the pointer while measuring
  let last = null, marked = null, world = null, base = null, built = '', of = '', shaded = '', at = null, frame = 0, turn = 0;

  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.localClippingEnabled = true; // for the section cut
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // the Sun stands still, so shadows are drawn again only for a new base
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.12, maxPolarAngle: Math.PI / 2, zoomSpeed: 0.8 });

  // False while the slot still waits for its own picture: the drawing surface then holds the one of another screen or deck.
  const isMine = () => !!(at && base && at.picture && at.picture.of === of);

  const eye = () => lens.now(at.view.parallel, base.reach);
  // Names of the parts that are neither hidden nor cut away.
  const isGone = (key) => !!at.options.hidden && at.options.hidden(key);
  const namesIn = (width, height, keepOut) => place(base.labels.filter((l) => !isGone(l.of) && !cut.cutAway(l.at.clone().setY(0))), eye(), width, height, keepOut, base.solids.filter((x) => x.place.visible), base.crowded);

  function draw() {
    frame = 0;
    if (!at) return;
    canvas.style.visibility = isMine() ? '' : 'hidden';
    if (!isMine()) return;
    controls.update(); // while it glides it reports a change, which wakes the next drawing
    lens.dress(scene, world, at.view.parallel);
    render(scene, eye(), reach(), isHigh());
    show(at.layer, at.options.names ? namesIn(at.width, at.height, at.keepOut) : [], at.options.chosen);
    if (at.options.ruler) showRuler(at.layer, at.options.ruler, over, base.group, eye(), at);
  }
  function wake() { if (!frame && at) frame = requestAnimationFrame(draw); }

  // Puts the middle of the picture in the middle of the part that no panel covers. all: use the whole width, for a saved picture.
  function aim(all) {
    const { left = 0, right = 0, bottom = 0 } = (!all && at.options.inset && at.options.inset()) || {}, free = Math.max(200, at.width - left - right);
    at.free = { width: free / at.width, height: (at.height - bottom) / at.height, left, right, bottom };
    if (left || right || bottom) camera.setViewOffset(at.width, at.height, (right - left) / 2, bottom / 2, at.width, at.height); else camera.clearViewOffset();
  }

  function outline() {
    if (marked) { marked.removeFromParent(); marked = null; }
    const part = isMine() && at.options.chosen && base.group.children.find((x) => x.userData.key === at.options.chosen && x.visible);
    if (part) marked = mark(part, at.options.deck ? 0.35 : 1);
  }

  // Distance and centre at which the whole base just fits, seen from the starting direction.
  function home() {
    if (!isMine()) return;
    const named = VIEWS[at.view.named], look = named ? { ...at.frame, around: named[0], up: Math.min(89.99, named[1]), rise: named[2] } : at.frame, a = look.around * Math.PI / 180, e = look.up * Math.PI / 180, back = new Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), -Math.sin(a) * Math.cos(e));
    const right = new Vector3(0, 1, 0).cross(back).normalize(), up = back.clone().cross(right), tanY = Math.tan(camera.fov * Math.PI / 360), tanX = tanY * camera.aspect * at.free.width;
    const close = at.view.close && !!at.options.section && base.solids.length > 0; // only the modules, for a look at the cut
    const points = base.extent || close ? [] : base.labels.map((l) => l.at.clone()), box = new Box3(), low = new Vector3();
    (base.extent ? [base.extent] : close ? base.solids.map((x) => x.place) : base.group.children).forEach((x) => { if (x.isBox3) box.copy(x); else box.setFromObject(x); [box.min, box.max].forEach((p) => [box.min.x, box.max.x].forEach((q) => points.push(low.set(q, p.y, p.z).clone(), ...(x.isBox3 ? [new Vector3(q, p.y, box.min.z + box.max.z - p.z)] : [])))); });
    const target = new Vector3(0, 2, 0);
    let far = close ? 8 : look.least;
    for (let i = 0; i < 6 && points.length; i += 1) {
      const seen = points.map((p) => { const v = p.clone().sub(target); return [v.dot(right), v.dot(up), v.dot(back)]; });
      far = Math.max(close ? 8 : look.least, ...seen.map(([x, y, z]) => Math.max(Math.abs(x) / tanX * 1.06, Math.abs(y) / (tanY * at.free.height) * 1.16) + (at.view.parallel ? 0 : z)));
      const side = (k) => { const all = seen.map((s) => s[k] / (at.view.parallel ? far : far - s[2])); return (Math.min(...all) + Math.max(...all)) / 2 * far; };
      target.addScaledVector(right, side(0)).addScaledVector(up, side(1));
    }
    target.addScaledVector(up, far * tanY * look.rise);
    controls.target.copy(target);
    camera.position.copy(target).addScaledVector(back, far);
    at.view.touched = false;
    controls.update();
    wake();
  }

  function resize() {
    if (!at) return;
    const width = Math.round(at.slot.clientWidth), height = Math.round(at.slot.clientHeight);
    if (!width || !height || (width === at.width && height === at.height)) return;
    const first = !at.width;
    Object.assign(at, { width, height });
    refit(first);
  }

  // Also for a panel that opens or closes over the picture.
  function refit(first) {
    const { width, height } = at;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    aim();
    const { left, right, bottom } = at.free;
    at.keepOut = [...(left ? [{ x: 0, y: 0, w: left, h: height }] : []), ...(right ? [{ x: width - right, y: 0, w: right, h: height }] : []), ...(bottom ? [{ x: 0, y: height - bottom, w: width, h: bottom }] : [])];
    camera.updateProjectionMatrix();
    controls.rotateSpeed = height * 0.0009; // the same drag turns the base by the same angle in a small and a large picture
    if (!first && !at.view.touched) home();
    wake();
  }

  // Builds a picture and puts it in its surroundings. Does nothing if it looks the same as before.
  function put(picture, level) {
    const looks = picture.looks + JSON.stringify(level) + isHigh();
    if (looks !== built) {
      const { place: name } = picture, next = worlds.get(name) || worlds.set(name, picture.makeWorld(renderer)).get(name);
      if (marked) { marked.removeFromParent(); marked = null; }
      if (base) { scene.remove(base.group); dispose(base.group); }
      if (next !== world) {
        if (world) scene.remove(world.group);
        world = next;
        scene.add(world.group);
        scene.environment = world.environment;
      }
      base = picture.build(world.soil);
      world.fit(base.reach, isHigh() ? 4096 : 2048);
      scene.add(base.group);
      built = looks;
      of = picture.of;
      renderer.shadowMap.needsUpdate = true;
    }
    if (at) apply();
    if (at && !at.view.touched) home();
    wake();
    last = level;
    return base.group;
  }

  // What this screen shows of the base: hidden parts, the section cut, perspective or parallel, and the brackets.
  function apply() {
    if (!isMine()) return;
    if (marked) { marked.removeFromParent(); marked = null; }
    base.group.children.forEach((x) => { x.visible = !isGone(x.userData.key || x.userData.of); });
    cut.show(base, at.options.section, at.options.section && at.picture.inside && at.picture.inside());
    const now = base.group.children.map((x) => +x.visible).join('') + JSON.stringify(at.options.section || null);
    if (now !== shaded) { shaded = now; renderer.shadowMap.needsUpdate = true; }
    outline();
    wake();
  }

  const fresh = () => { renderer.shadowMap.needsUpdate = true; wake(); };
  const swing = makeSwing((id) => base && base.group.children.find((x) => x.userData.key === id && x.userData.swing), fresh);
  controls.addEventListener('change', wake);
  controls.addEventListener('start', () => { if (at) at.view.touched = true; });
  canvas.addEventListener('webglcontextlost', () => { cancelAnimationFrame(frame); frame = 0; });
  canvas.addEventListener('webglcontextrestored', () => { worlds.clear(); world = null; built = ''; if (at && at.picture) put(at.picture, last); });

  // The place of the pointer in the picture, in pixels.
  const spot = (event) => { const area = canvas.getBoundingClientRect(); return [event.clientX - area.left, event.clientY - area.top]; };
  const point = (event) => pointAt(base.group, eye(), at, spot(event), cut.cutAway);
  // A press that does not move is a tap on a part, or a point to measure from.
  let press = null;
  canvas.addEventListener('pointerdown', (event) => { press = event.isPrimary && event.button === 0 ? [event.clientX, event.clientY] : null; });
  canvas.addEventListener('pointerup', (event) => {
    if (!press || !isMine() || !(at.options.onTap || at.options.onPick || at.options.onPoint) || Math.hypot(event.clientX - press[0], event.clientY - press[1]) > 6) return;
    if (at.options.onPoint) {
      const got = point(event);
      over = null;
      if (got) at.options.onPoint(got.point);
      wake();
      return;
    }
    const { hit } = rayTo(base.group, eye(), at, spot(event), cut.cutAway);
    let part = hit && hit.object;
    if (at.options.onPick) {
      while (part && !part.userData.key) part = part.parent;
      at.options.onPick(part ? part.userData.key : null);
      return;
    }
    while (part && !part.userData.fn) part = part.parent;
    if (part) at.options.onTap(part.userData.fn);
  });

  let waits = false; // one look for each drawing is enough
  canvas.addEventListener('pointermove', (event) => {
    if (waits || event.buttons || event.pointerType === 'touch' || !isMine() || !at.options.onPoint) return;
    waits = true;
    requestAnimationFrame(() => { waits = false; if (!isMine() || !at.options.onPoint) return; over = point(event); wake(); });
  });
  canvas.addEventListener('pointerleave', () => { if (over) { over = null; wake(); } });

  const moved = () => { at.view.touched = true; controls.update(); wake(); };
  return {
    // Shows the picture in slot. options: { view (name for its camera), frame (changes to FRAME), names, label, small, onTap, hidden(key), section, ruler (name of its measurement), onPoint([east, north, up]) while measuring }. Returns a function that takes it away.
    open(slot, options) {
      const layer = document.createElement('div'), mine = ++turn, view = views.get(options.view) || views.set(options.view, { touched: false }).get(options.view);
      over = null;
      layer.className = 'names';
      layer.setAttribute('aria-hidden', 'true');
      at = { slot, layer, view, options, frame: { ...FRAME, ...options.frame }, picture: null, width: 0, height: 0, keepOut: [], free: { width: 1, height: 1 } };
      canvas.className = 'scene';
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', options.label);
      canvas.style.touchAction = options.small ? 'pan-y' : 'none'; // on a phone the page can still be scrolled over the small picture
      controls.enableZoom = !options.small; // there the wheel scrolls the page; the buttons zoom
      Object.assign(controls, { minDistance: at.frame.min, maxDistance: at.frame.max });
      Object.assign(camera, { near: at.frame.near, far: at.frame.far });
      camera.updateProjectionMatrix();
      slot.prepend(canvas, layer);
      if (view.touched) { camera.position.copy(view.position); controls.target.copy(view.target); }
      resize();
      const watch = new ResizeObserver(resize);
      watch.observe(slot);
      return () => {
        watch.disconnect();
        if (mine !== turn) return;
        Object.assign(view, { position: camera.position.clone(), target: controls.target.clone() });
        cancelAnimationFrame(frame);
        frame = 0;
        at = null;
      };
    },
    // picture: { of (what it shows), looks (the same text means the same picture), place and makeWorld (surroundings), models, build }.
    // Loads the models that are needed first. Resolves when the picture is in place (true), or false if another one took over.
    async set(picture) {
      const mine = turn;
      at.picture = picture;
      return fitting(picture.looks, picture.models, (level) => put(picture, level), () => mine === turn && !!at && at.picture === picture);
    },
    again() { return at && at.picture ? this.set(at.picture) : Promise.resolve(false); }, // after "Detail" was changed
    setBase(c, soil) { return this.set(basePicture(c, soil)); },
    // Moves one thing of the picture while it is being dragged, without building anything again. size: { w, h } if it is being resized; the brackets follow it.
    move(id, x, y, size) { if (isMine() && base.move && base.move(id, x, y, size)) { if (size) outline(); fresh(); } },
    // The same for walls and doors: structure is the whole list as it is now.
    rebuild(structure) { if (isMine() && base.rebuild) { base.rebuild(structure); outline(); fresh(); } },
    swing, // (id of a door, open)
    setNames(on) { at.options.names = on; wake(); },
    spin(degrees) { camera.position.sub(controls.target).applyAxisAngle(new Vector3(0, 1, 0), degrees * Math.PI / 180).add(controls.target); moved(); },
    zoom(by) { const way = camera.position.clone().sub(controls.target); way.setLength(Math.min(controls.maxDistance, Math.max(controls.minDistance, way.length() * by))); camera.position.copy(controls.target).add(way); moved(); },
    home,
    // One of VIEWS, or 'start'. close: only the modules, while there is a section cut.
    look(name, close = false) { Object.assign(at.view, { named: name, close }); home(); },
    get parallel() { return !!(at && at.view.parallel); },
    project() { at.view.parallel = !at.view.parallel; apply(); if (!at.view.touched) home(); },
    setSection(section) { at.options.section = section; apply(); },
    refit() { if (at && at.width) refit(false); },
    // The picture as it is on screen, with its names, at least 1920 pixels wide. Resolves to a PNG blob.
    // size: another { width, height } for it; the base is then fitted again, unless the person has moved the view. keepOut: boxes with no names.
    picture({ width = at.width, height = at.height, keepOut = [] } = {}) {
      const scale = Math.max(1920 / width, Math.min(2, window.devicePixelRatio || 1)), out = document.createElement('canvas'), other = width !== at.width || height !== at.height;
      const shape = (w, h, ratio, saving) => {
        renderer.setPixelRatio(ratio);
        renderer.setSize(w, h, false);
        if (!other) { aim(saving); camera.updateProjectionMatrix(); return; }
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        if (!at.view.touched) home();
      };
      shape(width, height, scale, true);
      if (marked) marked.visible = false;
      lens.dress(scene, world, at.view.parallel);
      render(scene, eye(), reach(), isHigh());
      Object.assign(out, { width: canvas.width, height: canvas.height });
      if (marked) marked.visible = true;
      const ctx = out.getContext('2d');
      ctx.drawImage(canvas, 0, 0);
      if (at.options.names) paint(ctx, namesIn(width, height, keepOut), scale);
      if (at.options.ruler) paintRuler(ctx, at.options.ruler, base.group, eye(), { width, height }, scale);
      shape(at.width, at.height, Math.min(2, window.devicePixelRatio || 1));
      wake();
      return new Promise((done, fail) => { out.toBlob((blob) => (blob ? done(blob) : fail(new Error('The picture could not be made'))), 'image/png'); });
    }
  };
}

// The viewer, or null if this browser has no WebGL 2.
export function getViewer() {
  if (viewer === undefined) {
    try { viewer = canDraw() ? make() : null; } catch (error) { console.warn(error); viewer = null; }
  }
  return viewer;
}
