/* Subtle Three.js decoration (purely decorative: every canvas is aria-hidden).
   - Hero: a slow, breathing field of dots in Hope Teal fading to Warm Amber.
   - NRI banner: a dotted globe with soft arcs from cities abroad to Kolkata.
   Three.js is loaded only when a canvas is near the viewport, rendering pauses off-screen
   and in background tabs, and reduced-motion users get a single still frame. */

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
const saveData = navigator.connection && navigator.connection.saveData;
const canvases = Array.from(document.querySelectorAll("canvas[data-three]"));

if (canvases.length && !saveData && supportsWebGL()) {
  let threePromise = null;
  const loadThree = () => threePromise || (threePromise = import("./vendor/three.module.min.js"));

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      io.unobserve(entry.target);
      const start = () => loadThree().then((THREE) => init(THREE, entry.target)).catch(() => {});
      /* Let the hero photo (LCP) and fonts win the first moments */
      if (document.readyState === "complete") idle(start);
      else window.addEventListener("load", () => idle(start), { once: true });
    });
  }, { rootMargin: "300px 0px" });
  canvases.forEach((c) => io.observe(c));
}

function idle(fn) {
  if ("requestIdleCallback" in window) requestIdleCallback(fn, { timeout: 1500 });
  else setTimeout(fn, 200);
}

function supportsWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch (e) { return false; }
}

/* ---------------------------------------------------------------------------
   Shared runner: sizing, visibility, pointer parallax, reduced motion
   --------------------------------------------------------------------------- */
function init(THREE, canvas) {
  const kind = canvas.getAttribute("data-three");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0);
  const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(dpr);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const api = kind === "globe" ? buildGlobe(THREE, scene, camera, dpr) : buildWaves(THREE, scene, camera, dpr);

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (api.resize) api.resize(w, h);
    if (!running) draw(lastT);
  };

  let running = false, visible = true, raf = 0, lastT = 8, clock = new THREE.Clock();

  const draw = (t) => {
    pointer.x += (pointer.tx - pointer.x) * 0.04;
    pointer.y += (pointer.ty - pointer.y) * 0.04;
    api.update(t, pointer);
    renderer.render(scene, camera);
  };

  const loop = () => {
    raf = requestAnimationFrame(loop);
    lastT += Math.min(clock.getDelta(), 0.05);
    draw(lastT);
  };

  const setRunning = () => {
    const should = visible && !document.hidden && !reduce.matches;
    if (should && !running) { running = true; clock.getDelta(); loop(); }
    else if (!should && running) { running = false; cancelAnimationFrame(raf); }
  };

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; setRunning(); }).observe(canvas);
  document.addEventListener("visibilitychange", setRunning);
  reduce.addEventListener("change", () => { setRunning(); if (!running) draw(lastT); });

  if (window.matchMedia("(pointer: fine)").matches) {
    window.addEventListener("pointermove", (e) => {
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });
  }

  resize();
  draw(lastT);
  canvas.classList.add("is-ready");
  setRunning();
}

/* ---------------------------------------------------------------------------
   Hero: breathing dot field
   --------------------------------------------------------------------------- */
function buildWaves(THREE, scene, camera, dpr) {
  const small = window.innerWidth < 768;
  const W = 40, D = 24, step = small ? 0.55 : 0.36;
  const pos = [], rnd = [];
  for (let x = -W / 2; x <= W / 2; x += step) {
    for (let z = -D; z <= -1; z += step) {
      pos.push(x, 0, z);
      rnd.push(Math.random());
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("aRand", new THREE.Float32BufferAttribute(rnd, 1));

  const uniforms = {
    uTime: { value: 0 },
    uSize: { value: small ? 3.2 : 2.8 },
    uPR: { value: dpr },
    uHalfW: { value: W / 2 },
    uA: { value: new THREE.Color("#0F5C5C") },
    uB: { value: new THREE.Color("#B45309") },
    uOpacity: { value: 0.6 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute float aRand;
      uniform float uTime, uSize, uPR, uHalfW;
      varying float vAlpha, vMix;
      void main() {
        vec3 p = position;
        float w = sin(p.x * 0.32 + uTime * 0.55) * 0.42
                + sin(p.z * 0.46 + uTime * 0.40) * 0.34
                + sin((p.x + p.z) * 0.17 + uTime * 0.27) * 0.50;
        p.y += w;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float twinkle = 0.75 + 0.25 * sin(uTime * 1.3 + aRand * 6.2831);
        gl_PointSize = uSize * uPR * (1.0 + w * 0.22) * twinkle * (10.0 / -mv.z);
        vMix = clamp(position.x / (uHalfW * 2.0) + 0.5 + w * 0.08, 0.0, 1.0);
        vAlpha = smoothstep(-34.0, -9.0, mv.z) * (0.55 + 0.45 * twinkle);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uA, uB;
      uniform float uOpacity;
      varying float vAlpha, vMix;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float a = smoothstep(0.5, 0.15, d) * vAlpha * uOpacity;
        gl_FragColor = vec4(mix(uA, uB, smoothstep(0.35, 0.95, vMix)), a);
      }`,
  });

  const points = new THREE.Points(geo, mat);
  scene.add(points);
  camera.position.set(0, 4.2, 6);
  const target = new THREE.Vector3(0, 0, -7);

  return {
    update(t, pointer) {
      uniforms.uTime.value = t;
      camera.position.x = pointer.x * 0.6;
      camera.position.y = 4.2 - pointer.y * 0.2;
      camera.lookAt(target);
    },
  };
}

/* ---------------------------------------------------------------------------
   NRI: dotted globe with arcs to Kolkata
   --------------------------------------------------------------------------- */
function buildGlobe(THREE, scene, camera, dpr) {
  const DEG = Math.PI / 180;
  const toVec = (lat, lon, r = 1) => {
    const phi = (90 - lat) * DEG, theta = (lon + 180) * DEG;
    return new THREE.Vector3(-Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)).multiplyScalar(r);
  };

  const KOLKATA = { lat: 22.57, lon: 88.36 };
  const CITIES = [
    { lat: 51.51, lon: -0.13 },   // London
    { lat: 40.71, lon: -74.0 },   // New York
    { lat: 43.65, lon: -79.38 },  // Toronto
    { lat: 25.2, lon: 55.27 },    // Dubai
    { lat: 1.35, lon: 103.82 },   // Singapore
    { lat: -33.87, lon: 151.21 }, // Sydney
    { lat: 52.52, lon: 13.4 },    // Berlin
    { lat: 37.77, lon: -122.42 }, // San Francisco
  ];

  const tilt = new THREE.Group();   // brings Kolkata to the vertical centre
  const spin = new THREE.Group();   // gentle side-to-side sway
  tilt.add(spin);
  scene.add(tilt);

  /* Dotted sphere (Fibonacci distribution), dots dim as they turn away */
  const N = window.innerWidth < 768 ? 1400 : 2400;
  const pts = new Float32Array(N * 3);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = golden * i;
    pts.set([Math.cos(th) * r, y, Math.sin(th) * r], i * 3);
  }
  const dotGeo = new THREE.BufferGeometry();
  dotGeo.setAttribute("position", new THREE.BufferAttribute(pts, 3));
  const dotUniforms = { uPR: { value: dpr }, uColor: { value: new THREE.Color("#DCE9E8") } };
  spin.add(new THREE.Points(dotGeo, new THREE.ShaderMaterial({
    uniforms: dotUniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float uPR;
      varying float vFace;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vec3 n = normalize(normalMatrix * position);
        vFace = n.z;
        gl_Position = projectionMatrix * mv;
        gl_PointSize = 2.8 * uPR;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vFace;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float a = mix(0.05, 0.85, smoothstep(-0.1, 0.75, vFace));
        gl_FragColor = vec4(uColor, a * smoothstep(0.5, 0.2, d));
      }`,
  })));

  /* Soft rim glow */
  scene.add(new THREE.Mesh(
    new THREE.SphereGeometry(1.04, 48, 48),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: new THREE.Color("#5FB3A8") } },
      vertexShader: /* glsl */ `
        varying vec3 vN;
        void main() { vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        varying vec3 vN;
        void main() { float i = pow(1.0 - abs(vN.z), 2.5); gl_FragColor = vec4(uColor, i * 0.35); }`,
    })
  ));

  /* Kolkata marker + pulsing ring */
  const home = toVec(KOLKATA.lat, KOLKATA.lon, 1.002);
  const amber = new THREE.Color("#F5D3A6");
  const homeDot = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 16), new THREE.MeshBasicMaterial({ color: "#F59E0B" }));
  homeDot.position.copy(home);
  spin.add(homeDot);
  const ringMat = new THREE.MeshBasicMaterial({ color: "#F5D3A6", transparent: true, side: THREE.DoubleSide, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.062, 48), ringMat);
  ring.position.copy(home);
  ring.lookAt(home.clone().multiplyScalar(2));
  spin.add(ring);

  /* Arcs: great circle lifted off the surface, with a travelling pulse */
  const arcs = CITIES.map((c, i) => {
    const a = toVec(c.lat, c.lon), b = toVec(KOLKATA.lat, KOLKATA.lon);
    const angle = a.angleTo(b);
    const lift = 0.12 + 0.22 * (angle / Math.PI);
    const curvePts = [];
    for (let s = 0; s <= 64; s++) {
      const t = s / 64;
      const v = slerp(a, b, t, angle);
      curvePts.push(v.multiplyScalar(1 + lift * Math.sin(Math.PI * t)));
    }
    const curve = new THREE.CatmullRomCurve3(curvePts);
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(curve.getPoints(96)),
      new THREE.LineBasicMaterial({ color: amber, transparent: true, opacity: 0.32, depthWrite: false })
    );
    spin.add(line);

    const cityDot = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 10), new THREE.MeshBasicMaterial({ color: "#DCE9E8" }));
    cityDot.position.copy(a);
    spin.add(cityDot);

    const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), new THREE.MeshBasicMaterial({ color: "#FDE7C7", transparent: true }));
    spin.add(pulse);
    return { curve, pulse, offset: i / CITIES.length, speed: 0.07 + (i % 3) * 0.015 };
  });

  function slerp(a, b, t, angle) {
    const s = Math.sin(angle);
    return a.clone().multiplyScalar(Math.sin((1 - t) * angle) / s).add(b.clone().multiplyScalar(Math.sin(t * angle) / s));
  }

  /* Face Kolkata towards the camera, slightly off-centre so arcs from the west show */
  const k = toVec(KOLKATA.lat, KOLKATA.lon);
  const baseY = Math.atan2(-k.x, k.z) + 0.12;
  tilt.rotation.x = KOLKATA.lat * DEG * 0.85;
  camera.position.set(0, 0, 4.1);
  camera.lookAt(0, 0, 0);

  return {
    update(t, pointer) {
      spin.rotation.y = baseY + Math.sin(t * 0.12) * 0.22 + pointer.x * 0.1;
      tilt.rotation.z = -0.12 + pointer.y * 0.05;
      const p = (t * 0.6) % 1;
      ring.scale.setScalar(1 + p * 2.2);
      ringMat.opacity = 0.8 * (1 - p);
      arcs.forEach((arc) => {
        const u = (t * arc.speed + arc.offset) % 1;
        arc.pulse.position.copy(arc.curve.getPointAt(u));
        arc.pulse.material.opacity = Math.sin(Math.PI * u);
      });
    },
  };
}
