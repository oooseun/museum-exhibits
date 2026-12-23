// The 4-speed gearbox exhibit as a working model: constant-mesh gears, sliding collars, true tooth counts.
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

export const GEARS = [
  { drive: 12, driven: 36, color: 0x1f6fd6 },
  { drive: 18, driven: 30, color: 0x1f9a52 },
  { drive: 24, driven: 24, color: 0xf6cf1f },
  { drive: 30, driven: 18, color: 0xe5471f },
];
const M = 0.1;                       // gear module; every pair adds up to 48 teeth, so the shafts stay parallel
const CENTRES = 48 * M / 2;
const XS = [-3, -1, 1, 3];
const TOP = CENTRES / 2 + 0.35, BOTTOM = TOP - CENTRES;
const WIDTH = 0.62;

function gearShape(n) {
  const rp = n * M / 2, ra = rp + M * 0.95, rf = rp - M * 1.15, step = Math.PI * 2 / n, s = new THREE.Shape();
  for (let i = 0; i < n; i++) {
    const c = i * step;
    const pts = [[rf, -0.31], [rp, -0.235], [ra, -0.12], [ra, 0.12], [rp, 0.235], [rf, 0.31]];
    pts.forEach(([r, k], j) => {
      const a = c + k * step, x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0 && j === 0) s.moveTo(x, y); else s.lineTo(x, y);
    });
  }
  s.closePath();
  if (n >= 24) {                      // lightening holes make the turning easy to see
    const holes = 5, rh = (rf - 0.42) * 0.3, rc = 0.42 + (rf - 0.42) * 0.5;
    for (let i = 0; i < holes; i++) {
      const a = i * Math.PI * 2 / holes, h = new THREE.Path();
      h.absarc(Math.cos(a) * rc, Math.sin(a) * rc, rh, 0, Math.PI * 2, true);
      s.holes.push(h);
    }
  }
  return s;
}

export function createGearbox(canvas, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!opts.still });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;
  const sun = new THREE.DirectionalLight(0xffffff, 2.0);
  sun.position.set(8, 8, 7); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  scene.add(sun);

  const mat = (color, rough = 0.5, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  const steel = mat(0xc9ced6, 0.28, 0.9), dark = mat(0x3a3650, 0.5, 0.2), wood = mat(0xe3bd84, 0.7), orange = mat(0xf26a1b, 0.35);
  const add = (geo, m, parent = scene, shadow = true) => {
    const o = new THREE.Mesh(geo, m); o.castShadow = shadow; o.receiveShadow = true; parent.add(o); return o;
  };
  // Everything that turns lives in an "axle": local z runs along the shaft.
  const axle = (x, y) => {
    const g = new THREE.Group(); g.position.set(x, y, 0); g.rotation.y = Math.PI / 2; scene.add(g);
    const spin = new THREE.Group(); g.add(spin); return { g, spin };
  };
  const cyl = (r, len, m, parent, z = 0, seg = 40) => {
    const o = add(new THREE.CylinderGeometry(r, r, len, seg), m, parent); o.rotation.x = Math.PI / 2; o.position.z = z; return o;
  };

  const input = axle(0, TOP), output = axle(0, BOTTOM);
  cyl(0.17, 10.3, steel, input.spin, -0.45);
  cyl(0.17, 11.2, steel, output.spin, 0.75);

  const mats = [], driven = [];
  GEARS.forEach((g, i) => {
    const m = mat(g.color, 0.42); mats.push(m);
    const make = (n) => {
      const geo = new THREE.ExtrudeGeometry(gearShape(n), { depth: WIDTH - 0.06, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.03, bevelSegments: 1, curveSegments: 20 });
      geo.translate(0, 0, -(WIDTH - 0.06) / 2); return geo;
    };
    const a = add(make(g.drive), m, input.spin); a.position.z = XS[i]; a.rotation.z = 0;
    const ax = axle(XS[i], BOTTOM); add(make(g.driven), m, ax.spin); cyl(0.33, WIDTH + 0.16, dark, ax.spin);
    driven.push(ax.spin);
    cyl(0.3, WIDTH + 0.16, dark, input.spin, XS[i]);
  });
  // Sliding collars lock one driven gear to the output shaft at a time.
  const collars = [-2, 2].map((x) => {
    const c = new THREE.Group(); c.position.z = x; output.spin.add(c);
    cyl(0.42, 0.3, orange, c); cyl(0.5, 0.1, orange, c, -0.1); cyl(0.5, 0.1, orange, c, 0.1);
    for (let k = 0; k < 6; k++) {
      const t = add(new THREE.BoxGeometry(0.12, 0.12, 0.5), steel, c), a = k * Math.PI / 3;
      t.position.set(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0);
    }
    return c;
  });

  // Crank on the input shaft.
  const crank = new THREE.Group(); crank.position.z = -5.5; input.spin.add(crank);
  cyl(0.34, 0.3, steel, crank);
  const arm = add(new THREE.BoxGeometry(0.3, 1.5, 0.2), steel, crank); arm.position.y = 0.72;
  cyl(0.1, 0.8, steel, crank, -0.4).position.y = 1.4;
  const knob = add(new THREE.SphereGeometry(0.4, 32, 24), orange, crank); knob.position.set(0, 1.4, -0.85);

  // Pinwheel on the output shaft.
  const wheel = new THREE.Group(); wheel.position.z = 6.25; output.spin.add(wheel);
  const R = 1.95, colors = [0xe5471f, 0xf6cf1f, 0x1f9a52, 0x1f6fd6];
  for (let i = 0; i < 8; i++) {
    const s = new THREE.Shape(), a0 = i * Math.PI / 4, n = 14, twist = 0.75;
    s.moveTo(0, 0);
    for (let k = 1; k <= n; k++) { const t = k / n, a = a0 + twist * t; s.lineTo(Math.cos(a) * R * t, Math.sin(a) * R * t); }
    for (let k = 1; k <= n; k++) { const a = a0 + twist + k / n * Math.PI / 4; s.lineTo(Math.cos(a) * R, Math.sin(a) * R); }
    for (let k = n - 1; k >= 1; k--) { const t = k / n, a = a0 + Math.PI / 4 + twist * t; s.lineTo(Math.cos(a) * R * t, Math.sin(a) * R * t); }
    const p = add(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }), mat(i % 2 ? 0xffffff : colors[i / 2], 0.45), wheel);
    p.position.z = 0;
  }
  const rim = add(new THREE.TorusGeometry(R, 0.1, 16, 96), steel, wheel); rim.position.z = 0.05;
  cyl(0.28, 0.3, dark, wheel, 0.06);
  const dot = cyl(0.17, 0.06, mat(0x1b1440, 0.5), wheel, 0.12); dot.position.x = 0; dot.position.y = R - 0.42;

  // Clear closed box, metal posts, birch table.
  const L = 9, H = 6.7, D = 4.1, cy = 0.22;
  const glass = new THREE.MeshStandardMaterial({ color: 0xdfefff, transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0, depthWrite: false, side: THREE.DoubleSide });
  const box = add(new THREE.BoxGeometry(L, H, D), glass, scene, false); box.position.y = cy; box.receiveShadow = false; box.renderOrder = 5;
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const p = add(new THREE.CylinderGeometry(0.11, 0.11, H, 20), steel); p.position.set(x * L / 2, cy, z * D / 2);
  }
  for (const y of [-1, 1]) for (const z of [-1, 1]) {
    const p = add(new THREE.CylinderGeometry(0.07, 0.07, L, 16), steel); p.rotation.z = Math.PI / 2; p.position.set(0, cy + y * H / 2, z * D / 2);
  }
  for (const y of [-1, 1]) for (const x of [-1, 1]) {
    const p = add(new THREE.CylinderGeometry(0.07, 0.07, D, 16), steel); p.rotation.x = Math.PI / 2; p.position.set(x * L / 2, cy + y * H / 2, 0);
  }
  [[TOP, -1], [BOTTOM, -1], [TOP, 1], [BOTTOM, 1]].forEach(([y, s]) => {
    const b = add(new THREE.CylinderGeometry(0.36, 0.36, 0.22, 32), dark); b.rotation.z = Math.PI / 2; b.position.set(s * L / 2, y, 0);
  });
  const slab = new THREE.Shape(), sw = 7.3, sd = 2.9, sr = 1;
  slab.moveTo(-sw + sr, -sd); slab.lineTo(sw - sr, -sd); slab.absarc(sw - sr, -sd + sr, sr, -Math.PI / 2, 0); slab.lineTo(sw, sd - sr);
  slab.absarc(sw - sr, sd - sr, sr, 0, Math.PI / 2); slab.lineTo(-sw + sr, sd); slab.absarc(-sw + sr, sd - sr, sr, Math.PI / 2, Math.PI);
  slab.lineTo(-sw, -sd + sr); slab.absarc(-sw + sr, -sd + sr, sr, Math.PI, Math.PI * 1.5);
  const top = add(new THREE.ExtrudeGeometry(slab, { depth: 0.35, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3 }), wood);
  top.rotation.x = Math.PI / 2; top.position.set(0.3, cy - H / 2 - 0.06, 0.35);

  const camera = new THREE.PerspectiveCamera(17, 1.5, 0.1, 100);
  const az = 0.56, el = 0.2;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setPixelRatio(opts.still ? 1 : Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const halfV = Math.tan(camera.fov * Math.PI / 360), need = Math.max(5.2 / halfV, 6.9 / (halfV * camera.aspect));
    const t = new THREE.Vector3(0.35, cy - 0.6, 0);
    camera.position.set(t.x + Math.sin(az) * Math.cos(el) * need, t.y + Math.sin(el) * need, t.z + Math.cos(az) * Math.cos(el) * need);
    camera.lookAt(t); camera.updateProjectionMatrix();
  }

  let gear = 0, crankA = 0, outA = 0, ratio = GEARS[0].drive / GEARS[0].driven;
  const slide = [-2.3, 2];
  function setGear(i) { gear = i; }
  function advance(da, dt) {
    const target = GEARS[gear].drive / GEARS[gear].driven;
    ratio += (target - ratio) * Math.min(1, dt * 7);
    crankA += da; outA += da * ratio;
    const goal = [gear === 0 ? -2.36 : gear === 1 ? -1.64 : -2, gear === 2 ? 1.64 : gear === 3 ? 2.36 : 2];
    collars.forEach((c, k) => { slide[k] += (goal[k] - slide[k]) * Math.min(1, dt * 9); c.position.z = slide[k]; });
    input.spin.rotation.z = -Math.PI / 2 - crankA;
    GEARS.forEach((g, i) => { driven[i].rotation.z = Math.PI / 2 + Math.PI / g.driven + crankA * g.drive / g.driven; });
    output.spin.rotation.z = outA;
    mats.forEach((m, i) => {
      const on = i === gear ? 1 : 0; m.userData.k = (m.userData.k ?? on) + (on - (m.userData.k ?? on)) * Math.min(1, dt * 8);
      m.color.setHex(GEARS[i].color).lerp(new THREE.Color(0xb9bccb), opts.allColour ? 0 : (1 - m.userData.k) * 0.72);
    });
  }
  const render = () => renderer.render(scene, camera);
  resize(); advance(0, 1); render();
  return { setGear, advance, render, resize, turns: () => [crankA / (Math.PI * 2), outA / (Math.PI * 2)] };
}
