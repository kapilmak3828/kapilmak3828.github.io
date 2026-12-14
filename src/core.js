/* =========================================================
   KIRA: Kapil's assistant, as a minimal 3D agent.
   A glossy orb with two soft eyes and a thin ring of light.
   - the eyes blink, and the whole agent turns to follow you
   - listening: eyes open wide, the ring breathes
   - thinking: eyes narrow and scan side to side, the ring spins
   - talking: eyes bounce with the words
   - tool call: the ring flashes
   In the hero it stands beside Kapil's name; scrolling glides it
   down into the corner where it waits (main.js scrubs that move).
   ========================================================= */
import * as THREE from 'three';
import gsap from 'gsap';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const LOOK = {
  dark: { body: '#050506', rough: 0.3, coat: 0.6, eye: '#eaf3ff', ring: '#ffffff', ringOp: 0.55, floor: '#ffffff', floorOp: 0.05 },
  light: { body: '#f4f4f6', rough: 0.28, coat: 0.7, eye: '#1d1d1f', ring: '#1d1d1f', ringOp: 0.35, floor: '#000000', floorOp: 0.16 },
};
const MOODS = {
  idle: { open: 1, scan: 0, spin: 0.25, glow: 0 },
  listen: { open: 1.2, scan: 0, spin: 0.4, glow: 0.5 },
  think: { open: 0.45, scan: 1, spin: 2.2, glow: 1 },
  talk: { open: 0.95, scan: 0, spin: 0.6, glow: 0.4 },
};

export function initCore({ reduceMotion }) {
  const canvas = document.createElement('canvas');
  canvas.id = 'core-gl';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 8);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.55, 0.35, 0.92));
  composer.addPass(new OutputPass());

  let theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
  const mobile = () => innerWidth < 760;
  const key = new THREE.DirectionalLight('#ffffff', 0.9); key.position.set(-3, 4, 5);
  scene.add(key);

  const rig = new THREE.Group();   // screen position + scale
  const head = new THREE.Group();  // turns to look at you
  rig.add(head); scene.add(rig);

  /* ---------- body: one glossy orb ---------- */
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: LOOK.dark.body, metalness: 0.05, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04 });
  head.add(new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), bodyMat));

  /* ---------- eyes: two soft capsules on the face ---------- */
  const eyeMat = new THREE.MeshBasicMaterial({ color: LOOK.dark.eye, toneMapped: false });
  const eyeGeo = new THREE.CapsuleGeometry(0.075, 0.13, 8, 16);
  const eyes = [-1, 1].map((side) => {
    const holder = new THREE.Group();
    const x = side * 0.3, y = 0.1;
    holder.position.set(x, y, Math.sqrt(1 - x * x - y * y) + 0.004);
    holder.lookAt(holder.position.clone().multiplyScalar(2));
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.scale.z = 0.25;
    holder.add(eye);
    head.add(holder);
    return { holder, eye, base: holder.position.clone() };
  });

  /* ---------- burst: KIRA breaks into glossy balls, then pulls itself back together.
     Every click breaks it into more, smaller balls. ---------- */
  const LEVELS = [
    { n: 18, r: 0.3 }, { n: 42, r: 0.2 }, { n: 90, r: 0.14 }, { n: 170, r: 0.1 }, { n: 280, r: 0.075 }, { n: 420, r: 0.055 },
  ];
  const MAXB = 420;
  const ballMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: 0.05, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05 });
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 16), ballMat, MAXB);
  balls.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  balls.frustumCulled = false;
  balls.visible = false;
  for (let i = 0; i < MAXB; i++) balls.setColorAt(i, new THREE.Color('#000'));
  rig.add(balls);
  const bs = { active: false, t: 0, g: 0, level: 0, n: 0, data: [] };
  const form = { v: 1 }, eyeK = { v: 1 };
  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
  let burstTl = null;
  function burst({ fast = false, onDone } = {}) {
    flash = 1;
    if (reduceMotion) { onDone?.(); return; }
    const { n, r } = LEVELS[Math.min(bs.level, LEVELS.length - 1)];
    bs.level++;
    bs.n = n;
    balls.count = n;
    const L = LOOK[theme];
    const body = new THREE.Color(L.body), glow = new THREE.Color(L.eye);
    const golden = Math.PI * (3 - Math.sqrt(5));
    bs.data = Array.from({ length: n }, (_, i) => {
      // home: spread evenly over the orb's surface (a Fibonacci sphere)
      const yy = 1 - (i + 0.5) / n * 2, rad = Math.sqrt(1 - yy * yy), th = i * golden;
      const home = new THREE.Vector3(Math.cos(th) * rad, yy, Math.sin(th) * rad).multiplyScalar(1 - r * 0.55);
      const dir = home.clone().normalize();
      const out = dir.multiplyScalar(1.6 + Math.random() * 2)
        .add(new THREE.Vector3((Math.random() - 0.5) * 1.4, (Math.random() - 0.35) * 1.2, (Math.random() - 0.5) * 1.4));
      balls.setColorAt(i, Math.random() < 0.16 ? glow : body);
      return { home, out, d: Math.random() * 0.35, size: r * (0.7 + Math.random() * 0.6), ph: Math.random() * 6.28 };
    });
    balls.instanceColor.needsUpdate = true;
    burstTl?.kill();
    bs.t = 0; bs.g = 0; bs.active = true;
    balls.visible = true; head.visible = false; form.v = 0.001; eyeK.v = 0;
    burstTl = gsap.timeline()
      .to(bs, { t: 1, duration: fast ? 0.8 : 1.05, ease: 'power3.out' })
      .to(bs, { g: 1, duration: fast ? 0.95 : 1.7, ease: 'power2.inOut' }, fast ? '+=0.05' : '+=0.45')
      .add(() => {
        bs.active = false; balls.visible = false; head.visible = true;
        flash = 0.6;
        ripple(0.22);
        gsap.fromTo(form, { v: form.v }, { v: 1, duration: 1.1, ease: 'elastic.out(1, 0.45)' });
        // KIRA wakes: eyes open with a little spring, then a blink a beat later
        gsap.fromTo(eyeK, { v: 0 }, { v: 1, duration: 0.55, delay: 0.25, ease: 'back.out(2.2)' });
        nextBlink = 1.1;
      })
      .add(() => onDone?.(), fast ? '+=0.2' : '+=0.55');
  }

  /* ---------- the ring of light ---------- */
  const ringMat = new THREE.MeshBasicMaterial({ color: LOOK.dark.ring, transparent: true, opacity: LOOK.dark.ringOp, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.34, 0.008, 12, 220), ringMat);
  const ringTilt = new THREE.Group();
  ringTilt.rotation.set(1.22, 0, 0.18);
  ringTilt.add(ring);
  rig.add(ringTilt);
  // a small bead of light that runs around the ring
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), new THREE.MeshBasicMaterial({ color: LOOK.dark.eye, toneMapped: false }));
  ring.add(bead);

  /* ---------- wake ripples: rings of light that pulse out when you click KIRA ---------- */
  const ripples = [0, 1, 2].map(() => {
    const mat = new THREE.MeshBasicMaterial({ color: '#cfe3ff', transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
    const r = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.008, 12, 200), mat);
    rig.add(r);
    return r;
  });

  /* ---------- a soft floor glow/shadow to ground it ---------- */
  const floorTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const floorMat = new THREE.MeshBasicMaterial({ map: floorTex, transparent: true, depthWrite: false, color: LOOK.dark.floor, opacity: LOOK.dark.floorOp });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), floorMat);
  floor.position.y = -1.5;
  rig.add(floor);

  /* ---------- poses ---------- */
  // the hero pose is scrubbed by main.js (story); other scenes use views
  const story = { x: 0.5, y: 0.02, s: 0.78 };
  const DOCK = { x: 0.91, y: -0.74, s: 0.17 };
  const VIEWS = {
    boot: { x: 0, y: 0.05, s: 0.7 },
    dock: DOCK,
    contact: { x: 0.84, y: 0.04, s: 0.3 },
  };
  const MOBILE = { boot: { s: 0.55 }, dock: { x: 0.76, y: -0.82, s: 0.17 }, contact: { x: 0.72, y: -0.74, s: 0.22 } };
  const viewPose = { ...VIEWS.boot };
  const mix = { w: 0 };
  let viewName = 'boot';
  function setView(name, dur = 1.4) {
    if (name !== 'hero' && name !== 'boot' && name !== 'contact') name = 'dock';
    viewName = name;
    const d = reduceMotion ? 0 : dur;
    if (name === 'hero') { gsap.to(mix, { w: 1, duration: d, ease: 'expo.inOut', overwrite: true }); return; }
    gsap.to(viewPose, { ...VIEWS[name], ...(mobile() ? MOBILE[name] : null), duration: d, ease: 'expo.inOut', overwrite: true });
    gsap.to(mix, { w: 0, duration: d, ease: 'expo.inOut', overwrite: true });
  }

  /* ---------- chat: KIRA floats beside the open panel, listening ---------- */
  const CHAT = { x: -0.32, y: 0.02, s: 0.62 };
  const chat = { w: 0 };
  function setChat(on) {
    gsap.to(chat, { w: on ? 1 : 0, duration: reduceMotion ? 0 : 1.2, ease: 'expo.inOut', overwrite: true });
    setMood(on ? 'listen' : 'idle');
  }
  let hover = 0, hoverT = 0;
  function setHover(on) { hoverT = on ? 1 : 0; }

  function ripple(strength = 0.7) {
    ripples.forEach((r, i) => {
      gsap.fromTo(r.scale, { x: 1, y: 1, z: 1 }, { x: 2.2, y: 2.2, z: 2.2, duration: 1.3, ease: 'expo.out', delay: i * 0.14 });
      gsap.fromTo(r.material, { opacity: strength }, { opacity: 0, duration: 1.3, ease: 'power2.out', delay: i * 0.14 });
    });
  }
  /* ---------- wake: a Siri-like pulse, then the panel opens (caller decides) ---------- */
  const pop = { v: 0 };
  function summon() {
    flash = 1;
    setMood('listen');
    if (reduceMotion) return;
    gsap.fromTo(pop, { v: 0 }, { v: 1, duration: 0.25, ease: 'power2.out', yoyo: true, repeat: 1 });
    gsap.to(pop, { v: 0, duration: 0.9, ease: 'elastic.out(1, 0.35)', delay: 0.5 });
    ripple();
  }

  /* ---------- mood ---------- */
  const m = { ...MOODS.idle };
  function setMood(name) { gsap.to(m, { ...(MOODS[name] || MOODS.idle), duration: 0.5, ease: 'power2.out', overwrite: true }); }
  let talk = 0, flash = 0;
  function talkPulse() { talk = Math.min(1, talk + 0.5); }
  function toolCall() { flash = 1; }

  /* ---------- boot: the orb forms, then KIRA opens its eyes ---------- */
  const boot = { v: reduceMotion ? 1 : 0 };
  function setBoot(p) { boot.v = p; }

  /* ---------- theme ---------- */
  function setTheme(name) {
    theme = name;
    const L = LOOK[name];
    bodyMat.color.set(L.body); bodyMat.roughness = L.rough; bodyMat.clearcoat = L.coat;
    ballMat.roughness = L.rough;
    eyeMat.color.set(L.eye); bead.material.color.set(L.eye);
    ringMat.color.set(L.ring); ringMat.opacity = L.ringOp;
    floorMat.color.set(L.floor); floorMat.opacity = L.floorOp;
    scene.environmentIntensity = name === 'light' ? 0.8 : 0.22;
  }
  setTheme(theme);

  /* ---------- size ---------- */
  let W = 1, H = 1;
  function resize() {
    W = innerWidth; H = innerHeight;
    renderer.setSize(W, H, false);
    composer.setSize(W, H);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    if (viewName !== 'hero') setView(viewName, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  window.addEventListener('pointermove', (e) => { pointer.x = e.clientX / W * 2 - 1; pointer.y = -(e.clientY / H * 2 - 1); });
  function setScrollVelocity() {}

  /* ---------- frame ---------- */
  let running = true, lastT = performance.now(), t = 0;
  const last = { x: 0, y: 0, s: 1 }, screen = { fit: 1 };
  function getScreen() {
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    return { x: (last.x + 1) / 2 * W, y: (1 - (rig.position.y / halfH + 1) / 2) * H, r: rig.scale.x / halfH * H / 2 };
  }
  let nextBlink = 2, blink = 0, glanceT = 4, glance = { x: 0, y: 0 };
  document.addEventListener('visibilitychange', () => { running = !document.hidden; lastT = performance.now(); });
  const lerp = (a, b, k) => a + (b - a) * k;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!running) return;
    const dt = Math.min(0.05, Math.max(0, (now - lastT) / 1000));
    lastT = now;
    t += dt;
    const idle = reduceMotion ? 0 : 1;

    // where the agent sits
    const w = mix.w;
    const cw = THREE.MathUtils.smoothstep(chat.w, 0, 1);
    const chatX = mobile() ? 0 : CHAT.x, chatY = mobile() ? 0.62 : CHAT.y, chatS = mobile() ? 0.3 : CHAT.s;
    const x = lerp(lerp(viewPose.x, story.x, w), chatX, cw);
    const y = lerp(lerp(viewPose.y, story.y, w), chatY, cw);
    const s = lerp(lerp(viewPose.s, story.s, w), chatS, cw);
    hover += (hoverT - hover) * 0.12;
    last.x = x; last.y = y; last.s = s;
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    const halfW = halfH * camera.aspect;
    const b = THREE.MathUtils.smoothstep(boot.v, 0, 1);
    const fit = mobile() ? 0.75 : Math.min(1, 0.5 + camera.aspect * 0.3);
    rig.position.set(x * halfW, y * halfH + Math.sin(t * 1.2) * 0.05 * idle, 0);
    rig.scale.setScalar(s * fit * (0.6 + 0.4 * b) * (1 + talk * 0.03 + pop.v * 0.14 + hover * 0.05));
    screen.fit = fit * (0.6 + 0.4 * b);

    // it looks at you (and now and then glances away when idle)
    pointer.sx += (pointer.x - pointer.sx) * 0.06;
    pointer.sy += (pointer.y - pointer.sy) * 0.06;
    glanceT -= dt;
    if (glanceT < 0) { glanceT = 3 + Math.random() * 4; glance = Math.random() < 0.5 ? { x: (Math.random() - 0.5) * 0.6, y: (Math.random() - 0.5) * 0.3 } : { x: 0, y: 0 }; }
    // aim from the agent's own spot on screen toward the pointer
    const ax = (pointer.sx - x) * 0.45 + glance.x * 0.3;
    const ay = (pointer.sy - y) * 0.3 + glance.y * 0.3;
    head.rotation.y = lerp(head.rotation.y, THREE.MathUtils.clamp(ax, -0.7, 0.7) * idle, 0.08);
    head.rotation.x = lerp(head.rotation.x, THREE.MathUtils.clamp(-ay, -0.5, 0.5) * idle, 0.08);
    head.rotation.z = Math.sin(t * 0.8) * 0.03 * idle + talk * 0.04 * Math.sin(t * 9);

    // eyes: blink, scan, bounce
    nextBlink -= dt;
    if (nextBlink < 0) { blink = 1; nextBlink = 2.2 + Math.random() * 3.5; }
    blink = Math.max(0, blink - dt * 7);
    const blinkK = blink > 0 ? Math.abs(Math.cos(blink * Math.PI)) : 1;
    const awake = boot.v >= 0.999 ? 1 : 0.06;
    const open = (m.open + hover * 0.15 + pop.v * 0.3) * eyeK.v * blinkK * awake * (1 - talk * 0.35 * (0.5 + 0.5 * Math.sin(t * 22)));
    const scanX = Math.sin(t * 5) * 0.07 * m.scan;
    eyes.forEach((e) => {
      e.eye.scale.y = Math.max(0.06, open);
      e.holder.position.x = e.base.x + scanX;
    });
    talk *= 0.9;

    // the ring: spins with the mood, flashes on a tool call
    flash *= 0.93;
    ring.rotation.z += dt * (m.spin + flash * 4);
    const L = LOOK[theme];
    ringMat.opacity = Math.min(1, L.ringOp * (0.3 + 0.7 * b) + m.glow * 0.25 + flash * 0.5 + Math.sin(t * 2) * 0.05 * m.glow);
    bead.position.set(1.34, 0, 0);
    bead.scale.setScalar(1 + flash * 1.5 + m.glow * 0.5);
    ringTilt.rotation.y = head.rotation.y * 0.4;
    head.scale.setScalar(form.v);

    if (bs.active) {
      const spread = bs.t * (1 - bs.g);
      const grow = THREE.MathUtils.smoothstep(bs.g, 0.45, 1);
      head.visible = grow > 0;
      form.v = Math.max(0.001, grow * 0.94);
      head.scale.setScalar(form.v);
      eyeK.v = 0;
      ringMat.opacity *= 1 - 0.85 * spread;
      ringTilt.scale.setScalar(1 - 0.45 * spread);
      bead.visible = spread < 0.2;
      for (let i = 0; i < bs.n; i++) {
        const b = bs.data[i];
        const ko = THREE.MathUtils.clamp((bs.t - b.d * 0.5) / (1 - b.d * 0.5), 0, 1);
        const kg = THREE.MathUtils.clamp((bs.g - b.d * 0.4) / (1 - b.d * 0.4), 0, 1);
        _p.lerpVectors(b.home, b.out, ko);
        _p.y += Math.sin(t * 1.4 + b.ph) * 0.08 * ko * (1 - kg);
        _p.x += Math.cos(t * 1.1 + b.ph) * 0.05 * ko * (1 - kg);
        // on the way back they spiral in (a vortex around KIRA's axis)…
        const sw = (1 - kg) * kg * 4.2, cs = Math.cos(sw), sn = Math.sin(sw);
        const hx = b.home.x * cs - b.home.z * sn, hz = b.home.x * sn + b.home.z * cs;
        _p.x += (hx - _p.x) * kg; _p.y += (b.home.y - _p.y) * kg; _p.z += (hz - _p.z) * kg;
        // …then sink into the orb that grows out of them
        const sink = THREE.MathUtils.smoothstep(kg, 0.55, 1);
        _p.multiplyScalar(1 - 0.55 * sink);
        _s.setScalar(b.size * (1 - 0.95 * sink));
        balls.setMatrixAt(i, _m.compose(_p, _q, _s));
      }
      balls.instanceMatrix.needsUpdate = true;
    } else {
      bead.visible = true;
      ringTilt.scale.setScalar(1);
    }

    if (theme === 'light') renderer.render(scene, camera); else composer.render();
  }
  requestAnimationFrame(frame);

  return { setView, setMood, talkPulse, toolCall, setBoot, setTheme, setScrollVelocity, story, setChat, setHover, summon, getScreen, burst };
}
