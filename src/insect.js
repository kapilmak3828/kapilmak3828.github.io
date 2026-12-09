/* =========================================================
   The scribe — a 3D firefly-beetle that flies in and writes
   "Kapil Makhija" in glowing outline, tracing the real Poppins
   letter shapes with its lit tail.
   ========================================================= */
import * as THREE from 'three';
import gsap from 'gsap';
import opentype from 'opentype.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import fontUrl from '@fontsource/poppins/files/poppins-latin-500-normal.woff?url';

const NAME = 'Kapil Makhija';

export function initInsect({ host, anchor, getFade, reduceMotion }) {
  /* ---------- layers: ink (2D) under the insect (3D) ---------- */
  const ink = document.createElement('canvas');
  ink.className = 'name-ink';
  ink.setAttribute('aria-hidden', 'true');
  const glCanvas = document.createElement('canvas');
  glCanvas.className = 'insect-gl';
  glCanvas.setAttribute('aria-hidden', 'true');
  host.append(ink, glCanvas);
  const ctx = ink.getContext('2d');

  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.9;
  let W = 1, H = 1;
  const camera = new THREE.OrthographicCamera(0, 1, 0, -1, -500, 500);   // 1 unit = 1 CSS pixel
  const sun = new THREE.DirectionalLight('#ffffff', 2.2); sun.position.set(-0.4, 0.6, 1);
  const rimL = new THREE.DirectionalLight('#22d3ff', 2.4); rimL.position.set(1, -0.6, 0.4);
  const rimR = new THREE.DirectionalLight('#8b6cff', 2.0); rimR.position.set(-1, -0.4, 0.3);
  scene.add(sun, rimL, rimR, new THREE.HemisphereLight('#dfe9ff', '#10131f', 0.6));

  /* ---------- the insect (body along +x, back facing the camera) ---------- */
  const bug = new THREE.Group();      // screen position + heading
  const body = new THREE.Group();     // banking / bobbing
  bug.add(body);
  scene.add(bug);
  const shell = new THREE.MeshPhysicalMaterial({
    color: '#1b2346', metalness: 0.55, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15,
    iridescence: 1, iridescenceIOR: 1.7,
  });
  const dark = new THREE.MeshPhysicalMaterial({ color: '#0b0e18', metalness: 0.3, roughness: 0.45, clearcoat: 0.6 });
  const eyeMat = new THREE.MeshPhysicalMaterial({ color: '#05060a', metalness: 0.2, roughness: 0.05, clearcoat: 1, iridescence: 0.6 });
  const glowMat = new THREE.MeshBasicMaterial({ color: '#8ff7ff', toneMapped: false });
  const ell = (r, sx, sy, sz, m) => { const g = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), m); g.scale.set(sx, sy, sz); return g; };

  const abdomen = ell(9, 1.75, 0.95, 0.8, shell); abdomen.position.set(-15, 0, 0); body.add(abdomen);
  // segment bands on the abdomen
  for (let i = 0; i < 3; i++) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 40), dark);
    band.rotation.y = Math.PI / 2;
    const x = -9 - i * 5.5, r = 8.6 - i * 1.6;
    band.position.set(x, 0, 0); band.scale.set(r * 0.8, r * 0.95, r);
    body.add(band);
  }
  const tail = ell(5.2, 1.2, 1, 0.9, glowMat); tail.position.set(-29, 0, -0.5); body.add(tail);
  const thorax = ell(7, 1.05, 1, 0.9, shell); thorax.position.set(0, 0, 0.5); body.add(thorax);
  const headM = ell(5.4, 1, 1.05, 0.95, shell); headM.position.set(9.5, 0, 0.6); body.add(headM);
  [-1, 1].forEach((s) => {
    const eye = ell(3.1, 1, 1, 1, eyeMat); eye.position.set(11.5, s * 4.1, 2.2); body.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    glint.position.set(12.6, s * 4.1 + 0.6, 4.8); body.add(glint);
    // antenna
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(13, s * 2.2, 3), new THREE.Vector3(19, s * 5, 7), new THREE.Vector3(25, s * 9.5, 6), new THREE.Vector3(28, s * 13, 3),
    ]);
    const ant = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.55, 6), dark); body.add(ant);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 10), glowMat); knob.position.copy(curve.getPoint(1)); body.add(knob);
  });
  // six legs (two segments each)
  const legs = [];
  [-1, 1].forEach((s) => [-5, 0, 5].forEach((x, i) => {
    const pts = [
      new THREE.Vector3(x * 0.6, s * 4, -3), new THREE.Vector3(x * 0.8 + (i - 1) * 3, s * 11, -1),
      new THREE.Vector3(x + (i - 1) * 7, s * 16, -6),
    ];
    const leg = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.7, 6), dark);
    body.add(leg);
    legs.push({ leg, s, i });
  }));
  // four see-through wings hinged on the thorax
  const wingShape = (len, wid) => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.bezierCurveTo(len * 0.25, wid * 0.9, len * 0.8, wid * 1.05, len, wid * 0.2);
    sh.bezierCurveTo(len * 0.95, -wid * 0.35, len * 0.4, -wid * 0.4, 0, 0);
    return sh;
  };
  const wingMat = new THREE.MeshPhysicalMaterial({
    color: '#cfeeff', transparent: true, opacity: 0.32, roughness: 0.15, metalness: 0.1,
    iridescence: 1, iridescenceIOR: 1.4, side: THREE.DoubleSide, depthWrite: false,
  });
  const veinMat = new THREE.LineBasicMaterial({ color: '#9ae6ff', transparent: true, opacity: 0.55 });
  const wings = [];
  [[30, 10, 0.35], [24, 8, 0.75]].forEach(([len, wid, back], pair) => {
    [-1, 1].forEach((s) => {
      const hinge = new THREE.Group();
      hinge.position.set(pair ? -2 : 2, s * 3.5, 5);
      const geo = new THREE.ShapeGeometry(wingShape(len, wid), 24);
      const w = new THREE.Mesh(geo, wingMat);
      const vein = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(wingShape(len, wid).getPoints(40)), veinMat);
      const blade = new THREE.Group(); blade.add(w, vein);
      // point the wing sideways and swept back
      blade.rotation.z = s * (Math.PI / 2 + back);
      if (s < 0) blade.scale.y = -1;
      hinge.add(blade);
      body.add(hinge);
      wings.push({ hinge, s, pair });
    });
  });
  // light from the tail
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const tailGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#5fe9ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  tailGlow.scale.setScalar(46); tailGlow.position.set(-29, 0, 2); body.add(tailGlow);
  const TAIL = new THREE.Vector3(-31, 0, 0);   // where the ink comes out

  /* ---------- the name as pen strokes ---------- */
  let font = null;
  let strokes = [];          // [{ pts: [x,y,...], len }]
  let totalLen = 0;
  let fontSize = 64, nameBox = { x: 0, y: 0, w: 0, h: 0 };
  const pen = { p: 0 };      // 0→1: how much of the name has been written
  let drawnTo = 0;
  let gradient = null;
  let isLight = document.documentElement.dataset.theme === 'light';

  function buildStrokes() {
    if (!font) return;
    const r = anchor.getBoundingClientRect();
    const hostR = host.getBoundingClientRect();
    const mobile = innerWidth < 760;
    const maxW = mobile ? innerWidth * 0.86 : innerWidth < 1100 ? innerWidth * 0.62 : Math.min(innerWidth * 0.32, 520);
    const unit = font.getAdvanceWidth(NAME, 100);
    fontSize = Math.max(30, Math.min(84, (maxW / unit) * 100));
    const x0 = r.left - hostR.left;
    const baseline = r.top - hostR.top - fontSize * 0.36;
    const path = font.getPath(NAME, x0, baseline, fontSize);
    nameBox = { x: x0, y: baseline - fontSize * 0.8, w: font.getAdvanceWidth(NAME, fontSize), h: fontSize };
    // commands → polylines (one per contour), sampled every ~2px
    strokes = [];
    let cur = null, px = 0, py = 0, sx = 0, sy = 0;
    const push = (x, y) => { cur.pts.push(x, y); };
    const seg = (n, f) => { for (let i = 1; i <= n; i++) { const [x, y] = f(i / n); push(x, y); } };
    for (const c of path.commands) {
      if (c.type === 'M') { cur = { pts: [c.x, c.y] }; strokes.push(cur); px = sx = c.x; py = sy = c.y; }
      else if (c.type === 'L') { push(c.x, c.y); px = c.x; py = c.y; }
      else if (c.type === 'Q') {
        const n = Math.max(3, Math.ceil(Math.hypot(c.x - px, c.y - py) / 2));
        const ax = px, ay = py;
        seg(n, (t) => [(1 - t) ** 2 * ax + 2 * (1 - t) * t * c.x1 + t * t * c.x, (1 - t) ** 2 * ay + 2 * (1 - t) * t * c.y1 + t * t * c.y]);
        px = c.x; py = c.y;
      } else if (c.type === 'C') {
        const n = Math.max(4, Math.ceil(Math.hypot(c.x - px, c.y - py) / 2));
        const ax = px, ay = py;
        seg(n, (t) => {
          const u = 1 - t;
          return [u ** 3 * ax + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t ** 3 * c.x, u ** 3 * ay + 3 * u * u * t * c.y1 + 3 * u * t * t * c.y2 + t ** 3 * c.y];
        });
        px = c.x; py = c.y;
      } else if (c.type === 'Z') { push(sx, sy); px = sx; py = sy; }
    }
    // lengths, plus the pen-up hop from each stroke to the next
    totalLen = 0;
    strokes.forEach((s, i) => {
      let L = 0;
      s.cum = [0];
      for (let k = 2; k < s.pts.length; k += 2) { L += Math.hypot(s.pts[k] - s.pts[k - 2], s.pts[k + 1] - s.pts[k - 1]); s.cum.push(L); }
      s.len = L;
      s.start = totalLen;
      totalLen += L;
      const nx = strokes[i + 1];
      s.hop = nx ? Math.hypot(nx.pts[0] - s.pts[s.pts.length - 2], nx.pts[1] - s.pts[s.pts.length - 1]) : 0;
      s.hopLen = nx ? s.hop * 1.6 + 30 : 0;   // flying between strokes costs a bit more
      totalLen += s.hopLen;
    });
    makeGradient();
  }
  function makeGradient() {
    gradient = ctx.createLinearGradient(nameBox.x, 0, nameBox.x + nameBox.w, 0);
    if (isLight) { gradient.addColorStop(0, '#0a86c9'); gradient.addColorStop(0.55, '#3b5bff'); gradient.addColorStop(1, '#7b3cff'); }
    else { gradient.addColorStop(0, '#5fe9ff'); gradient.addColorStop(0.55, '#4f8bff'); gradient.addColorStop(1, '#a67bff'); }
  }

  // where the pen is at distance d: { x, y, down, stroke }
  const at = { x: 0, y: 0, down: false };
  function penAt(d) {
    for (const s of strokes) {
      if (d <= s.start + s.len) {
        const local = Math.max(0, d - s.start);
        let k = 1;
        while (k < s.cum.length && s.cum[k] < local) k++;
        const a = s.cum[k - 1], b = s.cum[Math.min(k, s.cum.length - 1)];
        const t = b > a ? (local - a) / (b - a) : 0;
        const i0 = (k - 1) * 2, i1 = Math.min(k, s.cum.length - 1) * 2;
        at.x = s.pts[i0] + (s.pts[i1] - s.pts[i0]) * t;
        at.y = s.pts[i0 + 1] + (s.pts[i1 + 1] - s.pts[i0 + 1]) * t;
        at.down = true;
        return at;
      }
      if (d <= s.start + s.len + s.hopLen) {
        const t = (d - s.start - s.len) / s.hopLen;
        const nx = strokes[strokes.indexOf(s) + 1];
        const ex = s.pts[s.pts.length - 2], ey = s.pts[s.pts.length - 1];
        const e = t * t * (3 - 2 * t);
        at.x = ex + (nx.pts[0] - ex) * e;
        at.y = ey + (nx.pts[1] - ey) * e - Math.sin(Math.PI * t) * Math.min(40, s.hop * 0.35);   // arc up between strokes
        at.down = false;
        return at;
      }
    }
    const s = strokes[strokes.length - 1];
    at.x = s.pts[s.pts.length - 2]; at.y = s.pts[s.pts.length - 1]; at.down = false;
    return at;
  }

  // draw the ink between two distances
  function inkStyle() {
    ctx.lineWidth = Math.max(1.4, fontSize / 34);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = gradient;
    ctx.shadowColor = isLight ? 'rgba(59,91,255,.35)' : 'rgba(95,233,255,.75)';
    ctx.shadowBlur = isLight ? 6 : 14;
  }
  function drawInk(from, to) {
    if (to <= from) return;
    inkStyle();
    for (const s of strokes) {
      const a = Math.max(from, s.start), b = Math.min(to, s.start + s.len);
      if (b <= a) continue;
      ctx.beginPath();
      penAt(a); ctx.moveTo(at.x, at.y);
      for (let k = 0; k < s.cum.length; k++) {
        const d = s.start + s.cum[k];
        if (d > a && d < b) ctx.lineTo(s.pts[k * 2], s.pts[k * 2 + 1]);
      }
      penAt(b); ctx.lineTo(at.x, at.y);
      ctx.stroke();
    }
  }
  function redrawAll() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ink.width, ink.height);
    const dpr = Math.min(devicePixelRatio, 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawInk(0, drawnTo);
  }

  /* ---------- sizing ---------- */
  function resize() {
    W = host.clientWidth; H = host.clientHeight;
    const dpr = Math.min(devicePixelRatio, 2);
    ink.width = W * dpr; ink.height = H * dpr;
    renderer.setSize(W, H, false);
    camera.left = 0; camera.right = W; camera.top = 0; camera.bottom = -H;
    camera.updateProjectionMatrix();
    const done = totalLen ? drawnTo / totalLen : 0;
    buildStrokes();
    drawnTo = done * totalLen;
    redrawAll();
  }
  window.addEventListener('resize', () => { clearTimeout(resize.t); resize.t = setTimeout(resize, 120); });

  /* ---------- theme ---------- */
  function applyTheme() {
    isLight = document.documentElement.dataset.theme === 'light';
    glowMat.color.set(isLight ? '#2fb7ff' : '#8ff7ff');
    tailGlow.material.color.set(isLight ? '#1d9bf0' : '#5fe9ff');
    tailGlow.material.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    tailGlow.material.opacity = isLight ? 0.45 : 1;
    tailGlow.material.needsUpdate = true;
    if (font) { makeGradient(); redrawAll(); }
  }
  new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  /* ---------- motion ---------- */
  const state = { mode: 'wait', enter: 0 };   // wait → enter → write → idle
  const pos = new THREE.Vector2(-200, -200);
  const vel = new THREE.Vector2();
  const prev = new THREE.Vector2();
  let heading = 0;
  const mouse = { x: -9999, y: -9999 };
  window.addEventListener('pointermove', (e) => { const r = host.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
  const tailOff = new THREE.Vector2();
  const entry = { from: new THREE.Vector2(), c1: new THREE.Vector2(), c2: new THREE.Vector2() };
  const idle = { a: 0, cx: 0, cy: 0 };
  let flee = new THREE.Vector2();

  function start(delay = 0) {
    if (!font) { start.pending = delay; return; }
    if (reduceMotion) { pen.p = 1; drawnTo = totalLen; redrawAll(); state.mode = 'idle'; return; }
    const first = strokes[0];
    entry.from.set(W + 120, -80);
    entry.c1.set(W * 0.7, H * 0.15);
    entry.c2.set(first.pts[0] + 260, first.pts[1] - 220);
    gsap.to(state, { enter: 1, duration: 1.8, delay, ease: 'power2.inOut', onStart: () => { state.mode = 'enter'; } ,
      onComplete: () => {
        state.mode = 'write';
        gsap.to(pen, { p: 1, duration: 7.5, ease: 'none', onComplete: () => { state.mode = 'idle'; idle.a = 0; } });
      } });
  }

  const clock = new THREE.Clock();
  let last = 0;
  const bez = (t, a, b, c, d, out) => {
    const u = 1 - t;
    out.set(
      u ** 3 * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t ** 3 * d.x,
      u ** 3 * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t ** 3 * d.y,
    );
  };
  const target = new THREE.Vector2();
  function frame() {
    requestAnimationFrame(frame);
    const fade = getFade();
    glCanvas.style.opacity = ink.style.opacity = String(fade);
    if (fade <= 0.001 || state.mode === 'wait') return;
    const t = clock.getElapsedTime();
    const dt = Math.min(0.05, t - last); last = t;
    let lift = 0;         // 0 = writing on the page, 1 = flying
    if (state.mode === 'enter') {
      penAt(0);
      bez(state.enter, entry.from, entry.c1, entry.c2, new THREE.Vector2(at.x, at.y), target);
      lift = 1 - state.enter * 0.8;
    } else if (state.mode === 'write') {
      const d = pen.p * totalLen;
      penAt(d);
      target.set(at.x, at.y);
      lift = at.down ? 0 : 0.6;
      if (d > drawnTo) { drawInk(drawnTo, d); drawnTo = d; }
    } else {
      // lazy figure-eight around the name, darting away from the cursor
      idle.a += dt * 0.55;
      const cx = nameBox.x + nameBox.w * 0.5, cy = nameBox.y - fontSize * 0.2;
      target.set(cx + Math.sin(idle.a) * nameBox.w * 0.5, cy + Math.sin(idle.a * 2) * fontSize * 0.45 - fontSize * 0.35);
      const dx = pos.x - mouse.x, dy = pos.y - mouse.y, dist = Math.hypot(dx, dy);
      if (dist < 130) flee.set(dx, dy).normalize().multiplyScalar((130 - dist) * 2.2);
      flee.multiplyScalar(0.94);
      target.add(flee);
      lift = 1;
    }
    // the tail (pen) sits on the target, the body trails ahead of it along the heading
    prev.copy(pos);
    const s = Math.max(0.65, fontSize / 70);
    tailOff.set(Math.cos(heading), Math.sin(heading)).multiplyScalar(-TAIL.x * s);
    const want = target.clone().add(tailOff);
    pos.lerp(want, state.mode === 'idle' ? 0.06 : 0.45);
    vel.subVectors(pos, prev);
    if (vel.lengthSq() > 0.04) {
      const h = Math.atan2(vel.y, vel.x);
      let d = h - heading;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      heading += d * (state.mode === 'write' ? 0.18 : 0.1);
    }
    bug.position.set(pos.x, -pos.y, 50);
    bug.rotation.z = -heading;
    bug.scale.setScalar(s * (1 + lift * 0.18));
    body.rotation.x = Math.sin(t * 3) * 0.08 + (vel.y > 0 ? 0.1 : -0.1) * lift;
    body.position.z = lift * 10 + Math.sin(t * 9) * 1.2;
    // wings: a fast blur while flying, slower flutter while writing
    const rate = lift > 0.3 ? 46 : 26;
    wings.forEach((w) => { w.hinge.rotation.x = w.s * (0.25 + 0.95 * (0.5 + 0.5 * Math.sin(t * rate + w.pair * 1.1))); });
    legs.forEach((l) => { l.leg.rotation.z = Math.sin(t * 14 + l.i * 2 + (l.s > 0 ? 0 : Math.PI)) * 0.06 * (1 - lift); });
    tailGlow.scale.setScalar(46 * (0.85 + 0.15 * Math.sin(t * 7)) * (state.mode === 'write' ? 1.15 : 1));
    renderer.render(scene, camera);
  }

  /* ---------- go ---------- */
  fetch(fontUrl).then((r) => r.arrayBuffer()).then((buf) => {
    font = opentype.parse(buf);
    resize();
    applyTheme();
    frame();
    if (start.pending != null) start(start.pending);
  }).catch((err) => console.warn('[insect] font failed to load', err));

  return { start };
}
