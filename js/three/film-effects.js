// Dust and the lander's flame for the build film. Everything follows from the film's time alone, so every frame can be drawn on its own.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Mesh, Points, ShaderMaterial } from 'three';

// Without air the grains fly low and fall straight back; on Mars the dust hangs and spreads.
const AIR = { mars: { hang: 1, colour: '#C98F66', alpha: 0.3 }, moon: { hang: 0, colour: '#D6D2CA', alpha: 0.6 } };
const random = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

const VERTEX = `
attribute vec4 seed; attribute float birth;
uniform float uT, uReach, uHang, uPixels; varying float vFade;
void main(){
  float life=mix(1.0,1.8,uHang), age=uT-birth, k=age/life; vec3 p=vec3(0.0);
  if(k>0.0&&k<1.0){
    float way=uReach*(0.25+0.75*seed.y)*mix(k,1.0-pow(1.0-k,2.5),uHang), a=seed.x*6.2831853;
    float high=mix(4.0*k*(1.0-k)*(0.15+0.9*seed.z*seed.z),pow(k,0.7)*(0.4+2.2*seed.z),uHang)*uReach*0.12;
    p=vec3(cos(a)*(way+1.0),0.05+high,sin(a)*(way+1.0));
    vFade=smoothstep(0.0,0.08,k)*(1.0-k);
  } else vFade=0.0;
  vec4 seen=modelViewMatrix*vec4(p,1.0);
  gl_Position=vFade>0.0?projectionMatrix*seen:vec4(2.0,2.0,2.0,1.0);
  gl_PointSize=min(uPixels*0.25,(mix(0.35,0.9,uHang)+seed.w*mix(0.5,1.6,uHang))*(0.5+k)*projectionMatrix[1][1]*uPixels*0.5/max(0.1,-seen.z));
}`;
const FRAGMENT = `
uniform vec3 uColour; uniform float uAlpha; varying float vFade;
void main(){
  float d=length(gl_PointCoord-0.5)*2.0; if(d>1.0) discard;
  gl_FragColor=vec4(uColour,uAlpha*vFade*pow(1.0-d,1.5));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// Dust that is blown away from a point on the ground from second `from` to second `to`. reach: how far, in metres.
export function dust(site, { from, to, reach, count, seed }) {
  const next = random(seed), air = AIR[site] || AIR.moon, shape = new BufferGeometry(), seeds = new Float32Array(count * 4).map(next), births = new Float32Array(count).map(() => from + next() * (to - from));
  shape.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
  shape.setAttribute('seed', new BufferAttribute(seeds, 4));
  shape.setAttribute('birth', new BufferAttribute(births, 1));
  const material = new ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: VERTEX, fragmentShader: FRAGMENT,
    uniforms: { uT: { value: 0 }, uReach: { value: reach }, uHang: { value: air.hang }, uPixels: { value: 1080 }, uColour: { value: new Color(air.colour) }, uAlpha: { value: air.alpha } } });
  const node = new Points(shape, material);
  node.frustumCulled = false;
  return { node, set(t, pixels) { node.visible = t > from && t < to + 1.9; material.uniforms.uT.value = t; material.uniforms.uPixels.value = pixels; } };
}

// The flame under the lander, `long` metres down from its origin.
export function flame(long) {
  const material = new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uPower: { value: 1 } },
    vertexShader: 'varying vec2 vAt; varying vec3 vN, vEye; void main(){ vAt=uv; vN=normalize(normalMatrix*normal); vec4 e=modelViewMatrix*vec4(position,1.0); vEye=normalize(-e.xyz); gl_Position=projectionMatrix*e; }',
    fragmentShader: 'uniform float uPower; varying vec2 vAt; varying vec3 vN, vEye; void main(){ float side=pow(abs(dot(normalize(vN),vEye)),1.6), k=pow(vAt.y,2.2); gl_FragColor=vec4(mix(vec3(1.0,0.45,0.18),vec3(0.85,0.92,1.0),k)*side*k*uPower,1.0); }' });
  const node = new Mesh(new CylinderGeometry(0.4, 1.25, long, 32, 1, true).translate(0, 0.9 - long / 2, 0), material);
  // The flicker repeats never, but is the same each time the film is made.
  return { node, set(t, power) { node.visible = power > 0.01; material.uniforms.uPower.value = power * (0.85 + 0.15 * Math.sin(t * 61) * Math.sin(t * 37 + 1)); } };
}
