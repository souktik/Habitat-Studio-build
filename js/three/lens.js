// How the base is looked at: the named views, and the parallel picture beside the usual perspective one.
import { BoxGeometry, Color, DoubleSide, Mesh, MeshBasicMaterial, OrthographicCamera, Vector3 } from 'three';

// [direction the eye is in, height above the horizon, free space above], in degrees; the site's north is up on the plan and -Z here. "start" is the first view of each picture.
export const VIEWS = { top: [-90, 90, 0], front: [-90, 0, 0], side: [0, 0, 0], iso: [-45, 35.264, 0], back: [90, 0, 0], west: [180, 0, 0] };
const BACK = 600; // metres the parallel eye stands farther back, so that nothing is behind it

// Orbit, zoom and pan always work on the perspective camera. The parallel one follows it and shows the same height at the point both look at.
export function makeLens(camera, controls) {
  const flat = new OrthographicCamera(), way = new Vector3(), dark = new Color('#070A12'), paper = new Color('#DCE6EE');
  // The ground in a level parallel view: one flat colour below a straight line, as on a drawing.
  const earth = new Mesh(new BoxGeometry(4000, 200, 4000).translate(0, -100, 0), new MeshBasicMaterial({ color: '#8C99A6', side: DoubleSide, toneMapped: false, fog: false }));
  const isLevel = () => { camera.getWorldDirection(way); return Math.abs(way.y) < 0.02; };
  return {
    // The camera to draw with. reach: radius of the base.
    now(parallel, reach) {
      if (!parallel) return camera;
      const far = camera.position.distanceTo(controls.target), t = far * Math.tan(camera.fov * Math.PI / 360);
      camera.updateMatrixWorld();
      camera.getWorldDirection(way);
      const middle = BACK - camera.position.dot(way), down = Math.asin(Math.min(1, Math.max(0, -way.y)));
      // In a level view everything before the base is cut away, or a hill would cover it. In a tilted one the ground in the lower part of the picture is nearer.
      const before = reach + 5 + (down > 0.05 ? t * 1.3 / Math.tan(down) + 40 : 0);
      Object.assign(flat, { top: t, bottom: -t, right: t * camera.aspect, left: -t * camera.aspect, near: Math.max(1, middle - before), far: BACK + camera.far, view: camera.view ? { ...camera.view } : null });
      flat.position.copy(camera.position).addScaledVector(way, -BACK);
      flat.quaternion.copy(camera.quaternion);
      flat.updateProjectionMatrix();
      flat.updateMatrixWorld();
      return flat;
    },
    // Parallel rays all see the same spot of the sky, so there it is one plain colour, and there is no haze. A level view would show far hills as if they stood beside the base, so it is drawn like an elevation. Call it before each drawing.
    dress(scene, world, parallel) {
      const flatView = parallel && !!world.sky && isLevel();
      if (world.sky) {
        world.sky.visible = !parallel;
        world.terrain(!flatView);
        if (flatView) scene.add(earth); else earth.removeFromParent();
      } else earth.removeFromParent();
      scene.fog = parallel ? null : world.fog;
      scene.background = world.background || (flatView ? paper : parallel ? (world.fog ? world.fog.color : dark) : null);
    }
  };
}
