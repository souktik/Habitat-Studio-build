// Opens and closes a door in the picture of a deck: in 0.4 s, or at once if the person prefers less motion.
const TIME = 400;
// find(id): the node of a door now, or null. changed(): draw again.
export function makeSwing(find, changed) {
  const moving = new Map(); // door → its movement now
  return (id, on) => {
    const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, from = performance.now(), step = () => {
      const door = find(id);
      if (!door || moving.get(id) !== step) return;
      const k = calm ? 1 : Math.min(1, (performance.now() - from) / TIME), eased = k * k * (3 - 2 * k);
      door.userData.swing(on ? eased : 1 - eased);
      changed();
      if (k < 1) requestAnimationFrame(step); else moving.delete(id);
    };
    moving.set(id, step);
    step();
  };
}
