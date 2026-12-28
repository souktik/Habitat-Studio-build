// The ground: its shape (craters, dunes, far hills) and its material, which adds fine grain, pits and ripples in the shader.
import { BufferAttribute, BufferGeometry, Color, DodecahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { isHigh } from '../detail.js';
import { texture } from './finish.js';

const HALF = 900, CELLS = 260, TAU = Math.PI * 2;
const spread = (i) => { const t = i / CELLS * 2 - 1; return t * (0.12 + 0.88 * t * t) * HALF; }; // small cells near the base, large far away
const smooth = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
const random = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

// From v2: a pseudo-random field of craters around a flat building pad. Wider here, with more small ones.
function heights({ seed, craters, hills, dunes }, flat) {
  const next = random(seed), holes = [];
  for (let i = 0; i < craters; i += 1) {
    const a = next() * TAU, d = flat + 6 + next() ** 2.2 * 520, r = Math.min(d * 0.05 + next() ** 4 * (12 + d * 0.16), d - flat);
    holes.push([Math.cos(a) * d, Math.sin(a) * d, r, 0.6 + next() * 0.6]);
  }
  return (x, z) => {
    const far = Math.hypot(x, z), a = Math.atan2(z, x);
    let y = Math.sin(x * 0.031) * Math.cos(z * 0.027) * 1.1 + Math.sin(x * 0.09 + z * 0.05) * 0.35 + dunes * Math.sin(x * 0.11 + Math.sin(z * 0.05) * 1.6) * 0.5;
    for (const [hx, hz, r, deep] of holes) {
      const dx = x - hx, dz = z - hz;
      if (Math.abs(dx) > r * 1.7 || Math.abs(dz) > r * 1.7) continue;
      const k = Math.hypot(dx, dz) / r;
      if (k < 1) y -= r * 0.2 * deep * (1 - k * k);
      if (k > 0.7 && k < 1.7) y += r * 0.055 * deep * (k < 1 ? smooth((k - 0.7) / 0.3) : (1 - (k - 1) / 0.7) ** 2);
    }
    y *= smooth((far - flat) / 30);
    const rise = smooth((far - 380) / 420);
    return y + rise * hills * (0.55 + 0.25 * Math.sin(a * 3 + 1) + 0.16 * Math.sin(a * 7 + 2) + 0.09 * Math.sin(a * 17) + 0.05 * Math.sin(a * 41 + far * 0.02));
  };
}

const GRAIN = `
varying vec3 vPlace;
uniform vec3 uLook; // pits, ripples, patches
uniform sampler2D uSoil, uSoilBumps; uniform float uFine; // the picture of the soil, for a close look
float hash1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
// Height and slope of smooth noise.
vec3 bumps(vec2 p){
  vec2 i=floor(p), f=fract(p), u=f*f*(3.0-2.0*f), du=6.0*f*(1.0-f);
  float a=hash1(i), b=hash1(i+vec2(1,0)), c=hash1(i+vec2(0,1)), d=hash1(i+vec2(1,1));
  return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y, du*(vec2(b-a,c-a)+(a-b-c+d)*u.yx));
}
// One pit in most cells of a grid: its slope, and how bright its rim is.
vec3 pits(vec2 p){
  vec2 cell=floor(p), slope=vec2(0.0); float rim=0.0;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 c=cell+vec2(i,j); float r=0.1+0.36*pow(hash1(c+7.7),2.5);
    vec2 d=p-c-0.25-0.5*vec2(hash1(c+1.3),hash1(c+4.1)); float k=length(d)/r;
    if(k<1.6&&hash1(c+9.1)>0.35){ float s=k<0.85?0.75*k:-0.75*(1.6-k)*smoothstep(0.85,1.05,k); slope+=s*d/max(length(d),1e-4); rim+=smoothstep(0.6,1.0,k)*smoothstep(1.6,1.0,k); }
  }
  return vec3(rim,slope);
}
float groundTone; vec3 groundSlope;
void readGround(){
  vec3 ax=dFdx(vPlace), ay=dFdy(vPlace), face=abs(normalize(cross(ax,ay))); float px=max(length(ax),length(ay))+1e-5;
  // Flat ground is read from above; the steep sides of a soil heap from the side they face.
  vec3 U=vec3(1,0,0), V=vec3(0,0,1);
  if(face.y<0.55){ V=vec3(0,1,0); if(face.x>face.z) U=vec3(0,0,1); }
  vec2 p=vec2(dot(vPlace,U),dot(vPlace,V));
  #define SEEN(size) (1.0-smoothstep(0.22,0.6,px/(size)))
  vec3 a=bumps(p*0.045), b=bumps(p*0.37+9.0), c=bumps(p*1.9), d=bumps(p*7.0), e=bumps(p*23.0);
  vec2 s=b.yz*0.10*SEEN(2.7)+c.yz*0.16*SEEN(0.5)+d.yz*0.20*SEEN(0.14)+e.yz*0.16*SEEN(0.043);
  float tone=(a.x-0.5)*0.5+(b.x-0.5)*0.22+(c.x-0.5)*0.16*SEEN(0.5)+(d.x-0.5)*0.16*SEEN(0.14);
  vec3 q1=pits(p*0.17), q2=pits(p*0.61+3.0), q3=pits(p*2.3+5.0);
  s+=uLook.x*(q1.yz*0.42*SEEN(1.2)+q2.yz*0.5*SEEN(0.35)+q3.yz*0.4*SEEN(0.1));
  tone+=uLook.x*(q1.x*0.05+q2.x*0.05*SEEN(0.35));
  float wave=p.x*2.1+p.y*0.7+3.0*b.x+2.2*a.x*4.0; s+=uLook.y*vec2(2.1,0.7)*cos(wave)*0.075*SEEN(0.8)*smoothstep(0.35,0.7,a.x);
  if(uFine>0.0){ // twice, at two sizes and angles, so that no pattern shows
    vec2 t1=p*0.55, t2=mat2(0.8,-0.6,0.6,0.8)*p*0.21; float k=uFine*SEEN(0.35);
    tone+=k*((texture2D(uSoil,t1).g-0.665)*0.55+(texture2D(uSoil,t2).g-0.665)*0.45);
    s-=k*((texture2D(uSoilBumps,t1).xy-0.5)*1.0+(texture2D(uSoilBumps,t2).xy-0.5)*0.7);
  }
  groundTone=tone*uLook.z; groundSlope=U*s.x+V*s.y;
}`;

export function groundMaterial({ colour, look }) {
  const material = new MeshStandardMaterial({ color: colour, roughness: 1, metalness: 0, envMapIntensity: 0 });
  Object.assign(material.userData, { keep: true, grain: { uSoil: { value: null }, uSoilBumps: { value: null }, uFine: { value: 0 } } });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, material.userData.grain, { uLook: { value: new Vector3(...look) } });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPlace;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace=(modelMatrix*vec4(position,1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\n' + GRAIN)
      .replace('#include <color_fragment>', '#include <color_fragment>\nreadGround(); diffuseColor.rgb*=max(0.25,1.0+groundTone);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal-(viewMatrix*vec4(groundSlope,0.0)).xyz);');
  };
  return material;
}

// Adds the picture of the soil with "Detail: high", once it has arrived.
export function grain({ userData }) {
  const { uSoil, uSoilBumps, uFine } = userData.grain, seen = isHigh() && texture('regolith-colour', 1);
  uFine.value = seen ? 1 : 0;
  if (seen) { uSoil.value = seen; uSoilBumps.value = texture('regolith-normal', 1); }
}

function rocks({ seed, stones, colour }, height, flat, material) {
  const next = random(seed + 5), shape = new DodecahedronGeometry(1, 1), at = shape.attributes.position, out = new InstancedMesh(shape, material, stones);
  for (let i = 0; i < at.count; i += 1) { // the same corner moves the same way in every triangle
    const v = new Vector3().fromBufferAttribute(at, i), k = 0.82 + 0.3 * Math.abs(Math.sin(v.x * 5.1 + v.y * 7.7 + v.z * 3.3));
    at.setXYZ(i, v.x * k, v.y * k, v.z * k);
  }
  shape.computeVertexNormals();
  for (let i = 0; i < stones; i += 1) {
    const near = i % 3 === 0, a = next() * TAU, d = near ? 6 + next() * flat : flat + next() ** 1.6 * 190, size = near ? 0.04 + next() ** 4 * 0.13 : 0.1 + next() ** 6 * (0.9 + d * 0.008);
    const x = Math.cos(a) * d, z = Math.sin(a) * d, turn = new Quaternion().setFromAxisAngle(new Vector3(next() - 0.5, next() + 0.2, next() - 0.5).normalize(), next() * TAU);
    out.setMatrixAt(i, new Matrix4().compose(new Vector3(x, height(x, z) + size * 0.25, z), turn, new Vector3(size * (0.8 + next() * 0.7), size * (0.6 + next() * 0.4), size)));
    out.setColorAt(i, new Color(colour).multiplyScalar(0.75 + next() * 0.5));
  }
  out.castShadow = out.receiveShadow = true;
  return out;
}

// flat: radius of the level building pad. Returns { land, stones }.
export function makeGround(world, flat, material, stone) {
  const height = heights(world, flat), wide = CELLS + 1, points = new Float32Array(wide * wide * 3), index = [];
  for (let j = 0; j < wide; j += 1) for (let i = 0; i < wide; i += 1) { const x = spread(i), z = spread(j); points.set([x, height(x, z), z], (j * wide + i) * 3); }
  for (let j = 0; j < CELLS; j += 1) for (let i = 0; i < CELLS; i += 1) { const a = j * wide + i, b = a + wide; index.push(a, b, a + 1, a + 1, b, b + 1); }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new BufferAttribute(points, 3));
  shape.setIndex(index);
  shape.computeVertexNormals();
  const land = new Mesh(shape, material);
  land.receiveShadow = land.castShadow = true;
  return { land, stones: rocks(world, height, flat, stone) };
}
