// The one 3D drawing surface: renderer, camera, orbit and zoom. It is made once and moved between screens.
// Nothing is drawn unless wake() is called, and wake() is called only when the picture has changed.
import { ACESFilmicToneMapping, Box3, PCFShadowMap, PerspectiveCamera, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { allReady, load } from './models.js';
import { basePicture, dispose } from './base.js';
import { paint, place, show } from './labels.js';
import { mark } from './mark.js';

// How a picture is seen at first (degrees; least: nearest first distance; rise: free space above) and how near and far the camera may go.
const FRAME = { around: -108, up: 14, least: 24, rise: 0.1, near: 0.5, far: 5000, min: 7, max: 330 }, SHADOW = 4096;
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
  let marked = null, world = null, base = null, built = '', of = '', at = null, frame = 0, turn = 0;

  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // the Sun stands still, so shadows are drawn again only for a new base
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.12, maxPolarAngle: Math.PI * 0.488, zoomSpeed: 0.8 });

  // False while the slot still waits for its own picture: the drawing surface then holds the one of another screen or deck.
  const isMine = () => !!(at && base && at.picture && at.picture.of === of);

  function draw() {
    frame = 0;
    if (!at) return;
    canvas.style.visibility = isMine() ? '' : 'hidden';
    if (!isMine()) return;
    controls.update(); // while it glides it reports a change, which wakes the next drawing
    renderer.render(scene, camera);
    show(at.layer, at.options.names ? place(base.labels, camera, at.width, at.height, at.keepOut, base.solids, base.crowded) : [], at.options.chosen);
  }
  function wake() { if (!frame && at) frame = requestAnimationFrame(draw); }

  // Puts the middle of the picture in the middle of the part that no panel covers. all: use the whole width, for a saved picture.
  function aim(all) {
    const { left = 0, right = 0 } = (!all && at.options.inset && at.options.inset()) || {}, free = Math.max(200, at.width - left - right);
    at.free = { width: free / at.width, left, right };
    if (left || right) camera.setViewOffset(at.width, at.height, (right - left) / 2, 0, at.width, at.height); else camera.clearViewOffset();
  }

  function outline() {
    if (marked) { marked.removeFromParent(); marked = null; }
    const part = isMine() && at.options.chosen && base.group.children.find((x) => x.userData.key === at.options.chosen);
    if (part) marked = mark(part, at.options.deck ? 0.35 : 1);
  }

  // Distance and centre at which the whole base just fits, seen from the starting direction.
  function home() {
    if (!isMine()) return;
    const { frame: look } = at, a = look.around * Math.PI / 180, e = look.up * Math.PI / 180, back = new Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), -Math.sin(a) * Math.cos(e));
    const right = new Vector3(0, 1, 0).cross(back).normalize(), up = back.clone().cross(right), tanY = Math.tan(camera.fov * Math.PI / 360), tanX = tanY * camera.aspect * at.free.width;
    const points = base.extent ? [] : base.labels.map((l) => l.at.clone()), box = new Box3(), low = new Vector3();
    (base.extent ? [base.extent] : base.group.children).forEach((x) => { if (x.isBox3) box.copy(x); else box.setFromObject(x); [box.min, box.max].forEach((p) => [box.min.x, box.max.x].forEach((q) => points.push(low.set(q, p.y, p.z).clone()))); });
    const target = new Vector3(0, 2, 0);
    let far = look.least;
    for (let i = 0; i < 6 && points.length; i += 1) {
      const seen = points.map((p) => { const v = p.clone().sub(target); return [v.dot(right), v.dot(up), v.dot(back)]; });
      far = Math.max(look.least, ...seen.map(([x, y, z]) => Math.max(Math.abs(x) / tanX * 1.06, Math.abs(y) / tanY * 1.16) + z));
      const side = (k) => { const all = seen.map((s) => s[k] / (far - s[2])); return (Math.min(...all) + Math.max(...all)) / 2 * far; };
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
    const buttons = at.slot.querySelector('.cam');
    at.buttons = buttons ? [{ x: buttons.offsetLeft, y: buttons.offsetTop, w: buttons.offsetWidth, h: buttons.offsetHeight }] : [];
    refit(first);
  }

  // Also for a panel that opens or closes over the picture.
  function refit(first) {
    const { width, height } = at;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    aim();
    const { left, right } = at.free;
    at.keepOut = [...at.buttons, ...(left ? [{ x: 0, y: 0, w: left, h: height }] : []), ...(right ? [{ x: width - right, y: 0, w: right, h: height }] : [])];
    camera.updateProjectionMatrix();
    controls.rotateSpeed = height * 0.0009; // the same drag turns the base by the same angle in a small and a large picture
    if (!first && !at.view.touched) home();
    wake();
  }

  // Builds a picture and puts it in its surroundings. Does nothing if it looks the same as before.
  function put(picture) {
    if (picture.looks !== built) {
      const { place: name } = picture, next = worlds.get(name) || worlds.set(name, picture.makeWorld(renderer)).get(name);
      if (marked) { marked.removeFromParent(); marked = null; }
      if (base) { scene.remove(base.group); dispose(base.group); }
      if (next !== world) {
        if (world) scene.remove(world.group);
        world = next;
        scene.add(world.group);
        Object.assign(scene, { environment: world.environment, fog: world.fog, background: world.background || null });
      }
      base = picture.build(world.soil);
      world.fit(base.reach, SHADOW);
      scene.add(base.group);
      built = picture.looks;
      of = picture.of;
      renderer.shadowMap.needsUpdate = true;
    }
    if (at && !at.view.touched) home();
    outline();
    wake();
  }

  controls.addEventListener('change', wake);
  controls.addEventListener('start', () => { if (at) at.view.touched = true; });
  canvas.addEventListener('webglcontextlost', () => { cancelAnimationFrame(frame); frame = 0; });
  canvas.addEventListener('webglcontextrestored', () => { worlds.clear(); world = null; built = ''; if (at && at.picture) put(at.picture); });

  // A press that does not move is a tap on a part.
  let press = null;
  canvas.addEventListener('pointerdown', (event) => { press = event.isPrimary && event.button === 0 ? [event.clientX, event.clientY] : null; });
  canvas.addEventListener('pointerup', (event) => {
    if (!press || !isMine() || !(at.options.onTap || at.options.onPick) || Math.hypot(event.clientX - press[0], event.clientY - press[1]) > 6) return;
    const area = canvas.getBoundingClientRect(), ray = new Raycaster();
    ray.setFromCamera(new Vector2((event.clientX - area.left) / area.width * 2 - 1, 1 - (event.clientY - area.top) / area.height * 2), camera);
    const hit = ray.intersectObject(base.group, true)[0];
    let part = hit && hit.object;
    if (at.options.onPick) {
      while (part && !part.userData.key) part = part.parent;
      at.options.onPick(part ? part.userData.key : null);
      return;
    }
    while (part && !part.userData.fn) part = part.parent;
    if (part) at.options.onTap(part.userData.fn);
  });

  const moved = () => { at.view.touched = true; controls.update(); wake(); };
  return {
    // Shows the picture in slot. options: { view (name for its camera), frame (changes to FRAME), names, label, small, onTap }. Returns a function that takes it away.
    open(slot, options) {
      const layer = document.createElement('div'), mine = ++turn, view = views.get(options.view) || views.set(options.view, { touched: false }).get(options.view);
      layer.className = 'names';
      layer.setAttribute('aria-hidden', 'true');
      at = { slot, layer, view, options, frame: { ...FRAME, ...options.frame }, picture: null, width: 0, height: 0, keepOut: [], buttons: [], free: { width: 1 } };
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
      if (!allReady(picture.models)) await load(picture.models);
      if (mine !== turn || !at || at.picture !== picture) return false;
      put(picture);
      return true;
    },
    setBase(c, soil) { return this.set(basePicture(c, soil)); },
    // Moves one thing of the picture while it is being dragged, without building anything again.
    // size: { w, h } if it is being resized.
    move(id, x, y, size) {
      if (!isMine() || !base.move || !base.move(id, x, y, size)) return;
      if (size) outline(); // the brackets follow the size
      renderer.shadowMap.needsUpdate = true;
      wake();
    },
    setNames(on) { at.options.names = on; wake(); },
    spin(degrees) { camera.position.sub(controls.target).applyAxisAngle(new Vector3(0, 1, 0), degrees * Math.PI / 180).add(controls.target); moved(); },
    zoom(by) { const way = camera.position.clone().sub(controls.target); way.setLength(Math.min(controls.maxDistance, Math.max(controls.minDistance, way.length() * by))); camera.position.copy(controls.target).add(way); moved(); },
    home,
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
      renderer.render(scene, camera);
      Object.assign(out, { width: canvas.width, height: canvas.height });
      if (marked) marked.visible = true;
      const ctx = out.getContext('2d');
      ctx.drawImage(canvas, 0, 0);
      if (at.options.names) paint(ctx, place(base.labels, camera, width, height, keepOut, base.solids, base.crowded), scale);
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
