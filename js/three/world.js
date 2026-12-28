// Each site's ground, sky and light. Angles are in degrees: [direction on the site plan from its x axis, height above the horizon].
import { BackSide, Color, DirectionalLight, FogExp2, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import { groundMaterial, makeGround } from './ground.js';

// look: how strong the pits, the wind ripples and the light and dark patches are.
export const WORLD = {
  pole: { sun: [-30, 13], light: ['#FFF3E0', 5.2], fill: ['#8FA3C8', '#8A8580', 0.42], earth: [80, 5], colour: '#A3A19E', look: [1, 0, 1], seed: 41, craters: 210, stones: 420, hills: 52, dunes: 0, soft: 2.2, room: ['#05070D', '#3A3A3C', 9] },
  equator: { sun: [-28, 48], light: ['#FFF8EC', 3.7], fill: ['#7C8DB0', '#8A8580', 0.3], earth: [150, 66], colour: '#7F7C79', look: [0.9, 0, 1], seed: 57, craters: 190, stones: 300, hills: 24, dunes: 0, soft: 2.2, room: ['#05070D', '#5A5957', 10] },
  mars: { sun: [-32, 31], light: ['#FFE2C2', 3.1], fill: ['#DDB08A', '#8A5B40', 1.2], earth: [140, 24], colour: '#A4704F', look: [0.4, 1, 0.8], seed: 77, craters: 70, stones: 900, hills: 40, dunes: 1, soft: 4.5, room: ['#B98660', '#7A4527', 5], fog: ['#D3A075', 0.0023] }
};

// A unit vector from such a pair of angles.
export function direction([around, up]) {
  const a = around * Math.PI / 180, e = up * Math.PI / 180;
  return new Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), -Math.sin(a) * Math.cos(e));
}

// Stars, Sun and Earth on the Moon; dust, and the pale glow round the Sun, on Mars. The Earth is from v2.
const SKY = `
varying vec3 vWay; uniform vec3 uSun, uEarth, uHaze; uniform float uMars;
float h(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
float noise(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
void main(){
  vec3 d=normalize(vWay), c; float s=dot(d,uSun);
  if(uMars>0.5){
    float t=clamp(d.y*1.7,0.0,1.0);
    c=mix(uHaze,vec3(0.60,0.42,0.31),pow(t,0.7));
    c+=vec3(0.02,0.012,0.0)*(noise(vec3(d.x*5.0,d.y*22.0,d.z*5.0))-0.5)*(1.0-t);
    c=mix(c,vec3(0.93,0.86,0.78),0.55*pow(max(s,0.0),26.0)); c+=vec3(0.9,0.95,1.0)*smoothstep(0.99990,0.99996,s);
  } else {
    c=vec3(0.010,0.014,0.026);
    vec3 g=d*170.0, i=floor(g); float k=h(i);
    if(k>0.988){ float r=length(fract(g)-0.5); c+=mix(vec3(0.75,0.85,1.0),vec3(1.0,0.9,0.78),h(i+3.0))*smoothstep(0.22,0.0,r)*(0.25+0.75*pow(h(i+8.0),4.0)); }
    c+=vec3(1.0,0.96,0.88)*(smoothstep(0.99990,0.99995,s)+pow(max(s,0.0),1400.0)*0.5);
    float size=0.030, away=length(d-uEarth);
    if(away<size*1.25){
      vec3 q=(d-uEarth)/size; float z=sqrt(max(0.0,1.0-dot(q,q))); vec3 n=normalize(q-uEarth*z);
      float lit=clamp(dot(n,uSun)*1.4+0.2,0.02,1.0), cloud=smoothstep(0.48,0.72,noise(n*5.0)*0.65+noise(n*13.0)*0.35), land=smoothstep(0.54,0.6,noise(n*3.1+4.0));
      vec3 col=mix(mix(vec3(0.07,0.22,0.52),vec3(0.27,0.36,0.20),land),vec3(0.95),cloud)*lit+vec3(0.1,0.25,0.5)*pow(1.0-z,2.0)*lit;
      c=mix(c,col,smoothstep(size,size*0.97,away)); c+=vec3(0.15,0.35,0.7)*lit*0.5*smoothstep(size*1.25,size,away)*step(size,away);
    }
  }
  gl_FragColor=vec4(c,1.0);
}`;

function sky(world) {
  const plain = new Color(world.fog ? world.fog[0] : '#000000').getRGB({}, 'srgb'); // written to the screen as it is, so no conversion
  const material = new ShaderMaterial({ side: BackSide, depthWrite: false, fog: false, toneMapped: false, fragmentShader: SKY,
    vertexShader: 'varying vec3 vWay; void main(){ vWay=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    uniforms: { uSun: { value: direction(world.sun) }, uEarth: { value: direction(world.earth) }, uHaze: { value: new Vector3(plain.r, plain.g, plain.b) }, uMars: { value: world.fog ? 1 : 0 } } });
  const out = new Mesh(new SphereGeometry(2000, 48, 24), material);
  out.frustumCulled = false;
  out.renderOrder = -1;
  out.onBeforeRender = (renderer, scene, camera) => { out.position.copy(camera.position); out.updateMatrixWorld(); out.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, out.matrixWorld); };
  return out;
}

// What shiny metal reflects: the sky above, the lit ground below, and the Sun.
export function reflections(renderer, world) {
  const [above, below, power] = world.room, room = new Scene(), ball = (r, colour, k = 1) => new Mesh(new SphereGeometry(r, 24, 16), new MeshBasicMaterial({ color: new Color(colour).multiplyScalar(k), side: BackSide }));
  const low = ball(49, below), sun = ball(5, world.light[0], power);
  low.geometry = new SphereGeometry(49, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  sun.material.side = 2;
  sun.position.copy(direction(world.sun)).multiplyScalar(40);
  room.add(ball(50, above), low, sun);
  const maker = new PMREMGenerator(renderer), target = maker.fromScene(room, 0.03);
  maker.dispose();
  room.traverse((x) => { if (x.isMesh) { x.geometry.dispose(); x.material.dispose(); } });
  return target.texture;
}

// Makes the site once: { group, soil (material), sky, terrain(on) (show the land), environment, fog, fit(reach) }.
export function makeWorld(site, renderer) {
  const world = WORLD[site], group = new Group(), soil = groundMaterial(world);
  const stone = new MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.95, flatShading: true, envMapIntensity: 0 });
  const light = new DirectionalLight(...world.light), dome = sky(world), aim = direction(world.sun), fill = new HemisphereLight(...world.fill);
  let ground = null, flat = 0;
  light.castShadow = true;
  light.shadow.radius = world.soft;
  light.shadow.bias = -0.0004;
  light.shadow.normalBias = 0.05;
  group.add(dome, light, light.target, fill);
  return {
    group, soil, sky: dome, environment: reflections(renderer, world), fog: world.fog ? new FogExp2(...world.fog) : null,
    terrain(on) { ground.land.visible = ground.stones.visible = on; },
    // Levels the ground and spreads the shadow over a base of this radius.
    fit(reach, size) {
      const pad = Math.ceil((reach + 4) / 8) * 8, half = pad + 34, box = light.shadow.camera;
      if (pad !== flat) {
        if (ground) { ground.land.geometry.dispose(); ground.stones.geometry.dispose(); ground.stones.dispose(); group.remove(ground.land, ground.stones); }
        flat = pad;
        ground = makeGround(world, pad, soil, stone);
        group.add(ground.land, ground.stones);
      }
      light.position.copy(aim).multiplyScalar(half * 3);
      Object.assign(box, { left: -half, right: half, top: half * Math.sin(world.sun[1] * Math.PI / 180) + 14, bottom: -half * Math.sin(world.sun[1] * Math.PI / 180) - 4, near: half * 1.5, far: half * 5 });
      box.updateProjectionMatrix();
      light.shadow.mapSize.set(size, size);
    }
  };
}
