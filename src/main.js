/* =========================================================
   Kapil Makhija — Portfolio, delivered as an agent (AaaS)
   Three.js (the agent core) · GSAP + ScrollTrigger · Lenis
   ========================================================= */
import './style.css';
import '@fontsource/poppins/400.css';
import '@fontsource/poppins/500.css';
// styles are applied by now: reveal the page (see the inline <style> in index.html)
document.documentElement.classList.add('css-ready');
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initCore } from './core.js';
import { initAgent } from './agent.js';

(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const isTouch = matchMedia('(hover: none)').matches;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  $('#year').textContent = new Date().getFullYear();

  gsap.registerPlugin(ScrollTrigger);

  /* =========================================================
     Smooth scroll (Lenis) wired into GSAP's ticker
     ========================================================= */
  // every load starts at the top: no restored scroll, no jump to a #section in the URL
  // clickjacking guard: the site never runs inside someone else's frame
if (window.top !== window.self) {
  document.documentElement.style.display = 'none';
  try { window.top.location.href = window.location.href; } catch { /* sandboxed frame: stay hidden */ }
}
history.scrollRestoration = 'manual';
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  window.scrollTo(0, 0);
  addEventListener('pagehide', () => window.scrollTo(0, 0));
  addEventListener('pageshow', (e) => { if (e.persisted) window.scrollTo(0, 0); });
  const lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
if (import.meta.env.DEV) { window.__lenis = lenis; window.__ST = ScrollTrigger; }
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();

  /* =========================================================
     Nav: GSAP owns it
     - unfolds from the centre after the loading screen, links rise in one by one
     - a soft pill glides to whichever link you hover, and rests on the current section
     - link text rolls up on hover; the logo badge flips; the theme icon spins
     - slides away when you scroll down, glides back when you scroll up,
       and tightens once you're past the first screen
     - a hairline along the bottom fills with your scroll progress
     ========================================================= */
  const nav = $('#nav');
  const navLinks = $$('nav a:not(.nav-cta)', nav);
  const navBox = $('nav', nav);
  gsap.set(nav, { xPercent: -50 });

  // the gliding pill + progress hairline
  const pill = document.createElement('span');
  pill.className = 'nav-pill';
  navBox.prepend(pill);
  const navProg = document.createElement('i');
  navProg.className = 'nav-progress';
  nav.append(navProg);

  // split each link into two stacked copies of its letters for the roll
  navLinks.forEach((a) => {
    const chars = [...a.textContent].map((c) => `<span>${c === ' ' ? '&nbsp;' : c}</span>`).join('');
    a.setAttribute('aria-label', a.textContent);
    a.innerHTML = `<span class="roll" aria-hidden="true"><span class="r1">${chars}</span><span class="r2">${chars}</span></span>`;
  });

  let activeLink = null, hovering = false;
  function movePill(a, instant = false) {
    if (!a || innerWidth < 900) { gsap.to(pill, { opacity: 0, duration: 0.3 }); return; }
    const nb = navBox.getBoundingClientRect(), r = a.getBoundingClientRect();
    gsap.to(pill, {
      x: r.left - nb.left - 14, width: r.width + 28, opacity: 1,
      duration: instant || reduceMotion ? 0 : 0.6, ease: 'expo.out', overwrite: 'auto',
    });
  }
  navLinks.forEach((a) => {
    const r1 = $$('.r1 > span', a), r2 = $$('.r2 > span', a);
    a.addEventListener('mouseenter', () => {
      hovering = true;
      movePill(a);
      a.classList.add('hot');
      if (reduceMotion) return;
      gsap.to(r1, { yPercent: -110, duration: 0.45, ease: 'power3.inOut', stagger: 0.018, overwrite: true });
      gsap.fromTo(r2, { yPercent: 0 }, { yPercent: -100, duration: 0.45, ease: 'power3.inOut', stagger: 0.018, overwrite: true });
    });
    a.addEventListener('mouseleave', () => {
      a.classList.remove('hot');
      if (!reduceMotion) {
        gsap.to(r1, { yPercent: 0, duration: 0.4, ease: 'power3.out', stagger: 0.01, overwrite: true });
        gsap.to(r2, { yPercent: 0, duration: 0.4, ease: 'power3.out', stagger: 0.01, overwrite: true });
      }
    });
  });
  navBox.addEventListener('mouseleave', () => { hovering = false; movePill(activeLink); });
  addEventListener('resize', () => movePill(activeLink, true));

  // the current section lights its link (wired up once the scroll scenes exist)
  function setActiveLink(id) {
    const a = navLinks.find((l) => l.getAttribute('href') === `#${id}`) || null;
    if (a === activeLink) return;
    navLinks.forEach((l) => l.classList.toggle('active', l === a));
    activeLink = a;
    if (!hovering) movePill(a);
  }

  // theme icon spins
  $('#themeBtn').addEventListener('click', () => { if (!reduceMotion) gsap.fromTo('#themeBtn', { rotate: -150, scale: 0.6 }, { rotate: 0, scale: 1, duration: 0.9, ease: 'back.out(2)' }); });

  // hide on the way down, back on the way up; tighter past the first screen
  let navHidden = false, navCompact = false;
  const fullW = () => Math.min(1280, innerWidth - 28);
  const compactW = () => Math.min(1060, innerWidth - 28);
  lenis.on('scroll', ({ scroll, direction }) => {
    const hide = direction === 1 && scroll > 200 && !document.body.classList.contains('agent-open') && !document.body.classList.contains('menu-open');
    if (hide !== navHidden) {
      navHidden = hide;
      gsap.to(nav, { yPercent: hide ? -160 : 0, duration: reduceMotion ? 0 : hide ? 0.5 : 0.8, ease: hide ? 'power3.in' : 'expo.out', overwrite: 'auto' });
    }
    const compact = scroll > innerHeight * 0.5 && innerWidth >= 900;
    if (compact !== navCompact) {
      navCompact = compact;
      gsap.to(nav, { width: compact ? compactW() : fullW(), duration: reduceMotion ? 0 : 0.9, ease: 'expo.inOut', onUpdate: () => { movePill(activeLink, true); placeHalves(navSplit, false); } });
    }
  });
  addEventListener('resize', () => gsap.set(nav, { width: navCompact ? compactW() : fullW() }));
  gsap.set(nav, { width: fullW() });

  /* ---------- click the middle of the bar: it snaps into two pills (and back) ----------
     The bar's glass is drawn by two halves that meet in the middle; splitting shrinks
     each half around its own content, with a crack of light and a springy kick. */
  const halves = ['l', 'r'].map((side) => {
    const h = document.createElement('span');
    h.className = `nav-half ${side}`;
    nav.prepend(h);
    return h;
  });
  const crack = document.createElement('span');
  crack.className = 'nav-crack';
  const sweep = document.createElement('span');
  sweep.className = 'nav-sweep';
  nav.append(crack, sweep);
  let navSplit = false;
  function halfLayout(split) {
    const nb = nav.getBoundingClientRect();
    const W = nav.offsetWidth; // layout width, unaffected by any squash in progress
    if (!split) return [{ left: 0, width: W / 2 + 1, r: 0 }, { left: W / 2, width: W / 2, r: 0 }];
    const lr = $('.logo', nav).getBoundingClientRect().right - nb.left + 22;
    const firstR = [...navBox.children].find((c) => c.offsetParent && !c.classList.contains('nav-pill'));
    const rl = (firstR ? firstR.getBoundingClientRect().left : nb.left + W / 2) - nb.left - 16;
    return [{ left: 0, width: lr, r: 40 }, { left: rl, width: W - rl, r: 40 }];
  }
  function placeHalves(split, animate, dur = 0.9, ease = 'elastic.out(1, 0.6)') {
    const [a, b] = halfLayout(split);
    const d = animate && !reduceMotion ? dur : 0;
    gsap.to(halves[0], { left: a.left, width: a.width, duration: d, ease, overwrite: 'auto' });
    gsap.to(halves[1], { left: b.left, width: b.width, duration: d, ease, overwrite: 'auto' });
  }
  let rejoinTimer = 0;
  function toggleSplit() {
    navSplit = !navSplit;
    // a split bar rejoins on its own after a few seconds
    clearTimeout(rejoinTimer);
    if (navSplit) rejoinTimer = setTimeout(() => { if (navSplit) toggleSplit(); }, 3000);
    nav.classList.toggle('split', navSplit);
    if (reduceMotion) { placeHalves(navSplit, false); return; }
    const tl = gsap.timeline();
    if (navSplit) {
      // crack of light down the seam, a shudder, then the halves kick apart
      tl.fromTo(crack, { scaleY: 0, opacity: 1 }, { scaleY: 1, duration: 0.18, ease: 'power2.out' })
        .fromTo(halves, { y: 0 }, { y: (i) => (i ? 2 : -2), duration: 0.06, repeat: 3, yoyo: true, ease: 'none' }, 0.05)
        .add(() => placeHalves(true, true), 0.22)
        .to(crack, { opacity: 0, duration: 0.35 }, 0.25)
        .fromTo(halves[0], { rotate: 0 }, { rotate: -2.5, duration: 0.18, ease: 'power2.out', yoyo: true, repeat: 1 }, 0.22)
        .fromTo(halves[1], { rotate: 0 }, { rotate: 2.5, duration: 0.18, ease: 'power2.out', yoyo: true, repeat: 1 }, 0.22)
        .fromTo([$('.logo', nav), navBox], { x: 0 }, { x: (i) => (i ? 10 : -10), duration: 0.2, ease: 'power2.out', yoyo: true, repeat: 1 }, 0.22);
    } else {
      // magnetic snap: a wind-up, the pills slam together, light bursts from the seam,
      // the bar squashes and wobbles back, and the links ripple out from the centre
      const content = [$('.logo', nav), navBox];
      const bits = [$('.logo', nav), ...navLinks, $('#themeBtn'), $('.nav-cta', nav)];
      tl.to(halves, { x: (i) => (i ? 16 : -16), duration: 0.28, ease: 'power2.out' }, 0)
        .to(content, { x: (i) => (i ? 16 : -16), duration: 0.28, ease: 'power2.out' }, 0)
        .add(() => placeHalves(false, true, 0.42, 'expo.in'), 0.28)
        .to(halves, { x: 0, duration: 0.42, ease: 'expo.in' }, 0.28)
        .to(content, { x: 0, duration: 0.42, ease: 'expo.in' }, 0.28)
        .fromTo(halves, { scaleX: 1 }, { scaleX: 1.04, duration: 0.42, ease: 'expo.in' }, 0.28)
        // impact
        .set(halves, { scaleX: 1 }, 0.7)
        .fromTo(crack, { scaleY: 0.2, opacity: 1 }, { scaleY: 1.3, opacity: 0, duration: 0.45, ease: 'expo.out', immediateRender: false }, 0.7)
        .fromTo(sweep, { scaleX: 0, opacity: 1 }, { scaleX: 1, opacity: 0, duration: 0.9, ease: 'expo.out', immediateRender: false }, 0.7)
        .fromTo(nav, { scaleX: 1.025, scaleY: 0.88 }, { scaleX: 1, scaleY: 1, duration: 1, ease: 'elastic.out(1.1, 0.35)', immediateRender: false }, 0.7)
        .fromTo(bits, { y: -7 }, { y: 0, duration: 0.9, ease: 'elastic.out(1, 0.4)', stagger: { each: 0.035, from: 'center' }, immediateRender: false }, 0.72);
    }
  }
  nav.addEventListener('click', (e) => {
    if (e.target.closest('a, button')) return;
    toggleSplit();
  });
  addEventListener('resize', () => placeHalves(navSplit, false));
  requestAnimationFrame(() => placeHalves(false, false));

  // entrance, played when the loading screen hands over
  function navIntro() {
    if (reduceMotion) { gsap.set(nav, { opacity: 1 }); return; }
    const items = [$('.logo', nav), ...navLinks, $('#themeBtn'), $('.nav-cta', nav)];
    gsap.timeline()
      .fromTo(nav, { clipPath: 'inset(0% 46% 0% 46% round 999px)', y: -24, opacity: 0 },
        { clipPath: 'inset(0% 0% 0% 0% round 999px)', y: 0, opacity: 1, duration: 1.3, ease: 'expo.inOut', clearProps: 'clipPath' })
      .fromTo(items, { y: 18, opacity: 0, filter: 'blur(6px)' },
        { y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.9, ease: 'expo.out', stagger: 0.06, clearProps: 'filter' }, 0.55)
      .add(() => { movePill(activeLink, true); placeHalves(navSplit, false); });
  }


  /* ---------- mobile menu: the 9 dots fold into an ✕, links rise in ---------- */
  const grid = $('#navGrid'), mMenu = $('#mMenu');
  const dots = grid ? [...grid.children] : [];
  let menuOpen = false;
  function setMenu(on) {
    if (!grid || on === menuOpen) return;
    menuOpen = on;
    if (on) document.body.classList.add('menu-open');
    grid.setAttribute('aria-expanded', String(on));
    grid.setAttribute('aria-label', on ? 'Close menu' : 'Open menu');
    mMenu.setAttribute('aria-hidden', String(!on));
    gsap.killTweensOf([dots, grid, mMenu, '.m-links span', '.m-links em', '.m-foot']);
    // the four corner dots shrink away; the remaining + turns 45° into an ✕
    const corner = (i) => i % 2 === 0 && i !== 4;
    gsap.to(dots, {
      scale: (i) => (on ? (corner(i) ? 0 : 1.25) : 1),
      duration: 0.5, ease: on ? 'back.out(2)' : 'power3.out', stagger: { each: 0.03, from: 'center' },
    });
    gsap.to(grid, { rotate: on ? 45 : 0, duration: 0.6, ease: 'back.out(1.8)' });
    if (on) {
      lenis.stop();
      const r = grid.getBoundingClientRect();
      const at = `${r.left + r.width / 2}px ${r.top + r.height / 2}px`;
      gsap.fromTo(mMenu, { clipPath: `circle(0px at ${at})` }, { clipPath: `circle(150% at ${at})`, duration: 0.8, ease: 'expo.inOut' });
      gsap.fromTo('.m-links span', { yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: 'expo.out', stagger: 0.06, delay: 0.25 });
      gsap.fromTo('.m-links em, .m-foot', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, stagger: 0.05, delay: 0.45 });
    } else {
      lenis.start();
      gsap.to(mMenu, { clipPath: 'circle(0px at 30px 40px)', duration: 0.55, ease: 'expo.in',
        onComplete: () => { if (!menuOpen) { document.body.classList.remove('menu-open'); gsap.set(mMenu, { clearProps: 'clipPath' }); } } });
    }
  }
  grid?.addEventListener('click', (e) => { e.stopPropagation(); setMenu(!menuOpen); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  matchMedia('(min-width: 901px)').addEventListener('change', (m) => { if (m.matches) setMenu(false); });

  const jumpTo = (target, duration = 1.8) => {
    if (lenis.isStopped) lenis.start();
    lenis.scrollTo(target, { duration, force: true });
  };
  $$('[data-link]').forEach((a) => a.addEventListener('click', (e) => {
    const href = a.getAttribute('href');
    if (!href.startsWith('#')) return;
    e.preventDefault();
    const fromMenu = menuOpen;
    setMenu(false);
    if (fromMenu) setTimeout(() => jumpTo(href === '#home' ? 0 : href), 350);
    else jumpTo(href === '#home' ? 0 : href);
  }));

  /* =========================================================
     Dark / light theme
     ========================================================= */
  const root = document.documentElement;
  const themeBtn = $('#themeBtn');
  const themeMeta = $('meta[name="theme-color"]');
  let core = null;
  function setTheme(name, { save = false } = {}) {
    root.dataset.theme = name;
    themeBtn.setAttribute('aria-label', name === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    themeMeta.setAttribute('content', name === 'dark' ? '#05070d' : '#eef0f5');
    if (save) localStorage.setItem('theme', name);
    core?.setTheme(name);
  }
  setTheme(root.dataset.theme || 'dark');
  themeBtn.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    const r = themeBtn.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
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
      setTheme(next, { save: true });
    }
  });
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', (e) => {
    if (!localStorage.getItem('theme')) setTheme(e.matches ? 'light' : 'dark');
  });

  /* =========================================================
     The agent core (3D) + the agent
     ========================================================= */
  const fontsReady = Promise.allSettled([document.fonts.load('400 40px Poppins'), document.fonts.load('500 40px Poppins')]);
  let agent = null;
  const started = fontsReady.then(() => {
    try {
      core = initCore({ reduceMotion });
      core.setView('boot', 0);
    } catch (err) {
      console.error('[core] 3D disabled', err);
      document.body.classList.add('no-webgl');
    }
    try {
      agent = initAgent({ core, jumpTo, reduceMotion });
    } catch (err) {
      console.error('[agent] failed to start', err);
    }
  });

  /* =========================================================
     Boot: the agent starts up while the page loads
     ========================================================= */
  const loader = $('#loader');
  const bootLog = $('#bootLog');
  const BOOT = [
    ['Initializing agent runtime', 'v2.0'],
    ['Loading knowledge: CPQ · Billing · Revenue Cloud', '3+ yrs'],
    ['Connecting tools: Apex, LWC, Flows, MuleSoft…', '30 tools'],
    ['Grounding on kapil_makhija__c', '7 certs'],
    ['Guardrails: answers only from portfolio data', 'on'],
  ];
  const prog = { v: 0 };
  const renderProg = () => {
    $('#loaderCount').textContent = Math.round(prog.v * 100);
    $('#loaderBar').style.width = `${prog.v * 100}%`;
    core?.setBoot(prog.v);
  };
  // the loading screen is KIRA itself: it forms, opens its eyes, and the skills rise in
  async function boot() {
    await started;
    await new Promise((r) => gsap.to(prog, { v: 1, duration: reduceMotion ? 0.2 : 1.8, ease: 'power2.inOut', onUpdate: renderProg, onComplete: r }));
    core?.setView('hero', 0);
    gsap.timeline({ onComplete: () => { loader.style.display = 'none'; } })
      .to(loader, { opacity: 0, duration: 0.6, ease: 'power2.inOut' }, 0)
      .add(() => { document.body.classList.remove('is-loading'); lenis.start(); navIntro(); }, 0.2)
      .fromTo('.hero-skills', { opacity: 0, y: 24 }, { opacity: 0.999, y: 0, duration: 1.2, ease: 'expo.out' }, 0.3)
      .fromTo('.intro-cue', { opacity: 0 }, { opacity: 1, duration: 1 }, 0.8);
  }
  boot();
  gsap.set('.hero-skills, .intro-cue', { opacity: 0 });

  /* =========================================================
     Scroll choreography: each scene sets where the agent sits
     ========================================================= */
  gsap.ticker.add(() => core?.setScrollVelocity(lenis.velocity * 60));

  const live = !reduceMotion;

  /* ---------- hero: Apple-style zoom-out; KIRA glides from beside Kapil's name into its corner ----------
     main.js scrubs core.story; once the hero is passed, the core docks KIRA (setView) */
  const small = () => innerWidth < 900;
  const POSE = {
    intro: () => (small() ? { x: 0, y: 0.08, s: 0.62 } : { x: 0, y: 0.06, s: 0.95 }),
    side: () => (small() ? { x: 0.62, y: 0.73, s: 0.26 } : { x: 0.5, y: 0.02, s: 0.78 }),
    dock: () => (small() ? { x: 0.76, y: -0.82, s: 0.17 } : { x: 0.91, y: -0.74, s: 0.17 }),
  };
  const sHero = { ...POSE.intro() };
  gsap.ticker.add(() => { if (core) Object.assign(core.story, sHero); });

  // screen 1: KIRA alone + skills  →  screen 2: KIRA steps aside, the ask screen rises in
  //  →  then (Apple-style) the ask screen zooms away and KIRA glides into its corner
  const askBits = '.hero-inner > *';
  if (live) {
    gsap.set(askBits, { autoAlpha: 0, y: 60, filter: 'blur(10px)' });
    const tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
      scrollTrigger: {
        trigger: '#home', start: 'top top', end: '+=230%', pin: true, scrub: 1, invalidateOnRefresh: true,
        onUpdate: (st) => document.body.classList.toggle('kira-intro', st.progress < 0.08),
      },
    })
      .to('.intro-cue', { opacity: 0, duration: 0.06 }, 0)
      .to('.hero-skills', { opacity: 0, y: 40, filter: 'blur(8px)', duration: 0.2, ease: 'power1.in' }, 0)
      .fromTo(sHero, POSE.intro(), { ...POSE.side(), duration: 0.34, immediateRender: false }, 0)
      .to(askBits, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.2, stagger: 0.03, ease: 'power2.out' }, 0.14)
      .to('.hero-inner', { scale: 0.88, autoAlpha: 0, filter: 'blur(10px)', duration: 0.24, ease: 'power1.in' }, 0.74)
      .fromTo(sHero, POSE.side(), { ...POSE.dock(), duration: 0.26, immediateRender: false }, 0.74);
  } else {
    Object.assign(sHero, POSE.side());
  }
  document.body.classList.add('kira-intro');

  /* ---------- skills: pinned, one stack per screen, crossfading ---------- */
  if (live) {
    const sk = $('#tools');
    sk.classList.add('skills-live');
    const items = $$('.sk', sk);
    const dots = $$('.sk-dots i', sk);
    gsap.set(items, { opacity: 0, y: 60, filter: 'blur(10px)' });
    const tl = gsap.timeline({
      defaults: { ease: 'power2.out' },
      scrollTrigger: { trigger: sk, start: 'top top', end: `+=${items.length * 70}%`, pin: true, scrub: 0.8 },
      onUpdate: () => {
        const on = Math.min(items.length - 1, Math.floor(tl.progress() * items.length));
        dots.forEach((d, k) => d.classList.toggle('on', k === on));
      },
    });
    tl.to(items[0], { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.5 });
    for (let i = 1; i < items.length; i++) {
      tl.to(items[i - 1], { opacity: 0, y: -60, scale: 0.96, filter: 'blur(10px)', duration: 0.45, ease: 'power2.in' }, '+=0.6')
        .to(items[i], { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.5 }, '<0.25');
    }
    tl.to({}, { duration: 0.6 });
  }

  /* ---------- word helpers ---------- */
  $$('[data-split]').forEach((el) => {
    el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="w"><span>${w}</span></span>`).join(' ');
    if (live) gsap.from(el.querySelectorAll('.w > span'), {
      yPercent: 115, rotate: 5, duration: 1.3, ease: 'expo.out', stagger: 0.07,
      scrollTrigger: { trigger: el, start: 'top 85%' },
    });
  });
  $$('[data-words]').forEach((el) => {
    el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="wd">${w}</span>`).join(' ');
    gsap.to(el.querySelectorAll('.wd'), {
      opacity: 1, stagger: 0.06, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 78%', end: 'bottom 45%', scrub: true },
    });
  });
  // each scene's tool call "returns" when it comes into view
  $$('.kicker').forEach((e) => ScrollTrigger.create({ trigger: e, start: 'top 85%', once: true, onEnter: () => setTimeout(() => e.classList.add('called'), 450) }));

  /* ---------- 0 · SaaS → AaaS ---------- */
  if (live) {
    const how = $('#how');
    how.classList.add('how-live');
    const lws = $$('.lw', how);
    const tl = gsap.timeline({
      scrollTrigger: { trigger: how, start: 'top top', end: '+=260%', pin: true, scrub: 0.8 },
      onUpdate: () => {
        const p = tl.progress();
        const idx = Math.floor((p - 0.6) / 0.11);
        lws.forEach((l, k) => l.classList.toggle('on', k <= idx));
      },
    });
    tl.from('.saas span', { yPercent: 40, opacity: 0, filter: 'blur(12px)', duration: 0.6 })
      .to('.strike', { scaleX: 1, duration: 0.8, ease: 'power2.inOut' }, '+=0.2')
      .to('.saas', { opacity: 0, scale: 0.88, filter: 'blur(18px)', duration: 0.7 }, '+=0.25')
      .to('.swap-sub .s1', { opacity: 0, y: -24, duration: 0.4 }, '<')
      .fromTo('.aaas', { opacity: 0, scale: 1.18, filter: 'blur(18px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.8 }, '<0.2')
      .fromTo('.swap-sub .s2', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.4 }, '<0.3')
      .to({}, { duration: 2.2 });
  }

  /* ---------- 1 · profile ---------- */
  if (live) gsap.from('.num', { y: 80, opacity: 0, duration: 1.3, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: '.numbers', start: 'top 85%' } });
  $$('[data-count]').forEach((el) => {
    const o = { v: 0 };
    gsap.to(o, { v: +el.dataset.count, duration: 1.8, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 88%' },
      onUpdate: () => { el.textContent = Math.round(o.v); } });
  });

  /* ---------- 3 · experience: one line at a time ---------- */
  if (live) {
    const exp = $('#experience');
    exp.classList.add('exp-live');
    const items = $$('.exp-points li', exp);
    const count = $('.exp-count b', exp);
    const bar = $('.exp-bar i', exp);
    gsap.set(items, { y: 40, filter: 'blur(8px)' });
    const tl = gsap.timeline({
      scrollTrigger: { trigger: exp, start: 'top top', end: `+=${items.length * 55}%`, pin: true, scrub: 0.7 },
      onUpdate: () => {
        const p = tl.progress();
        count.textContent = String(Math.min(items.length, Math.floor(p * items.length) + 1)).padStart(2, '0');
        bar.style.transform = `scaleX(${p})`;
      },
    });
    tl.from('.exp-head > *', { y: 50, opacity: 0, stagger: 0.12, duration: 0.6 })
      .to(items[0], { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.5 }, '-=0.2');
    for (let i = 1; i < items.length; i++) {
      tl.to(items[i - 1], { opacity: 0, y: -40, filter: 'blur(8px)', duration: 0.45 }, '+=0.7')
        .to(items[i], { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.5 }, '<0.15');
    }
    tl.to({}, { duration: 0.6 });
  }

  /* ---------- 4 · projects: full-screen slides, sideways on desktop ---------- */
  const mm = gsap.matchMedia();
  mm.add('(min-width: 901px)', () => {
    const track = $('#hTrack');
    const dist = () => Math.max(0, track.scrollWidth - innerWidth);
    const slide = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: '#projects', start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 0.8, invalidateOnRefresh: true },
    });
    if (!live) return;
    $$('.slide').forEach((s) => {
      gsap.from($('.slide-body', s), { x: 160, opacity: 0, ease: 'none', scrollTrigger: { containerAnimation: slide, trigger: s, start: 'left 75%', end: 'left 25%', scrub: true } });
      gsap.fromTo($('.slide-n', s), { x: 220 }, { x: -120, ease: 'none', scrollTrigger: { containerAnimation: slide, trigger: s, start: 'left right', end: 'right left', scrub: true } });
    });
  });
  mm.add('(max-width: 900px)', () => {
    if (!live) return;
    $$('.slide').forEach((s) => gsap.from(s.children, { y: 70, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: s, start: 'top 82%' } }));
  });

  /* ---------- 5 · certifications: a credits roll, verified one by one ---------- */
  const certs = $$('.cert-list li');
  if (live) gsap.from(certs, { yPercent: 60, opacity: 0, clipPath: 'inset(0 0 100% 0)', duration: 1, ease: 'expo.out', stagger: 0.09, scrollTrigger: { trigger: '.cert-list', start: 'top 82%' } });
  ScrollTrigger.create({ trigger: '.cert-list', start: 'top 70%', once: true, onEnter: () => certs.forEach((c, i) => setTimeout(() => c.classList.add('verified'), 400 + i * 160)) });

  /* ---------- 6 · contact ---------- */
  if (live) gsap.from('.contact-sub, .mail-big, .contact-links', { y: 50, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: '.mail-big', start: 'top 92%' } });

  // created after the pins, on each pin's spacer, so their ranges include the pinned scroll
  const outer = (el) => (el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el);
  // the view comes from whichever scene is under the middle of the screen, so a
  // jump that skips several scenes (nav click, agent "take me there") still lands right
  let viewNow = '', viewRaf = 0;
  const viewTriggers = $$('[data-view]').map((sec) => ScrollTrigger.create({
    trigger: outer(sec), start: 'top 55%', end: 'bottom 45%',
    onToggle: () => {
      cancelAnimationFrame(viewRaf);
      viewRaf = requestAnimationFrame(() => {
        const on = viewTriggers.filter((t) => t.isActive).pop();
        const name = on && (on.trigger.dataset.view || on.trigger.firstElementChild?.dataset.view);
        if (name && name !== viewNow && !document.body.classList.contains('is-loading')) { viewNow = name; core?.setView(name); }
      });
    },
  }));
  ScrollTrigger.create({
    trigger: outer($('#home')), start: 'top top', end: 'bottom 35%',
    onToggle: (s) => document.body.classList.toggle('in-hero', s.isActive),
  });
  document.body.classList.add('in-hero');

  // nav: scroll progress + the current section's link
  gsap.fromTo(navProg, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.documentElement, start: 'top top', end: 'bottom bottom', scrub: 0.3 } });
  navLinks.forEach((a) => {
    const sec = $(a.getAttribute('href'));
    if (!sec) return;
    ScrollTrigger.create({ trigger: outer(sec), start: 'top 50%', end: 'bottom 50%',
      onToggle: (st) => { if (st.isActive) setActiveLink(sec.id); else if (activeLink === a) setActiveLink(null); } });
  });

  // triggers were created out of page order (pins come later), so re-sort and re-measure
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
  lenis.scrollTo(0, { immediate: true, force: true });
  requestAnimationFrame(() => { window.scrollTo(0, 0); ScrollTrigger.update(); });

  /* =========================================================
     Custom cursor + magnetic elements
     ========================================================= */
  if (!isTouch) {
    const dot = $('#cursorDot'), ring = $('#cursorRing');
    const dx = gsap.quickTo(dot, 'x', { duration: 0.08 }), dy = gsap.quickTo(dot, 'y', { duration: 0.08 });
    const rx = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3' });
    window.addEventListener('pointermove', (e) => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); });
    document.addEventListener('pointerover', (e) => { if (e.target.closest('a, button')) ring.classList.add('hover'); });
    document.addEventListener('pointerout', (e) => { if (e.target.closest('a, button')) ring.classList.remove('hover'); });
    $$('[data-magnetic]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * 0.3, y: (e.clientY - r.top - r.height / 2) * 0.35, duration: 0.5, ease: 'power3.out' });
      });
      el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, .4)' }));
    });
  }

  /* =========================================================
     Liquid glass: a light that follows the pointer across the glass,
     and real edge refraction where SVG backdrop filters work (Chromium)
     ========================================================= */
  const chromium = !!navigator.userAgentData?.brands?.some((b) => /Chromium/i.test(b.brand));
  if (chromium && !reduceMotion) root.classList.add('lg-refract');
  if (!isTouch) {
    let sheenEl = null;
    document.addEventListener('pointermove', (e) => {
      const g = e.target.closest?.('.glass');
      if (sheenEl && sheenEl !== g) { sheenEl.style.removeProperty('--mx'); sheenEl.style.removeProperty('--my'); }
      sheenEl = g;
      if (!g) return;
      const r = g.getBoundingClientRect();
      g.style.setProperty('--mx', `${e.clientX - r.left}px`);
      g.style.setProperty('--my', `${e.clientY - r.top}px`);
    }, { passive: true });
  }

  // the agent panel scrolls on its own, not the page
  $('#agentLog').setAttribute('data-lenis-prevent', '');

  window.addEventListener('load', () => ScrollTrigger.refresh());
  void agent;
})();
