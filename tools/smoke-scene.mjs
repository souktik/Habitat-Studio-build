// Checks for smoke.mjs what the 3D scene is made of: both sets of models, the textures, their list of versions, the "Detail" switch and the sacks of the soil cover.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { InstancedMesh, Matrix4, MeshStandardMaterial, Vector3 } from 'three';
import { filesText } from './files.mjs';
import { readGlb, triangles } from './glb.mjs';

const home = new URL('../', import.meta.url), file = (path) => new URL(path, home), names = (folder, type) => readdirSync(file(folder)).filter((x) => x.endsWith(type));

function checkFiles(fail) {
  if (readFileSync(file('js/three/files.js'), 'utf8') !== filesText()) fail('js/three/files.js is out of date: run node tools/files.mjs');
  const fine = names('models/', '.glb'), light = names('models/light/', '.glb'), textures = names('img/textures/', '.webp');
  let many = 0, few = 0;
  if (fine.length !== 34 || fine.join() !== light.join()) fail(`${fine.length} detailed and ${light.length} simple models; there should be the same 34 of both`);
  fine.forEach((name) => {
    const { json } = readGlb(file('models/' + name)), n = triangles(json), before = triangles(readGlb(file('models/light/' + name)).json);
    many += n;
    few += before;
    if (n < before * 3) fail(`models/${name} has only ${(n / before).toFixed(1)} times the triangles of the simple one`);
    if (json.meshes.some((m) => m.primitives.some((p) => p.attributes.TEXCOORD_0 === undefined))) fail(`models/${name} has a part without texture coordinates`);
    if (!existsSync(file(`models/src/${name.replace('.glb', '.sculta')}`))) fail(`models/${name} has no source`);
  });
  if (many < few * 5 || many > few * 8) fail(`the scene models have ${(many / few).toFixed(1)} times the triangles of the simple ones; it should be 5 to 8`);
  const size = (folder, list) => list.reduce((sum, name) => sum + statSync(file(folder + name)).size, 0), all = size('models/', fine) + size('models/light/', light) + size('models/library/', names('models/library/', '.glb')) + size('img/textures/', textures);
  if (all > 40e6) fail(`the 3D files are ${(all / 1e6).toFixed(1)} MB; 40 MB is the most`);
}

// No sack may stand in a doorway or in front of a connector, and the rest of the hull must be covered.
async function checkSacks(fail) {
  const { heap } = await import(file('js/three/cover.js')), { axisHeight } = await import(file('js/three/shell.js')), soil = new MeshStandardMaterial(), at = new Matrix4(), place = new Vector3();
  const inflated = { type: 'inflatable', d: 6, len: 10, o: 'lying' };
  for (const [m, gaps, isDoor] of [
    [inflated, [{ angle: Math.PI * 1.5, door: true, x: 3 }], (p, H) => p.z > 0 && Math.abs(p.x - 3) < 0.9 && p.y < H + 1],
    [inflated, [{ angle: Math.PI / 2 }], (p, H) => p.z < 0 && Math.abs(p.x) < 0.9 && p.y < H + 1],
    [{ ...inflated, o: 'standing' }, [{ angle: 0, door: true }], (p, H) => p.x > 0 && Math.abs(p.z) < 0.9 && p.y < H + 1]
  ]) {
    let count = 0, blocked = 0;
    heap(m, 30, gaps, soil).traverse((x) => { if (x instanceof InstancedMesh) for (let i = 0; i < x.count; i += 1) { x.getMatrixAt(i, at); place.setFromMatrixPosition(at); count += 1; if (isDoor(place, axisHeight(m))) blocked += 1; } });
    if (count < 200) fail(`a ${m.o} module has only ${count} sacks`);
    if (blocked) fail(`${blocked} sacks stand in the opening of a ${m.o} module`);
  }
}

async function checkDetail(fail) {
  const { isHigh, onDetail, setDetail } = await import(file('js/detail.js')), before = isHigh();
  let heard = 0;
  const stop = onDetail(() => { heard += 1; });
  setDetail('light');
  if (isHigh() || heard !== 1 || localStorage.getItem('lasar-detail') !== 'light') fail('"Detail: light" is not kept');
  setDetail('high');
  stop();
  if (!isHigh() || heard !== 2) fail('"Detail: high" cannot be chosen again');
  setDetail(before ? 'high' : 'light');
}

export async function checkScene(fail) { checkFiles(fail); await checkSacks(fail); await checkDetail(fail); }
