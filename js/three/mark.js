// Marks the chosen part with a bracket at each corner of the box around it.
import { Box3, BoxGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, Vector3 } from 'three';

const PAINT = new MeshBasicMaterial({ color: '#7DB2FF', depthTest: false, transparent: true, toneMapped: false, fog: false }), ROD = new BoxGeometry(1, 1, 1), THICK = 0.09; // metres; a line would be one pixel thin

// Adds the brackets to the part and returns them. scale: less than 1 for small things seen from nearby. The box turns with the part. Soil is left out, or the box would be the heap's.
export function mark(part, scale = 1) {
  part.updateWorldMatrix(true, true);
  const back = new Matrix4().copy(part.matrixWorld).invert(), box = new Box3(), one = new Box3(), out = new Group();
  const measure = (x) => {
    if (x.userData.step === 'cover') return;
    if (x.isMesh) {
      const of = x.isInstancedMesh ? x : x.geometry; // a bank of batteries has one box round all of them
      if (!of.boundingBox) of.computeBoundingBox();
      box.union(one.copy(of.boundingBox).applyMatrix4(new Matrix4().multiplyMatrices(back, x.matrixWorld)));
    }
    x.children.forEach(measure);
  };
  measure(part);
  box.expandByScalar(0.25 * scale);
  const size = box.getSize(new Vector3()), arm = Math.min(1.2 * scale, Math.min(size.x, size.y, size.z) * 0.3);
  const corners = [0, 1].flatMap((x) => [0, 1].flatMap((y) => [0, 1].map((z) => [x, y, z])));
  corners.forEach((corner) => corner.forEach((_, along) => {
    const rod = new Mesh(ROD, PAINT), at = corner.map((k, i) => (k ? box.max : box.min).getComponent(i));
    at[along] += (corner[along] ? -1 : 1) * arm / 2;
    rod.position.set(...at);
    rod.scale.setScalar(THICK * scale).setComponent(along, arm);
    rod.renderOrder = 9;
    rod.raycast = () => {}; // not something to press
    out.add(rod);
  }));
  part.add(out);
  return out;
}
