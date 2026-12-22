/* Hope Care v3 · the world.
   One field of ~18k points of light that changes shape as the story moves:
   0 the word "hope" · 1 three roads meeting at one door · 2 an orbit of six services around one care manager
   3 a house with a lit window · 4 a clock that shows Kolkata time · 5 a globe facing Kolkata · 6 a flame.
   Shapes are generated here (no models, no network), morphed on the GPU, pushed by the cursor. */

import * as THREE from "../assets/js/vendor/three.module.min.js";

const HC = (window.HC = window.HC || {});
const canvas = document.querySelector(".world");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const saveData = navigator.connection && navigator.connection.saveData;

function bail() { HC.worldReady = true; canvas && canvas.remove(); }

let renderer;
try {
  if (saveData) throw new Error("save-data");
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" });
} catch (e) { bail(); }

if (renderer) start();

async function start() {
  const small = innerWidth < 760;
  const N = small ? 9000 : 18000;
  const DPR = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75);
  renderer.setPixelRatio(DPR);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 100);
  camera.position.set(0, 0, 7);

  /* ---------- helpers ---------- */
  const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
  const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const randInSphere = (r) => { const u = Math.random(), t = Math.acos(rnd(-1, 1)), p = rnd(0, Math.PI * 2), rr = r * Math.cbrt(u); return [rr * Math.sin(t) * Math.cos(p), rr * Math.sin(t) * Math.sin(p), rr * Math.cos(t)]; };

  // Each shape fills pos (Float32Array N*3) and warm (Float32Array N, 0 cool → 1 lamp-warm)
  function makeShape(fill) {
    const pos = new Float32Array(N * 3), warm = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const [x, y, z, w] = fill(i);
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; warm[i] = w;
    }
    return { pos, warm };
  }
  const halo = (r = 3.2) => { const [x, y, z] = randInSphere(r); return [x * 1.4, y, z * 0.6 - 0.6, Math.random() * 0.5]; };

  // Sample filled pixels of something drawn on a 2D canvas
  function sampleCanvas(draw, W, H, worldW, step = 2) {
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d", { willReadFrequently: true });
    const meta = draw(g, W, H) || {};
    const d = g.getImageData(0, 0, W, H).data;
    const pts = [];
    for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) {
      const k = (y * W + x) * 4;
      if (d[k + 3] > 140) pts.push([(x / W - 0.5) * worldW, -(y / H - 0.5) * worldW * (H / W), d[k] > 200 && d[k + 2] < 120 ? 1 : 0]);
    }
    return { pts, meta };
  }

  /* ---------- 0 · "hope" in Lora italic ---------- */
  try { await Promise.race([document.fonts.load('italic 400 200px "Lora"'), new Promise((r) => setTimeout(r, 1500))]); } catch {}
  const word = sampleCanvas((g, W, H) => {
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = `italic 400 ${H * 0.82}px Lora, Georgia, serif`;
    g.fillText("hope", W / 2, H * 0.5);
  }, 1100, 420, 5.2, 2);
  const S0 = makeShape((i) => {
    if (i % 7 === 0 || !word.pts.length) return halo(3.6);
    const p = word.pts[(Math.random() * word.pts.length) | 0];
    return [p[0] + gauss() * 0.012, p[1] + gauss() * 0.012, gauss() * 0.06, 0.55 + Math.random() * 0.45];
  });

  /* ---------- 1 · three roads converging on one door ---------- */
  const door = [1.25, -0.1, 0];
  const roads = [
    { a: [-2.6, 1.7, -0.6], c: [-0.6, 1.6, 0.4] },
    { a: [-2.9, -0.2, 0.4], c: [-0.8, -0.9, 0.2] },
    { a: [-2.2, -1.9, -0.9], c: [0.2, -1.6, -0.4] }
  ];
  const bez = (a, c, b, t) => a.map((v, k) => (1 - t) * (1 - t) * v + 2 * (1 - t) * t * c[k] + t * t * b[k]);
  const S1 = makeShape((i) => {
    const r = Math.random();
    if (r < 0.1) return halo(3.4);
    if (r < 0.22) { // the door: a glowing arch
      const t = Math.random();
      if (t < 0.55) { const a = rnd(0, Math.PI); return [door[0] + Math.cos(a) * 0.32 + gauss() * 0.01, door[1] + 0.25 + Math.sin(a) * 0.32, gauss() * 0.02, 1]; }
      const side = Math.random() < 0.5 ? -0.32 : 0.32;
      return [door[0] + side + gauss() * 0.01, door[1] + rnd(-0.55, 0.25), gauss() * 0.02, 1];
    }
    const road = roads[i % 3], t = Math.pow(Math.random(), 0.8);
    const p = bez(road.a, road.c, door, t), spread = 0.09 * (1 - t) + 0.012;
    return [p[0] + gauss() * spread, p[1] + gauss() * spread, p[2] + gauss() * spread, 0.15 + t * 0.85];
  });

  /* ---------- 2 · orbit: one care manager, six services ---------- */
  const rings = Array.from({ length: 6 }, (_, k) => ({ r: 0.62 + k * 0.23, tx: rnd(-0.5, 0.5) + 1.15, tz: rnd(-0.4, 0.4), ph: rnd(0, 6.28) }));
  const rot = (x, y, z, ax, az) => { // rotate around X then Z
    let y1 = y * Math.cos(ax) - z * Math.sin(ax), z1 = y * Math.sin(ax) + z * Math.cos(ax);
    return [x * Math.cos(az) - y1 * Math.sin(az), x * Math.sin(az) + y1 * Math.cos(az), z1];
  };
  const S2 = makeShape((i) => {
    const r = Math.random();
    if (r < 0.08) return halo(3.6);
    if (r < 0.26) { const [x, y, z] = randInSphere(0.3); return [x, y, z, 1]; } // the care manager: a small sun
    const ring = rings[i % 6];
    if (r < 0.4) { // a planet on each ring
      const [x, y, z] = randInSphere(0.085);
      const p = rot(Math.cos(ring.ph) * ring.r, 0, Math.sin(ring.ph) * ring.r, ring.tx, ring.tz);
      return [p[0] + x, p[1] + y, p[2] + z, 0.9];
    }
    const a = rnd(0, Math.PI * 2);
    const p = rot(Math.cos(a) * ring.r + gauss() * 0.01, gauss() * 0.01, Math.sin(a) * ring.r, ring.tx, ring.tz);
    return [p[0], p[1], p[2], 0.15];
  });

  /* ---------- 3 · a house, window lit ---------- */
  const house = sampleCanvas((g, W, H) => {
    g.strokeStyle = "#fff"; g.lineWidth = 7; g.lineJoin = "round";
    const cx = W / 2, base = H * 0.86, w = W * 0.46, wallTop = H * 0.46;
    g.beginPath(); // roof
    g.moveTo(cx - w * 0.62, wallTop + 8); g.lineTo(cx, H * 0.1); g.lineTo(cx + w * 0.62, wallTop + 8); g.stroke();
    g.beginPath(); g.moveTo(cx + w * 0.26, H * 0.27); g.lineTo(cx + w * 0.26, H * 0.15); g.lineTo(cx + w * 0.36, H * 0.15); g.lineTo(cx + w * 0.36, H * 0.33); g.stroke(); // chimney
    g.strokeRect(cx - w / 2, wallTop, w, base - wallTop); // walls
    g.strokeRect(cx + w * 0.08, base - H * 0.25, w * 0.2, H * 0.25); // door
    g.fillStyle = "#ffd060"; g.fillRect(cx - w * 0.36, wallTop + H * 0.08, w * 0.3, H * 0.15); // the lit window (warm)
    g.strokeStyle = "#fff"; g.lineWidth = 5; g.strokeRect(cx - w * 0.36, wallTop + H * 0.08, w * 0.3, H * 0.15);
    g.beginPath(); g.moveTo(cx - w * 0.21, wallTop + H * 0.08); g.lineTo(cx - w * 0.21, wallTop + H * 0.23); g.stroke();
    g.beginPath(); g.moveTo(W * 0.08, base + 4); g.lineTo(W * 0.92, base + 4); g.lineWidth = 3; g.stroke(); // ground
  }, 700, 600, 3.6, 2);
  const S3 = makeShape((i) => {
    if (i % 9 === 0 || !house.pts.length) return halo(3.4);
    const p = house.pts[(Math.random() * house.pts.length) | 0];
    return [p[0] + gauss() * 0.01, p[1] + gauss() * 0.01, gauss() * 0.05, p[2] ? 1 : 0.2];
  });
  // light spilling from the window
  for (let i = 0; i < N; i += 13) { const k = i * 3; S3.pos[k] = -0.62 + gauss() * 0.35; S3.pos[k + 1] = 0.25 + gauss() * 0.3; S3.pos[k + 2] = 0.2 + Math.abs(gauss()) * 0.6; S3.warm[i] = 0.9; }

  /* ---------- 4 · a clock on Kolkata time ---------- */
  const kh = HC.kolkataHour ?? 20;
  const kmin = +new Intl.DateTimeFormat("en-GB", { minute: "numeric", timeZone: "Asia/Kolkata" }).format(new Date());
  const hourA = Math.PI / 2 - ((kh % 12) + kmin / 60) / 12 * Math.PI * 2;
  const minA = Math.PI / 2 - kmin / 60 * Math.PI * 2;
  const S4 = makeShape((i) => {
    const r = Math.random();
    if (r < 0.1) return halo(3.6);
    if (r < 0.42) { const a = rnd(0, 6.283); const rr = 1.45 + gauss() * 0.02; return [Math.cos(a) * rr, Math.sin(a) * rr, gauss() * 0.03, 0.25]; }
    if (r < 0.56) { // 12 hour marks
      const k = i % 12, a = k / 12 * 6.283, len = rnd(1.18, 1.32);
      return [Math.cos(a) * len + gauss() * 0.012, Math.sin(a) * len + gauss() * 0.012, gauss() * 0.02, k % 3 === 0 ? 1 : 0.4];
    }
    if (r < 0.68) { const t = rnd(0, 0.72); return [Math.cos(hourA) * t + gauss() * 0.014, Math.sin(hourA) * t + gauss() * 0.014, 0.02, 1]; }
    if (r < 0.82) { const t = rnd(0, 1.08); return [Math.cos(minA) * t + gauss() * 0.01, Math.sin(minA) * t + gauss() * 0.01, 0.03, 0.8]; }
    if (r < 0.86) { const [x, y, z] = randInSphere(0.07); return [x, y, z, 1]; }
    const a = rnd(0, 6.283), rr = Math.sqrt(Math.random()) * 1.15; // faint dial dust
    return [Math.cos(a) * rr, Math.sin(a) * rr, gauss() * 0.08, 0.05];
  });

  /* ---------- 5 · globe facing Kolkata, arcs from where families live ---------- */
  const K = { lat: 22.57, lon: 88.36 };
  const R = 1.35, tilt = THREE.MathUtils.degToRad(K.lat * 0.75);
  const ll = (lat, lon, r = R) => {
    const la = THREE.MathUtils.degToRad(lat), lo = THREE.MathUtils.degToRad(lon - K.lon);
    let x = Math.cos(la) * Math.sin(lo), y = Math.sin(la), z = Math.cos(la) * Math.cos(lo);
    const y2 = y * Math.cos(tilt) - z * Math.sin(tilt), z2 = y * Math.sin(tilt) + z * Math.cos(tilt);
    return new THREE.Vector3(x * r, y2 * r, z2 * r);
  };
  const cities = [[51.5, -0.13], [40.7, -74], [43.65, -79.4], [37.77, -122.4], [52.5, 13.4], [25.2, 55.3], [1.35, 103.8], [-33.9, 151.2]];
  const kV = ll(K.lat, K.lon);
  const S5 = makeShape((i) => {
    const r = Math.random();
    if (r < 0.07) return halo(3.6);
    if (r < 0.6) { // dotted sphere on a lat/long lattice with jitter → reads as a globe
      const y = rnd(-1, 1), a = rnd(0, 6.283), rr = Math.sqrt(1 - y * y);
      return [Math.cos(a) * rr * R, y * R, Math.sin(a) * rr * R, 0.22];
    }
    if (r < 0.66) { const lat = Math.round(rnd(-6, 6)) * 15, lon = rnd(-180, 180); const v = ll(lat, lon); return [v.x, v.y, v.z, 0.35]; }
    if (r < 0.71) { const v = kV.clone().multiplyScalar(1 + Math.abs(gauss()) * 0.02); return [v.x + gauss() * 0.03, v.y + gauss() * 0.03, v.z + gauss() * 0.03, 1]; }
    const c = cities[i % cities.length], a = ll(c[0], c[1]).normalize(), b = kV.clone().normalize(), t = Math.random();
    const ang = a.angleTo(b), s = Math.sin(ang);
    const p = a.clone().multiplyScalar(Math.sin((1 - t) * ang) / s).add(b.clone().multiplyScalar(Math.sin(t * ang) / s));
    p.multiplyScalar(R * (1 + Math.sin(Math.PI * t) * 0.1 * Math.min(ang, 1.6)));
    return [p.x + gauss() * 0.006, p.y + gauss() * 0.006, p.z + gauss() * 0.006, 0.55 + t * 0.45];
  });

  /* ---------- 6 · a diya: an oil lamp, its flame left on ---------- */
  const S6 = makeShape((i) => {
    const r = Math.random();
    if (r < 0.08) return halo(3.4);
    if (r < 0.3) { // the clay bowl: lower half of a squashed sphere, tipped toward the viewer
      const a = rnd(0, 6.283), v = Math.sqrt(Math.random()) * Math.PI / 2;
      let x = Math.cos(a) * Math.sin(v) * 1.0, z = Math.sin(a) * Math.sin(v) * 1.0, y = -Math.cos(v) * 0.42;
      const tz = 0.35, y2 = y * Math.cos(tz) - z * Math.sin(tz), z2 = y * Math.sin(tz) + z * Math.cos(tz);
      return [x + gauss() * 0.01, y2 - 1.05, z2, 0.35];
    }
    if (r < 0.36) { // the rim
      const a = rnd(0, 6.283); let z = Math.sin(a), y = 0; const tz = 0.35;
      return [Math.cos(a) + gauss() * 0.008, y * Math.cos(tz) - z * Math.sin(tz) - 1.05, y * Math.sin(tz) + z * Math.cos(tz), 0.6];
    }
    // the flame: round base, long tapering tip; hotter towards the core
    const Rr = 0.5, prof = (u) => (u < 0.22 ? Math.sqrt(1 - Math.pow((0.22 - u) / 0.22, 2)) : Math.pow(1 - (u - 0.22) / 0.78, 2.1));
    let u = Math.random(); // keep density even: fewer points where the flame is thin
    for (let k = 0; k < 12 && Math.random() > Math.pow(prof(u), 1.4) + 0.04; k++) u = Math.random();
    const rad = Rr * prof(u);
    const a = rnd(0, 6.283), q = Math.sqrt(Math.random());
    return [Math.cos(a) * rad * q, -0.95 + u * 2.15, Math.sin(a) * rad * q, 1 - q * 0.35];
  });

  const SHAPES = [S0, S1, S2, S3, S4, S5, S6];

  /* ---------- geometry ---------- */
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(S0.pos, 3));
  for (let s = 1; s < 7; s++) geo.setAttribute("s" + s, new THREE.BufferAttribute(SHAPES[s].pos, 3));
  const rand = new Float32Array(N * 4), w0 = new Float32Array(N * 4), w1 = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    rand[i * 4] = Math.random(); rand[i * 4 + 1] = Math.random(); rand[i * 4 + 2] = Math.random(); rand[i * 4 + 3] = Math.random();
    for (let s = 0; s < 4; s++) w0[i * 4 + s] = SHAPES[s].warm[i];
    for (let s = 4; s < 7; s++) w1[i * 3 + s - 4] = SHAPES[s].warm[i];
  }
  geo.setAttribute("aRand", new THREE.BufferAttribute(rand, 4));
  geo.setAttribute("aWarm0", new THREE.BufferAttribute(w0, 4));
  geo.setAttribute("aWarm1", new THREE.BufferAttribute(w1, 3));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 20);

  const uniforms = {
    uTime: { value: 0 }, uIntro: { value: reduced ? 1 : 0 }, uPixel: { value: DPR },
    uW0: { value: new THREE.Vector4(1, 0, 0, 0) }, uW1: { value: new THREE.Vector3(0, 0, 0) },
    uTurb: { value: 0 }, uMouse: { value: new THREE.Vector3(99, 99, 0) }, uMouseStr: { value: 0 },
    uAlpha: { value: 1 }, uSize: { value: small ? 1.15 : 1 }
  };

  const vertexShader = /* glsl */ `
    uniform float uTime, uIntro, uPixel, uTurb, uMouseStr, uAlpha, uSize;
    uniform vec4 uW0; uniform vec3 uW1; uniform vec3 uMouse;
    attribute vec3 s1, s2, s3, s4, s5, s6;
    attribute vec4 aRand, aWarm0; attribute vec3 aWarm1;
    varying vec3 vColor; varying float vAlpha;

    vec3 rotY(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c*p.x + s*p.z, p.y, -s*p.x + c*p.z); }
    vec3 rotZ(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c*p.x - s*p.y, s*p.x + c*p.y, p.z); }

    void main() {
      float t = uTime;
      // per-shape life
      vec3 p0 = position; p0.z += sin(p0.x * 1.6 + t * 1.1) * 0.07; p0.y += sin(p0.x * 2.0 + t * 0.8) * 0.025;
      vec3 p1 = s1; p1 += vec3(sin(t * 0.9 + aRand.x * 6.28), cos(t * 0.7 + aRand.y * 6.28), 0.0) * 0.02;
      vec3 p2 = rotY(s2, t * 0.12);
      vec3 p3 = s3; p3.z += sin(t * 0.6 + s3.x) * 0.03;
      vec3 p4 = s4;
      vec3 p5 = rotY(s5, sin(t * 0.18) * 0.45);
      vec3 p6 = s6; float h = max(0.0, p6.y + 0.95);
      p6.x += sin(t * 3.1 + p6.y * 3.5) * 0.025 * h + sin(t * 7.0 + aRand.x * 6.28) * 0.012 * h;
      p6.z += cos(t * 2.4 + p6.y * 2.8) * 0.04 * h;
      if (aRand.w > 0.93 && s6.y > -0.95) { float rise = fract(aRand.x + t * (0.08 + aRand.y * 0.1)); p6.y += rise * 2.2; p6.x += (aRand.z - 0.5) * 0.7 * rise + sin(rise * 9.0 + aRand.z * 6.0) * 0.12 * rise; p6.z += (aRand.y - 0.5) * 0.4 * rise; }

      vec3 p = p0 * uW0.x + p1 * uW0.y + p2 * uW0.z + p3 * uW0.w + p4 * uW1.x + p5 * uW1.y + p6 * uW1.z;
      float warm = dot(aWarm0, uW0) + dot(aWarm1, uW1);

      // turbulence while morphing (plus gentle drift)
      float k = 0.012 + uTurb * 0.75;
      vec3 n = vec3(sin(p.y * 2.1 + t * 0.9 + aRand.x * 6.28), sin(p.z * 2.3 + t * 1.1 + aRand.y * 6.28), sin(p.x * 1.9 + t * 0.7 + aRand.z * 6.28));
      p += n * k;
      p = mix(p, rotZ(p, uTurb * (aRand.x - 0.5) * 1.6), uTurb);

      // intro: from a scattered cloud to the word
      vec3 scatter = (aRand.xyz - 0.5) * vec3(26.0, 16.0, 14.0);
      float e = smoothstep(0.0, 1.0, clamp(uIntro * 1.6 - aRand.w * 0.6, 0.0, 1.0));
      p = mix(scatter, p, e);

      // the cursor parts the light
      vec2 d = p.xy - uMouse.xy; float l = length(d);
      float push = uMouseStr * smoothstep(0.85, 0.0, l);
      p.xy += normalize(d + 1e-4) * push * 0.42;
      p.z += push * 0.6;

      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;
      float size = (0.6 + aRand.z * aRand.z * 2.6 + warm * 1.1) * uSize;
      gl_PointSize = size * uPixel * (7.0 / -mv.z) * (1.0 + push * 1.5);

      vec3 lilac = mix(vec3(0.80, 0.73, 0.95), vec3(0.55, 0.40, 0.85), aRand.y);
      vec3 lamp  = mix(vec3(1.0, 0.86, 0.6), vec3(1.0, 0.46, 0.30), aRand.y * aRand.y);
      vColor = mix(lilac, lamp, smoothstep(0.1, 0.9, warm));
      vColor = mix(vColor, vec3(1.0, 0.97, 0.9), push * 0.6);
      float tw = 0.75 + 0.25 * sin(t * (1.0 + aRand.x * 3.0) + aRand.y * 6.28);
      vAlpha = (0.35 + warm * 0.55) * tw * uAlpha * (0.4 + 0.6 * e);
    }`;

  const fragmentShader = /* glsl */ `
    varying vec3 vColor; varying float vAlpha;
    void main() {
      vec2 c = gl_PointCoord - 0.5; float d = length(c);
      if (d > 0.5) discard;
      float a = pow(1.0 - d * 2.0, 1.8);
      gl_FragColor = vec4(vColor * (0.6 + a), a * vAlpha);
    }`;

  const mat = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const points = new THREE.Points(geo, mat);
  const group = new THREE.Group();
  group.add(points);
  scene.add(group);

  /* ---------- distant stars ---------- */
  const SN = small ? 500 : 1200;
  const sp = new Float32Array(SN * 3);
  for (let i = 0; i < SN; i++) { sp[i * 3] = rnd(-30, 30); sp[i * 3 + 1] = rnd(-40, 20); sp[i * 3 + 2] = rnd(-30, -8); }
  const sgeo = new THREE.BufferGeometry(); sgeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const stars = new THREE.Points(sgeo, new THREE.PointsMaterial({ color: 0xcdbbe9, size: 0.06, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(stars);

  /* ---------- layout per scene (x/y as a share of the half-view, scale, alpha) ---------- */
  const LAYOUT_WIDE = [
    { x: 0, y: 0.2, s: 1.35, a: 1, ry: 0 },       // hope
    { x: 0.38, y: 0.0, s: 0.95, a: 0.9, ry: -0.25 }, // roads
    { x: 0.0, y: -0.05, s: 1.25, a: 0.55, ry: 0 },   // orbit (behind cards)
    { x: -0.5, y: -0.02, s: 1.0, a: 1, ry: 0.28 },   // house
    { x: 0.58, y: 0.36, s: 0.62, a: 0.85, ry: -0.2 },// clock
    { x: 0.5, y: 0.0, s: 1.0, a: 1, ry: 0 },         // globe, right half
    { x: -0.02, y: 0.05, s: 0.85, a: 1, ry: 0 },     // flame, in the gutter between text and form
    { x: 0, y: -0.25, s: 0.8, a: 1, ry: 0 }       // footer: the flame over the wordmark
  ];
  const LAYOUT_SMALL = [
    { x: 0, y: 0.3, s: 1.0, a: 1, ry: 0 },
    { x: 0.1, y: 0.2, s: 0.9, a: 0.5, ry: 0 },
    { x: 0, y: 0.1, s: 1.0, a: 0.35, ry: 0 },
    { x: 0, y: 0.25, s: 0.85, a: 0.45, ry: 0 },
    { x: 0.2, y: 0.4, s: 0.6, a: 0.45, ry: 0 },
    { x: 0, y: 0.25, s: 0.95, a: 0.45, ry: 0 },
    { x: 0, y: 0.35, s: 0.8, a: 0.55, ry: 0 },
    { x: 0, y: -0.2, s: 0.6, a: 0.6, ry: 0 }
  ];

  let W = 0, H = 0, halfW = 0, halfH = 0, fitWord = 1;
  function resize() {
    W = innerWidth; H = innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z; halfW = halfH * camera.aspect;
    fitWord = Math.min(1, (halfW * 2 * 0.88) / 3.6);
  }
  resize();
  addEventListener("resize", resize);

  /* ---------- run ---------- */
  const clock = new THREE.Clock();
  const cur = { x: 0, y: 0, s: 1, a: 1, ry: 0 };
  const mouseWorld = new THREE.Vector3(), tmp = new THREE.Vector3(), inv = new THREE.Matrix4();
  let introStart = -1, mStr = 0, sceneSmooth = 0; // rAF already pauses in background tabs
  HC.onIntro = () => { introStart = clock.elapsedTime; };
  if (document.documentElement.classList.contains("is-loaded")) HC.onIntro();

  const smooth = (x) => x * x * (3 - 2 * x);

  function loop() {
    const dt = Math.min(0.1, clock.getDelta());
    const t = clock.elapsedTime;
    const ease = (rate) => (reduced ? 1 : 1 - Math.exp(-dt * rate)); // frame-rate independent smoothing
    const L = W < 760 ? LAYOUT_SMALL : LAYOUT_WIDE;

    // intro assembly
    if (introStart >= 0 && uniforms.uIntro.value < 1) uniforms.uIntro.value = Math.min(1, (t - introStart) / 2.8);

    // scene weights from scroll
    const target = HC.scene || 0;
    sceneSmooth += (target - sceneSmooth) * ease(4.5);
    const s = reduced ? Math.round(target) : sceneSmooth;
    const a = Math.floor(s), b = Math.min(7, a + 1), f = smooth(s - a);
    const w = [0, 0, 0, 0, 0, 0, 0]; w[Math.min(a, 6)] += 1 - f; w[Math.min(b, 6)] += f; // scene 7 = flame again
    uniforms.uW0.value.set(w[0], w[1], w[2], w[3]); uniforms.uW1.value.set(w[4], w[5], w[6]);
    const vel = Math.min(1, Math.abs(HC.velocity || 0) / 60);
    uniforms.uTurb.value = reduced ? 0 : Math.max(Math.min(a, 6) === Math.min(b, 6) ? 0 : Math.sin(f * Math.PI) * 0.9, vel * 0.25);

    // layout
    const la = L[a], lb = L[b];
    const tx = (la.x + (lb.x - la.x) * f) * halfW, ty = (la.y + (lb.y - la.y) * f) * halfH;
    let ts = la.s + (lb.s - la.s) * f; if (a === 0) ts *= fitWord + (1 - fitWord) * f;
    let ta = la.a + (lb.a - la.a) * f;
    if (a === 0) ta *= 1 - Math.min(1, scrollY / innerHeight) * 0.6 * (1 - f); // dim the word behind the manifesto
    const tr = la.ry + (lb.ry - la.ry) * f;
    const k = ease(4);
    cur.x += (tx - cur.x) * k; cur.y += (ty - cur.y) * k; cur.s += (ts - cur.s) * k; cur.a += (ta - cur.a) * k; cur.ry += (tr - cur.ry) * k;
    const m = HC.mouse || { nx: 0, ny: 0 };
    group.position.set(cur.x, cur.y, 0);
    group.scale.setScalar(cur.s);
    group.rotation.set(-m.ny * 0.08, cur.ry + m.nx * 0.14, 0);
    uniforms.uAlpha.value = cur.a;

    // camera drift + stars parallax
    camera.position.x += (m.nx * 0.25 - camera.position.x) * ease(2.5);
    camera.position.y += (m.ny * 0.18 - camera.position.y) * ease(2.5);
    camera.lookAt(0, 0, 0);
    stars.position.y = (scrollY / Math.max(1, document.body.scrollHeight)) * 12;
    stars.rotation.z = t * 0.004;

    // cursor → local space of the particle group (on the z=0 plane)
    if (!reduced && m.x !== undefined) {
      tmp.set(m.nx, m.ny, 0.5).unproject(camera).sub(camera.position).normalize();
      const dist = -camera.position.z / tmp.z;
      mouseWorld.copy(camera.position).add(tmp.multiplyScalar(dist));
      group.updateMatrixWorld(); inv.copy(group.matrixWorld).invert();
      mouseWorld.applyMatrix4(inv);
      uniforms.uMouse.value.copy(mouseWorld);
      const moving = Math.hypot(m.nx - (loop.pnx || 0), m.ny - (loop.pny || 0));
      loop.pnx = m.nx; loop.pny = m.ny;
      if (moving > 0.0005) loop.lastMove = t;
      const recent = loop.lastMove !== undefined && t - loop.lastMove < 1.5;
      mStr += ((recent ? Math.min(1, 0.45 + moving * 40) : 0) - mStr) * ease(recent ? 5 : 1.5);
      uniforms.uMouseStr.value = mStr;
    }

    uniforms.uTime.value = reduced ? 2 : t;
    renderer.render(scene, camera);
    if (reduced) { setTimeout(() => requestAnimationFrame(loop), 120); return; } // cheap updates for scroll only
    requestAnimationFrame(loop);
  }

  HC.worldReady = true;
  loop();
}
