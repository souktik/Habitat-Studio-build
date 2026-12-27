// The one 3D drawing surface: renderer, camera, orbit and zoom. It is made once and moved between screens.
// Nothing is drawn unless wake() is called, and wake() is called only when the picture has changed.
import { ACESFilmicToneMapping, Box3, PCFShadowMap, PerspectiveCamera, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { allReady, load } from './models.js';
import { buildBase, dispose, looks, needed } from './base.js';
import { makeWorld } from './world.js';
import { paint, place, show } from './labels.js';

const START = { around: -108, up: 14 }, SHADOW = 4096;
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
  const scene = new Scene(), camera = new PerspectiveCamera(40, 1, 0.5, 5000), controls = new OrbitControls(camera, canvas);
  const worlds = new Map(), views = new Map(); // views: camera of each screen, kept while the page is open
  let world = null, base = null, built = '', at = null, frame = 0, turn = 0;

  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // the Sun stands still, so shadows are drawn again only for a new base
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.12, minDistance: 7, maxDistance: 330, maxPolarAngle: Math.PI * 0.488, zoomSpeed: 0.8 });

  function draw() {
    frame = 0;
    if (!at || !base) return;
    controls.update(); // while it glides it reports a change, which wakes the next drawing
    renderer.render(scene, camera);
    show(at.layer, at.options.names ? place(base.labels, camera, at.width, at.height, at.keepOut, base.solids) : []);
  }
  function wake() { if (!frame && at) frame = requestAnimationFrame(draw); }

  // Distance and centre at which the whole base just fits, seen from the starting direction.
  function home() {
    if (!base || !at) return;
    const a = START.around * Math.PI / 180, e = START.up * Math.PI / 180, back = new Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), -Math.sin(a) * Math.cos(e));
    const right = new Vector3(0, 1, 0).cross(back).normalize(), up = back.clone().cross(right), tanY = Math.tan(camera.fov * Math.PI / 360), tanX = tanY * camera.aspect;
    const points = base.labels.map((l) => l.at.clone()), box = new Box3(), low = new Vector3();
    base.group.children.forEach((x) => { box.setFromObject(x); [box.min, box.max].forEach((p) => [box.min.x, box.max.x].forEach((q) => points.push(low.set(q, p.y, p.z).clone()))); });
    const target = new Vector3(0, 2, 0);
    let far = 40;
    for (let i = 0; i < 6 && points.length; i += 1) {
      const seen = points.map((p) => { const v = p.clone().sub(target); return [v.dot(right), v.dot(up), v.dot(back)]; });
      far = Math.max(24, ...seen.map(([x, y, z]) => Math.max(Math.abs(x) / tanX * 1.06, Math.abs(y) / tanY * 1.16) + z));
      const side = (k) => { const all = seen.map((s) => s[k] / (far - s[2])); return (Math.min(...all) + Math.max(...all)) / 2 * far; };
      target.addScaledVector(right, side(0)).addScaledVector(up, side(1));
    }
    target.addScaledVector(up, far * tanY * 0.1); // a little more sky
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
    at.keepOut = buttons ? [{ x: buttons.offsetLeft, y: buttons.offsetTop, w: buttons.offsetWidth, h: buttons.offsetHeight }] : [];
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    controls.rotateSpeed = height * 0.0009; // the same drag turns the base by the same angle in a small and a large picture
    if (!first && !at.view.touched) home();
    wake();
  }

  // Puts the base of the engine context c on the ground of its site. Does nothing if it looks the same as before.
  function setBase(c, soil) {
    const now = looks(c, soil);
    if (now !== built) {
      const next = worlds.get(c.site) || worlds.set(c.site, makeWorld(c.site, renderer)).get(c.site);
      if (base) { scene.remove(base.group); dispose(base.group); }
      if (next !== world) {
        if (world) scene.remove(world.group);
        world = next;
        scene.add(world.group);
        Object.assign(scene, { environment: world.environment, fog: world.fog });
      }
      base = buildBase(c, soil, world.soil);
      world.fit(base.reach, SHADOW);
      scene.add(base.group);
      built = now;
      renderer.shadowMap.needsUpdate = true;
    }
    if (at && !at.view.touched) home();
    wake();
  }

  controls.addEventListener('change', wake);
  controls.addEventListener('start', () => { if (at) at.view.touched = true; });
  canvas.addEventListener('webglcontextlost', () => { cancelAnimationFrame(frame); frame = 0; });
  canvas.addEventListener('webglcontextrestored', () => { worlds.clear(); world = null; built = ''; if (at) setBase(at.c, at.soil); });

  // A press that does not move is a tap on a part.
  let press = null;
  canvas.addEventListener('pointerdown', (event) => { press = event.isPrimary && event.button === 0 ? [event.clientX, event.clientY] : null; });
  canvas.addEventListener('pointerup', (event) => {
    if (!press || !at || !base || !at.options.onTap || Math.hypot(event.clientX - press[0], event.clientY - press[1]) > 6) return;
    const area = canvas.getBoundingClientRect(), ray = new Raycaster();
    ray.setFromCamera(new Vector2((event.clientX - area.left) / area.width * 2 - 1, 1 - (event.clientY - area.top) / area.height * 2), camera);
    const hit = ray.intersectObject(base.group, true)[0];
    let part = hit && hit.object;
    while (part && !part.userData.fn) part = part.parent;
    if (part) at.options.onTap(part.userData.fn);
  });

  const moved = () => { at.view.touched = true; controls.update(); wake(); };
  return {
    // Shows the picture in slot. options: { view (name for its camera), names, label, small, onTap }. Returns a function that takes it away.
    open(slot, options) {
      const layer = document.createElement('div'), mine = ++turn, view = views.get(options.view) || views.set(options.view, { touched: false }).get(options.view);
      layer.className = 'names';
      layer.setAttribute('aria-hidden', 'true');
      at = { slot, layer, view, options, width: 0, height: 0, keepOut: [] };
      canvas.className = 'scene';
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', options.label);
      canvas.style.touchAction = options.small ? 'pan-y' : 'none'; // on a phone the page can still be scrolled over the small picture
      controls.enableZoom = !options.small; // there the wheel scrolls the page; the buttons zoom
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
    // Loads the models that are needed first. Resolves when the base is in place (true), or false if another screen took over.
    async setBase(c, soil) {
      const mine = turn, names = needed(c);
      Object.assign(at, { c, soil });
      if (!allReady(names)) await load(names);
      if (mine !== turn || !at || at.c !== c || at.soil !== soil) return false;
      setBase(c, soil);
      return true;
    },
    setNames(on) { at.options.names = on; wake(); },
    spin(degrees) { camera.position.sub(controls.target).applyAxisAngle(new Vector3(0, 1, 0), degrees * Math.PI / 180).add(controls.target); moved(); },
    zoom(by) { const way = camera.position.clone().sub(controls.target); way.setLength(Math.min(controls.maxDistance, Math.max(controls.minDistance, way.length() * by))); camera.position.copy(controls.target).add(way); moved(); },
    home,
    // The picture as it is on screen, with its names, at least 1920 pixels wide. Resolves to a PNG blob.
    picture() {
      const { width, height } = at, scale = Math.max(1920 / width, Math.min(2, window.devicePixelRatio || 1)), out = document.createElement('canvas');
      renderer.setPixelRatio(scale);
      renderer.setSize(width, height, false);
      renderer.render(scene, camera);
      Object.assign(out, { width: canvas.width, height: canvas.height });
      const ctx = out.getContext('2d');
      ctx.drawImage(canvas, 0, 0);
      if (at.options.names) paint(ctx, place(base.labels, camera, width, height, [], base.solids), scale);
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      renderer.setSize(width, height, false);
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
