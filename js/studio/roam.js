// Zooming and moving the site plan: the wheel, a drag on open ground, and two fingers. The part on show is kept in cad.plan.
import { cad } from './cad.js';

const NEAREST = 0.004, FARTHEST = 0.5; // metres in one pixel

// see.now() gives { x, y (middle, y up), u }, see.middle() the pixel on which that middle lies, see.changed() draws the plan again.
export function roam(el, see) {
  const fingers = new Map();
  let last = null;
  const pixel = (x, y) => { const box = el.getBoundingClientRect(), [mx, my] = see.middle(); return [x - box.left - mx, y - box.top - my]; };

  // Zooms so that the place at this pixel stays where it is. Without a pixel: around the middle.
  function zoom(by, x, y) {
    const now = see.now(), u = Math.max(NEAREST, Math.min(Math.max(FARTHEST, see.whole() * 1.5), now.u * by)), [dx, dy] = x === undefined ? [0, 0] : pixel(x, y);
    cad.plan = { x: now.x + dx * (now.u - u), y: now.y - dy * (now.u - u), u };
    see.changed();
  }
  function pan(dx, dy) { const now = see.now(); cad.plan = { x: now.x - dx * now.u, y: now.y + dy * now.u, u: now.u }; see.changed(); }

  el.addEventListener('wheel', (event) => {
    event.preventDefault();
    const lines = event.deltaMode === 1 ? 30 : 1;
    if (event.shiftKey && !event.ctrlKey) pan(-(event.deltaX || event.deltaY) * lines, 0); else zoom(Math.exp(Math.max(-60, Math.min(60, event.deltaY * lines)) * (event.ctrlKey ? 0.01 : 0.0025)), event.clientX, event.clientY); // with Ctrl: two fingers on a trackpad
  }, { passive: false });

  const pair = () => { const [a, b] = [...fingers.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, far: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])) }; };
  return {
    zoom, pan,
    // Two fingers. down() is true once there are two; move() is true while they are at work.
    down(event) { if (event.pointerType !== 'touch') return false; fingers.set(event.pointerId, [event.clientX, event.clientY]); if (fingers.size !== 2) return false; last = pair(); return true; },
    move(event) {
      if (!fingers.has(event.pointerId)) return false;
      fingers.set(event.pointerId, [event.clientX, event.clientY]);
      if (fingers.size !== 2 || !last) return !!last;
      const now = pair(), before = last;
      last = now;
      pan(now.x - before.x, now.y - before.y);
      zoom(before.far / now.far, now.x, now.y);
      return true;
    },
    up(event) { fingers.delete(event.pointerId); const busy = !!last; if (!fingers.size) last = null; return busy; }
  };
}
