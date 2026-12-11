// Cinematic scroll stage — a full-screen 3D scene that plays as the visitor scrolls.
// Free and local: three.js from ./vendor, no external assets. Everything it shows is set in site.js and in the
// data-* attributes of each <section> in index.html (see README.md). You normally never edit this file.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { SITE } from "./site.js";

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const small = () => innerWidth < 820; // phones: lighter rendering (no bloom, fewer particles)
// "Stacked" layout (phones and portrait tablets): the 3D scene fills the top of the screen, centred and as wide as
// it can be, and the text reads below it. Landscape screens keep the side-by-side layout. Same rule as style.css.
const stacked = () => innerWidth < 900 || innerHeight > innerWidth * 1.05;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const clamp01 = (t) => Math.min(1, Math.max(0, t));

// ------------------------------------------------------------------ poses: where things are in each section
// x/y: hero object position in "screen halves" (-1 left … 1 right); s: its scale; tiles: layout of the glass
// tiles; rays/grid/bokeh: 0…1 strength; cam: camera distance.
const POSES = {
  hero:    { x: 0.42, y: 0.0,  s: 1.0,  tiles: "orbit",   rays: 1.0, grid: 0.0, bokeh: 0.2, cam: 7.0 },
  focus:   { x: 0.40, y: 0.0,  s: 0.70, tiles: "focus",   rays: 0.9, grid: 0.0, bokeh: 0.3, cam: 7.0 },
  orbit:   { x: 0.38, y: 0.05, s: 0.85, tiles: "wide",    rays: 0.7, grid: 0.0, bokeh: 0.5, cam: 7.4 },
  count:   { x: 0.46, y: -0.1, s: 0.55, tiles: "line",    rays: 0.4, grid: 1.0, bokeh: 0.2, cam: 7.6 },
  scatter: { x: 0.30, y: 0.0,  s: 0.65, tiles: "scatter", rays: 0.5, grid: 0.0, bokeh: 1.0, cam: 7.2 },
  finale:  { x: 0.00, y: 0.05, s: 1.25, tiles: "hide",    rays: 0.6, grid: 0.3, bokeh: 0.6, cam: 8.2 },
};

const canvas = document.querySelector("#stage");
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); }
catch { document.body.classList.add("no-webgl"); throw new Error("WebGL is not available: the CSS background stays"); }
renderer.setPixelRatio(Math.min(devicePixelRatio, small() ? 1.5 : 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
camera.position.set(0, 0, 7);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.add(new THREE.AmbientLight(0xffffff, 0.35));
const key = new THREE.PointLight(0xffffff, 40, 30); key.position.set(3, 4, 6); scene.add(key);
const rim = new THREE.PointLight(0xffffff, 30, 30); rim.position.set(-4, -2, -3); scene.add(rim);

// ------------------------------------------------------------------ background: two-colour glow, follows sections
const bgMat = new THREE.ShaderMaterial({
  depthWrite: false, depthTest: false,
  uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, center: { value: new THREE.Vector2(0.7, 0.55) }, time: { value: 0 } },
  vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.999, 1.0); }",
  fragmentShader: `varying vec2 v; uniform vec3 a; uniform vec3 b; uniform vec3 glow; uniform vec2 center; uniform float time;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec3 c = mix(a, b, smoothstep(0.0, 1.0, v.y * 0.8 + v.x * 0.35));
      float d = distance(v, center);
      c += glow * 0.5 * exp(-d * d * 7.0);
      c /= 1.0 + 0.9 * max(max(c.r, c.g), c.b); // soft limit: light warm palettes stop glaring, dark ones barely change
      c += (h(v * 913.0 + time) - 0.5) * 0.018; // film grain, hides banding
      gl_FragColor = vec4(c, 1.0);
    }`,
});
const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat);
bg.frustumCulled = false; bg.renderOrder = -10; scene.add(bg);

// ------------------------------------------------------------------ light rays: a fan of soft beams behind the object
function rayTexture() {
  const c = document.createElement("canvas"); c.width = 64; c.height = 512;
  const g = c.getContext("2d");
  const lin = g.createLinearGradient(0, 512, 0, 0);
  lin.addColorStop(0, "rgba(255,255,255,1)"); lin.addColorStop(0.35, "rgba(255,255,255,.35)"); lin.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = lin; g.fillRect(0, 0, 64, 512);
  const side = g.createLinearGradient(0, 0, 64, 0);
  side.addColorStop(0, "rgba(0,0,0,1)"); side.addColorStop(0.5, "rgba(0,0,0,0)"); side.addColorStop(1, "rgba(0,0,0,1)");
  g.globalCompositeOperation = "destination-out"; g.fillStyle = side; g.fillRect(0, 0, 64, 512);
  return new THREE.CanvasTexture(c);
}
const rays = new THREE.Group();
const rayTex = rayTexture();
const rayMats = [];
for (let i = 0; i < 22; i++) {
  const m = new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.0, side: THREE.DoubleSide });
  const w = 0.25 + Math.random() * 0.9, len = 9 + Math.random() * 7;
  const geo = new THREE.PlaneGeometry(w, len); geo.translate(0, len / 2, 0);
  const beam = new THREE.Mesh(geo, m);
  beam.rotation.z = (i / 22) * Math.PI * 2 + Math.random() * 0.2;
  beam.userData = { speed: (Math.random() - 0.5) * 0.06, base: 0.12 + Math.random() * 0.22, phase: Math.random() * 6 };
  rayMats.push(m); rays.add(beam);
}
rays.position.z = -2.5; scene.add(rays);

// ------------------------------------------------------------------ the car (shape "car")
// A smooth body lofted from rounded cross-sections (superellipses) along its length, so it has real car lines:
// low nose, long bonnet, raked windscreen, glass canopy, short tail, flared wheel arches. Front = +x, ground y = 0.
function profile(points) { // smooth y(t) through [t, y] key points; t: 0 = rear, 1 = front
  const s = new THREE.SplineCurve(points.map(([t, y]) => new THREE.Vector2(t, y))).getSpacedPoints(500);
  return (t) => {
    let i = 1; while (i < s.length - 1 && s[i].x < t) i++;
    const a = s[i - 1], b = s[i];
    return a.y + (b.y - a.y) * clamp01(b.x === a.x ? 0 : (t - a.x) / (b.x - a.x));
  };
}
function loft({ t0, t1, nT = 140, nA = 72, x0, len, bottom, top, width, n = 4, lean = 0.12 }) {
  const pos = [], idx = [];
  for (let i = 0; i <= nT; i++) {
    const t = t0 + (t1 - t0) * (i / nT), x = x0 + len * t;
    const b = bottom(t), T = top(t), w = Math.max(width(t), 1e-4);
    const yc = (b + T) / 2, hh = Math.max((T - b) / 2, 1e-4);
    for (let j = 0; j < nA; j++) {
      const a = (j / nA) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const yy = Math.sign(s) * Math.pow(Math.abs(s), 2 / n), zz = Math.sign(c) * Math.pow(Math.abs(c), 2 / n);
      pos.push(x, yc + hh * yy, zz * w * (1 - lean * clamp01(yy)));
    }
  }
  for (let i = 0; i < nT; i++) for (let j = 0; j < nA; j++) {
    const a = i * nA + j, b = i * nA + ((j + 1) % nA);
    idx.push(a, a + nA, b, b, a + nA, b + nA);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}
function buildCar(g) {
  const params = new URLSearchParams(location.search);
  // Proportions of a real coupé: height about a third of the length, wheels about a fifth.
  const L = 2.8, X0 = -1.4, R = 0.27, WY = 0.27, ARCH = 0.33;
  const wheelT = [0.17, 0.8], wheelX = wheelT.map((t) => X0 + L * t);
  const paint = new THREE.MeshPhysicalMaterial({ color: params.get("car") ? `#${params.get("car")}` : SITE.carColor || "#e9ecf1", metalness: 0.45, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.9, side: THREE.DoubleSide });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0a111d, metalness: 0.3, roughness: 0.04, clearcoat: 1, envMapIntensity: 1.6, side: THREE.DoubleSide });
  const black = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.7 });
  // Body (up to the window line).
  const belt = profile([[0, 0.44], [0.03, 0.56], [0.1, 0.66], [0.25, 0.72], [0.6, 0.72], [0.72, 0.68], [0.85, 0.6], [0.95, 0.52], [1, 0.4]]);
  const sill = profile([[0, 0.3], [0.04, 0.2], [0.1, 0.15], [0.9, 0.15], [0.96, 0.19], [1, 0.28]]);
  const bottom = (t) => {
    let y = sill(t); const x = X0 + L * t;
    for (const xw of wheelX) { const d = x - xw; if (Math.abs(d) < ARCH) y = Math.max(y, WY + Math.sqrt(ARCH * ARCH - d * d)); }
    return Math.min(y, belt(t) - 0.08);
  };
  const plan = (t, k) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * t - 1), k)), 1 / k);
  const flare = (t) => wheelT.reduce((s, c) => s + 0.03 * Math.exp(-(((t - c) / 0.07) ** 2)), 0);
  g.add(new THREE.Mesh(loft({ t0: 0, t1: 1, x0: X0, len: L, bottom, top: belt, width: (t) => 0.5 * plan(t, 6) + flare(t), n: 6, lean: 0.1 }), paint));
  // Glass canopy (cabin), narrower, leaning in: rear glass, long flat roof, raked windscreen.
  const roof = profile([[0.22, 0.69], [0.3, 0.84], [0.4, 0.96], [0.55, 0.98], [0.63, 0.92], [0.74, 0.68]]);
  g.add(new THREE.Mesh(loft({ t0: 0.22, t1: 0.74, x0: X0, len: L, bottom: (t) => belt(t) - 0.04, top: roof, width: (t) => 0.42 * plan((t - 0.22) / 0.52, 5), n: 5, lean: 0.3 }), glass));
  // Dark underbody and wheel wells, so you never see through the arches.
  const floor = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.2, 0.84, 3, 0.06), black); floor.position.set(0, 0.22, 0); g.add(floor);
  for (const xw of wheelX) { const well = new THREE.Mesh(new THREE.CylinderGeometry(ARCH - 0.01, ARCH - 0.01, 0.8, 36), black); well.rotation.x = Math.PI / 2; well.position.set(xw, WY, 0); g.add(well); }
  // Lights: LED strips at the front, a full-width light bar at the back.
  const led = (col, w, h, d) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) / 2.2), new THREE.MeshBasicMaterial({ color: col }));
  for (const s of [-1, 1]) {
    const head = led(0xf4f8ff, 0.05, 0.03, 0.24); head.position.set(1.33, 0.49, s * 0.29); head.rotation.y = s * 0.5; g.add(head);
    const mirror = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.055, 0.09, 2, 0.022), paint); mirror.position.set(0.56, 0.74, s * 0.47); g.add(mirror);
  }
  const bar = led(0xff1a2a, 0.03, 0.028, 0.72); bar.position.set(-1.385, 0.54, 0); g.add(bar);
  const grille = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.08, 0.5, 2, 0.03), black); grille.position.set(1.36, 0.27, 0); g.add(grille);
  // Wheels: rounded tyre (lathe), dark rim with five machined spokes, red caliper.
  const tyreGeo = new THREE.LatheGeometry([[0.175, -0.11], [0.245, -0.11], [0.264, -0.096], [0.27, -0.055], [0.27, 0.055], [0.264, 0.096], [0.245, 0.11], [0.175, 0.11]].map(([r, y]) => new THREE.Vector2(r, y)), 56);
  const tyre = new THREE.MeshStandardMaterial({ color: 0x101012, roughness: 0.9 });
  const rimMat = new THREE.MeshPhysicalMaterial({ color: 0x3a3e46, metalness: 0.75, roughness: 0.32, envMapIntensity: 0.6 });
  const spokeMat = new THREE.MeshPhysicalMaterial({ color: 0xd8dde4, metalness: 1, roughness: 0.15 });
  const caliper = new THREE.MeshStandardMaterial({ color: SITE.caliper || "#e0262f", roughness: 0.4 });
  const wheels = [];
  for (const xw of wheelX) for (const side of [-1, 1]) {
    const holder = new THREE.Group(); holder.position.set(xw, WY, side * 0.45); holder.scale.z = side; g.add(holder);
    const w = new THREE.Group(); holder.add(w);
    const ty = new THREE.Mesh(tyreGeo, tyre); ty.rotation.x = Math.PI / 2; w.add(ty);
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.18, 40), rimMat); dish.rotation.x = Math.PI / 2; w.add(dish);
    for (let s = 0; s < 5; s++) { const a = (s * 2 * Math.PI) / 5; const sp = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.055, 0.03), spokeMat); sp.position.set(Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0.092); sp.rotation.z = a; w.add(sp); }
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.177, 0.01, 8, 48), spokeMat); lip.position.z = 0.092; w.add(lip);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.03, 20), spokeMat); cap.rotation.x = Math.PI / 2; cap.position.z = 0.1; w.add(cap);
    const cal = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.12, 0.04, 2, 0.015), caliper); cal.position.set(0.09, 0.09, 0.05); holder.add(cal);
    wheels.push(w);
  }
  // Soft contact shadow: the car sits on the floor instead of floating above it.
  const sc = document.createElement("canvas"); sc.width = 256; sc.height = 128;
  const sg = sc.getContext("2d"), grad = sg.createRadialGradient(128, 64, 8, 128, 64, 124);
  grad.addColorStop(0, "rgba(0,0,0,.85)"); grad.addColorStop(0.55, "rgba(0,0,0,.45)"); grad.addColorStop(1, "rgba(0,0,0,0)");
  sg.setTransform(1, 0, 0, 0.5, 0, 32); sg.fillStyle = grad; sg.fillRect(0, 0, 256, 256);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.25, 1.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.006; shadow.renderOrder = 1; g.add(shadow);
  g.scale.setScalar(1.05);
  g.position.y = -0.45;
  g.userData = { drive: true, wheels, tilt: 0.1, bottom: -0.45, size: L * 1.05 }; // drive: faces the visitor at 3/4, wheels roll with the scroll
}

// ------------------------------------------------------------------ the hero object (site.js → shape)
function heroObject(shape, color) {
  const g = new THREE.Group();
  const glossy = (c, extra = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.18, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08, iridescence: 0.45, iridescenceIOR: 1.4, envMapIntensity: 0.7, ...extra });
  const accent = new THREE.Color(color);
  if (shape === "cup") {
    // A low, rounded cappuccino cup (wider than tall), coffee and crema inside, handle, saucer. Ceramic is a warm
    // off-white with little reflection: pure white glossy ceramic turns into a white blob under the bloom.
    const ceramic = new THREE.MeshPhysicalMaterial({ color: 0xd9cdbd, roughness: 0.42, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.3, envMapIntensity: 0.35, side: THREE.DoubleSide });
    const outer = [[0, -0.5], [0.36, -0.5], [0.4, -0.47], [0.42, -0.42], [0.58, -0.3], [0.72, -0.08], [0.8, 0.16], [0.84, 0.36], [0.85, 0.42]];
    const inner = [[0.8, 0.42], [0.78, 0.3], [0.72, 0.08], [0.6, -0.16], [0.44, -0.33], [0, -0.38]];
    const pts = [...outer, ...inner].map(([x, y]) => new THREE.Vector2(x, y));
    g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 96), ceramic));
    const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.775, 64), new THREE.MeshPhysicalMaterial({ color: 0x24110a, roughness: 0.35, clearcoat: 0.6, envMapIntensity: 0.12, side: THREE.DoubleSide }));
    coffee.rotation.x = -Math.PI / 2; coffee.position.y = 0.33; g.add(coffee);
    const crema = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.775, 64), new THREE.MeshPhysicalMaterial({ color: 0xa8683a, roughness: 0.5, envMapIntensity: 0.3, side: THREE.DoubleSide }));
    crema.rotation.x = -Math.PI / 2; crema.position.y = 0.335; g.add(crema);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 20, 48, Math.PI * 1.3), ceramic);
    handle.position.set(0.84, 0.05, 0); handle.rotation.z = -Math.PI * 0.65; g.add(handle);
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 0.82, 0.07, 96), new THREE.MeshPhysicalMaterial({ color: accent.clone().multiplyScalar(0.7), roughness: 0.35, clearcoat: 0.8, envMapIntensity: 0.4 }));
    saucer.position.y = -0.54; g.add(saucer);
    g.userData.tilt = 0.45; g.scale.setScalar(1.15); // tilted towards the camera after spinning: no wobble
  } else if (shape === "capsule") {
    const top = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 0.9, 16, 48), glossy(0xffffff));
    const half = new THREE.Mesh(new THREE.CylinderGeometry(0.565, 0.565, 0.92, 48, 1, true, 0, Math.PI * 2), glossy(accent));
    half.position.y = -0.46; const cap = new THREE.Mesh(new THREE.SphereGeometry(0.565, 48, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), glossy(accent));
    cap.position.y = -0.92; g.add(top, half, cap); g.rotation.z = -0.7;
  } else if (shape === "knot") {
    g.add(new THREE.Mesh(new THREE.TorusKnotGeometry(0.62, 0.21, 260, 40), glossy(accent, { metalness: 0.55, roughness: 0.22 })));
  } else if (shape === "gem") {
    g.add(new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), glossy(accent, { flatShading: true, metalness: 0.2, iridescence: 1 })));
    g.scale.set(1, 1.35, 1);
  } else if (shape === "dumbbell") {
    const metal = new THREE.MeshPhysicalMaterial({ color: 0xd9dde3, metalness: 1, roughness: 0.22 });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.4, 32), metal); bar.rotation.z = Math.PI / 2; g.add(bar);
    for (const s of [-1, 1]) for (const k of [0, 1]) {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.62 - k * 0.12, 0.62 - k * 0.12, 0.2, 48), glossy(k ? 0x1b1b22 : accent));
      plate.rotation.z = Math.PI / 2; plate.position.x = s * (0.72 + k * 0.22); g.add(plate);
    }
    g.rotation.set(0.3, 0.4, 0.25);
  } else if (shape === "car") {
    buildCar(g);
  } else { // "orb"
    g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1, 24), glossy(accent, { iridescence: 1, roughness: 0.1 })));
    const shell = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.32, 2)), new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending }));
    shell.userData.spin = -0.6; g.add(shell);
  }
  return g;
}
const hero = new THREE.Group();
hero.rotation.order = "XYZ"; // spin around the object's own vertical axis first, then tilt (userData.tilt)
hero.add(heroObject(new URLSearchParams(location.search).get("shape") || SITE.shape, SITE.accent)); // ?shape=cup previews another object
scene.add(hero);

// ------------------------------------------------------------------ glass tiles with icons (site.js → icons)
// Newer emoji (🫘 🫖 🪴 …) don't exist on Windows 10 and would leave a blank tile: such an icon is drawn the same
// as a character no font has, so it is replaced by a star.
const EMOJI_FONT = "40px 'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif";
function glyphPixels(ch) {
  const c = document.createElement("canvas"); c.width = c.height = 48;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.font = EMOJI_FONT; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#000"; g.fillText(ch, 24, 26);
  return g.getImageData(0, 0, 48, 48).data;
}
const MISSING = glyphPixels("\u{10FFFD}");
function drawable(icon) {
  const px = glyphPixels(icon);
  let ink = 0, same = true;
  for (let i = 3; i < px.length; i += 4) { if (px[i] > 40) ink++; if (Math.abs(px[i] - MISSING[i]) > 8) same = false; }
  return ink > 20 && !same;
}
const IMAGE = /\.(?:jpe?g|png|webp)$|^data:image\//i;
// A real photo on a tile (an icon that is an image path or a data: image): cropped to a rounded square, thin
// accent outline. Photos read as real work; emoji can look generated.
function photoTexture(src, tint) {
  const c = document.createElement("canvas"); c.width = c.height = 384;
  const g = c.getContext("2d");
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const img = new Image();
  img.onload = () => {
    const s = Math.min(img.width, img.height);
    g.save(); g.beginPath(); g.roundRect(6, 6, 372, 372, 64); g.clip();
    g.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 6, 6, 372, 372);
    g.restore();
    g.lineWidth = 6; g.strokeStyle = tint; g.beginPath(); g.roundRect(6, 6, 372, 372, 64); g.stroke();
    t.needsUpdate = true;
  };
  img.src = src;
  return t;
}
function tileTexture(icon, tint) {
  if (IMAGE.test(icon)) return photoTexture(icon, tint);
  if (!drawable(icon)) icon = "✦";
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d");
  const grd = g.createLinearGradient(0, 0, 256, 256);
  grd.addColorStop(0, "rgba(255,255,255,.30)"); grd.addColorStop(1, "rgba(255,255,255,.06)");
  g.fillStyle = grd; g.beginPath(); g.roundRect(8, 8, 240, 240, 54); g.fill();
  g.lineWidth = 6; g.strokeStyle = tint; g.globalAlpha = 0.9; g.stroke(); g.globalAlpha = 1;
  g.font = "120px 'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(icon, 128, 138);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function glowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d"); const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.3, "rgba(255,255,255,.35)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}
const glowTex = glowTexture();
const tileGeo = new RoundedBoxGeometry(0.62, 0.62, 0.14, 4, 0.13);
const tiles = SITE.icons.slice(0, 10).map((icon, i) => {
  const face = tileTexture(icon, SITE.accent);
  const body = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(SITE.accent).multiplyScalar(0.25), transparent: true, opacity: 0.6, roughness: 0.25, metalness: 0.3, clearcoat: 1, envMapIntensity: 0.5 });
  const front = new THREE.MeshBasicMaterial({ map: face, transparent: true, depthWrite: false, color: IMAGE.test(icon) ? 0xb8b8b8 : 0xffffff }); // photos a touch darker: no bloom glare
  const t = new THREE.Group();
  t.add(new THREE.Mesh(tileGeo, body));
  const f = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), front); f.position.z = 0.075; t.add(f);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: SITE.accent, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.scale.setScalar(2.4); halo.position.z = -0.1; t.add(halo);
  t.userData = { i, halo, phase: (i / Math.min(SITE.icons.length, 10)) * Math.PI * 2, wobble: Math.random() * 6 };
  scene.add(t);
  return t;
});

// Target position/scale of tile i for one layout. h = hero position, time in seconds, f = focused tile.
function tileTarget(layout, t, h, time, f) {
  const n = tiles.length, { i, phase, wobble } = t.userData;
  const a = phase + time * 0.18;
  const bob = Math.sin(time * 0.9 + wobble) * 0.08;
  switch (layout) {
    case "focus": {
      if (i === f) return { x: h.x - (stacked() ? 0 : 0.2), y: h.y + (stacked() ? 0.05 : 0.1) + bob * 0.5, z: 1.9, s: 1.9, ry: Math.sin(time * 0.6) * 0.15, glow: 1 };
      return { x: h.x + Math.cos(a) * 2.5, y: h.y + Math.sin(a) * 1.4 + bob, z: Math.sin(a) * 1.2 - 0.6, s: 0.8, ry: 0.3, glow: 0 };
    }
    case "wide": return { x: h.x + Math.cos(a) * 3.1, y: h.y + Math.sin(a * 1.3) * 1.7 + bob, z: Math.sin(a) * 1.6 - 0.8, s: 0.95, ry: Math.sin(a) * 0.45, glow: 0 };
    case "line": {
      const u = n > 1 ? i / (n - 1) - 0.5 : 0;
      return { x: h.x + u * 4.2, y: h.y - 1.3 + Math.abs(u) * 0.25 + bob * 0.4, z: 0.6 - Math.abs(u) * 1.2, s: 0.7, ry: -u * 0.8, glow: 0 };
    }
    case "scatter": {
      const r = 2.6 + (i % 3) * 0.7;
      return { x: h.x + Math.cos(phase * 1.7) * r, y: h.y + Math.sin(phase * 2.3) * 1.7 + bob, z: -1.5 + (i % 4) * 0.8, s: 0.85, ry: Math.sin(a + i) * 0.4, glow: 0 };
    }
    case "hide": return { x: h.x + Math.cos(a) * 4, y: h.y + 6, z: -10, s: 0.01, ry: 0, glow: 0 };
    default: return { x: h.x + Math.cos(a) * 2.0, y: h.y + Math.sin(a) * 1.05 + bob, z: Math.sin(a) * 1.0, s: 0.9, ry: Math.cos(a) * 0.4, glow: 0 };
  }
}

// ------------------------------------------------------------------ floor grid (for "count" sections) and bokeh
const grid = new THREE.GridHelper(40, 60, 0xffffff, 0xffffff);
grid.material.transparent = true; grid.material.opacity = 0; grid.material.depthWrite = false;
grid.position.y = -1.9; scene.add(grid);

const bokehCount = small() ? 40 : 80;
const bokehGeo = new THREE.BufferGeometry();
const bp = new Float32Array(bokehCount * 3), bc = new Float32Array(bokehCount * 3);
const palette = [SITE.accent, ...(SITE.bokeh || ["#ff7ab6", "#7cf2c8", "#7fb2ff", "#ffd27a"])].map((c) => new THREE.Color(c));
for (let i = 0; i < bokehCount; i++) {
  bp.set([(Math.random() - 0.5) * 18, (Math.random() - 0.5) * 10, -3 - Math.random() * 6], i * 3);
  const c = palette[i % palette.length]; bc.set([c.r, c.g, c.b], i * 3);
}
bokehGeo.setAttribute("position", new THREE.BufferAttribute(bp, 3));
bokehGeo.setAttribute("color", new THREE.BufferAttribute(bc, 3));
const bokeh = new THREE.Points(bokehGeo, new THREE.PointsMaterial({ size: 1.1, map: glowTex, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
scene.add(bokeh);

const starGeo = new THREE.BufferGeometry();
const sp = new Float32Array(500 * 3); for (let i = 0; i < sp.length; i++) sp[i] = (Math.random() - 0.5) * (i % 3 === 2 ? 10 : 30) - (i % 3 === 2 ? 8 : 0);
starGeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 0.05, color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }));
scene.add(stars);

// ------------------------------------------------------------------ world "tunnel" (site.js → world: "tunnel")
// For car businesses: LED gates shaped like a garage entrance, a hexagon LED ceiling and a checkered floor that
// roll towards the visitor while they scroll, so the car seems to drive through. Colours: SITE.led, SITE.floor.
const TUNNEL = (new URLSearchParams(location.search).get("world") || SITE.world) === "tunnel"; // ?world=tunnel previews it
const world = new THREE.Group(); world.visible = TUNNEL; scene.add(world);
const GATES = 9, GAP = 3.2, SPAN = GATES * GAP, HEX = 0.5, HEX_DZ = Math.sqrt(3) * HEX;
const gates = [];
let ceiling = null, floorTex = null;
if (TUNNEL) {
  const led = new THREE.MeshBasicMaterial({ color: SITE.led || "#f4f7ff" });
  const W = 1.9, H1 = 1.75, H2 = 2.5;
  const pts = [[-W, 0], [-W, H1], [-W * 0.55, H2], [W * 0.55, H2], [W, H1], [W, 0]].map(([x, y]) => new THREE.Vector3(x, y, 0));
  const bar = (a, b) => {
    const d = new THREE.Vector3().subVectors(b, a);
    const m = new THREE.Mesh(new THREE.BoxGeometry(d.length() + 0.04, 0.045, 0.045), led);
    m.position.copy(a).add(b).multiplyScalar(0.5); m.rotation.z = Math.atan2(d.y, d.x); return m;
  };
  for (let i = 0; i < GATES; i++) {
    const gate = new THREE.Group();
    const mat = led.clone(); mat.transparent = true; // own material: each gate fades on its own near the car
    for (let k = 0; k < pts.length - 1; k++) { const b = bar(pts[k], pts[k + 1]); b.material = mat; gate.add(b); }
    gate.userData.mat = mat;
    world.add(gate); gates.push(gate);
  }
  // Hexagon LED ceiling: flat-top hexagons, one thin bar per edge (instanced: one draw call).
  const edges = [];
  const cols = 5, rows = Math.ceil((SPAN + 8) / HEX_DZ);
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    const cx = (c - (cols - 1) / 2) * HEX * 1.5, cz = 0.6 - r * HEX_DZ - (c % 2) * HEX_DZ / 2;
    for (let k = 0; k < 6; k++) {
      const a1 = (k * Math.PI) / 3, a2 = ((k + 1) * Math.PI) / 3;
      edges.push([cx + HEX * Math.cos(a1), cz + HEX * Math.sin(a1), cx + HEX * Math.cos(a2), cz + HEX * Math.sin(a2)]);
    }
  }
  ceiling = new THREE.InstancedMesh(new THREE.BoxGeometry(HEX * 0.92, 0.025, 0.035), led, edges.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  edges.forEach(([x1, z1, x2, z2], i) => {
    q.setFromAxisAngle(up, -Math.atan2(z2 - z1, x2 - x1));
    ceiling.setMatrixAt(i, m4.compose(new THREE.Vector3((x1 + x2) / 2, H2 + 0.02, (z1 + z2) / 2), q, one));
  });
  world.add(ceiling);
  // Checkered floor (canvas texture, repeated), slightly glossy so the lights reflect.
  const [fa, fb] = SITE.floor || ["#b3121c", "#121214"];
  const fc = document.createElement("canvas"); fc.width = fc.height = 128;
  const fg = fc.getContext("2d");
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { fg.fillStyle = (x + y) % 2 ? fa : fb; fg.fillRect(x * 64, y * 64, 64, 64); }
  floorTex = new THREE.CanvasTexture(fc); floorTex.colorSpace = THREE.SRGBColorSpace;
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(4, SPAN / 1.1); floorTex.anisotropy = 8;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W * 2.1, SPAN + 8), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.45, metalness: 0.1, envMapIntensity: 0.22 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, -0.001, 1.6 - (SPAN + 8) / 2);
  world.add(floor);
  scene.fog = new THREE.Fog(0x000000, 9, 26);
  scene.environment = ledEnvironment(fa);
}

// What shiny things reflect inside the tunnel: a dark room with a hexagon LED ceiling, white side strips and the
// red floor glow, like the real car-wash photos (the hexagons show up in the car's paint and glass).
function ledEnvironment(floorColor) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x1a2233); // not black: the car's body shape must still read in the reflections
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const R = 0.9, edges = [];
  for (let c = -5; c <= 5; c++) for (let r = -5; r <= 5; r++) {
    const cx = c * R * 1.5, cz = r * Math.sqrt(3) * R + (Math.abs(c) % 2) * (Math.sqrt(3) / 2) * R;
    for (let k = 0; k < 6; k++) {
      const a1 = (k * Math.PI) / 3, a2 = ((k + 1) * Math.PI) / 3;
      edges.push([cx + R * Math.cos(a1), cz + R * Math.sin(a1), cx + R * Math.cos(a2), cz + R * Math.sin(a2)]);
    }
  }
  const hex = new THREE.InstancedMesh(new THREE.BoxGeometry(R * 0.94, 0.07, 0.07), white, edges.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  edges.forEach(([x1, z1, x2, z2], i) => { q.setFromAxisAngle(up, -Math.atan2(z2 - z1, x2 - x1)); hex.setMatrixAt(i, m.compose(new THREE.Vector3((x1 + x2) / 2, 4, (z1 + z2) / 2), q, one)); });
  s.add(hex);
  // The same hexagons on both side walls (what a car's sides and windows reflect).
  for (const side of [-1, 1]) {
    const wall = hex.clone(); wall.rotation.z = side * Math.PI / 2; wall.position.set(-side * 2, 1, 0); s.add(wall); // ceiling plane turned into the walls at x = ∓6
  }
  for (const x of [-6, 6]) for (const y of [1, 2.4]) { const strip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 18), white); strip.position.set(x, y, 0); s.add(strip); }
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ color: new THREE.Color(floorColor).multiplyScalar(0.14) }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = -1.2; s.add(glow);
  return new THREE.PMREMGenerator(renderer).fromScene(s, 0.015).texture;
}

// ------------------------------------------------------------------ post-processing (bloom), off on small screens
let composer = null, bloom = null;
if (!small() && !reduced) {
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.55, 0.55, 0.8));
  composer.addPass(new OutputPass());
}

// ------------------------------------------------------------------ sections → poses
const sections = [...document.querySelectorAll("main > section[data-pose]")].map((el) => ({
  el,
  pose: { ...(POSES[el.dataset.pose] || POSES.hero) },
  colors: (el.dataset.colors || SITE.colors).split(/\s+/).map((c) => new THREE.Color(c)),
  focus: Number(el.dataset.focus || 0),
}));
// Side of the TEXT (data-side, else by language); the object goes opposite. Read live, so a language switch
// on the page (dir changes) moves the object too.
const textSide = (sec) => sec.el.dataset.side || (document.documentElement.dir === "rtl" ? "right" : "left");

const first = sections[0] || { colors: SITE.colors.split(/\s+/).map((c) => new THREE.Color(c)) };
const state = { x: 0, y: 0, s: 1, rays: 1, grid: 0, bokeh: 0.2, cam: 7, a: first.colors[0].clone(), b: first.colors[1].clone(), glow: (first.colors[2] || first.colors[1]).clone() };
function target() {
  // Which section is in the middle of the screen, and how far towards the next one.
  const mid = innerHeight / 2;
  let i = 0;
  for (let k = 0; k < sections.length; k++) if (sections[k].el.getBoundingClientRect().top <= mid) i = k;
  const cur = sections[i], next = sections[Math.min(i + 1, sections.length - 1)];
  const r = cur.el.getBoundingClientRect();
  const t = next === cur ? 0 : ease(clamp01((mid - r.top - r.height * 0.55) / (r.height * 0.45)));
  return { cur, next, t, i };
}
const sideX = (sec) => (textSide(sec) === "right" ? -1 : 1) * sec.pose.x;

let mouseX = 0, mouseY = 0;
addEventListener("pointermove", (e) => { mouseX = e.clientX / innerWidth - 0.5; mouseY = e.clientY / innerHeight - 0.5; }, { passive: true });

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  composer?.setSize(w, h);
}
addEventListener("resize", resize); resize();

const clock = new THREE.Clock();
const TURNTABLE = new URLSearchParams(location.search).has("spin"); // ?spin=1: the car turns slowly (to check it from every side)
const hv = new THREE.Vector3();
function frame() {
  // getDelta() first: getElapsedTime() would reset the clock and make every delta 0 (found by Jarvis, 2026-12-10).
  const dt = Math.min(clock.getDelta() || 0.016, 0.08);
  const time = clock.elapsedTime;
  const { cur, next, t, i } = target();
  const k = reduced ? 1 : 1 - Math.pow(0.0025, dt); // smooth follow, frame-rate independent
  const P = (key) => lerp(cur.pose[key], next.pose[key], t);
  const narrow = stacked();
  // Where the hero object sits and how big it is: beside the text on landscape screens (never wider than its half),
  // centred in the top quarter and as wide as the screen allows when stacked (phones, portrait tablets).
  const halfH = Math.tan((camera.fov * Math.PI) / 360) * state.cam, halfW = halfH * camera.aspect;
  const size = hero.children[0].userData.size || 2.4; // the object's width in scene units at scale 1
  let tx, ty, ts;
  if (narrow) {
    const fit = Math.min((1.45 * halfW) / size, (0.8 * halfH) / (size * 0.45));
    tx = 0; ty = halfH * 0.42; ts = Math.min(P("s"), 1.05) * fit;
  } else {
    tx = lerp(sideX(cur), sideX(next), t) * halfW; ty = P("y") * 2;
    ts = Math.min(P("s"), (0.85 * halfW) / size);
  }
  state.x = lerp(state.x, tx, k); state.y = lerp(state.y, ty, k);
  state.s = lerp(state.s, ts, k);
  for (const key of ["rays", "grid", "bokeh", "cam"]) state[key] = lerp(state[key], P(key), k);
  state.a.lerp(cur.colors[0].clone().lerp(next.colors[0], t), k);
  state.b.lerp(cur.colors[1].clone().lerp(next.colors[1], t), k);
  state.glow.lerp((cur.colors[2] || cur.colors[1]).clone().lerp(next.colors[2] || next.colors[1], t), k);

  bgMat.uniforms.a.value.copy(state.a); bgMat.uniforms.b.value.copy(state.b); bgMat.uniforms.glow.value.copy(state.glow);
  hv.set(state.x, state.y, 0).project(camera);
  bgMat.uniforms.center.value.set(hv.x * 0.5 + 0.5, hv.y * 0.5 + 0.5);
  bgMat.uniforms.time.value = time % 10;

  hero.position.set(state.x, state.y, 0);
  hero.scale.setScalar(state.s);
  const obj = hero.children[0].userData;
  // Distance "driven": follows the scroll smoothly (a car rolls forward as the visitor scrolls down).
  state.travel = lerp(state.travel || 0, (scrollY / innerHeight) * 5, reduced ? 1 : 1 - Math.pow(0.02, dt));
  if (obj.drive) {
    // A car faces the visitor at three quarters and sways a little; its wheels roll with the distance.
    // SITE.spin: the car turns slowly like on a showroom turntable (one turn in about 14 s; scrolling turns it a bit
    // further). Otherwise it faces the visitor at three quarters and sways a little.
    hero.rotation.y = TURNTABLE ? time * 0.5
      : SITE.spin && !reduced ? -Math.PI / 2 + 0.5 + time * 0.45 + (scrollY / innerHeight) * 0.6 + mouseX * 0.35
      : -Math.PI / 2 + 0.5 + mouseX * 0.35 + (reduced ? 0 : Math.sin(time * 0.35) * 0.06);
    for (const w of obj.wheels) w.rotation.z = -state.travel / 0.3;
  } else {
    hero.rotation.y = reduced ? 0.4 : time * 0.35 + mouseX * 0.6 + (scrollY / innerHeight) * 0.9;
  }
  hero.rotation.x = (obj.tilt || 0) + mouseY * (obj.drive ? 0.12 : 0.25);
  hero.traverse((o) => { if (o.userData.spin) o.rotation.y = time * o.userData.spin; });
  if (TUNNEL) {
    // The tunnel sits under the object (same scale) and rolls towards the visitor by the distance driven.
    world.position.set(state.x, state.y + (obj.bottom ?? -0.9) * state.s, 0);
    world.scale.setScalar(state.s);
    gates.forEach((g, n) => {
      g.position.z = 0.9 - ((((n * GAP + state.travel) % SPAN) + SPAN) % SPAN); // the car drives out towards the visitor
      g.userData.mat.opacity = clamp01((0.9 - g.position.z) / 1.4) * clamp01((g.position.z + SPAN) / 3); // fade in far, out at the car
    });
    ceiling.position.z = -(state.travel % HEX_DZ);
    floorTex.offset.y = (state.travel / ((SPAN + 8) / floorTex.repeat.y)) % 1;
    scene.fog.color.copy(state.a);
  }

  rays.position.x = state.x; rays.position.y = state.y;
  rays.rotation.z = reduced ? 0 : time * 0.03;
  // Bright glow colours (cream, gold, mint) get fainter rays, so every palette lands at about the same brightness.
  const lum = 0.2126 * state.glow.r + 0.7152 * state.glow.g + 0.0722 * state.glow.b;
  const rayK = (TUNNEL ? 0.35 : 1) / (1 + lum * 2.2); // in the tunnel the LED gates are the light
  rays.children.forEach((b) => { b.material.color.copy(state.glow); b.material.opacity = rayK * state.rays * b.userData.base * (0.75 + 0.25 * Math.sin(time * 0.7 + b.userData.phase)); });
  if (bloom) bloom.strength = 0.55 / (1 + lum * 1.5);

  const hpos = { x: state.x, y: state.y };
  for (const tile of tiles) {
    const A = tileTarget(cur.pose.tiles, tile, hpos, time, cur.focus), B = tileTarget(next.pose.tiles, tile, hpos, time, next.focus);
    // The tiles' orbit shrinks with the screen: stacked, they stay in the top of the screen around the object;
    // side by side on a narrower landscape screen (tablets), they stay on the object's half, off the text.
    const kx = narrow ? Math.min(1, halfW / 2.9) : Math.min(1, halfW / 4.3), ky = narrow ? Math.min(0.55, halfW / 3.2) : kx;
    if (narrow || kx < 1) for (const T of [A, B]) {
      T.x = hpos.x + (T.x - hpos.x) * kx; T.y = hpos.y + (T.y - hpos.y) * ky;
      T.s *= narrow ? (T.glow ? 0.85 : 0.75) : 0.6 + 0.4 * kx;
    }
    const tk = reduced ? 1 : 1 - Math.pow(0.02, dt);
    tile.position.x = lerp(tile.position.x, lerp(A.x, B.x, t), tk);
    tile.position.y = lerp(tile.position.y, lerp(A.y, B.y, t), tk);
    tile.position.z = lerp(tile.position.z, lerp(A.z, B.z, t), tk);
    tile.scale.setScalar(lerp(tile.scale.x, lerp(A.s, B.s, t), tk));
    tile.rotation.y = lerp(tile.rotation.y, lerp(A.ry, B.ry, t) + mouseX * 0.3, tk);
    tile.rotation.x = lerp(tile.rotation.x, -mouseY * 0.3, tk);
    const halo = tile.userData.halo;
    halo.material.opacity = lerp(halo.material.opacity, lerp(A.glow, B.glow, t) * 0.9, tk);
    halo.material.color.copy(state.glow);
  }

  grid.material.opacity = TUNNEL ? 0 : state.grid * 0.22; grid.material.color.copy(state.glow);
  bokeh.material.opacity = state.bokeh * 0.55;
  bokeh.rotation.z = reduced ? 0 : time * 0.01;
  key.color.copy(state.glow).lerp(new THREE.Color(0xffffff), 0.6);
  rim.color.copy(state.glow);

  camera.position.set(mouseX * 0.4, -mouseY * 0.25, state.cam);
  camera.lookAt(0, 0, 0);
  document.documentElement.style.setProperty("--progress", (scrollY / Math.max(1, document.body.scrollHeight - innerHeight)).toFixed(4));
  document.body.dataset.scene = String(i);
  composer ? composer.render() : renderer.render(scene, camera);
  if (!document.body.dataset.stage) document.body.dataset.stage = "ready"; // for automatic checks
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
