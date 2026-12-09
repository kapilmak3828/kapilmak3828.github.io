/* =========================================================
   The colony — on the loading screen a swarm of glowing 3D
   cyber-ants carries orbs of light onto a holographic blueprint
   of the name. Grain by grain "Kapil Makhija" lights up; then an
   energy wave sweeps the letters, they fuse into the solid name
   and the ants scatter, leaving trails of light.
   Every body part is one InstancedMesh, so a big swarm stays cheap.
   ========================================================= */
import * as THREE from 'three';
import gsap from 'gsap';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export function initColony({ host, lines, reduceMotion }) {
  let resolveDone;
  const done = new Promise((r) => { resolveDone = r; });
  const spans = lines.map((l) => l.firstElementChild);
  const reveal = (dur = 1.1) => gsap.fromTo(spans,
    { opacity: 1, clipPath: 'inset(-20% 100% -20% 0)' },
    { clipPath: 'inset(-20% 0% -20% 0)', duration: dur, ease: 'power3.inOut', stagger: 0.12 });
  if (reduceMotion) { gsap.set(spans, { y: 0, opacity: 1 }); resolveDone(); return { done, stop() {} }; }
  gsap.set(spans, { y: 0, opacity: 0 });

  const isLight = () => document.documentElement.dataset.theme === 'light';
  const css = getComputedStyle(document.documentElement);
  const light = isLight();

  /* ---------- renderer + glow ---------- */
  const canvas = document.createElement('canvas');
  canvas.className = 'colony-gl';
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  // dark: glow on pure black, screen-blended onto the page; light: plain transparent canvas
  renderer.setClearColor(0x000000, light ? 0 : 1);
  if (!light) canvas.style.mixBlendMode = 'screen';
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;
  const camera = new THREE.OrthographicCamera(0, 1, 0, -1, -300, 300);   // 1 unit = 1 CSS pixel
  const key = new THREE.DirectionalLight('#ffffff', 1.2); key.position.set(-0.4, 0.6, 1);
  const rimC = new THREE.DirectionalLight('#5fd8ff', 3); rimC.position.set(1, -0.4, 0.4);
  const rimV = new THREE.DirectionalLight('#8b6bff', 3); rimV.position.set(-1, -0.6, 0.4);
  scene.add(key, rimC, rimV, new THREE.HemisphereLight('#cfe0ff', '#05060c', 0.5));
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), light ? 0.2 : 0.55, 0.18, 0.82);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  let W = 1, H = 1, size = 1;

  /* ---------- targets: points sampled from the real letters ---------- */
  let crumbs = [];      // { x, y, color }
  let deliveries = [];  // [{ x, y, idx }]
  let grain = 6;
  function sample() {
    const hostR = host.getBoundingClientRect();
    const c = document.createElement('canvas'); c.width = Math.ceil(W); c.height = Math.ceil(H);
    const x = c.getContext('2d', { willReadFrequently: true });
    const meta = [];
    spans.forEach((sp, li) => {
      const cs = getComputedStyle(sp);
      const r = sp.getBoundingClientRect();
      const mark = document.createElement('i');
      mark.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline;';
      sp.appendChild(mark);
      const base = mark.getBoundingClientRect().bottom - hostR.top;
      mark.remove();
      x.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      if ('letterSpacing' in x) x.letterSpacing = cs.letterSpacing;
      x.textBaseline = 'alphabetic';
      x.fillStyle = '#fff';
      meta.push({ li, text: sp.textContent, base, left: r.left - hostR.left, width: r.width, top: r.top - hostR.top, bottom: r.bottom - hostR.top });
      grain = Math.max(3.6, parseFloat(cs.fontSize) / 24);
    });
    const line1 = new THREE.Color(light ? '#141a33' : '#e9edf7');
    const g0 = new THREE.Color(css.getPropertyValue('--sf-2').trim() || '#5ec8ff');
    const g1 = new THREE.Color(css.getPropertyValue('--violet').trim() || '#7a5cff');
    const boost = light ? 1 : 1.12;   // HDR so the letters bloom
    crumbs = [];
    const step = grain;
    // each line is rasterised on its own, so overlapping line boxes can't mix colours
    meta.forEach((ln) => {
      x.clearRect(0, 0, c.width, c.height);
      x.fillText(ln.text, ln.left, ln.base);
      const img = x.getImageData(0, 0, c.width, c.height).data;
      for (let row = 0, yy = step / 2; yy < c.height; yy += step * 0.87, row++) {
        for (let xx = step / 2 + (row % 2) * step / 2; xx < c.width; xx += step) {   // hex packing = crisp letters
          const ix = Math.round(xx), iy = Math.round(yy);
          if (ix >= c.width || iy >= c.height) continue;
          if (img[(iy * c.width + ix) * 4 + 3] < 128) continue;
          const col = ln.li === 0 ? line1.clone() : g0.clone().lerp(g1, Math.min(1, Math.max(0, (xx - ln.left) / ln.width)));
          crumbs.push({ x: xx, y: yy, color: col.multiplyScalar(boost) });
        }
      }
    });
    const cell = step * Math.max(1.8, Math.sqrt((0.87 * crumbs.length) / (ANTS * 1.0)));
    const cells = new Map();
    crumbs.forEach((cb, i) => {
      const k = `${Math.floor(cb.x / cell)},${Math.floor(cb.y / cell)}`;
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(i);
    });
    deliveries = [...cells.values()].map((idx) => {
      const cx = idx.reduce((s, i) => s + crumbs[i].x, 0) / idx.length;
      const cy = idx.reduce((s, i) => s + crumbs[i].y, 0) / idx.length;
      return { x: cx, y: cy, idx, order: cx + Math.random() * W * 0.3 };
    }).sort((a, b) => a.order - b.order);
  }

  /* ---------- the ant, as instanced parts ---------- */
  const mobile = innerWidth < 700;
  const ANTS = mobile ? 55 : 100;
  const shell = new THREE.MeshPhysicalMaterial({
    color: light ? '#1a1f38' : '#2a3566', metalness: 0.9, roughness: 0.28,
    clearcoat: 1, clearcoatRoughness: 0.1, iridescence: 0.7, iridescenceIOR: 1.8,
  });
  const joint = new THREE.MeshPhysicalMaterial({ color: light ? '#0b0e1c' : '#4a5a8c', metalness: 0.7, roughness: 0.35, clearcoat: 0.6, emissive: light ? '#000000' : '#16244d' });
  const glowMat = new THREE.MeshBasicMaterial({ toneMapped: false });
  const sphere = new THREE.SphereGeometry(1, 20, 14);
  const capsule = new THREE.CapsuleGeometry(0.5, 1, 4, 8).rotateZ(Math.PI / 2);   // along x, length 2
  const mk = (geo, mat, n, colors = false) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (colors) m.setColorAt(0, new THREE.Color());
    scene.add(m);
    return m;
  };
  const parts = {
    gaster: mk(sphere, shell, ANTS),
    petiole: mk(sphere, joint, ANTS * 2),
    thorax: mk(sphere, shell, ANTS),
    head: mk(sphere, shell, ANTS),
    jaw: mk(capsule, joint, ANTS * 2),
    eye: mk(sphere, glowMat, ANTS * 2, true),
    band: mk(sphere, glowMat, ANTS, true),
    femur: mk(capsule, joint, ANTS * 6),
    tibia: mk(capsule, joint, ANTS * 6),
    scape: mk(capsule, joint, ANTS * 2),
    flag: mk(capsule, joint, ANTS * 2),
    tip: mk(sphere, glowMat, ANTS * 2, true),
    orb: mk(new THREE.IcosahedronGeometry(1, 2), glowMat, ANTS, true),
  };
  const per = { gaster: 1, petiole: 2, thorax: 1, head: 1, jaw: 2, eye: 2, band: 1, femur: 6, tibia: 6, scape: 2, flag: 2, tip: 2, orb: 1 };

  // light: the holographic blueprint, the placed grains, and the trails
  const dotGeo = new THREE.CircleGeometry(1, 12);
  const ghost = mk(dotGeo, new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0 }), 9000, true);
  const placed = mk(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true }), 9000, true);
  placed.count = 0;
  const TRAIL = 2400;
  const trail = mk(dotGeo, new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, blending: light ? THREE.NormalBlending : THREE.AdditiveBlending, depthWrite: false }), TRAIL, true);
  const trails = Array.from({ length: TRAIL }, () => ({ x: 0, y: 0, life: 0, col: new THREE.Color() }));
  let trailHead = 0;

  const M = new THREE.Matrix4(), L = new THREE.Matrix4(), A = new THREE.Matrix4();
  const q = new THREE.Quaternion(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), zAxis = new THREE.Vector3(0, 0, 1);
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  const local = (x, y, z, sx, sy, sz, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(zAxis, rz), new THREE.Vector3(sx, sy, sz));
  const seg = (x, y, z, ang, len, thick) => {  // capsule from (x,y) pointing at ang
    v.set(x + Math.cos(ang) * len / 2, y + Math.sin(ang) * len / 2, z);
    return A.compose(v, q.setFromAxisAngle(zAxis, ang), s3.set(len / 2, thick, thick));
  };
  const P = {
    gaster: local(-9, 0, 3, 7.2, 5, 4.2),
    band: local(-14.6, 0, 3.6, 1.7, 3.2, 2.6),
    pet1: local(-3.4, 0, 2.6, 1.5, 1.2, 1.2),
    pet2: local(-1.6, 0, 2.6, 1.2, 1, 1),
    thorax: local(1.8, 0, 2.8, 3.9, 2.2, 2.3),
    head: local(7.4, 0, 3, 3.3, 3.4, 2.6),
    eyeL: local(8.4, 2.5, 4.4, 0.95, 0.95, 0.95),
    eyeR: local(8.4, -2.5, 4.4, 0.95, 0.95, 0.95),
  };
  const HIPS = [[3.4, 0.62], [1.8, 0.05], [0.4, -0.62]];   // x, splay

  const st = Array.from({ length: ANTS }, (_, i) => ({
    x: 0, y: 0, h: 0, phase: Math.random() * 6, mode: 'off', load: null, tx: 0, ty: 0,
    wait: i * 0.018, speed: 0, wob: Math.random() * 6, pause: 0, lastTrail: 0,
    glow: new THREE.Color(i % 3 === 0 ? '#9a7bff' : '#45d4ff').multiplyScalar(light ? 0.9 : 1.9),
    carryCol: new THREE.Color(), carrySize: 0, id: i,
  }));
  st.forEach((a, i) => { parts.band.setColorAt(i, a.glow); parts.eye.setColorAt(i * 2, a.glow); parts.eye.setColorAt(i * 2 + 1, a.glow); parts.tip.setColorAt(i * 2, a.glow); parts.tip.setColorAt(i * 2 + 1, a.glow); });
  let next = 0, delivered = 0;
  const pops = [];
  const placedCrumb = [];

  /* ---------- the food is the stack: every ant carries one of my skills ---------- */
  const SKILLS = ['Salesforce CPQ', 'Salesforce Billing', 'Revenue Cloud', 'Sales Cloud', 'Service Cloud', 'Experience Cloud', 'Partner Cloud',
    'Apex', 'Triggers', 'Batch Apex', 'LWC', 'Aura', 'Visualforce', 'Flows', 'JavaScript QCP', 'Logik.io', 'SOQL & SOSL',
    'REST APIs', 'SOAP APIs', 'MuleSoft', 'Postman', 'Workbench', 'Copado', 'Opsera', 'Git', 'Jenkins', 'Data Loader', 'JIRA'];
  const chips = [];   // filled once the story panel exists
  const lit = new Set();
  let lastSkill = '';

  const tmp = { x: 0, y: 0 };
  // the colony lives in three nests off-screen; ants march out of them in columns
  let nests = [];
  let crumbBox = null;
  const setNests = () => {
    const pad = 40 * size;
    // below and above the name, so the columns stay clear of the story text on the right
    const nx = (f) => (crumbBox ? crumbBox.minX + (crumbBox.maxX - crumbBox.minX) * f : W * f * 0.5);
    nests = mobile
      ? [{ x: W * 0.3, y: H + pad }, { x: W * 0.75, y: -pad }, { x: W * 0.8, y: H + pad }]
      : [{ x: nx(0.18), y: H + pad }, { x: nx(0.72), y: H + pad }, { x: nx(0.45), y: -pad }];
  };
  function nestPoint(out, k) {
    const n = nests[k % nests.length];
    const j = (Math.random() - 0.5) * 36 * size;
    out.x = n.x + (n.y > H ? j : 0); out.y = n.y + (n.y > H ? 0 : j);
    return out;
  }
  const nearestNest = (x, y) => nests.reduce((b, n, k) => (Math.hypot(n.x - x, n.y - y) < Math.hypot(nests[b].x - x, nests[b].y - y) ? k : b), 0);
  function edgePoint(out, nearX, nearY) {
    const pad = 40 * size;
    const opts = [
      { d: nearX, f: () => { out.x = -pad; out.y = nearY + (Math.random() - 0.5) * 220; } },
      { d: nearY, f: () => { out.x = nearX + (Math.random() - 0.5) * 220; out.y = -pad; } },
      { d: H - nearY, f: () => { out.x = nearX + (Math.random() - 0.5) * 220; out.y = H + pad; } },
      { d: W - nearX, f: () => { out.x = W + pad; out.y = nearY + (Math.random() - 0.5) * 220; } },
    ].sort((a, b) => a.d - b.d);
    (Math.random() < 0.7 ? opts[0] : opts[1]).f();
    return out;
  }
  function assign(a) {
    if (next >= deliveries.length) { a.mode = 'gone'; return; }
    const d = deliveries[next++];
    a.load = d;
    nestPoint(tmp, a.id);
    a.x = tmp.x; a.y = tmp.y; a.tx = d.x; a.ty = d.y;
    a.h = Math.atan2(a.ty - a.y, a.tx - a.x);
    a.mode = 'carry';
    a.speed = (330 + Math.random() * 90) * Math.max(size, 0.95);
    a.carryCol.copy(crumbs[d.idx[0]].color);
    a.carrySize = grain * (0.45 + Math.sqrt(d.idx.length) * 0.16);
  }
  function drop(a) {
    const jx = a.x + Math.cos(a.h) * 13 * size, jy = a.y + Math.sin(a.h) * 13 * size;
    a.load.idx.forEach((ci, n) => {
      const cb = crumbs[ci];
      const pi = placed.count++;
      placedCrumb[pi] = ci;
      placed.setColorAt(pi, cb.color);
      pops.push({ i: pi, t: -n * 0.03, x: cb.x, y: cb.y, r: grain * 0.42, fromX: jx, fromY: jy, ci });
    });
    placed.instanceColor.needsUpdate = true;
    delivered++;
    // skills light up in step with the build, the last one as the name completes
    const due = Math.round((delivered / deliveries.length) * SKILLS.length);
    while (lit.size < due) { const k = lit.size; lit.add(k); chips[k]?.classList.add('on'); }
    a.load.placed = true;
    a.load = null;
    a.mode = 'pause'; a.pause = 0.12;
    if (delivered === deliveries.length) finish();
  }
  function leave(a, fast = 1) {
    a.mode = 'leave';
    a.speed *= fast;
    if (fast > 1) edgePoint(tmp, a.x, a.y); else nestPoint(tmp, nearestNest(a.x, a.y));   // home, or scatter at the end
    a.tx = tmp.x; a.ty = tmp.y;
  }

  /* ---------- the story ---------- */
  const STORY = [
    'It started with a single line of code.',
    `3+ years. ${SKILLS.length} skills. 7 certifications.`,
    "Hi, I'm Kapil — Salesforce CPQ & Revenue Cloud Developer.",
  ];
  const story = document.createElement('div');
  story.className = 'colony-story';
  story.innerHTML = '<span class="cs-step"></span><p class="cs-line"></p><div class="cs-skills"></div><span class="cs-meta"></span>';
  host.appendChild(story);
  const meta = story.querySelector('.cs-meta');
  const skillBox = story.querySelector('.cs-skills');
  SKILLS.forEach((name) => { const c = document.createElement('span'); c.textContent = name; skillBox.appendChild(c); chips.push(c); });
  const skipBtn = document.createElement('button');
  skipBtn.className = 'colony-skip';
  skipBtn.type = 'button';
  skipBtn.textContent = 'Skip intro →';
  host.appendChild(skipBtn);
  let said = -1;
  function say(i) {
    if (i <= said) return;
    said = i;
    const line = story.querySelector('.cs-line'), step = story.querySelector('.cs-step');
    gsap.timeline()
      .to(story, { opacity: 0, y: -14, duration: said ? 0.35 : 0, ease: 'power2.in' })
      .add(() => { line.textContent = STORY[i]; step.textContent = `0${i + 1} / 0${STORY.length}`; })
      .fromTo(story, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.7, ease: 'expo.out' });
  }

  // a ripple of light when the scout finds the spot
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 96), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0 }));
  ring.material.color.set(light ? '#2a7bff' : '#5fd8ff').multiplyScalar(light ? 1 : 1.8);
  scene.add(ring);
  function pulse(x, y) {
    ring.position.set(x, -y, 2);
    gsap.fromTo(ring.scale, { x: 4, y: 4 }, { x: W * 0.45, y: W * 0.45, duration: 1.6, ease: 'expo.out' });
    gsap.fromTo(ring.material, { opacity: 1 }, { opacity: 0, duration: 1.6, ease: 'power2.out' });
  }

  let released = false;
  function startStory() {
    say(0);
    // the scout walks in on its own
    const sc = st[0];
    const minX = Math.min(...crumbs.map((c) => c.x)), maxX = Math.max(...crumbs.map((c) => c.x));
    const minY = Math.min(...crumbs.map((c) => c.y)), maxY = Math.max(...crumbs.map((c) => c.y));
    sc.mode = 'scout';
    sc.x = (minX + maxX) / 2 + 160 * size; sc.y = Math.min(H + 40 * size, maxY + 260 * size);
    sc.tx = (minX + maxX) / 2; sc.ty = (minY + maxY) / 2;
    sc.h = Math.atan2(sc.ty - sc.y, sc.tx - sc.x);
    sc.speed = 260 * Math.max(size, 0.95);
  }
  function scoutArrived(sc) {
    sc.mode = 'pause'; sc.pause = 0.6;
    gsap.delayedCall(0.15, () => {
      pulse(sc.x, sc.y);
      gsap.to(fx, { ghost: 1, duration: 1.4, ease: 'power2.out' });
    });
    gsap.delayedCall(0.5, () => { say(1); released = true; story.classList.add('building'); });
  }

  /* ---------- the finale ---------- */
  let finished = false;
  const fx = { sweep: -1, fade: 1, ghost: 0 };
  function finish(quick = false) {
    if (finished) return;
    finished = true;
    say(2);
    meta.textContent = `${SKILLS.length} skills · 3+ years · 1 developer`;
    gsap.to(skipBtn, { opacity: 0, duration: 0.4, onComplete: () => skipBtn.remove() });
    const tl = gsap.timeline({ delay: quick ? 0 : 0.15 });
    tl.to(fx, { sweep: 1.3, duration: 0.9, ease: 'power2.inOut' })
      .add(() => { st.forEach((a) => { if (a.mode !== 'gone' && a.mode !== 'off') leave(a, 2); }); }, 0.15)
      .add(() => reveal(0.8), 0.4)
      .to(fx, { fade: 0, ghost: 0, duration: 0.8, ease: 'power2.inOut' }, 0.55)
      .add(() => resolveDone(), 1.2);
  }
  skipBtn.addEventListener('click', () => { released = true; next = deliveries.length; finishNow(true); });

  function resize() {
    W = host.clientWidth; H = host.clientHeight;
    renderer.setSize(W, H, false);
    composer.setPixelRatio(Math.min(devicePixelRatio, 2));
    composer.setSize(W, H);
    camera.left = 0; camera.right = W; camera.top = 0; camera.bottom = -H;
    camera.updateProjectionMatrix();
    size = Math.min(1.9, Math.max(0.62, W / 900));
  }

  function hideAnt(i) {
    for (const k in parts) for (let n = 0; n < per[k]; n++) parts[k].setMatrixAt(i * per[k] + n, zero);
  }
  const set = (mesh, idx, part) => mesh.setMatrixAt(idx, L.multiplyMatrices(M, part));
  const tcol = new THREE.Color();

  /* ---------- loop ---------- */
  const clock = new THREE.Clock();
  let last = 0, running = true;
  function frame() {
    if (!running) return;
    requestAnimationFrame(frame);
    const t = clock.getElapsedTime();
    const dt = Math.min(0.05, t - last); last = t;

    st.forEach((a, i) => {
      if (a.mode === 'off' && released) { a.wait -= dt; if (a.wait <= 0) assign(a); }
      if (a.mode === 'pause') { a.pause -= dt; if (a.pause <= 0) leave(a, finished ? 1.7 : 1); }
      if (a.mode === 'carry' || a.mode === 'leave' || a.mode === 'scout') {
        const dx = a.tx - a.x, dy = a.ty - a.y, dist = Math.hypot(dx, dy);
        const want = Math.atan2(dy, dx) + Math.sin(t * 4 + a.wob) * 0.3 * Math.min(1, dist / 140);
        let d = want - a.h; d = Math.atan2(Math.sin(d), Math.cos(d));
        a.h += d * Math.min(1, dt * 10);
        const sp = a.speed * Math.min(1, 0.3 + dist / 110);
        a.x += Math.cos(a.h) * sp * dt; a.y += Math.sin(a.h) * sp * dt;
        a.phase += sp * dt * 0.085 / size;
        // a light trail behind the abdomen
        if (t - a.lastTrail > (light ? 0.05 : 0.035)) {
          a.lastTrail = t;
          const tr = trails[trailHead]; trailHead = (trailHead + 1) % TRAIL;
          tr.x = a.x - Math.cos(a.h) * 16 * size; tr.y = a.y - Math.sin(a.h) * 16 * size; tr.life = 1; tr.col.copy(a.glow);
        }
        const reach = 13 * size;
        if (a.mode === 'scout' && dist < reach + 3) scoutArrived(a);
        else if (a.mode === 'carry' && dist < reach + 3) drop(a);
        else if (a.mode === 'leave' && (a.x < -50 || a.x > W + 50 || a.y < -50 || a.y > H + 50 || dist < 10)) {
          if (finished) a.mode = 'gone'; else { a.mode = 'off'; a.wait = Math.random() * 0.1; }
        }
      }
      if (a.mode === 'off' || a.mode === 'gone') { hideAnt(i); return; }

      // the ant's frame (screen y is down, three's y is up); stop just short so the jaws hold the orb on target
      q.setFromAxisAngle(zAxis, -a.h);
      const bob = Math.sin(a.phase * 2) * 0.35;
      const dip = a.mode === 'pause' ? -1.2 : 0;
      M.compose(v.set(a.x, -a.y, 20 + bob), q, s3.setScalar(size));
      set(parts.gaster, i, P.gaster);
      set(parts.band, i, P.band);
      set(parts.petiole, i * 2, P.pet1);
      set(parts.petiole, i * 2 + 1, P.pet2);
      set(parts.thorax, i, P.thorax);
      parts.head.setMatrixAt(i, L.multiplyMatrices(M, local(7.4, 0, 3 + dip, 3.3, 3.4, 2.6)));
      set(parts.eye, i * 2, P.eyeL);
      set(parts.eye, i * 2 + 1, P.eyeR);
      const bite = a.mode === 'pause' ? 0.6 : 0.25 + Math.sin(t * 10 + i) * 0.05;
      for (let k = 0; k < 2; k++) {
        const s = k ? -1 : 1;
        parts.jaw.setMatrixAt(i * 2 + k, L.multiplyMatrices(M, seg(10.2, s * 1.4, 3 + dip, -s * bite, 3.6, 0.7)));
      }
      // jointed legs, alternating tripod gait
      for (let k = 0; k < 6; k++) {
        const s = k < 3 ? 1 : -1;
        const [hx, splay] = HIPS[k % 3];
        const group = (k % 3 + (s > 0 ? 0 : 1)) % 2;
        const ph = a.phase + group * Math.PI;
        const swing = Math.sin(ph) * 0.42;
        const lift = Math.max(0, Math.cos(ph)) * 1.4;
        const base = s * (Math.PI / 2 - splay + swing);
        const hy = s * 1.2;
        const L1 = 6, L2 = 8;
        parts.femur.setMatrixAt(i * 6 + k, L.multiplyMatrices(M, seg(hx, hy, 3 + lift * 0.5, base, L1, 0.75)));
        const kx = hx + Math.cos(base) * L1, ky = hy + Math.sin(base) * L1;
        const tib = base - s * splay * 1.1 - s * 0.15;
        parts.tibia.setMatrixAt(i * 6 + k, L.multiplyMatrices(M, seg(kx, ky, 2 + lift, tib, L2, 0.5)));
      }
      // elbowed antennae with glowing tips
      for (let k = 0; k < 2; k++) {
        const s = k ? -1 : 1;
        const sway = Math.sin(t * 8 + i * 1.7 + k * 2) * 0.18;
        const a1 = s * (0.75 + sway), L1 = 5;
        parts.scape.setMatrixAt(i * 2 + k, L.multiplyMatrices(M, seg(9.2, s * 1.4, 5, a1, L1, 0.45)));
        const ex = 9.2 + Math.cos(a1) * L1, ey = s * 1.4 + Math.sin(a1) * L1;
        const a2 = s * (-0.15 + sway * 1.4), L2 = 7;
        parts.flag.setMatrixAt(i * 2 + k, L.multiplyMatrices(M, seg(ex, ey, 5.2, a2, L2, 0.4)));
        parts.tip.setMatrixAt(i * 2 + k, L.multiplyMatrices(M, local(ex + Math.cos(a2) * L2, ey + Math.sin(a2) * L2, 5.4, 0.9, 0.9, 0.9)));
      }
      if (a.mode === 'carry') {
        const pulse = 1 + Math.sin(t * 12 + i) * 0.08;
        parts.orb.setMatrixAt(i, L.multiplyMatrices(M, local(13.5, 0, 4, a.carrySize * pulse / size, a.carrySize * pulse / size, a.carrySize * pulse / size)));
        parts.orb.setColorAt(i, a.carryCol);
      } else parts.orb.setMatrixAt(i, zero);
      // the abdomen breathes light
      parts.band.setColorAt(i, tcol.copy(a.glow).multiplyScalar(0.7 + 0.3 * Math.sin(t * 6 + i)));
    });
    for (const k in parts) { parts[k].instanceMatrix.needsUpdate = true; if (parts[k].instanceColor) parts[k].instanceColor.needsUpdate = true; }

    // grains fly from the jaws and snap into the letters
    for (let k = pops.length - 1; k >= 0; k--) {
      const p = pops[k];
      p.t += dt * 4.5;
      const u = Math.max(0, Math.min(1, p.t));
      const e = 1 - Math.pow(1 - u, 3);
      const x = p.fromX + (p.x - p.fromX) * e, y = p.fromY + (p.y - p.fromY) * e;
      const pop = u < 1 ? 1 + Math.sin(Math.PI * u) * 0.9 : 1;
      placed.setMatrixAt(p.i, A.compose(v.set(x, -y, 6 + Math.sin(Math.PI * u) * 8), q.identity(), s3.setScalar(p.r * pop * (u > 0 ? 1 : 0))));
      if (u >= 1) { pops.splice(k, 1); p.done = true; }
    }
    // the finale: an energy wave sweeps left → right, then the grains melt into the real name
    if (fx.sweep > -1) {
      for (let pi = 0; pi < placed.count; pi++) {
        const cb = crumbs[placedCrumb[pi]];
        if (!cb) continue;
        const dxs = cb.x / W - fx.sweep * 0.75;
        const hot = Math.exp(-(dxs * dxs) / 0.002);
        placed.setColorAt(pi, tcol.copy(cb.color).multiplyScalar(1 + hot * (light ? 0.4 : 1.2)));
        const sc = (1 + hot * 0.5) * fx.fade;
        placed.setMatrixAt(pi, A.compose(v.set(cb.x, -cb.y, 6), q.identity(), s3.setScalar(grain * 0.42 * sc)));
      }
      placed.instanceColor.needsUpdate = true;
    }
    placed.instanceMatrix.needsUpdate = true;
    placed.material.opacity = Math.min(1, fx.fade * 1.4);

    // the blueprint the colony is building on
    ghost.material.opacity = fx.ghost * (light ? 0.35 : 0.5) * (0.85 + 0.15 * Math.sin(t * 3));

    // fading trails
    for (let k = 0; k < TRAIL; k++) {
      const tr = trails[k];
      if (tr.life <= 0) { trail.setMatrixAt(k, zero); continue; }
      tr.life -= dt * (light ? 2.4 : 1.6);
      const l = Math.max(0, tr.life);
      trail.setMatrixAt(k, A.compose(v.set(tr.x, -tr.y, 1), q.identity(), s3.setScalar((light ? 1 : 1.4) * size * (0.3 + l * 0.7))));
      trail.setColorAt(k, tcol.copy(tr.col).multiplyScalar(l * 0.3));
    }
    trail.instanceMatrix.needsUpdate = true; trail.instanceColor.needsUpdate = true;

    if (released && !finished) meta.textContent = `${lit.size} / ${SKILLS.length} skills delivered · ${Math.round((delivered / deliveries.length) * 100)}% built`;
    if (light) renderer.render(scene, camera); else composer.render();
    if (finished && fx.fade <= 0.001 && st.every((a) => a.mode === 'gone' || a.mode === 'off') && trails.every((tr) => tr.life <= 0)) stop();
  }
  function buildGhost() {
    ghost.count = Math.min(crumbs.length, 9000);
    const dim = new THREE.Color();
    for (let k = 0; k < ghost.count; k++) {
      const cb = crumbs[k];
      ghost.setMatrixAt(k, A.compose(v.set(cb.x, -cb.y, 0), q.identity(), s3.setScalar(Math.max(0.9, grain * 0.13))));
      ghost.setColorAt(k, dim.copy(cb.color).multiplyScalar(light ? 0.8 : 0.45));
    }
    ghost.instanceMatrix.needsUpdate = true; ghost.instanceColor.needsUpdate = true;
  }
  function stop() {
    running = false;
    canvas.remove();
    composer.dispose?.();
    renderer.dispose();
  }

  // wait for Poppins so the sampled letters match the real ones
  (document.fonts?.load ? Promise.all([document.fonts.load('500 100px Poppins'), document.fonts.load('400 100px Poppins')]) : Promise.resolve())
    .then(() => document.fonts?.ready)
    .then(() => {
      resize();
      sample();
      crumbBox = { minX: Math.min(...crumbs.map((c) => c.x)), maxX: Math.max(...crumbs.map((c) => c.x)) };
      setNests();
      gsap.to(host.querySelector('.loader-bottom'), { opacity: 0, duration: 0.6 });
      buildGhost();
      startStory();
      frame();
    });
  window.addEventListener('resize', () => { if (running) { resize(); setNests(); } });
  // safety net: never hold the visitor on the loader for long
  setTimeout(() => { if (!finished) { released = true; next = deliveries.length; finishNow(); } }, 13000);
  function finishNow(quick = false) {
    // drop whatever is left straight into place
    st.forEach((a) => { a.load = null; if (a.mode === 'carry') leave(a, 1.7); });
    chips.forEach((c) => c.classList.add('on'));
    deliveries.forEach((d) => { if (!d.placed) { d.placed = true; d.idx.forEach((ci) => { const pi = placed.count++; placedCrumb[pi] = ci; placed.setColorAt(pi, crumbs[ci].color); }); } });
    finish(quick);
  }

  return { done, stop: () => { if (running) stop(); } };
}
