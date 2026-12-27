// ================= 3D renderer: a small WebGL2 scene with sun shadows. No libraries. =================
const GL3 = (() => {
  const mul = (a, b) => {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  };
  const M = (...v) => new Float32Array(v);
  const T = (x, y, z) => M(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1);
  const S = (x, y, z) => M(x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1);
  const RX = (a) => { const c = Math.cos(a), s = Math.sin(a); return M(1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1); };
  const RY = (a) => { const c = Math.cos(a), s = Math.sin(a); return M(c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1); };
  const RZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return M(c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); };
  const chain = (...m) => m.reduce(mul);
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const perspective = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return M(t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0); };
  const ortho = (h, n, f) => M(1 / h, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1);
  const lookAt = (eye, at, up) => {
    const z = norm(sub(eye, at)), x = norm(cross(up, z)), y = cross(z, x);
    return M(x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1);
  };
  const invert = (m) => {
    const [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = m;
    const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
    const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
    const d = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
    return M((a11 * b11 - a12 * b10 + a13 * b09) * d, (a02 * b10 - a01 * b11 - a03 * b09) * d, (a31 * b05 - a32 * b04 + a33 * b03) * d, (a22 * b04 - a21 * b05 - a23 * b03) * d,
      (a12 * b08 - a10 * b11 - a13 * b07) * d, (a00 * b11 - a02 * b08 + a03 * b07) * d, (a32 * b02 - a30 * b05 - a33 * b01) * d, (a20 * b05 - a22 * b02 + a23 * b01) * d,
      (a10 * b10 - a11 * b08 + a13 * b06) * d, (a01 * b08 - a00 * b10 - a03 * b06) * d, (a30 * b04 - a31 * b02 + a33 * b00) * d, (a21 * b02 - a20 * b04 - a23 * b00) * d,
      (a11 * b07 - a10 * b09 - a12 * b06) * d, (a00 * b09 - a01 * b07 + a02 * b06) * d, (a31 * b01 - a30 * b03 - a32 * b00) * d, (a20 * b03 - a21 * b01 + a22 * b00) * d);
  };
  // Normal matrix: cofactors of the model matrix's 3x3 part.
  const normalMat = (m) => {
    const a = m[0], b = m[1], c = m[2], d = m[4], e = m[5], f = m[6], g = m[8], h = m[9], i = m[10];
    const k = (a * (e * i - f * h) - d * (b * i - c * h) + g * (b * f - c * e)) < 0 ? -1 : 1;
    return M(k * (e * i - f * h), k * (f * g - d * i), k * (d * h - e * g), k * (c * h - b * i), k * (a * i - c * g), k * (b * g - a * h), k * (b * f - c * e), k * (c * d - a * f), k * (a * e - b * d));
  };

  // ---------- shapes ----------
  const mesh = () => ({ p: [], n: [], i: [] });
  const vert = (g, p, n) => { g.p.push(p[0], p[1], p[2]); g.n.push(n[0], n[1], n[2]); return g.p.length / 3 - 1; };
  const grid = (g, nu, nv, fn) => {
    const at = [];
    for (let v = 0; v <= nv; v++) for (let u = 0; u <= nu; u++) { const q = fn(u / nu, v / nv); at.push(vert(g, q[0], q[1])); }
    for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) { const a = at[v * (nu + 1) + u], b = a + 1, c = a + nu + 1, d = c + 1; g.i.push(a, b, d, a, d, c); }
    return g;
  };
  const TAU = Math.PI * 2;
  const shapes = {
    cyl: () => grid(mesh(), 40, 1, (u, v) => { const a = u * TAU, c = Math.cos(a), s = Math.sin(a); return [[v - 0.5, c, s], [0, c, s]]; }),
    half: () => grid(mesh(), 24, 1, (u, v) => { const a = Math.PI + u * Math.PI, c = Math.cos(a), s = Math.sin(a); return [[v - 0.5, c, s], [0, c, s]]; }),
    disc: () => grid(mesh(), 40, 1, (u, v) => { const a = u * TAU; return [[0, Math.cos(a) * v, Math.sin(a) * v], [1, 0, 0]]; }),
    dome: () => grid(mesh(), 40, 10, (u, v) => { const a = u * TAU, t = v * Math.PI / 2, p = [Math.sin(t), Math.cos(t) * Math.cos(a), Math.cos(t) * Math.sin(a)]; return [p, p]; }),
    sphere: () => grid(mesh(), 28, 16, (u, v) => { const a = u * TAU, t = (v - 0.5) * Math.PI, p = [Math.cos(t) * Math.cos(a), Math.cos(t) * Math.sin(a), Math.sin(t)]; return [p, p]; }),
    // Soil cover shapes: an arched roof over a lying module, and an open ring wall round a standing one.
    vault: () => {
      const g = mesh(), w = (x, a) => 1 + 0.008 * Math.sin(x * 23 + a * 7) + 0.005 * Math.sin(x * 41 - a * 13);
      grid(g, 40, 28, (u, v) => { const x = u - 0.5, a = v * Math.PI, c = Math.cos(a), s = Math.sin(a), k = w(x, a); return [[x, c * k, s * k], [0, c, s]]; });
      grid(g, 1, 28, (u, v) => { const a = v * Math.PI, c = Math.cos(a), s = Math.sin(a); return [[u - 0.5, c * 0.9, s * 0.9], [0, -c, -s]]; });
      [-0.5, 0.5].forEach((x) => grid(g, 1, 28, (u, v) => { const a = v * Math.PI, c = Math.cos(a), s = Math.sin(a), k = 0.9 + u * (w(x, a) - 0.9); return [[x, c * k, s * k], [x * 2, 0, 0]]; }));
      return g;
    },
    sleeve: () => {
      const g = mesh(), at = (v) => 0.6 + v * (TAU - 1.2), w = (z, a) => 1 + 0.008 * Math.sin(z * 19 + a * 7) + 0.005 * Math.sin(z * 37 - a * 13);
      grid(g, 16, 56, (u, v) => { const a = at(v), c = Math.cos(a), s = Math.sin(a), k = w(u, a); return [[c * k, s * k, u], [c, s, 0]]; });
      grid(g, 1, 56, (u, v) => { const a = at(v), c = Math.cos(a), s = Math.sin(a); return [[c * 0.9, s * 0.9, u], [-c, -s, 0]]; });
      grid(g, 1, 56, (u, v) => { const a = at(v), c = Math.cos(a), s = Math.sin(a), k = 0.9 + u * (w(1, a) - 0.9); return [[c * k, s * k, 1], [0, 0, 1]]; });
      [0, 1].forEach((e) => { const a = at(e), c = Math.cos(a), s = Math.sin(a), n = e ? [-s, c, 0] : [s, -c, 0]; grid(g, 1, 8, (u, v) => { const k = 0.9 + u * (w(v, a) - 0.9); return [[c * k, s * k, v], n]; }); });
      return g;
    },
    mound: () => grid(mesh(), 48, 12, (u, v) => { const a = u * TAU, t = v * Math.PI / 2, w = 1 + 0.05 * Math.sin(a * 9 + t * 13) * Math.cos(t) + 0.04 * Math.sin(a * 17) * Math.cos(t); const p = [Math.cos(t) * Math.cos(a) * w, Math.cos(t) * Math.sin(a) * w, Math.sin(t)]; return [p, p]; }),
    torus: () => grid(mesh(), 48, 10, (u, v) => { const a = u * TAU, b = v * TAU, r = 0.045, c = Math.cos(a), s = Math.sin(a); return [[r * Math.sin(b), c * (1 + r * Math.cos(b)), s * (1 + r * Math.cos(b))], [Math.sin(b), c * Math.cos(b), s * Math.cos(b)]]; }),
    frustum: () => grid(mesh(), 32, 1, (u, v) => { const a = u * TAU, c = Math.cos(a), s = Math.sin(a), r = 1 - 0.6 * v; return [[c * r, s * r, v], norm([c, s, 0.6])]; }),
    box: () => {
      const g = mesh();
      [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]].forEach(([n, a, b]) => {
        const k = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((q) => vert(g, [(n[0] + a[0] * q[0] + b[0] * q[1]) / 2, (n[1] + a[1] * q[0] + b[1] * q[1]) / 2, (n[2] + a[2] * q[0] + b[2] * q[1]) / 2], n));
        g.i.push(k[0], k[1], k[2], k[0], k[2], k[3]);
      });
      return g;
    }
  };

  // Ground: craters around a flat building pad, ridges far away.
  const ground = (seed, mars) => {
    let s = seed;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const holes = [];
    for (let i = 0; i < 90; i++) { const a = rnd() * TAU, d = 34 + rnd() * 190, r = 2 + Math.pow(rnd(), 3) * (mars ? 14 : 22); holes.push([Math.cos(a) * d, Math.sin(a) * d, r]); }
    const height = (x, y, flat) => {
      let z = Math.sin(x * 0.09) * Math.cos(y * 0.07) * 0.5 + Math.sin(x * 0.31 + y * 0.23) * 0.12;
      for (const h of holes) {
        const d = Math.hypot(x - h[0], y - h[1]) / h[2];
        if (d < 1) z -= h[2] * 0.16 * (1 - d * d);
        if (d > 0.75 && d < 1.45) z += h[2] * 0.055 * Math.max(0, 1 - Math.abs(d - 1) / 0.45);
      }
      const r = Math.hypot(x, y);
      const k = Math.min(1, Math.max(0, (r - flat) / 26));
      z *= k * k * (3 - 2 * k);
      if (r > 190) { const t = Math.min(1, (r - 190) / 120), a = Math.atan2(y, x); z += t * t * (22 + 13 * Math.sin(a * 5) + 8 * Math.sin(a * 11 + 2) + 4 * Math.sin(a * 23)); }
      return z;
    };
    return (flat) => {
      const N = 220, half = 340, g = mesh(), H = new Float32Array((N + 1) * (N + 1));
      const co = (i) => { const t = i / N * 2 - 1; return t * (0.35 + 0.65 * t * t) * half; };
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) H[j * (N + 1) + i] = height(co(i), co(j), flat);
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
        const h = (a, b) => H[Math.min(N, Math.max(0, b)) * (N + 1) + Math.min(N, Math.max(0, a))];
        const dx = (co(Math.min(N, i + 1)) - co(Math.max(0, i - 1))) || 1, dy = (co(Math.min(N, j + 1)) - co(Math.max(0, j - 1))) || 1;
        vert(g, [co(i), co(j), h(i, j) - 0.02], norm([-(h(i + 1, j) - h(i - 1, j)) / dx, -(h(i, j + 1) - h(i, j - 1)) / dy, 1]));
      }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, c = a + N + 1; g.i.push(a, a + 1, c + 1, a, c + 1, c); }
      return g;
    };
  };

  const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n;
uniform mat4 uVP, uM, uL; uniform mat3 uN;
out vec3 vW; out vec3 vN; out vec4 vL;
void main(){ vec4 w=uM*vec4(p,1.0); vW=w.xyz; vN=uN*n; vL=uL*w; gl_Position=uVP*w; }`;
  const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vW; in vec3 vN; in vec4 vL; out vec4 o;
uniform vec3 uC,uSun,uSunC,uSky,uGnd,uCam,uFog; uniform float uA,uSpec,uEmit,uFogD,uGrain;
uniform sampler2DShadow uShadow;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec3 N=normalize(vN), V=normalize(uCam-vW);
  if(dot(N,V)<0.0 && !gl_FrontFacing) N=-N;
  vec3 base=pow(uC,vec3(2.2));
  if(uGrain>0.0){ float g=noise(vW.xy*0.21)*0.5+noise(vW.xy*1.3)*0.32+noise(vW.xy*6.0)*0.18; base*=1.0+(g-0.5)*uGrain; }
  vec3 q=vL.xyz/vL.w*0.5+0.5; float sh=1.0;
  if(q.x>0.0&&q.x<1.0&&q.y>0.0&&q.y<1.0&&q.z<1.0){ sh=0.0; vec2 tx=1.0/vec2(textureSize(uShadow,0));
    for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) sh+=texture(uShadow,vec3(q.xy+vec2(i,j)*tx*1.3,q.z-0.0016)); sh/=9.0; }
  float d=max(dot(N,uSun),0.0)*sh;
  vec3 amb=mix(uGnd,uSky,N.z*0.5+0.5);
  vec3 H=normalize(uSun+V);
  float sp=pow(max(dot(N,H),0.0),48.0)*uSpec*sh;
  float rim=pow(1.0-max(dot(N,V),0.0),3.0)*(1.0-uGrain);
  vec3 col=base*(uSunC*d+amb)+uSunC*sp*0.45+base*uEmit*2.4+uSky*rim*0.5;
  if(uFogD>0.0) col=mix(col,pow(uFog,vec3(2.2)),1.0-exp(-max(0.0,length(uCam-vW)-40.0)*uFogD));
  col=(col*(2.51*col+0.03))/(col*(2.43*col+0.59)+0.14);
  o=vec4(pow(clamp(col,0.0,1.0),vec3(1.0/2.2)),uA);
}`;
  const SVS = `#version 300 es
layout(location=0) in vec3 p; uniform mat4 uL, uM; void main(){ gl_Position=uL*uM*vec4(p,1.0); }`;
  const SFS = `#version 300 es
precision mediump float; void main(){}`;
  const KVS = `#version 300 es
out vec2 v; void main(){ vec2 p=vec2((gl_VertexID<<1&2),(gl_VertexID&2))*2.0-1.0; v=p; gl_Position=vec4(p,0.9999,1.0); }`;
  const KFS = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform mat4 uInv; uniform vec3 uCam,uSun; uniform float uMars;
float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){
  vec4 a=uInv*vec4(v,1.0,1.0); vec3 d=normalize(a.xyz/a.w-uCam); float sd=dot(d,uSun); vec3 c;
  if(uMars>0.5){
    float t=clamp(d.z*2.4,0.0,1.0); c=mix(vec3(0.80,0.58,0.40),vec3(0.36,0.23,0.20),t);
    c+=vec3(0.25,0.35,0.55)*pow(max(sd,0.0),40.0); c+=vec3(1.0,0.97,0.92)*smoothstep(0.99985,0.99993,sd);
  } else {
    c=mix(vec3(0.028,0.040,0.078),vec3(0.006,0.008,0.020),clamp(d.z*2.0,0.0,1.0));
    vec3 g=floor(d*310.0); float s=h(g); if(s>0.9972) c+=vec3((s-0.9972)*260.0);
    c+=vec3(1.0,0.96,0.88)*(smoothstep(0.99965,0.99982,sd)+pow(max(sd,0.0),900.0)*0.6);
    vec3 e=normalize(vec3(-0.78,0.52,0.20)); float er=0.040, ed=length(d-e);
    if(ed<er){ vec3 q=(d-e)/er; float z=sqrt(max(0.0,1.0-dot(q,q))); vec3 n=normalize(q-e*z);
      float lit=clamp(dot(n,uSun)*1.3+0.25,0.04,1.0); float cl=smoothstep(0.48,0.72,noise(n*5.0)*0.65+noise(n*13.0)*0.35);
      float land=smoothstep(0.54,0.6,noise(n*3.1+4.0));
      vec3 col=mix(mix(vec3(0.07,0.22,0.52),vec3(0.27,0.36,0.20),land),vec3(0.95),cl); c=col*lit+vec3(0.1,0.25,0.5)*pow(1.0-z,2.0)*lit; }
  }
  o=vec4(c,1.0);
}`;

  let R = null, failed = false;
  const make = () => {
    const cv = document.createElement('canvas');
    const gl = cv.getContext('webgl2', { antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    if (!gl) return null;
    const prog = (vs, fs) => {
      const p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, src]) => {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      });
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {};
      for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
      return { p: p, u: u };
    };
    const main = prog(VS, FS), shadow = prog(SVS, SFS), sky = prog(KVS, KFS);
    const upload = (g) => {
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      const bufs = [g.p, g.n].map((data, i) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0); return b; });
      const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(g.i), gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      return { vao: vao, n: g.i.length, bufs: bufs.concat([ib]) };
    };
    const lib = {};
    Object.keys(shapes).forEach((k) => { lib[k] = upload(shapes[k]()); });
    const SH = 2048, tex = gl.createTexture(), fb = gl.createFramebuffer(), empty = gl.createVertexArray();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SH, SH);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const grounds = {};
    const floorMesh = (mars, flat) => {
      const key = (mars ? 'm' : 'l') + flat;
      if (!grounds[key]) { Object.keys(grounds).forEach((k) => { if (Object.keys(grounds).length > 3) { delete grounds[k]; } }); grounds[key] = upload(ground(mars ? 77 : 41, mars)(flat)); }
      return grounds[key];
    };

    // scene: { env, parts, flat }. state: { progress(key), cam: {eye, at}, w, h }
    const draw = (scene, st) => {
      if (cv.width !== st.w || cv.height !== st.h) { cv.width = st.w; cv.height = st.h; }
      const env = scene.env, list = [], glass = [];
      scene.parts.forEach((q) => {
        let m = q.m, a = q.a === undefined ? 1 : q.a;
        if (q.k && st.progress) {
          const p = st.progress(q.k);
          if (p <= 0) return;
          if (p < 1) {
            const e = 1 - Math.pow(1 - p, 3), o = q.o || [0, 0, 0];
            const scaled = (x, y, z) => chain(T(o[0], o[1], o[2]), S(x, y, z), T(-o[0], -o[1], -o[2]), m);
            if (q.anim === 'grow') m = scaled(1, 1, Math.max(0.02, e));
            else if (q.anim === 'open') m = scaled(Math.max(0.05, e), Math.max(0.05, e), 1);
            else if (q.anim === 'inflate') { const r = 0.5 + 0.5 * Math.max(0, (e - 0.55) / 0.45); m = mul(T(0, 0, (1 - Math.min(1, e / 0.55)) * 14), scaled(r, r, r)); }
            else m = mul(T(0, 0, (1 - e) * 14), m);
          }
        }
        if (q.fade && st.fade) a = a * (1 - st.fade * q.fade);
        if (a <= 0.02) return;
        (a < 0.999 ? glass : list).push({ q: q, m: m, a: a });
      });
      const sun = norm(env.sun), c = scene.centre, rad = Math.max(16, scene.radius);
      const lvp = mul(ortho(rad * 1.7, 1, rad * 8), lookAt([c[0] + sun[0] * rad * 4, c[1] + sun[1] * rad * 4, c[2] + sun[2] * rad * 4], c, [0, 0, 1]));
      const floor = floorMesh(env.mars, scene.flat);
      const floorPart = { q: { g: null, c: env.ground, s: 0.02, grain: 0.55 }, m: T(0, 0, 0), a: 1 };

      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.viewport(0, 0, SH, SH);
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(shadow.p);
      gl.uniformMatrix4fv(shadow.u.uL, false, lvp);
      [floorPart].concat(list).forEach((d) => {
        if (d.q.noShadow) return;
        const g = d.q.g ? lib[d.q.g] : floor;
        gl.uniformMatrix4fv(shadow.u.uM, false, d.m);
        gl.bindVertexArray(g.vao); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_INT, 0);
      });

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, cv.width, cv.height);
      const cam = st.cam, vp = mul(perspective(0.62, cv.width / cv.height, 0.5, 2400), lookAt(cam.eye, cam.at, [0, 0, 1]));
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(sky.p);
      gl.uniformMatrix4fv(sky.u.uInv, false, invert(vp));
      gl.uniform3fv(sky.u.uCam, cam.eye); gl.uniform3fv(sky.u.uSun, sun); gl.uniform1f(sky.u.uMars, env.mars ? 1 : 0);
      gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(main.p);
      gl.uniformMatrix4fv(main.u.uVP, false, vp); gl.uniformMatrix4fv(main.u.uL, false, lvp);
      gl.uniform3fv(main.u.uSun, sun); gl.uniform3fv(main.u.uSunC, env.sunColor); gl.uniform3fv(main.u.uSky, env.sky); gl.uniform3fv(main.u.uGnd, env.bounce);
      gl.uniform3fv(main.u.uCam, cam.eye); gl.uniform3fv(main.u.uFog, env.fog); gl.uniform1f(main.u.uFogD, env.fogD);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(main.u.uShadow, 0);
      const one = (d) => {
        const q = d.q, g = q.g ? lib[q.g] : floor;
        gl.uniformMatrix4fv(main.u.uM, false, d.m); gl.uniformMatrix3fv(main.u.uN, false, normalMat(d.m));
        gl.uniform3f(main.u.uC, q.c[0] / 255, q.c[1] / 255, q.c[2] / 255);
        gl.uniform1f(main.u.uA, d.a); gl.uniform1f(main.u.uSpec, q.s === undefined ? 0.25 : q.s); gl.uniform1f(main.u.uEmit, q.e || 0); gl.uniform1f(main.u.uGrain, q.grain || 0);
        gl.bindVertexArray(g.vao); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_INT, 0);
      };
      [floorPart].concat(list).forEach(one);
      if (glass.length) {
        const far = (d) => Math.hypot(d.m[12] - cam.eye[0], d.m[13] - cam.eye[1], d.m[14] - cam.eye[2]);
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
        glass.sort((a, b) => far(b) - far(a)).forEach(one);
        gl.depthMask(true); gl.disable(gl.BLEND);
      }
      gl.bindVertexArray(null);
      return { canvas: cv, vp: vp };
    };
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); R = null; });
    return { draw: draw };
  };
  const renderer = () => {
    if (failed || typeof document === 'undefined') return null;
    if (!R) { try { R = make(); } catch (e) { R = null; } if (!R) failed = true; }
    return R;
  };
  const project = (vp, p, w, h) => {
    const x = vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12], y = vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13], k = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15];
    return k <= 0 ? null : [(x / k * 0.5 + 0.5) * w, (0.5 - y / k * 0.5) * h];
  };
  return { renderer: renderer, project: project, T: T, S: S, RX: RX, RY: RY, RZ: RZ, chain: chain, norm: norm };
})();

// ---------- one on-screen 3D view: camera, labels, build film, recording ----------
class View3D {
  constructor(mode) {
    this.mode = mode; this.el = null; this.scene = null; this.key = '';
    this.yaw = -1.05; this.pitch = 0.5; this.zoom = 1; this.t = 0; this.playing = false; this.dirty = true; this.raf = 0; this.note = '';
    this.loop = this.loop.bind(this);
    this.ref = (el) => this.attach(el);
  }
  attach(el) {
    if (el === this.el) return;
    if (this.el && this.off) this.off();
    this.el = el || null;
    if (!el) { cancelAnimationFrame(this.raf); this.raf = 0; return; }
    let at = null, start = null;
    const down = (e) => { at = [e.clientX, e.clientY]; start = [e.clientX, e.clientY]; if (el.setPointerCapture) el.setPointerCapture(e.pointerId); };
    const move = (e) => {
      if (!at) return;
      this.yaw -= (e.clientX - at[0]) * 0.008;
      this.pitch = Math.min(1.45, Math.max(0.08, this.pitch + (e.clientY - at[1]) * 0.006));
      at = [e.clientX, e.clientY]; this.dirty = true;
    };
    const up = (e) => {
      const click = start && Math.abs(e.clientX - start[0]) + Math.abs(e.clientY - start[1]) < 5;
      at = null;
      if (click && this.mode === 'video') {
        const r = el.getBoundingClientRect(), y = (e.clientY - r.top) / r.height;
        if (y > 0.94) { this.t = (e.clientX - r.left) / r.width * this.duration(); this.dirty = true; } else this.toggle();
      }
    };
    const wheel = (e) => { e.preventDefault(); this.zoomBy(e.deltaY > 0 ? 1.1 : 1 / 1.1); };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false });
    el.style.touchAction = 'none';
    this.off = () => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('wheel', wheel); };
    this.dirty = true;
    if (!this.raf) this.raf = requestAnimationFrame(this.loop);
  }
  zoomBy(k) { this.zoom = Math.min(4, Math.max(0.25, this.zoom * k)); this.dirty = true; }
  spin(a) { this.yaw += a; this.dirty = true; }
  set(scene) {
    if (scene.key === this.key) return;
    const first = !this.key;
    this.scene = scene; this.key = scene.key; this.dirty = true;
    if (first && scene.pitch !== undefined) { this.pitch = scene.pitch; this.yaw = scene.yaw; }
    if (this.mode === 'video') {
      // Film from the sunlit side.
      if (first) { this.yaw = Math.atan2(scene.env.sun[1], scene.env.sun[0]) - 0.35; this.pitch = 0.44; }
      this.t = this.duration(); this.playing = false;
    }
  }
  duration() { return 2.5 + (this.scene && this.scene.steps ? this.scene.steps.length : 0) * 2.4 + 7; }
  toggle() {
    if (this.playing) this.playing = false;
    else { if (this.t >= this.duration() - 0.05) this.t = 0; this.playing = true; this.last = 0; }
    this.dirty = true;
  }
  stepBy(d) {
    const n = this.scene.steps.length, i = Math.max(0, Math.min(n - 1, Math.floor((this.t - 2.5) / 2.4) + d));
    this.playing = false; this.t = 2.5 + i * 2.4 + 1.9; this.dirty = true;
  }
  camera(at, dist, yaw, pitch) {
    const d = dist * this.zoom * (this.aspK || 1);
    return { at: at, eye: [at[0] + Math.cos(yaw) * Math.cos(pitch) * d, at[1] + Math.sin(yaw) * Math.cos(pitch) * d, Math.max(1.2, at[2] + Math.sin(pitch) * d)] };
  }
  // Camera, part progress and caption at time t of the build film.
  film(t) {
    const sc = this.scene, n = sc.steps.length, intro = 2.5, each = 2.4, end = intro + n * each;
    const index = {};
    sc.steps.forEach((s, i) => { index[s.key] = i; });
    const progress = (k) => (index[k] === undefined ? 1 : Math.min(1, Math.max(0, (t - intro - index[k] * each) / 1.5)));
    const ease = (x) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };
    const wide = { at: sc.centre, d: sc.radius * 3.1 };
    const shot = (i) => (i < 0 || i >= n ? wide : { at: sc.steps[i].focus, d: Math.max(22, sc.steps[i].near) });
    let at = wide.at, d = wide.d, yaw = this.yaw + 0.45 * Math.sin(t * 0.15), pitch = this.pitch, cap = null, fade = 0;
    if (t < intro) { d = wide.d * (1.35 - 0.35 * ease(t / intro)); pitch = this.pitch * 0.55 + 0.1; }
    else if (t < end) {
      const i = Math.floor((t - intro) / each), u = ease((t - intro - i * each) / 1.1), a = shot(i - 1), b = shot(i);
      at = a.at.map((v, k) => v + (b.at[k] - v) * u); d = a.d + (b.d - a.d) * u;
      cap = sc.steps[i];
      if (cap.reveal) fade = ease((t - intro - i * each - 0.5) / 0.9) * (1 - ease((t - intro - i * each - 2) / 0.4));
    } else {
      const u = ease((t - end) / 1.5), a = shot(n - 1);
      at = a.at.map((v, k) => v + (wide.at[k] - v) * u); d = a.d + (wide.d - a.d) * u;
    }
    return { progress: progress, fade: fade, cam: this.camera(at, d, yaw, pitch), cap: cap, i: cap ? sc.steps.indexOf(cap) : t < intro ? -1 : n, n: n, end: end };
  }
  paint(x, w, h, o) {
    const R = GL3.renderer(), sc = this.scene;
    this.aspK = Math.max(1, 1.45 * h / w); // step back on narrow screens so nothing is cut off
    const film = this.mode === 'video' ? this.film(o.t) : null;
    const cam = film ? film.cam : this.camera(sc.centre, sc.radius * sc.dist, this.yaw, this.pitch);
    const out = R.draw(sc, { w: w, h: h, cam: cam, progress: film && film.progress, fade: film ? film.fade : sc.fade || 0 });
    x.drawImage(out.canvas, 0, 0, w, h);
    const u = Math.max(this.mode === 'orbit' ? this.sharp || 1 : 1, Math.min(w, h * 1.6) / 900);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    if (!film || film.i >= film.n) {
      const placed = [];
      x.font = '700 ' + Math.round(13 * u) + 'px Raleway, sans-serif';
      (sc.labels || []).forEach((l) => {
        const q = GL3.project(out.vp, l.p, w, h);
        if (!q || q[0] < 0 || q[0] > w || q[1] < 0 || q[1] > h) return;
        const tw = x.measureText(l.text).width + 12 * u, th = 20 * u;
        let px = q[0], py = q[1] - 14 * u;
        for (let i = 0; i < 9 && placed.some((r) => Math.abs(r[0] - px) < (r[2] + tw) / 2 && Math.abs(r[1] - py) < th); i++) py -= th;
        placed.push([px, py, tw]);
        x.fillStyle = 'rgba(5,8,15,0.74)'; x.fillRect(px - tw / 2, py - th / 2, tw, th);
        x.fillStyle = l.color || '#F6F6F6'; x.fillText(l.text, px, py + u);
      });
    }
    x.textAlign = 'left';
    if (sc.title) {
      x.fillStyle = 'rgba(5,8,15,0.62)'; x.fillRect(0, 0, w, 58 * u);
      x.fillStyle = '#F6F6F6'; x.font = Math.round(17 * u) + 'px Michroma, sans-serif'; x.fillText('LASAR LAB', 20 * u, 30 * u);
      x.textAlign = 'right'; x.font = '700 ' + Math.round(17 * u) + 'px Raleway, sans-serif'; x.fillText(sc.title, w - 20 * u, 20 * u);
      x.fillStyle = '#C9D3D6'; x.font = '600 ' + Math.round(13 * u) + 'px Raleway, sans-serif'; x.fillText(sc.subtitle || '', w - 20 * u, 42 * u);
      x.textAlign = 'left';
    }
    if (film) {
      const big = film.i < 0 ? [sc.title || 'My habitat', sc.subtitle || ''] : film.i >= film.n ? [sc.done || 'Base complete', sc.summary || ''] : [film.cap.label, 'Day ' + film.cap.day + '  ·  ' + film.cap.eva + ' spacewalk hours  ·  step ' + (film.i + 1) + ' of ' + film.n];
      if (!(film.i < 0 && o.t < 2.5)) {
        x.fillStyle = 'rgba(5,8,15,0.72)'; x.fillRect(0, h - 92 * u, w, 92 * u);
        x.fillStyle = '#F6F6F6'; x.font = '700 ' + Math.round(24 * u) + 'px Raleway, sans-serif'; x.fillText(big[0], 26 * u, h - 62 * u);
        x.fillStyle = '#A9D18E'; x.font = '600 ' + Math.round(15 * u) + 'px Raleway, sans-serif'; x.fillText(big[1], 26 * u, h - 32 * u);
      }
      x.fillStyle = 'rgba(208,227,255,0.25)'; x.fillRect(0, h - 6 * u, w, 6 * u);
      x.fillStyle = '#A9D18E'; x.fillRect(0, h - 6 * u, w * Math.min(1, o.t / this.duration()), 6 * u);
      if (film.i < 0 && o.t < 2.5) {
        x.globalAlpha = Math.max(0, Math.min(1, (2.3 - o.t) / 0.5));
        x.textAlign = 'center';
        x.shadowColor = 'rgba(0,0,0,0.9)'; x.shadowBlur = 18 * u;
        x.fillStyle = '#F6F6F6'; x.font = Math.round(44 * u) + 'px Michroma, sans-serif'; x.fillText(sc.title || 'My habitat', w / 2, h * 0.4);
        x.fillStyle = '#A9D18E'; x.font = '700 ' + Math.round(19 * u) + 'px Raleway, sans-serif'; x.fillText('How it gets built, step by step', w / 2, h * 0.4 + 50 * u);
        x.shadowBlur = 0; x.globalAlpha = 1; x.textAlign = 'left';
      }
    }
  }
  loop(ts) {
    this.raf = 0;
    const el = this.el;
    if (!el) return;
    if (el.isConnected === false) { this.attach(null); return; }
    this.raf = requestAnimationFrame(this.loop);
    if (!this.scene || !GL3.renderer()) return;
    const video = this.mode === 'video';
    let w = this.hd ? 1920 : 1280, h = this.hd ? 1080 : 720;
    if (!video) {
      const k = Math.min(2, window.devicePixelRatio || 1);
      this.sharp = k;
      w = Math.max(320, Math.min(1800, Math.round(el.clientWidth * k))); h = Math.max(240, Math.round(w * el.clientHeight / Math.max(1, el.clientWidth)));
    }
    if (el.width !== w || el.height !== h) { el.width = w; el.height = h; this.dirty = true; }
    if (video && this.playing) {
      const dt = this.last ? Math.min(0.1, (ts - this.last) / 1000) : 0;
      this.last = ts; this.t = Math.min(this.duration(), this.t + dt); this.dirty = true;
      if (this.t >= this.duration()) { this.playing = false; if (this.rec && this.rec.state === 'recording') this.rec.stop(); }
    }
    if (!this.dirty) return;
    this.dirty = false;
    this.paint(el.getContext('2d'), w, h, { t: this.t });
  }
  // A still picture at any size, independent of what is on screen.
  still(scene, w, h, type) {
    if (!GL3.renderer()) return null;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const keep = [this.scene, this.mode];
    this.scene = scene; this.mode = 'still';
    this.paint(cv.getContext('2d'), w, h, { t: 0 });
    this.scene = keep[0]; this.mode = keep[1]; this.dirty = true;
    return cv.toDataURL(type || 'image/png', 0.9);
  }
  // Play the film from the start and record what is on screen.
  record(done) {
    const el = this.el;
    if (!el || typeof MediaRecorder === 'undefined' || !el.captureStream) return done(null, 'This browser cannot record video. Try Chrome or Edge on a computer.');
    const type = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t));
    if (!type) return done(null, 'This browser cannot record video.');
    const parts = [];
    // Draw the first frame at full HD before the recorder starts, so the size never changes part way.
    this.hd = true; this.t = 0; this.playing = false; el.width = 1920; el.height = 1080;
    const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()), began = clock();
    this.paint(el.getContext('2d'), 1920, 1080, { t: 4 });
    if (clock() - began > 90) { this.hd = false; el.width = 1280; el.height = 720; }
    this.paint(el.getContext('2d'), el.width, el.height, { t: 0 });
    this.rec = new MediaRecorder(el.captureStream(30), { mimeType: type, videoBitsPerSecond: 16000000 });
    this.rec.ondataavailable = (e) => { if (e.data && e.data.size) parts.push(e.data); };
    this.rec.onstop = () => { this.rec = null; this.hd = false; this.dirty = true; done(new Blob(parts, { type: type.split(';')[0] }), type.indexOf('mp4') > 0 ? 'mp4' : 'webm'); };
    this.t = 0; this.last = 0; this.playing = true; this.dirty = true;
    this.rec.start(500);
  }
}
