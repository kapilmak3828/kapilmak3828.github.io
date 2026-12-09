/* =========================================================
   Deep dive — after the camera reaches the laptop screen it
   keeps going: through the pixels, down a circuit-board bus
   with data racing along the traces, past chips, into the CPU
   whose cores flash at full speed — then a flash into Agent K.
   Scroll drives the journey; the hardware never stops working.
   ========================================================= */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export function initDeepDive({ host, reduceMotion }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'deep-gl';
  canvas.setAttribute('aria-hidden', 'true');
  const hud = document.createElement('div');
  hud.className = 'deep-hud';
  hud.setAttribute('aria-hidden', 'true');
  hud.innerHTML = `
    <p class="dh-k" id="dhStage">Entering the display</p>
    <div class="dh-row"><span>Clock</span><b id="dhClock">0.00 GHz</b></div>
    <div class="dh-row"><span>Cores</span><b id="dhCores">0 / 8</b></div>
    <div class="dh-row"><span>Ops / s</span><b id="dhOps">0</b></div>`;
  const flashEl = document.createElement('div');
  flashEl.className = 'deep-flash';
  host.append(canvas, hud, flashEl);
  const $ = (id) => hud.querySelector(id);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const BG = new THREE.Color('#02060c');
  const scene = new THREE.Scene();
  scene.background = BG;
  scene.fog = new THREE.FogExp2(BG, 0.035);
  const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 220);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 1.1, 0.55, 0.15);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  /* ---------- 1. the screen's sub-pixels, right in front of the lens ---------- */
  const pixTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, 64, 64);
    [['#ff2a4a', 4], ['#27ff6a', 24], ['#2a7bff', 44]].forEach(([col, px]) => {
      x.fillStyle = col; x.beginPath(); x.roundRect(px, 6, 16, 52, 6); x.fill();
    });
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  })();
  const pixels = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshBasicMaterial({ map: pixTex, transparent: true, toneMapped: false }));
  pixels.position.z = -1.2;
  scene.add(pixels);

  /* ---------- 2. the bus: a long tunnel lined with circuit board ---------- */
  const LEN = 170;
  function circuitTexture(seed, hue) {
    const S = 1024;
    const c = document.createElement('canvas'); c.width = c.height = S;
    const x = c.getContext('2d');
    let r = seed;
    const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
    x.fillStyle = '#03101a'; x.fillRect(0, 0, S, S);
    // faint grid
    x.strokeStyle = 'rgba(40,120,170,.08)'; x.lineWidth = 1;
    for (let i = 0; i < S; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, S); x.moveTo(0, i); x.lineTo(S, i); x.stroke(); }
    // traces: manhattan routes with 45° jogs, pads at the ends
    for (let n = 0; n < 150; n++) {
      let px = Math.round(rnd() * 32) * 32, py = Math.round(rnd() * 32) * 32;
      const bright = rnd() < 0.25;
      x.strokeStyle = bright ? `hsla(${hue},100%,62%,.95)` : `hsla(${hue},80%,45%,.45)`;
      x.lineWidth = bright ? 3 : 2;
      x.beginPath(); x.moveTo(px, py);
      const steps = 2 + Math.floor(rnd() * 4);
      for (let s = 0; s < steps; s++) {
        const len = (2 + Math.floor(rnd() * 8)) * 32;
        const dir = Math.floor(rnd() * 4);
        if (rnd() < 0.3) { const d = 32 * (rnd() < 0.5 ? -1 : 1); px += d; py += Math.abs(d); }
        else if (dir === 0) px += len; else if (dir === 1) px -= len; else if (dir === 2) py += len; else py -= len;
        x.lineTo(px, py);
      }
      x.stroke();
      x.fillStyle = x.strokeStyle;
      x.beginPath(); x.arc(px, py, bright ? 6 : 4, 0, Math.PI * 2); x.fill();
    }
    // small chips
    for (let n = 0; n < 14; n++) {
      const cx = Math.round(rnd() * 30) * 32, cy = Math.round(rnd() * 30) * 32, w = 64 + Math.floor(rnd() * 3) * 32;
      x.fillStyle = '#0a1622'; x.fillRect(cx, cy, w, w * 0.6);
      x.strokeStyle = `hsla(${hue},90%,60%,.6)`; x.lineWidth = 2; x.strokeRect(cx, cy, w, w * 0.6);
      x.fillStyle = `hsla(${hue},90%,70%,.7)`;
      for (let k = 6; k < w - 4; k += 10) { x.fillRect(cx + k, cy - 6, 4, 6); x.fillRect(cx + k, cy + w * 0.6, 4, 6); }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }
  const tunnel = new THREE.Group();
  scene.add(tunnel);
  const WALL = 3.2;
  [
    { rot: [-Math.PI / 2, 0, 0], pos: [0, -WALL, 0], hue: 190, seed: 7 },     // floor
    { rot: [Math.PI / 2, 0, 0], pos: [0, WALL, 0], hue: 260, seed: 13 },      // ceiling
    { rot: [0, Math.PI / 2, 0], pos: [-WALL, 0, 0], hue: 205, seed: 29 },     // left wall
    { rot: [0, -Math.PI / 2, 0], pos: [WALL, 0, 0], hue: 230, seed: 41 },     // right wall
  ].forEach((f) => {
    const tex = circuitTexture(f.seed, f.hue);
    tex.repeat.set(1, LEN / (WALL * 2));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(WALL * 2, LEN), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    m.rotation.set(...f.rot);
    m.position.set(f.pos[0], f.pos[1], -LEN / 2 + 4);
    // planes are made along Y; turn floor/ceiling so their length runs down -z
    if (f.rot[1] !== 0) { m.rotation.set(0, f.rot[1], 0); m.rotateZ(Math.PI / 2); }
    tunnel.add(m);
  });

  // components standing on the floor and hanging from the ceiling
  const chipGeo = new THREE.BoxGeometry(1, 1, 1);
  const chipMat = new THREE.MeshStandardMaterial({ color: '#0b1826', metalness: 0.7, roughness: 0.35, emissive: '#0a3550', emissiveIntensity: 0.6 });
  const CHIPS = 70;
  const chips = new THREE.InstancedMesh(chipGeo, chipMat, CHIPS);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v4 = new THREE.Vector3(), s4 = new THREE.Vector3();
  for (let i = 0; i < CHIPS; i++) {
    const up = i % 2 ? 1 : -1;
    const w = 0.5 + Math.random() * 1.1, h = 0.15 + Math.random() * 0.35, d = 0.5 + Math.random() * 1.4;
    v4.set((Math.random() < 0.5 ? -1 : 1) * (1 + Math.random() * 1.7), up * (WALL - h / 2), -5 - Math.random() * (LEN - 20));
    s4.set(w, h, d);
    chips.setMatrixAt(i, m4.compose(v4, q4.identity(), s4));
  }
  void chips;   // components are painted on the walls; 3D boxes read as holes
  scene.add(new THREE.HemisphereLight('#7fd6ff', '#140a30', 1.4));
  const camLight = new THREE.PointLight('#5fd8ff', 30, 14, 2);
  scene.add(camLight);

  // data packets racing along the lanes
  const PACKETS = 260;
  const packets = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), PACKETS);
  const pk = Array.from({ length: PACKETS }, (_, i) => {
    const face = i % 4;
    const lane = (Math.round((Math.random() * 2 - 1) * 8) / 8) * (WALL - 0.3);
    const col = new THREE.Color().setHSL([0.53, 0.75, 0.58, 0.62][face], 1, 0.6 + Math.random() * 0.15);
    packets.setColorAt(i, col);
    return { face, lane, z: -Math.random() * LEN, speed: 18 + Math.random() * 30, len: 0.6 + Math.random() * 2.2 };
  });
  packets.instanceColor.needsUpdate = true;
  scene.add(packets);

  /* ---------- 3. the CPU at the end of the bus ---------- */
  const CPU_Z = -LEN + 6;
  const cpu = new THREE.Group();
  cpu.position.z = CPU_Z;
  scene.add(cpu);
  const die = new THREE.Mesh(new THREE.BoxGeometry(6.2, 6.2, 0.3), new THREE.MeshStandardMaterial({ color: '#0c1420', metalness: 0.9, roughness: 0.25, emissive: '#06223a', emissiveIntensity: 0.8 }));
  cpu.add(die);
  const CORES = 8;
  const coreMeshes = [];
  for (let i = 0; i < CORES; i++) {
    const cx = (i % 4) - 1.5, cy = i < 4 ? 0.9 : -0.9;
    const core = new THREE.Group();
    core.position.set(cx * 1.35, cy * 1.25, 0.2);
    // each core is a grid of execution units that flicker
    const units = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.2, 0.06), new THREE.MeshBasicMaterial({ toneMapped: false }), 16);
    for (let u = 0; u < 16; u++) {
      v4.set(((u % 4) - 1.5) * 0.25, (Math.floor(u / 4) - 1.5) * 0.25, 0);
      units.setMatrixAt(u, m4.compose(v4, q4.identity(), s4.set(1, 1, 1)));
      units.setColorAt(u, new THREE.Color('#0a2a40'));
    }
    const frame = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshBasicMaterial({ color: '#1ec8ff', transparent: true, opacity: 0.15, toneMapped: false }));
    frame.position.z = -0.02;
    core.add(frame, units);
    cpu.add(core);
    coreMeshes.push({ units, frame, on: 0 });
  }
  // the heart of it: Agent K's core in the middle of the die
  const heart = new THREE.Mesh(new THREE.CircleGeometry(0.45, 48), new THREE.MeshBasicMaterial({ color: '#bff4ff', toneMapped: false }));
  heart.position.z = 0.25;
  cpu.add(heart);
  // pins around the die
  const pins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.5, 0.05), new THREE.MeshStandardMaterial({ color: '#c9a44a', metalness: 1, roughness: 0.3, emissive: '#3a2a08' }), 4 * 24);
  let pi = 0;
  for (let side = 0; side < 4; side++) for (let k = 0; k < 24; k++) {
    const o = (k - 11.5) * 0.25;
    const a = side * Math.PI / 2;
    v4.set(Math.cos(a) * 3.35 - Math.sin(a) * o, Math.sin(a) * 3.35 + Math.cos(a) * o, 0);
    q4.setFromAxisAngle(new THREE.Vector3(0, 0, 1), a + Math.PI / 2);
    pins.setMatrixAt(pi++, m4.compose(v4, q4, s4.set(1, 1, 1)));
  }
  cpu.add(pins);

  /* ---------- layout ---------- */
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  /* ---------- render ---------- */
  let progress = 0, enter = 0;   // progress: journey 0→1, enter: crossfade from the laptop
  const clock = new THREE.Clock();
  let last = 0, smoothP = 0;
  const lerp = THREE.MathUtils.lerp;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => t * t * (3 - 2 * t);
  const unitCol = new THREE.Color();
  const stages = [[0, 'Entering the display'], [0.14, 'Sub-pixels → logic board'], [0.3, 'Riding the data bus'], [0.66, 'Approaching the CPU'], [0.84, 'Cores at full speed'], [0.95, 'Booting Agent K']];
  let lastStage = '';

  function setProgress(p, e) { progress = p; enter = e; }

  function frame() {
    requestAnimationFrame(frame);
    const visible = enter > 0.001 && progress < 1;
    canvas.style.opacity = String(enter);
    hud.style.opacity = String(clamp(enter * 2 - 1) * clamp((0.97 - progress) / 0.05) * (progress > 0.02 ? 1 : 0));
    const fl = clamp((progress - 0.9) / 0.07) * (1 - clamp((progress - 0.97) / 0.03));
    flashEl.style.opacity = String(fl);
    if (!visible) { last = clock.getElapsedTime(); return; }
    const t = clock.getElapsedTime();
    const dt = Math.min(0.05, t - last); last = t;
    smoothP += (progress - smoothP) * (reduceMotion ? 1 : 0.12);
    const p = smoothP;

    // camera: through the pixels, down the bus, then dive into the CPU's heart
    const travel = ease(clamp(p / 0.86));
    let z = lerp(0, CPU_Z + 9, travel);
    const dive = ease(clamp((p - 0.84) / 0.16));
    z = lerp(z, CPU_Z + 0.6, dive);
    camera.position.set(Math.sin(t * 0.7) * 0.25 * (1 - dive), Math.cos(t * 0.5) * 0.15 * (1 - dive), z);
    camera.lookAt(0, 0, z - 10);
    camera.rotation.z = Math.sin(p * 9) * 0.12 * (1 - dive);
    camera.fov = 70 + Math.sin(Math.PI * clamp(p / 0.86)) * 22 - dive * 25;   // speed stretch
    camera.updateProjectionMatrix();
    camLight.position.copy(camera.position);

    // sub-pixel layer opens up as we pass through it
    const pix = clamp(1 - p / 0.12);
    pixels.visible = pix > 0.01;
    pixels.material.opacity = pix;
    pixTex.repeat.set(lerp(140, 18, clamp(p / 0.12)), lerp(90, 12, clamp(p / 0.12)));
    pixTex.offset.set(-pixTex.repeat.x / 2, -pixTex.repeat.y / 2);

    // packets: always racing, faster the deeper we go
    const rush = 1 + travel * 2.5;
    pk.forEach((d, i) => {
      d.z += d.speed * rush * dt;
      if (d.z > camera.position.z + 2) d.z -= LEN;
      const off = WALL - 0.02;
      if (d.face === 0) v4.set(d.lane, -off, d.z);
      else if (d.face === 1) v4.set(d.lane, off, d.z);
      else if (d.face === 2) v4.set(-off, d.lane, d.z);
      else v4.set(off, d.lane, d.z);
      s4.set(1, 1, d.len * (1 + travel * 2));
      packets.setMatrixAt(i, m4.compose(v4, q4.identity(), s4));
    });
    packets.instanceMatrix.needsUpdate = true;

    // the CPU: cores light up one by one, then everything runs flat out
    const near = clamp((p - 0.6) / 0.3);
    coreMeshes.forEach((c, i) => {
      const lit = near * CORES > i ? 1 : 0;
      c.on += (lit - c.on) * 0.2;
      c.frame.material.opacity = 0.1 + c.on * 0.6;
      for (let u = 0; u < 16; u++) {
        const busy = c.on * (Math.random() < 0.35 + near * 0.5 ? 1 : 0.15);
        unitCol.setHSL(0.52 + (u % 3) * 0.05, 1, 0.12 + busy * 0.55);
        c.units.setColorAt(u, unitCol);
      }
      c.units.instanceColor.needsUpdate = true;
    });
    heart.scale.setScalar(1 + Math.sin(t * 20) * 0.08 * near + dive * 2);
    bloom.strength = 0.9 + near * 0.25 + dive * 1.2;

    // HUD numbers
    const ghz = (0.8 + travel * 3.4 + near * 0.6 + Math.sin(t * 8) * 0.03).toFixed(2);
    $('#dhClock').textContent = `${ghz} GHz`;
    $('#dhCores').textContent = `${Math.round(near * CORES)} / ${CORES}`;
    $('#dhOps').textContent = Math.round((travel * 4.1e9 + near * 9e9) * (0.97 + Math.random() * 0.06)).toLocaleString('en-US');
    const stage = [...stages].reverse().find(([s]) => p >= s)[1];
    if (stage !== lastStage) { lastStage = stage; $('#dhStage').textContent = stage; }

    composer.render();
  }
  frame();

  return { setProgress };
}
