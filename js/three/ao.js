// Ambient occlusion: a little shade where things meet, such as under a module, between sacks or behind a rack. Only with "Detail: high".
// The finished picture is not touched: the depth of the scene is drawn once more at half size, the shade is worked out from it and laid over the picture.
import { DepthTexture, FloatType, HalfFloatType, Matrix4, Mesh, MultiplyBlending, NearestFilter, NoBlending, OrthographicCamera, PlaneGeometry, RedFormat, RGBAFormat, Scene, ShaderMaterial, UnsignedByteType, Vector2, WebGLRenderTarget } from 'three';

const PLAIN = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }';
const PLACE = `
varying vec2 vUv; uniform sampler2D uDepth; uniform mat4 uBack; uniform vec2 uStep;
vec3 placeAt(vec2 uv){ vec4 p=uBack*vec4(vec3(uv,texture2D(uDepth,uv).x)*2.0-1.0,1.0); return p.xyz/p.w; }`;
const SHADE = PLACE + `
uniform mat4 uFront; uniform float uReach, uFar, uFlat;
void main(){
  if(texture2D(uDepth,vUv).x>=1.0){ gl_FragColor=vec4(1.0); return; }
  vec3 p=placeAt(vUv);
  // The surface: from the nearer neighbour on each side, so that edges stay sharp.
  vec3 r=placeAt(vUv+vec2(uStep.x,0.0))-p, l=p-placeAt(vUv-vec2(uStep.x,0.0)), t=placeAt(vUv+vec2(0.0,uStep.y))-p, b=p-placeAt(vUv-vec2(0.0,uStep.y));
  vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l, abs(t.z)<abs(b.z)?t:b));
  float turn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))))*6.2831853, sum=0.0;
  vec3 side=normalize(abs(n.x)<0.8?cross(n,vec3(1,0,0)):cross(n,vec3(0,1,0))), up=cross(n,side);
  float off=uFlat>0.0?uFlat:0.004-p.z*0.0007; // so that a surface does not shade itself
  const int COUNT=20;
  for(int i=0;i<COUNT;i++){
    float k=(float(i)+0.5)/float(COUNT), a=turn+float(i)*2.3999632, h=sqrt(1.0-k*0.92);
    vec3 way=(side*cos(a)+up*sin(a))*sqrt(1.0-h*h)+n*h; float far=uReach*mix(0.08,1.0,fract(k*7.0+turn*0.159)*fract(k*7.0+turn*0.159));
    vec3 q=p+way*far+n*off; vec4 s=uFront*vec4(q,1.0); vec2 uv=s.xy/s.w*0.5+0.5;
    if(uv.x<0.0||uv.y<0.0||uv.x>1.0||uv.y>1.0) continue;
    float over=placeAt(uv).z-q.z; sum+=step(off*0.5,over)*smoothstep(uReach*2.2,uReach*0.6,over);
  }
  float shade=1.0-sum/float(COUNT);
  gl_FragColor=vec4(vec3(mix(1.0,shade,smoothstep(uFar,uFar*0.5,-p.z))),1.0);
}`;
// Sixteen values around, but only from the same surface.
const LAY = PLACE + `
uniform sampler2D uShade; uniform float uStrong;
void main(){
  float d=placeAt(vUv).z, sum=0.0, all=0.0;
  for(int j=0;j<4;j++) for(int i=0;i<4;i++){ vec2 uv=vUv+(vec2(i,j)-1.5)*uStep; float w=exp(-abs(placeAt(uv).z-d)*12.0/(1.0-d*0.05))+1e-4; sum+=w*texture2D(uShade,uv).x; all+=w; }
  float shade=pow(sum/all,1.35);
  gl_FragColor=vec4(mix(vec3(1.0),vec3(shade)*vec3(1.0,1.0,1.03),uStrong),1.0);
}`;

export function makeShade(renderer) {
  const quad = new Mesh(new PlaneGeometry(2, 2)), room = new Scene().add(quad), flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1), size = new Vector2(), old = new Vector2();
  const common = { uDepth: { value: null }, uBack: { value: new Matrix4() }, uFront: { value: new Matrix4() }, uStep: { value: new Vector2() }, uReach: { value: 1 }, uFar: { value: 200 }, uFlat: { value: 0 }, uShade: { value: null }, uStrong: { value: 0.8 } };
  const pass = (fragmentShader, more) => new ShaderMaterial({ uniforms: common, vertexShader: PLAIN, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false, ...more });
  const work = pass(SHADE, { blending: NoBlending }), lay = pass(LAY, { blending: MultiplyBlending, premultipliedAlpha: true, transparent: true });
  let deep = null, shade = null;
  quad.frustumCulled = false;

  function fit() {
    renderer.getDrawingBufferSize(size).multiplyScalar(0.5).ceil();
    if (deep && size.equals(old)) return;
    if (deep) { deep.depthTexture.dispose(); deep.dispose(); shade.dispose(); }
    old.copy(size);
    deep = new WebGLRenderTarget(size.x, size.y, { format: RGBAFormat, type: UnsignedByteType, minFilter: NearestFilter, magFilter: NearestFilter, depthTexture: new DepthTexture(size.x, size.y, FloatType) });
    shade = new WebGLRenderTarget(size.x, size.y, { format: RedFormat, type: HalfFloatType, depthBuffer: false });
  }

  // Draws the scene with its shade. reach: how far, in metres, a corner throws it.
  return function draw(scene, camera, reach, on = true) {
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
    if (!on) return;
    fit();
    const clear = renderer.autoClear;
    renderer.setRenderTarget(deep);
    renderer.render(scene, camera);
    common.uDepth.value = deep.depthTexture;
    common.uBack.value.copy(camera.projectionMatrixInverse);
    common.uFront.value.copy(camera.projectionMatrix);
    common.uStep.value.set(1 / size.x, 1 / size.y);
    common.uReach.value = reach;
    common.uFar.value = camera.isOrthographicCamera ? 1e5 : 220;
    common.uFlat.value = camera.isOrthographicCamera ? 0.02 : 0;
    quad.material = work;
    renderer.setRenderTarget(shade);
    renderer.render(room, flat);
    common.uShade.value = shade.texture;
    quad.material = lay;
    renderer.setRenderTarget(null);
    renderer.autoClear = false;
    renderer.render(room, flat);
    renderer.autoClear = clear;
  };
}
