/* =========================================================
   Kapil Makhija — Portfolio
   Three.js (3D laptop) · GSAP + ScrollTrigger · Lenis
   ========================================================= */
import './style.css';
import '@fontsource/poppins/400.css';
import '@fontsource/poppins/500.css';
// styles are applied by now: reveal the page (see the inline <style> in index.html)
document.documentElement.classList.add('css-ready');
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initAgent } from './agent.js';
import { initInsect } from './insect.js';
import { initDeepDive } from './deepdive.js';
import { initColony } from './colony.js';

(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const isTouch = matchMedia('(hover: none)').matches;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  $('#year').textContent = new Date().getFullYear();

  gsap.registerPlugin(ScrollTrigger);

  /* =========================================================
     Smooth scroll (Lenis) wired into GSAP's ticker
     ========================================================= */
  history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  const lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();

  const nav = $('#nav');
  lenis.on('scroll', ({ scroll, direction }) => nav.classList.toggle('hide', direction === 1 && scroll > 200));

  // jumps from the nav / terminal: never blocked by the intro, never hijacked by the laptop dive
  let navJump = false;
  const jumpTo = (target, duration = 2) => {
    if (lenis.isStopped) lenis.start();
    navJump = true;
    lenis.scrollTo(target, { duration, force: true, onComplete: () => { navJump = false; } });
  };
  $$('[data-link]').forEach((a) => a.addEventListener('click', (e) => {
    const href = a.getAttribute('href');
    if (!href.startsWith('#')) return;
    e.preventDefault();
    jumpTo(href === '#home' ? 0 : href);
  }));

  /* =========================================================
     Shared state
     ========================================================= */
  const st = {
    camIn: 0,      // intro camera dolly 0→1
    lidOpen: 0,    // 0 closed → 1 open
    screen: 0,     // display brightness 0→1
    uiIn: 0,       // hero overlay opacity
    dive: 0,       // scroll progress: camera dives into the screen
    introDone: false,
  };
  let heroActive = true;
  let three = null; // filled once the 3D scene exists

  /* =========================================================
     Dark / light theme — one button keeps the page and the 3D scene in sync
     ========================================================= */
  const root = document.documentElement;
  const themeBtn = $('#themeBtn');
  const themeMeta = $('meta[name="theme-color"]');
  function setTheme(name, { animateScene = false, save = false } = {}) {
    root.dataset.theme = name;
    themeBtn.setAttribute('aria-label', name === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    themeMeta.setAttribute('content', name === 'dark' ? '#05070d' : '#eef0f5');
    if (save) localStorage.setItem('theme', name);
    three?.setTheme(name, animateScene);
  }
  setTheme(root.dataset.theme || 'dark');
  themeBtn.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    const r = themeBtn.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    // circular reveal from the button (View Transitions API), with a plain fade as fallback
    if (document.startViewTransition && !reduceMotion) {
      const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      const vt = document.startViewTransition(() => setTheme(next, { save: true }));
      vt.ready.then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 900, easing: 'cubic-bezier(.22,1,.36,1)', pseudoElement: '::view-transition-new(root)' },
        );
      });
    } else {
      setTheme(next, { animateScene: true, save: true });
    }
  });
  // follow the OS setting until the visitor picks a theme themselves
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', (e) => {
    if (!localStorage.getItem('theme')) setTheme(e.matches ? 'light' : 'dark', { animateScene: true });
  });

  /* =========================================================
     Keyboard click sound — synthesised with Web Audio (no files)
     ========================================================= */
  let soundOn = false;
  const soundListeners = [];
  let actx = null;
  let noiseBuf = null;
  function ensureAudio() {
    if (!actx) {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      const len = Math.floor(actx.sampleRate * 0.05);
      noiseBuf = actx.createBuffer(1, len, actx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 6);
    }
    if (actx.state === 'suspended') actx.resume();
  }
  function clickSound(code, up = false) {
    if (!soundOn || !actx) return;
    const t = actx.currentTime;
    const big = ['Space', 'Enter', 'Backspace', 'ShiftLeft', 'ShiftRight', 'CapsLock', 'Tab'].includes(code);
    const out = actx.createGain();
    out.gain.value = up ? 0.35 : 1;
    out.connect(actx.destination);

    const src = actx.createBufferSource();          // the "clack"
    src.buffer = noiseBuf;
    src.playbackRate.value = 0.85 + Math.random() * 0.3;
    const bp = actx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = (big ? 1700 : 2900) + Math.random() * 900 + (up ? 1500 : 0);
    bp.Q.value = 1.3;
    const g = actx.createGain();
    g.gain.value = big ? 0.85 : 0.65;
    src.connect(bp).connect(g).connect(out);
    src.start(t);

    if (!up) {                                      // the "thock"
      const o = actx.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(big ? 150 : 230, t);
      o.frequency.exponentialRampToValueAtTime(70, t + 0.05);
      const og = actx.createGain();
      og.gain.setValueAtTime(big ? 0.4 : 0.25, t);
      og.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      o.connect(og).connect(out);
      o.start(t);
      o.stop(t + 0.08);
    }
  }
  // keyboard click sounds are switched off for good (they distracted from the experience)
  function setSound() {
    soundOn = false;
    soundListeners.forEach((f) => f(false));
  }

  /* =========================================================
     Keyboard layout: [label, code, widthUnits, align]
     ========================================================= */
  const L = (c) => [c.toUpperCase(), `Key${c.toUpperCase()}`, 1, 'c'];
  const KB_ROWS = [
    [['esc', 'Escape', 1.5, 's'], ...Array.from({ length: 12 }, (_, i) => [`F${i + 1}`, `F${i + 1}`, 1, 's']), ['', 'Power', 1.5, 's']],
    [['`', 'Backquote', 1, 'c'], ...'1234567890'.split('').map((d) => [d, `Digit${d}`, 1, 'c']),
      ['–', 'Minus', 1, 'c'], ['=', 'Equal', 1, 'c'], ['delete', 'Backspace', 2, 'r']],
    [['tab', 'Tab', 1.5, 'l'], ...'qwertyuiop'.split('').map(L),
      ['[', 'BracketLeft', 1, 'c'], [']', 'BracketRight', 1, 'c'], ['\\', 'Backslash', 1.5, 'c']],
    [['caps lock', 'CapsLock', 1.75, 'l'], ...'asdfghjkl'.split('').map(L),
      [';', 'Semicolon', 1, 'c'], ["'", 'Quote', 1, 'c'], ['return', 'Enter', 2.25, 'r']],
    [['shift', 'ShiftLeft', 2.25, 'l'], ...'zxcvbnm'.split('').map(L),
      [',', 'Comma', 1, 'c'], ['.', 'Period', 1, 'c'], ['/', 'Slash', 1, 'c'], ['shift', 'ShiftRight', 2.75, 'r']],
    [['fn', 'Fn', 1, 'l'], ['control', 'ControlLeft', 1, 'l'], ['option', 'AltLeft', 1, 'l'], ['command', 'MetaLeft', 1.25, 'l'],
      ['', 'Space', 5.5, 'c'], ['command', 'MetaRight', 1.25, 'r'], ['option', 'AltRight', 1, 'r'], 'ARROWS'],
  ];

  const shiftChars = '~!@#$%^&*()_+{}|:"<>?';
  const charCode = (ch) => {
    if (/[a-z]/i.test(ch)) return `Key${ch.toUpperCase()}`;
    if (/[0-9]/.test(ch)) return `Digit${ch}`;
    return {
      ' ': 'Space', ',': 'Comma', '.': 'Period', '/': 'Slash', '?': 'Slash', "'": 'Quote', '"': 'Quote',
      ';': 'Semicolon', ':': 'Semicolon', '-': 'Minus', '_': 'Minus', '=': 'Equal', '+': 'Equal',
      '[': 'BracketLeft', ']': 'BracketRight', '\\': 'Backslash', '`': 'Backquote', '~': 'Backquote',
      '!': 'Digit1', '@': 'Digit2', '#': 'Digit3', '$': 'Digit4', '%': 'Digit5', '&': 'Digit7',
      '*': 'Digit8', '(': 'Digit9', ')': 'Digit0',
    }[ch];
  };

  /* =========================================================
     The laptop's screen: a 2D canvas used as a texture
     ========================================================= */
  const SW = 2048, SH = 1280;
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = SW; screenCanvas.height = SH;
  const sc = screenCanvas.getContext('2d');
  const S = { mode: 'off', boot: 0, lines: [], blink: true };
  const STY = {
    prompt: { font: '400 40px Poppins', lh: 66, color: '#e9f1ff' },
    big: { font: '500 100px Poppins', lh: 128, color: '#ffffff' },
    grad: { font: '500 70px Poppins', lh: 98, grad: true },
    dim: { font: '400 38px Poppins', lh: 62, color: '#8b93a7' },
    ok: { font: '400 38px Poppins', lh: 62, color: '#7ee2a8' },
    err: { font: '400 38px Poppins', lh: 62, color: '#ff8a8a' },
  };
  const PROMPT = 'kapil@salesforce ~ % ';

  let wall = null;
  function makeWallpaper() {
    wall = document.createElement('canvas');
    wall.width = SW; wall.height = SH;
    const w = wall.getContext('2d');
    const g = w.createLinearGradient(0, 0, SW, SH);
    g.addColorStop(0, '#0a1c46'); g.addColorStop(0.55, '#040b1e'); g.addColorStop(1, '#170a3a');
    w.fillStyle = g; w.fillRect(0, 0, SW, SH);
    const blob = (x, y, r, col) => {
      const rg = w.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
      w.fillStyle = rg; w.fillRect(0, 0, SW, SH);
    };
    blob(1750, 120, 820, 'rgba(0,161,224,.75)');
    blob(250, 1200, 900, 'rgba(123,92,255,.7)');
    blob(1150, 1350, 600, 'rgba(30,200,255,.35)');
    for (let i = 0; i < 14; i++) {
      w.strokeStyle = `rgba(140,210,255,${0.03 + i * 0.006})`;
      w.lineWidth = 2;
      w.beginPath();
      for (let x = 0; x <= SW; x += 16) {
        const y = 760 + i * 26 + Math.sin(x / 260 + i * 0.35) * 90 + Math.sin(x / 90) * 6;
        x ? w.lineTo(x, y) : w.moveTo(x, y);
      }
      w.stroke();
    }
  }

  function drawScreen() {
    const c = sc;
    c.fillStyle = '#000'; c.fillRect(0, 0, SW, SH);
    c.textBaseline = 'alphabetic';

    if (S.mode === 'boot') {
      c.textAlign = 'center';
      c.font = '500 220px Poppins';
      const g = c.createLinearGradient(SW / 2 - 200, 0, SW / 2 + 200, 0);
      g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#8fdcff');
      c.fillStyle = g;
      c.globalAlpha = clamp(S.boot * 3);
      c.fillText('KM', SW / 2, SH / 2 + 40);
      c.globalAlpha = 1;
      c.fillStyle = 'rgba(255,255,255,.18)';
      c.beginPath(); c.roundRect(SW / 2 - 260, SH / 2 + 150, 520, 10, 5); c.fill();
      c.fillStyle = '#fff';
      c.beginPath(); c.roundRect(SW / 2 - 260, SH / 2 + 150, 520 * S.boot, 10, 5); c.fill();
      c.textAlign = 'left';
    } else if (S.mode === 'desk') {
      c.drawImage(wall, 0, 0);
      // menu bar
      c.fillStyle = 'rgba(6,10,20,.5)'; c.fillRect(0, 0, SW, 56);
      c.textBaseline = 'middle';
      c.font = '500 28px Poppins'; c.fillStyle = '#fff'; c.fillText('Kapil Makhija', 44, 29);
      c.font = '400 26px Poppins'; c.fillStyle = 'rgba(255,255,255,.8)';
      let mx = 280;
      ['Portfolio', 'CPQ', 'Revenue Cloud', 'Apex', 'LWC'].forEach((m) => { c.fillText(m, mx, 29); mx += c.measureText(m).width + 42; });
      const now = new Date();
      const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      c.textAlign = 'right'; c.fillText(time, SW - 44, 29); c.textAlign = 'left';
      c.textBaseline = 'alphabetic';

      // terminal window
      const tx = 170, ty = 150, tw = SW - 340, th = SH - 270;
      c.save();
      c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 90; c.shadowOffsetY = 30;
      c.fillStyle = 'rgba(8,12,22,.9)';
      c.beginPath(); c.roundRect(tx, ty, tw, th, 30); c.fill();
      c.restore();
      c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 2;
      c.beginPath(); c.roundRect(tx, ty, tw, th, 30); c.stroke();
      c.save();
      c.beginPath(); c.roundRect(tx, ty, tw, th, 30); c.clip();
      c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(tx, ty, tw, 76);
      c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(tx, ty + 76, tw, 2);
      c.restore();
      ['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => {
        c.fillStyle = col; c.beginPath(); c.arc(tx + 46 + i * 40, ty + 38, 13, 0, Math.PI * 2); c.fill();
      });
      c.font = '400 26px Poppins'; c.fillStyle = 'rgba(255,255,255,.5)'; c.textAlign = 'center';
      c.fillText('kapil — zsh — 80×24', tx + tw / 2, ty + 47); c.textAlign = 'left';

      // lines (bottom-aligned)
      const x0 = tx + 64;
      let y = ty + th - 60;
      for (let i = S.lines.length - 1; i >= 0; i--) {
        const ln = S.lines[i];
        const sty = STY[ln.style];
        if (y < ty + 130) break;
        c.font = sty.font;
        let x = x0;
        if (ln.prompt) {
          c.fillStyle = '#1ec8ff'; c.fillText(PROMPT, x, y);
          x += c.measureText(PROMPT).width;
        }
        const w = c.measureText(ln.text).width;
        if (sty.grad) {
          const g = c.createLinearGradient(x, 0, x + Math.max(w, 1), 0);
          g.addColorStop(0, '#1ec8ff'); g.addColorStop(1, '#a58dff');
          c.fillStyle = g;
        } else c.fillStyle = sty.color;
        c.fillText(ln.text, x, y);
        if (ln.typing || (ln.input && S.blink)) {
          const m = c.measureText('M');
          const h = m.actualBoundingBoxAscent;
          c.fillStyle = '#1ec8ff';
          c.fillRect(x + w + 6, y - h, Math.max(14, h * 0.45), h + 8);
        }
        y -= sty.lh;
      }
      // soft glare
      const gl = c.createLinearGradient(0, 0, SW, SH);
      gl.addColorStop(0, 'rgba(255,255,255,.06)'); gl.addColorStop(0.4, 'rgba(255,255,255,0)');
      c.fillStyle = gl; c.fillRect(0, 0, SW, SH);
    }
    if (three) three.screenTex.needsUpdate = true;
  }
  setInterval(() => { S.blink = !S.blink; if (S.mode === 'desk') drawScreen(); }, 530);

  function addLine(style, text = '', prompt = false) {
    const ln = { style, text, prompt };
    S.lines.push(ln);
    if (S.lines.length > 14) S.lines.shift();
    drawScreen();
    return ln;
  }

  /* =========================================================
     Key press visuals (3D) + sound
     ========================================================= */
  function press(code) {
    clickSound(code);
    three?.pressKey(code);
  }
  function release(code) {
    three?.releaseKey(code);
  }
  function tap(code, hold = 110) {
    press(code);
    setTimeout(() => release(code), hold);
  }

  async function typeText(ln, text, speed = 70) {
    ln.typing = true;
    for (const ch of text) {
      const code = charCode(ch);
      const shift = /[A-Z]/.test(ch) || shiftChars.includes(ch);
      if (shift) three?.pressKey('ShiftLeft');
      if (code) tap(code);
      if (shift) setTimeout(() => release('ShiftLeft'), 120);
      ln.text += ch;
      drawScreen();
      await sleep(speed + Math.random() * 55);
    }
    ln.typing = false;
    drawScreen();
  }

  /* ---------- interactive terminal ---------- */
  let inputEnabled = false;
  let inputLn = null;
  function newPrompt() {
    inputLn = addLine('prompt', '', true);
    inputLn.input = true;
  }
  const goTo = (id) => setTimeout(() => jumpTo(id, 2.2), 500);
  const commands = {
    help: () => addLine('ok', 'agent · tech · about · skills · experience · projects · certs · contact'),
    agent: () => {
      addLine('ok', 'Launching Agent K… 🤖');
      goTo('#agent');
      window.dispatchEvent(new CustomEvent('agentk:mode', { detail: 'agent' }));
    },
    tech: () => { addLine('ok', 'Opening my stack…'); goTo('#agent'); window.dispatchEvent(new CustomEvent('agentk:mode', { detail: 'tech' })); },
    ai: () => commands.agent(),
    chat: () => commands.agent(),
    about: () => { addLine('ok', '3+ yrs · Salesforce CPQ, Billing & Revenue Cloud · Quote-to-Cash'); goTo('#about'); },
    skills: () => { addLine('ok', 'CPQ · Billing · Revenue Cloud · Apex · LWC · Flows · MuleSoft · Copado'); goTo('#skills'); },
    certs: () => { addLine('ok', '7 certs · Revenue Cloud Consultant · Data Cloud · Agentforce · AI Associate'); goTo('#certifications'); },
    experience: () => { addLine('ok', 'Salesforce Developer @ Aptclouds · Oct 2023 — Present'); goTo('#experience'); },
    projects: () => { addLine('ok', 'Opening projects…'); goTo('#projects'); },
    contact: () => { addLine('ok', "Let's talk! Opening contact…"); goTo('#contact'); },
    clear: () => { S.lines = []; },
    hi: () => addLine('ok', 'Hey there! 👋 Thanks for stopping by.'),
    hello: () => commands.hi(),
    whoami: () => addLine('ok', 'Kapil Makhija — Salesforce Developer'),
    sudo: () => addLine('err', 'Nice try 😄 — that needs the System Administrator profile.'),
  };
  function runCommand(raw) {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;
    const fn = commands[cmd.split(/\s+/)[0]];
    if (fn) fn();
    else addLine('err', `zsh: command not found: ${cmd.slice(0, 24)} — try "help"`);
  }
  const earlyKeys = [];   // keys pressed while the intro is still typing; replayed right after
  function handleTyping(key) {
    if (!inputEnabled || !inputLn) { if (earlyKeys.length < 40) earlyKeys.push(key); return; }
    if (key === 'Enter') {
      inputLn.input = false;
      runCommand(inputLn.text);
      newPrompt();
    } else if (key === 'Backspace') {
      inputLn.text = inputLn.text.slice(0, -1);
    } else if (key.length === 1 && inputLn.text.length < 36) {
      inputLn.text += key;
    }
    S.blink = true;
    drawScreen();
  }

  async function introTyping() {
    const l1 = addLine('prompt', '', true);
    await sleep(450);
    await typeText(l1, 'whoami', 105);
    tap('Enter', 140);
    await sleep(380);
    const l2 = addLine('big');
    await typeText(l2, "Hi, I'm Kapil Makhija", 72);
    l2.text += ' 👋'; drawScreen();
    await sleep(260);
    const l3 = addLine('grad');
    await typeText(l3, 'I am a Salesforce Developer.', 58);
    await sleep(260);
    const l4 = addLine('dim');
    await typeText(l4, '3+ years in CPQ, Revenue Cloud, Apex & LWC', 32);
    await sleep(300);
    addLine('dim', 'Type "agent" to meet my AI agent, or "help" ⏎');
    newPrompt();
    inputEnabled = true;
    st.introDone = true;
    earlyKeys.splice(0).forEach(handleTyping);
  }

  /* ---------- physical keyboard ---------- */
  const canType = () => heroActive && st.dive < 0.3 && three;
  window.addEventListener('keydown', (e) => {
    if (e.target.closest?.('input, textarea')) return;
    if (!canType()) return;
    if (soundOn) ensureAudio();
    if (!e.repeat) press(e.code);
    if (!e.metaKey && !e.ctrlKey && !e.altKey &&
        ['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'Backspace', 'Quote', 'Slash', 'PageDown', 'PageUp'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.metaKey && !e.ctrlKey) handleTyping(e.key);
  });
  window.addEventListener('keyup', (e) => { release(e.code); if (canType()) clickSound(e.code, true); });
  window.addEventListener('blur', () => three?.releaseAll());

  /* =========================================================
     Preloader
     ========================================================= */
  const loader = $('#loader');
  let shown = 0, target = 0;
  const setTarget = (v) => { target = Math.max(target, v); };
  // a colony of 3D ants builds the name out of crumbs while the site loads
  let colonyDone = false;
  try {
    initColony({ host: loader, lines: [...document.querySelectorAll('.loader-name .ln')], reduceMotion }).done.then(() => { colonyDone = true; });
  } catch (err) {
    console.warn('[colony] disabled', err);
    gsap.to('.loader-name .ln span', { y: 0, duration: 1.3, ease: 'expo.out', stagger: 0.12, delay: 0.15 });
    colonyDone = true;
  }
  let readyShown = false;
  const loaderTick = () => {
    shown += (target - shown) * 0.08;
    if (target - shown < 0.002) shown = target;
    $('#loaderCount').textContent = Math.round(shown * 100);
    $('#loaderBar').style.width = `${shown * 100}%`;
    if (shown >= 1 && colonyDone && !readyShown) {
      readyShown = true;
      gsap.ticker.remove(loaderTick);
      loader.classList.add('ready');
      gsap.to('.loader-bottom', { opacity: 0, y: 20, duration: 0.6, ease: 'power3.in' });
      gsap.fromTo('.loader-enter', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out', delay: 0.4 });
    }
  };
  gsap.ticker.add(loaderTick);

  // the 3D insect that writes the name on the front page
  let insect = null;
  try {
    insect = initInsect({ host: $('#home'), anchor: $('.hero-meta'), getFade: () => clamp(1 - st.dive * 4), reduceMotion });
  } catch (err) { console.warn('[insect] disabled', err); }

  $$('.enter-btn').forEach((b) => b.addEventListener('click', () => {
    setSound(false);
    insect?.start(2.6);
    loader.classList.remove('ready');
    const tl = gsap.timeline({
      onComplete: () => { loader.style.display = 'none'; },
    });
    tl.to('.loader-enter', { opacity: 0, y: -20, duration: 0.4, ease: 'power2.in' })
      .to('.loader-name .ln span', { yPercent: -110, duration: 0.8, ease: 'expo.in', stagger: 0.06 }, 0)
      .to(loader, { yPercent: -100, duration: 1.1, ease: 'expo.inOut' }, 0.5)
      .add(() => { document.body.classList.remove('is-loading'); startIntro(); }, 0.75);
  }));

  /* =========================================================
     Three.js scene
     ========================================================= */
  // Libraries are bundled by Vite; the loader waits for the fonts (canvas text needs them) and a GPU warm-up.
  const fonts = [document.fonts.load('400 40px Poppins'), document.fonts.load('500 40px Poppins')];
  let loaded = 0;
  fonts.forEach((p) => p.then(() => setTarget((++loaded / fonts.length) * 0.7)).catch(() => {}));
  Promise.allSettled(fonts).then(() => {
    setTarget(0.85);
    requestAnimationFrame(() => {
      try {
        makeWallpaper();
        three = buildScene();
      } catch (err) {
        console.error(err);
        document.body.classList.add('no-webgl');
      }
      setTarget(1);
    });
  });

  function buildScene() {
    const canvas = $('#webgl');
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    RectAreaLightUniformsLib.init();

    const BG = new THREE.Color('#05070d');
    const scene = new THREE.Scene();
    scene.background = BG;
    scene.fog = new THREE.Fog(BG, 11, 24);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.45;

    const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 60);
    let poolK = 0.22; // floor glow strength, set by the theme
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    /* ---------- helpers ---------- */
    const rrShape = (w, h, r) => {
      const s = new THREE.Shape(); const x = -w / 2, y = -h / 2;
      s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
      s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
      s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
      return s;
    };
    const canvasTex = (w, h, draw, srgb = true) => {
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      draw(cv.getContext('2d'), w, h);
      const t = new THREE.CanvasTexture(cv);
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = maxAniso;
      return t;
    };

    /* ---------- materials ---------- */
    // Matte, bead-blasted aluminium: a fine grain in the roughness, no clearcoat, no gloss.
    const grain = canvasTex(256, 256, (x) => {
      const img = x.createImageData(256, 256);
      for (let i = 0; i < img.data.length; i += 4) {
        const g = 200 + Math.random() * 55;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = g; img.data[i + 3] = 255;
      }
      x.putImageData(img, 0, 0);
    }, false);
    grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
    grain.repeat.set(6, 6);
    const alu = new THREE.MeshStandardMaterial({
      color: '#c2c6cc', metalness: 0.78, roughness: 0.78, roughnessMap: grain,
    });
    const darkMetal = new THREE.MeshStandardMaterial({ color: '#2a2d33', metalness: 0.7, roughness: 0.7 });
    const bezelMat = new THREE.MeshStandardMaterial({ color: '#060607', roughness: 0.85, metalness: 0, envMapIntensity: 0.2 });
    const wellMat = new THREE.MeshStandardMaterial({ color: '#0b0c0e', roughness: 0.8, metalness: 0.2 });

    /* ---------- dimensions (≈ 14" laptop, 1 unit = 10 cm) ---------- */
    const W = 3.13, D = 2.21, BH = 0.085;
    const LH = 2.17, LT = 0.045;
    const DW = 2.96, DH = 1.85;

    const par = new THREE.Group();     // mouse parallax + float
    const laptop = new THREE.Group();  // intro animation
    par.add(laptop);
    scene.add(par);

    /* ---------- base ---------- */
    const base = new THREE.Mesh(new RoundedBoxGeometry(W, BH, D, 6, 0.04), alu);
    base.position.y = BH / 2;
    base.castShadow = true; base.receiveShadow = true;
    laptop.add(base);

    // keyboard well
    const KW = 2.52, KGAP = 0.02, ROW_GAP = 0.022, Z_TOP = -0.985;
    const rowDepths = [0.085, 0.145, 0.145, 0.145, 0.145, 0.145];
    const kbDepth = rowDepths.reduce((a, b) => a + b, 0) + ROW_GAP * (rowDepths.length - 1);
    const well = new THREE.Mesh(new THREE.ShapeGeometry(rrShape(KW + 0.07, kbDepth + 0.06, 0.03)), wellMat);
    well.rotation.x = -Math.PI / 2;
    well.position.set(0, BH + 0.0004, Z_TOP + kbDepth / 2);
    laptop.add(well);

    // speaker grilles
    const grillTex = canvasTex(128, 768, (x, w, h) => {
      x.fillStyle = 'rgba(0,0,0,.55)';
      for (let yy = 6; yy < h; yy += 10) for (let xx = 6 + ((yy / 10) % 2) * 5; xx < w; xx += 10) {
        x.beginPath(); x.arc(xx, yy, 2.4, 0, Math.PI * 2); x.fill();
      }
    });
    [-1, 1].forEach((s) => {
      const g = new THREE.Mesh(new THREE.PlaneGeometry(0.16, kbDepth),
        new THREE.MeshStandardMaterial({ map: grillTex, transparent: true, roughness: 0.6, metalness: 0.5, depthWrite: false }));
      g.rotation.x = -Math.PI / 2;
      g.position.set(s * (KW / 2 + 0.15), BH + 0.0006, Z_TOP + kbDepth / 2);
      laptop.add(g);
    });

    // trackpad
    const tpBorder = new THREE.Mesh(new THREE.ShapeGeometry(rrShape(1.37, 0.82, 0.07)),
      new THREE.MeshStandardMaterial({ color: '#8a8f97', metalness: 0.7, roughness: 0.7 }));
    tpBorder.rotation.x = -Math.PI / 2; tpBorder.position.set(0, BH + 0.0004, 0.47);
    const tp = new THREE.Mesh(new THREE.ShapeGeometry(rrShape(1.35, 0.8, 0.065)),
      new THREE.MeshStandardMaterial({ color: '#b8bcc3', metalness: 0.55, roughness: 0.72 }));
    tp.rotation.x = -Math.PI / 2; tp.position.set(0, BH + 0.0008, 0.47);
    laptop.add(tpBorder, tp);

    // hinge
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, W * 0.84, 24), darkMetal);
    hinge.rotation.z = Math.PI / 2;
    hinge.position.set(0, BH - 0.005, -D / 2 + 0.03);
    laptop.add(hinge);

    /* ---------- keys ---------- */
    const keyMap = {};
    const keyBodies = [];
    const geoCache = {};
    const KH = 0.016, KEY_TOP = BH + 0.0065;
    const pitch = (KW + KGAP) / 15;
    const labelColor = new THREE.Color(0.62, 0.68, 0.78);
    const glowColor = new THREE.Color(0.45, 1.7, 3.2);
    const PX = 720;

    function labelTex(label, w, d, align) {
      return canvasTex(Math.max(8, Math.round(w * PX)), Math.round(d * PX), (x, cw, ch) => {
        x.fillStyle = '#fff';
        const pad = ch * 0.16;
        if (align === 'c') {
          x.font = `400 ${ch * 0.36}px Poppins`; x.textAlign = 'center'; x.textBaseline = 'middle';
          x.fillText(label, cw / 2, ch / 2 + 2);
        } else if (align === 's') {
          x.font = `400 ${ch * 0.36}px Poppins`; x.textAlign = 'center'; x.textBaseline = 'middle';
          x.fillText(label, cw / 2, ch / 2 + 1);
        } else {
          x.font = `400 ${ch * 0.2}px Poppins`; x.textBaseline = 'bottom';
          x.textAlign = align === 'r' ? 'right' : 'left';
          x.fillText(label, align === 'r' ? cw - pad : pad, ch - pad * 0.8);
        }
      });
    }

    function addKey(label, code, x, z, w, d, align) {
      const gk = `${w.toFixed(4)}|${d.toFixed(4)}`;
      geoCache[gk] ||= new RoundedBoxGeometry(w, KH, d, 2, 0.008);
      const body = new THREE.Mesh(geoCache[gk], new THREE.MeshStandardMaterial({
        color: '#0c0d10', roughness: 0.82, metalness: 0.05, envMapIntensity: 0.4, emissive: '#00a1e0', emissiveIntensity: 0,
      }));
      body.castShadow = false;
      body.userData.code = code;
      const g = new THREE.Group();
      g.position.set(x, KEY_TOP - KH / 2, z);
      g.add(body);
      let lbl = null;
      if (label) {
        lbl = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.94, d * 0.94), new THREE.MeshBasicMaterial({
          map: labelTex(label, w * 0.94, d * 0.94, align), transparent: true, depthWrite: false,
          color: labelColor.clone(), toneMapped: false,
        }));
        lbl.rotation.x = -Math.PI / 2;
        lbl.position.y = KH / 2 + 0.0006;
        g.add(lbl);
      }
      laptop.add(g);
      keyBodies.push(body);
      keyMap[code] = { g, body, lbl, y0: g.position.y, v: { t: 0 } };
    }

    let zc = Z_TOP;
    KB_ROWS.forEach((row, ri) => {
      const d = rowDepths[ri];
      const zRow = zc + d / 2;
      let x = -KW / 2;
      row.forEach((spec) => {
        if (spec === 'ARROWS') {
          const kw = pitch - KGAP;
          const hd = (d - 0.008) / 2;
          const zUp = zRow - hd / 2 - 0.004, zDn = zRow + hd / 2 + 0.004;
          addKey('◀', 'ArrowLeft', x + kw / 2, zDn, kw, hd, 's');
          addKey('▲', 'ArrowUp', x + pitch + kw / 2, zUp, kw, hd, 's');
          addKey('▼', 'ArrowDown', x + pitch + kw / 2, zDn, kw, hd, 's');
          addKey('▶', 'ArrowRight', x + pitch * 2 + kw / 2, zDn, kw, hd, 's');
          x += pitch * 3;
          return;
        }
        const [label, code, u, align] = spec;
        const kw = u * pitch - KGAP;
        addKey(label, code, x + kw / 2, zRow, kw, d, align);
        x += u * pitch;
      });
      zc += d + ROW_GAP;
    });

    // light that flashes under the pressed key
    const keyLight = new THREE.PointLight('#1ec8ff', 0, 0.9, 2);
    laptop.add(keyLight);

    function applyGlow(k) {
      const t = k.v.t;
      k.body.material.emissiveIntensity = t * 1.4;
      if (k.lbl) k.lbl.material.color.copy(labelColor).lerp(glowColor, t);
    }
    function pressKey(code) {
      const k = keyMap[code];
      if (!k) return;
      gsap.to(k.g.position, { y: k.y0 - 0.0035, duration: 0.05, ease: 'power2.out', overwrite: true });
      gsap.to(k.v, { t: 1, duration: 0.05, overwrite: true, onUpdate: () => applyGlow(k) });
      keyLight.position.set(k.g.position.x, BH + 0.12, k.g.position.z);
      gsap.fromTo(keyLight, { intensity: 0.9 }, { intensity: 0, duration: 0.7, ease: 'power2.out', overwrite: true });
    }
    function releaseKey(code) {
      const k = keyMap[code];
      if (!k) return;
      gsap.to(k.g.position, { y: k.y0, duration: 0.18, ease: 'power2.out', overwrite: true, onComplete: () => { k.g.position.y = k.y0; } });
      gsap.to(k.v, { t: 0, duration: 0.6, ease: 'power2.out', overwrite: true, onUpdate: () => applyGlow(k) });
    }
    const releaseAll = () => Object.keys(keyMap).forEach(releaseKey);

    /* ---------- lid ---------- */
    const lid = new THREE.Group();
    lid.position.set(0, BH + 0.0085, -D / 2 + 0.025);
    laptop.add(lid);

    const shell = new THREE.Mesh(new RoundedBoxGeometry(W, LH, LT, 5, 0.02), alu);
    shell.position.set(0, LH / 2, -LT / 2);
    shell.castShadow = true;
    lid.add(shell);

    const bezel = new THREE.Mesh(new THREE.ShapeGeometry(rrShape(W - 0.03, LH - 0.03, 0.07)), bezelMat);
    bezel.position.set(0, LH / 2, 0.0008);
    lid.add(bezel);

    const dispY = LH - 0.075 - DH / 2;
    const screenTex = new THREE.CanvasTexture(screenCanvas);
    screenTex.colorSpace = THREE.SRGBColorSpace;
    screenTex.anisotropy = maxAniso;
    const display = new THREE.Mesh(new THREE.PlaneGeometry(DW, DH),
      new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false, color: new THREE.Color(0, 0, 0) }));
    display.position.set(0, dispY, 0.0016);
    lid.add(display);

    const cam = new THREE.Mesh(new THREE.CircleGeometry(0.01, 24), new THREE.MeshBasicMaterial({ color: '#151a24' }));
    cam.position.set(0, LH - 0.038, 0.002);
    lid.add(cam);

    const logoTex = canvasTex(512, 256, (x, w, h) => {
      x.font = '500 170px Poppins'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.shadowColor = '#1ec8ff'; x.shadowBlur = 40;
      x.fillStyle = '#e8f8ff'; x.fillText('KM', w / 2, h / 2 + 8);
      x.shadowBlur = 0; x.fillText('KM', w / 2, h / 2 + 8);
    });
    const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.31), new THREE.MeshBasicMaterial({
      map: logoTex, transparent: true, depthWrite: false, toneMapped: false, color: new THREE.Color(1.25, 1.25, 1.25),
    }));
    logo.position.set(0, LH / 2, -LT - 0.001);
    logo.rotation.set(0, Math.PI, 0);
    logo.rotateZ(Math.PI);
    lid.add(logo);

    // the screen lights the keyboard
    const screenLight = new THREE.RectAreaLight('#7cc4ff', 0, DW, DH);
    screenLight.position.set(0, dispY, 0.03);
    screenLight.rotation.y = Math.PI;
    lid.add(screenLight);

    const LID_CLOSED = Math.PI / 2, LID_OPEN = -0.34;

    /* ---------- environment: lights, floor, shadow, text, dust ---------- */
    const key = new THREE.DirectionalLight('#ffffff', 1.1);
    key.position.set(3, 7, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
    scene.add(key);
    const rimB = new THREE.DirectionalLight('#1ec8ff', 1.6); rimB.position.set(-6, 3, -5); scene.add(rimB);
    const rimV = new THREE.DirectionalLight('#7b5cff', 1.4); rimV.position.set(6, 2.5, -4); scene.add(rimV);
    const hemi = new THREE.HemisphereLight('#9fb8ff', '#05070d', 0.35); scene.add(hemi);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.45 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.02; floor.receiveShadow = true;
    scene.add(floor);
    const blobTex = canvasTex(256, 256, (x) => {
      const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, 'rgba(0,0,0,.9)'); g.addColorStop(0.55, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    });
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.8), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0 }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = -0.015;
    scene.add(blob);
    // blue glow pool on the floor, appears when the screen turns on
    const poolTex = canvasTex(256, 256, (x) => {
      const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, 'rgba(30,170,255,.55)'); g.addColorStop(1, 'rgba(30,170,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    });
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.2), new THREE.MeshBasicMaterial({
      map: poolTex, transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending,
    }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(0, -0.012, 1.4);
    scene.add(pool);

    const bgTex = canvasTex(4096, 560, (x, w, h) => {
      x.font = '500 400px Poppins'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,.13)';
      x.strokeText('SALESFORCE', w / 2, h / 2);
    });
    const bgText = new THREE.Mesh(new THREE.PlaneGeometry(20, 20 * 560 / 4096), new THREE.MeshBasicMaterial({
      map: bgTex, transparent: true, opacity: 0, depthWrite: false, fog: false,
    }));
    bgText.position.set(0, 1.25, -7);
    scene.add(bgText);

    const dotTex = canvasTex(64, 64, (x) => {
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    });
    const N = 420;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 18;
      pos[i * 3 + 1] = Math.random() * 7 - 0.5;
      pos[i * 3 + 2] = Math.random() * -12 + 4;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
      size: 0.05, map: dotTex, color: '#8fd6ff', transparent: true, opacity: 0.55,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    scene.add(dust);

    /* ---------- post-processing ---------- */
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.45, 0.5, 1.0);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());

    /* ---------- camera framing ---------- */
    const lookA = new THREE.Vector3(0, 0.9, 0);
    const camA = new THREE.Vector3();
    const camFar = new THREE.Vector3(0, 1.8, 9);
    function resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      renderer.setSize(w, h, false);
      composer.setSize(w, h);
      composer.setPixelRatio(renderer.getPixelRatio());
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const vfov = THREE.MathUtils.degToRad(camera.fov);
      const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
      const dist = Math.max(8.2, 2.5 / Math.tan(hfov / 2));
      camA.set(0, 0.27, 1).normalize().multiplyScalar(dist).add(lookA);
      // keep the fog behind the laptop however far the camera backs off (narrow screens)
      if (scene.fog) { scene.fog.near = dist + 2.8; scene.fog.far = dist + 15.8; }
    }
    resize();
    window.addEventListener('resize', resize);

    /* ---------- pointer: parallax, hover + click keys ---------- */
    const mouse = { x: 0, y: 0 };
    const ndc = new THREE.Vector2();
    const ray = new THREE.Raycaster();
    let hoverKey = false;
    window.addEventListener('pointermove', (e) => {
      mouse.x = (e.clientX / innerWidth) * 2 - 1;
      mouse.y = (e.clientY / innerHeight) * 2 - 1;
    });
    const pickKey = (e) => {
      const r = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(keyBodies, false)[0];
      return hit ? hit.object.userData.code : null;
    };
    canvas.addEventListener('pointermove', (e) => {
      if (!st.introDone) return;
      const h = !!pickKey(e);
      if (h !== hoverKey) {
        hoverKey = h;
        canvas.style.cursor = h ? 'pointer' : '';
        $('#cursorRing').classList.toggle('hover', h);
      }
    });
    canvas.addEventListener('pointerdown', (e) => {
      if (!st.introDone) return;
      const code = pickKey(e);
      if (!code) return;
      if (soundOn) ensureAudio();
      tap(code, 150);
      let k = null;
      if (code.startsWith('Key')) k = code.slice(3).toLowerCase();
      else if (code.startsWith('Digit')) k = code.slice(5);
      else k = { Space: ' ', Enter: 'Enter', Backspace: 'Backspace', Minus: '-', Equal: '=', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'" }[code];
      if (k) handleTyping(k);
    });

    /* ---------- render loop ---------- */
    const clock = new THREE.Clock();
    const camB = new THREE.Vector3(), lookB = new THREE.Vector3(), nrm = new THREE.Vector3(), q = new THREE.Quaternion();
    const camPos = new THREE.Vector3(), look = new THREE.Vector3();
    const heroUI = $('#heroUI');
    const fade = $('#heroFade');

    function frame() {
      requestAnimationFrame(frame);
      if (!heroActive || st.deepCover) return;
      const t = clock.getElapsedTime();
      const p = st.dive;
      const pe = p * p * (3 - 2 * p);

      // parallax + gentle float
      const k = 1 - pe;
      par.rotation.y += (mouse.x * 0.28 * k - par.rotation.y) * 0.045;
      par.rotation.x += (mouse.y * 0.05 * k - par.rotation.x) * 0.045;
      par.position.y = Math.sin(t * 1.1) * 0.025 * k;

      lid.rotation.x = THREE.MathUtils.lerp(LID_CLOSED, LID_OPEN, st.lidOpen);

      const b = st.screen;
      display.material.color.setScalar(b * 0.88);
      screenLight.intensity = b * 0.7;
      pool.material.opacity = b * poolK;
      blob.material.opacity = st.camIn * 0.75;

      // camera: intro dolly → resting pose → dive into the screen on scroll
      camPos.lerpVectors(camFar, camA, st.camIn);
      display.getWorldPosition(lookB);
      display.getWorldQuaternion(q);
      nrm.set(0, 0, 1).applyQuaternion(q);
      camB.copy(lookB).addScaledVector(nrm, 1.2);
      camPos.lerp(camB, pe);
      look.lerpVectors(lookA, lookB, pe);
      camera.position.copy(camPos);
      camera.lookAt(look);

      bgText.position.x = -mouse.x * 0.6;
      dust.rotation.y = t * 0.012;
      dust.position.y = Math.sin(t * 0.3) * 0.15;

      heroUI.style.opacity = st.uiIn * clamp(1 - p * 5);
      fade.style.opacity = clamp((p - 0.7) / 0.3);

      composer.render();
    }
    frame();

    /* ---------- dark / light theme for the 3D scene ---------- */
    const THEMES = {
      dark: {
        bg: '#05070d', env: 0.45, exp: 0.95, key: 1.1, rimB: 1.6, rimV: 1.4, hemi: 0.3, sky: '#c4cde0', ground: '#05070d',
        bloom: 0.45, dust: '#8fd6ff', dustOp: 0.55, text: '#ffffff', textOp: 1, pool: 0.22, shadow: 0.45,
      },
      light: {
        bg: '#eef0f5', env: 0.95, exp: 1.0, key: 1.7, rimB: 0.5, rimV: 0.4, hemi: 0.7, sky: '#ffffff', ground: '#cfd4de',
        bloom: 0.18, dust: '#5a78b0', dustOp: 0.45, text: '#0c1020', textOp: 0.9, pool: 0.06, shadow: 0.13,
      },
    };
    let cur = { ...THEMES.dark };
    const COLOR_KEYS = ['bg', 'sky', 'ground', 'dust', 'text'];
    const mix = (a, b, k) => {
      const o = {};
      for (const key of Object.keys(b)) {
        o[key] = COLOR_KEYS.includes(key)
          ? `#${new THREE.Color(a[key]).lerp(new THREE.Color(b[key]), k).getHexString()}`
          : a[key] + (b[key] - a[key]) * k;
      }
      return o;
    };
    function applyTheme(v) {
      BG.set(v.bg); scene.fog.color.set(v.bg);
      scene.environmentIntensity = v.env;
      renderer.toneMappingExposure = v.exp;
      key.intensity = v.key; rimB.intensity = v.rimB; rimV.intensity = v.rimV;
      hemi.intensity = v.hemi; hemi.color.set(v.sky); hemi.groundColor.set(v.ground);
      bloom.strength = v.bloom;
      dust.material.color.set(v.dust); dust.material.opacity = v.dustOp;
      bgText.material.color.set(v.text);
      poolK = v.pool;
      floor.material.opacity = v.shadow;
      cur = v;
    }
    let themeTween = null;
    function setTheme(name, animate) {
      const to = THEMES[name];
      themeTween?.kill();
      const blend = name === 'light' ? THREE.NormalBlending : THREE.AdditiveBlending;
      dust.material.blending = blend; dust.material.needsUpdate = true;
      if (!animate) { applyTheme({ ...to }); composer.render(); return; }
      const from = { ...cur };
      const o = { k: 0 };
      themeTween = gsap.to(o, { k: 1, duration: 1.1, ease: 'power2.inOut', onUpdate: () => applyTheme(mix(from, to, o.k)) });
    }
    setTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark', false);

    return { screenTex, pressKey, releaseKey, releaseAll, laptop, bgText, setTheme };
  }

  /* =========================================================
     Intro sequence: flip in → lid opens → boot → typing
     ========================================================= */
  function startIntro() {
    if (!three) { lenis.start(); gsap.to(st, { uiIn: 1, duration: 1 }); return; }
    const { laptop, bgText } = three;
    const tl = gsap.timeline({ onComplete: () => {} });
    if (reduceMotion) tl.timeScale(3);
    tl.to(st, { camIn: 1, duration: 3.2, ease: 'expo.out' }, 0)
      .fromTo(laptop.position, { y: -2.4, z: -1.5 }, { y: 0, z: 0, duration: 2.6, ease: 'expo.out' }, 0)
      .fromTo(laptop.rotation, { x: Math.PI * 1.5, y: -Math.PI * 1.1, z: 0.35 }, { x: 0, y: 0, z: 0, duration: 2.8, ease: 'expo.out' }, 0)
      .fromTo(laptop.scale, { x: 0.35, y: 0.35, z: 0.35 }, { x: 1, y: 1, z: 1, duration: 2.4, ease: 'expo.out' }, 0)
      .to(bgText.material, { opacity: 1, duration: 2.5, ease: 'power2.out' }, 0.9)
      .to(st, { lidOpen: 1, duration: 2.1, ease: 'power3.inOut' }, 1.6)
      .add(bootScreen, 2.8)
      .to(st, { uiIn: 1, duration: 1.4, ease: 'power2.out' }, 3.4)
      .add(() => lenis.start(), 3.0);
  }
  function bootScreen() {
    S.mode = 'boot'; S.boot = 0; drawScreen();
    gsap.timeline()
      .to(st, { screen: 0.9, duration: 0.07 })
      .to(st, { screen: 0.25, duration: 0.06 })
      .to(st, { screen: 1, duration: 0.5, ease: 'power2.out' })
      .to(S, { boot: 1, duration: 1.1, ease: 'power1.inOut', onUpdate: drawScreen }, 0.2)
      .add(() => { S.mode = 'desk'; drawScreen(); introTyping(); });
  }

  /* =========================================================
     Scroll: hero dive into the screen (pinned)
     ========================================================= */
  const fadeEl = document.createElement('div');
  fadeEl.id = 'heroFade';
  fadeEl.style.cssText = 'position:absolute;inset:0;background:var(--bg);opacity:0;pointer-events:none;';
  $('#home').appendChild(fadeEl);

  // one long pin: first the dive into the screen, then the deep dive into the hardware
  let deep = null;
  try { deep = initDeepDive({ host: $('#home'), reduceMotion }); } catch (err) { console.warn('[deep dive] disabled', err); }
  const deepOut = document.createElement('div');
  deepOut.className = 'deep-out';
  $('#home').appendChild(deepOut);
  // once you're through the screen, the hardware journey plays itself and lands on Agent K
  let autoRun = false;
  ScrollTrigger.create({
    trigger: '#home', start: 'top top', end: () => (deep ? '+=125%' : '+=110%'), pin: true, scrub: 0.8,
    onUpdate: (s) => {
      if (!deep) { st.dive = s.progress; return; }
      st.dive = clamp(s.progress / 0.58);
      const enter = clamp((st.dive - 0.86) / 0.14);
      const dp = clamp((s.progress - 0.55) / 0.45);
      if (s.direction > 0 && dp > 0.02 && dp < 0.9 && !autoRun && !navJump && !reduceMotion) {
        autoRun = true;
        lenis.scrollTo('#agent', { duration: 2.2, easing: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2), lock: true, onComplete: () => { autoRun = false; } });
      }
      if (s.progress < 0.45) autoRun = false;
      st.deepCover = enter >= 1;
      deep.setProgress(dp, enter);
      deepOut.style.opacity = String(clamp((dp - 0.965) / 0.035));
    },
  });
  ScrollTrigger.create({
    trigger: $('#home').parentElement, start: 'top bottom', end: 'bottom top', // pin-spacer covers the pinned distance
    onToggle: (s) => { heroActive = s.isActive; },
  });

  /* =========================================================
     Agent K — the transition after the screen dive
     ========================================================= */
  try {
    initAgent({
      lenis, reduceMotion, clickSound, ensureAudio,
      getSound: () => soundOn,
      setSound,
      onSound: (f) => soundListeners.push(f),
    });
  } catch (err) {
    console.error('Agent K failed to start', err);
  }

  /* =========================================================
     Section animations
     ========================================================= */
  // split headings into words that rise into view
  $$('[data-split]').forEach((el) => {
    el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="w"><span>${w}</span></span>`).join(' ');
    gsap.from(el.querySelectorAll('.w > span'), {
      yPercent: 115, rotate: 5, duration: 1.3, ease: 'expo.out', stagger: 0.07,
      scrollTrigger: { trigger: el, start: 'top 85%' },
    });
  });

  // statement: words light up while scrolling
  $$('[data-words]').forEach((el) => {
    el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="wd">${w}</span>`).join(' ');
    gsap.to(el.querySelectorAll('.wd'), {
      opacity: 1, stagger: 0.06, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 78%', end: 'bottom 45%', scrub: true },
    });
  });

  // stats counter + entrance
  gsap.from('.stat', { y: 60, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: '.about-stats', start: 'top 85%' } });
  $$('[data-count]').forEach((el) => {
    const o = { v: 0 };
    gsap.to(o, { v: +el.dataset.count, duration: 1.6, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 85%' },
      onUpdate: () => { el.textContent = Math.round(o.v); } });
  });

  // marquee — speeds up with scroll velocity
  const marquees = $$('.marquee-track').map((tr) => {
    const dir = +tr.dataset.dir;
    return gsap.fromTo(tr, { xPercent: dir < 0 ? 0 : -50 }, { xPercent: dir < 0 ? -50 : 0, duration: 28, ease: 'none', repeat: -1 });
  });
  let boost = 0;
  ScrollTrigger.create({ onUpdate: (s) => { boost = Math.min(Math.abs(s.getVelocity()) / 350, 6); } });
  gsap.ticker.add(() => { boost *= 0.93; marquees.forEach((m) => m.timeScale(1 + boost)); });

  // skills rows
  gsap.from('.cap', { y: 70, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: '.caps', start: 'top 82%' } });

  // experience timeline
  gsap.to('.exp-line i', { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.exp', start: 'top 70%', end: 'bottom 70%', scrub: true } });
  $$('.exp-item').forEach((it) => gsap.from(it, { x: 60, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: it, start: 'top 80%' } }));

  // projects: horizontal scroll on desktop
  const mm = gsap.matchMedia();
  mm.add('(min-width: 901px)', () => {
    const track = $('#hTrack');
    const dist = () => Math.max(0, track.scrollWidth - innerWidth);
    gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: '#projects', start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 1, invalidateOnRefresh: true },
    });
  });
  mm.add('(max-width: 900px)', () => {
    $$('.proj').forEach((p) => gsap.from(p, { y: 80, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: p, start: 'top 85%' } }));
  });

  gsap.from('.contact-sub, .contact-links .btn', { y: 40, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: '.contact-links', start: 'top 90%' } });

  /* =========================================================
     Custom cursor + magnetic elements
     ========================================================= */
  if (!isTouch) {
    const dot = $('#cursorDot'), ring = $('#cursorRing');
    const dx = gsap.quickTo(dot, 'x', { duration: 0.08 }), dy = gsap.quickTo(dot, 'y', { duration: 0.08 });
    const rx = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3' });
    window.addEventListener('pointermove', (e) => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); });
    $$('a, button').forEach((el) => {
      el.addEventListener('pointerenter', () => ring.classList.add('hover'));
      el.addEventListener('pointerleave', () => ring.classList.remove('hover'));
    });
    $$('[data-magnetic]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * 0.3, y: (e.clientY - r.top - r.height / 2) * 0.35, duration: 0.5, ease: 'power3.out' });
      });
      el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, .4)' }));
    });
  }

  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
