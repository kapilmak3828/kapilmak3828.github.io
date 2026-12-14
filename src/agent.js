/* =========================================================
   KIRA: the runtime behind the whole site.
   The visitor asks (hero command bar, the docked panel, "Ask the
   agent" buttons in each section, or by voice). The agent:
     1. perceives: works out the topic (English, Hindi or Hinglish)
     2. reasons: shows a trace of the tool calls it makes, and the
        3D core lights up the tools it uses
     3. acts: answers, shows a card, and offers to take the visitor
        to the right section
   It only ever answers from Kapil's data (src/knowledge.js).
   ========================================================= */
import gsap from 'gsap';
import { TOPICS, SUGGEST, HERO_SUGGEST, ANSWERS, UI, ACTIONS, pick } from './knowledge.js';
import { createInquiry } from './inquiry.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const $ = (s) => document.querySelector(s);

export function initAgent({ core, jumpTo, reduceMotion }) {
  const el = (tag, cls) => { const n = document.createElement(tag); if (cls) n.className = cls; return n; };

  const panel = $('#agentPanel');
  const log = $('#agentLog');
  const statusEl = $('#agentStatus');
  const input = $('#agentInput');
  const heroInput = $('#heroInput');
  const micBtns = [$('#agentMic'), $('#heroMic')].filter(Boolean);
  const pill = $('#agentPill');
  const pillStatus = $('#agentPillStatus');
  const scrollLog = () => { log.scrollTop = log.scrollHeight; };

  let lang = localStorage.getItem('agentLang') === 'hi' ? 'hi' : 'en';
  const t = (k) => UI[lang][k];
  let mood = 'idle';
  let speaking = false;

  /* ---------- the panel ---------- */
  let open = false;
  function openPanel() {
    if (open) return;
    open = true;
    document.body.classList.add('agent-open');
    core?.setChat(true);
    gsap.fromTo(panel, { autoAlpha: 0, y: 30, scale: 0.97 }, { autoAlpha: 1, y: 0, scale: 1, duration: reduceMotion ? 0 : 0.6, ease: 'expo.out' });
  }
  function closePanel() {
    if (!open) return;
    open = false;
    core?.setChat(false);
    stopSpeaking(); stopListening();
    document.body.classList.remove('agent-open');
    gsap.to(panel, { autoAlpha: 0, y: 30, scale: 0.97, duration: reduceMotion ? 0 : 0.4, ease: 'power2.in' });
  }
  gsap.set(panel, { autoAlpha: 0 });
  $('#agentClose').addEventListener('click', closePanel);
  pill.addEventListener('click', () => { openPanel(); setTimeout(() => input.focus({ preventScroll: true }), 200); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) closePanel(); });

  function setMood(m) {
    mood = m;
    const label = t(m === 'think' ? 'think' : m === 'talk' ? 'talk' : m === 'listen' ? 'listen' : 'idle');
    statusEl.textContent = label;
    pillStatus.textContent = m === 'idle' ? 'Online' : label.replace('…', '');
    document.body.dataset.mood = m;
    core?.setMood(m);
  }

  /* ---------- conversation queue ---------- */
  const jobs = [];
  let busy = false;
  function enqueue(fn) { jobs.push(fn); if (!busy) runJobs(); }
  async function runJobs() {
    busy = true;
    while (jobs.length) {
      const fn = jobs.shift();
      try { await fn(); } catch (err) { console.error('[KIRA]', err); setMood('idle'); }
    }
    busy = false;
  }
  const hurry = () => jobs.length > 0 || reduceMotion;

  let hintShown = false;
  async function say(key, l = lang) {
    const topic = TOPICS[key];
    const act = ACTIONS[key] || {};
    const msg = el('div', 'msg bot');
    msg.lang = l;
    const trace = el('div', 'trace');
    msg.append(trace);
    log.append(msg);
    scrollLog();
    setMood('think');
    const started = performance.now();
    // the tool call itself, then the steps
    const call = el('div', 'tr-call');
    call.innerHTML = `<span class="fn">${act.tool || 'search_portfolio'}</span><span class="args">(${l === 'hi' ? 'lang: "hi"' : 'lang: "en"'})</span>`;
    trace.append(call);
    core?.toolCall(act.nodes);
    for (const line of pick(topic.trace, l)) {
      const row = el('div', 'tr-line');
      const icon = el('span', 'spin');
      const txt = el('span');
      txt.textContent = line;
      row.append(icon, txt);
      trace.append(row);
      scrollLog();
      await wait(hurry() ? 60 : 460);
      row.classList.add('done');
    }
    const ok = el('div', 'tr-ok');
    ok.textContent = `200 OK · ${Math.round(performance.now() - started)} ms · grounded`;
    trace.append(ok);

    const text = pick(topic.text, l);
    const bubble = el('div', 'bubble');
    const p = el('p');
    bubble.append(p);
    msg.append(bubble);
    setMood('talk');
    speak(text, l);
    if (voiceOn && canSpeak && !voices[l] && speechSynthesis.getVoices().length) {
      const note = el('div', 'tr-line note'); note.textContent = t('noVoice'); trace.append(note);
    }
    const words = text.split(' ');
    for (let i = 0; i < words.length; i++) {
      p.textContent += (i ? ' ' : '') + words[i];
      core?.talkPulse();
      if (i % 3 === 0) scrollLog();
      if (!hurry()) await wait(30 + Math.random() * 34);
    }
    const cardHtml = pick(topic.card, l);
    if (cardHtml) {
      const card = el('div', 'kcard');
      card.innerHTML = cardHtml;
      bubble.append(card);
      gsap.from(card.firstElementChild ? card.firstElementChild.children : card, { opacity: 0, y: 14, duration: 0.6, stagger: 0.06, ease: 'power3.out' });
    }
    // act: offer to take the visitor there
    if (act.go) {
      const go = el('button', 'k-go');
      go.type = 'button';
      go.innerHTML = l === 'hi' ? 'वहाँ ले चलो <em>↓</em>' : 'Take me there <em>↓</em>';
      go.addEventListener('click', () => { jumpTo(act.go); if (innerWidth < 760) closePanel(); });
      bubble.append(go);
    }
    if (!voiceOn && canSpeak && !hintShown) {
      hintShown = true;
      const h = el('button', 'hear');
      h.type = 'button';
      h.textContent = t('hear');
      h.addEventListener('click', () => setVoice(true, { replay: true }));
      log.append(h);
    }
    scrollLog();
    if (!speaking) setMood('idle');
  }

  // a question from the visitor: typed, tapped or spoken
  function ask(q) {
    q = q.trim();
    if (!q) return;
    if (/[ऀ-ॿ]/.test(q)) setLang('hi');
    openPanel();
    log.querySelector('.ac-empty')?.remove();
    const um = el('div', 'msg user');
    const b = el('div', 'bubble');
    b.textContent = q;
    um.append(b);
    log.append(um);
    scrollLog();
    // KIRA is taking a message for Kapil: this answer belongs to that conversation
    const key = ANSWERS.find((a) => a.re.test(q))?.to || 'fallback';
    enqueue(async () => {
      if (inquiry.active() && (await inquiry.handle(q)) !== 'pass') return;
      await say(key);
      if (key === 'contact') await inquiry.start();
    });
  }
  function askTopic(key) {
    if (inquiry.active()) inquiry.abort();
    ask(TOPICS[key].ask[lang]);
  }
  const inquiry = createInquiry({
    el, log, scrollLog, input, core,
    speak: (text, l) => speak(text, l),
    setMood: (m) => setMood(m),
    getLang: () => lang,
    restorePlaceholder: () => { input.placeholder = t('placeholder'); },
  });

  /* ---------- inputs ---------- */
  const bindForm = (form, field) => form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = field.value;
    field.value = '';
    ask(q);
  });
  bindForm($('#agentForm'), input);
  if ($('#heroAsk')) bindForm($('#heroAsk'), heroInput);
  // the 3D KIRA is the button: a hit area follows it around the screen
  const kiraBtn = document.createElement('button');
  kiraBtn.type = 'button';
  kiraBtn.className = 'kira-btn';
  kiraBtn.setAttribute('aria-label', "Talk to KIRA, Kapil's AI assistant");
  document.body.append(kiraBtn);
  gsap.ticker.add(() => {
    if (!core) return;
    const p = core.getScreen();
    kiraBtn.style.transform = `translate3d(${p.x - p.r}px, ${p.y - p.r}px, 0)`;
    kiraBtn.style.width = kiraBtn.style.height = `${p.r * 2}px`;
  });
  kiraBtn.addEventListener('pointerenter', () => core?.setHover(true));
  kiraBtn.addEventListener('pointerleave', () => core?.setHover(false));
  kiraBtn.addEventListener('click', () => {
    // first screen: KIRA bursts into balls and reassembles (the ask screen is one scroll away)
    if (document.body.classList.contains('kira-intro') && !open) { core?.burst(); return; }
    // ask screen: burst into bubbles, re-form, then open the chat
    if (document.body.classList.contains('in-hero') && !open) {
      core?.burst({ fast: true, onDone: () => { openPanel(); input.focus({ preventScroll: true }); } });
      return;
    }
    if (open) { closePanel(); return; }
    core?.summon();
    setTimeout(() => { openPanel(); input.focus({ preventScroll: true }); }, reduceMotion ? 0 : 520);
  });

  // suggestion chips (panel + hero)
  const chipSets = [
    { box: $('#agentChips'), keys: SUGGEST },
    { box: $('#heroChips'), keys: HERO_SUGGEST },
  ].filter((c) => c.box);
  const chips = [];
  chipSets.forEach(({ box, keys }) => keys.forEach((k) => {
    const b = el('button');
    b.type = 'button';
    b.dataset.topic = k;
    b.addEventListener('click', () => askTopic(k));
    box.append(b);
    chips.push(b);
  }));
  // "Ask the agent" buttons in each section
  document.querySelectorAll('[data-ask]').forEach((b) => b.addEventListener('click', () => askTopic(b.dataset.ask)));

  // empty state
  const empty = el('div', 'ac-empty');
  empty.append(el('p'), el('small'));
  log.append(empty);

  /* =========================================================
     Voice (Web Speech API) — English + Hindi
     ========================================================= */
  const canSpeak = 'speechSynthesis' in window;
  const voices = { en: null, hi: null };
  // Built-in (offline) voices first: Chrome's online "Google …" voices on macOS often never start speaking.
  const cands = { en: [], hi: [] };
  function pickVoices() {
    if (!canSpeak) return;
    const vs = speechSynthesis.getVoices();
    const rank = (v, pref) => (v.localService ? 0 : 10) + (pref.findIndex((r) => r.test(v.name)) + 1 || 5);
    const enPref = [/Rishi/i, /Samantha/i, /Daniel/i, /Karen|Moira|Tessa/i, /Alex/i, /Microsoft (Ravi|Heera|Aria|Guy|Jenny)/i];
    const hiPref = [/Lekha/i, /Microsoft (Swara|Madhur|Hemant|Kalpana)/i, /Google/i];
    const novelty = /Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Fred|Junior|Ralph|Kathy|Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley/i;
    const ok = (v) => !novelty.test(v.name);
    cands.en = vs.filter((v) => /^en/i.test(v.lang) && ok(v)).sort((x, y) => rank(x, enPref) - rank(y, enPref)).slice(0, 2);
    cands.hi = vs.filter((v) => /^hi/i.test(v.lang) && ok(v)).sort((x, y) => rank(x, hiPref) - rank(y, hiPref)).slice(0, 2);
    voices.en = cands.en[0] || null;
    voices.hi = cands.hi[0] || null;
  }
  if (canSpeak) { pickVoices(); speechSynthesis.addEventListener?.('voiceschanged', pickVoices); }

  const savedVoice = localStorage.getItem('agentVoiceOn');
  let voiceOn = savedVoice ? savedVoice === '1' : true;   // talks by default, as before; the visitor can switch it off (remembered)
  let voiceIssueShown = false;
  let utter = null;
  let speakTimer = 0;
  let lastSpoken = null;
  let speakGen = 0;
  let keepAlive = 0;
  const doneSpeaking = () => { speaking = false; clearInterval(keepAlive); if (mood === 'talk') setMood('idle'); };
  /* ---------- Kapil's own voice (ElevenLabs clone via voice-worker/) ----------
     When VITE_VOICE_URL is set, replies are spoken in Kapil's cloned voice;
     if that fails for any reason, KIRA falls back to the browser's voice. */
  const VOICE_URL = import.meta.env.VITE_VOICE_URL || '';
  const voiceCache = new Map();
  let audioEl = null, audioCtx = null, fetchCtl = null;
  const speechText = (text, l) => text.replace(/\p{Extended_Pictographic}/gu, '').replace(/—/g, ',')
    .replace(/3\+/g, l === 'hi' ? 'तीन से ज़्यादा' : '3 plus').replace(/\bAaaS\b/g, 'A-A-S').trim();
  function speak(text, l = lang) {
    lastSpoken = { text, lang: l };
    if (!voiceOn) return;
    if (VOICE_URL) cloudSpeak(text, l); else browserSpeak(text, l);
  }
  async function cloudSpeak(text, l) {
    const gen = ++speakGen;
    if (canSpeak) speechSynthesis.cancel();
    if (audioEl) { audioEl.pause(); audioEl = null; }
    const clean = speechText(text, l);
    speaking = true;
    try {
      let url = voiceCache.get(clean);
      if (!url) {
        fetchCtl?.abort();
        fetchCtl = new AbortController();
        const timer = setTimeout(() => fetchCtl.abort(), 12000);
        const r = await fetch(VOICE_URL, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: clean, lang: l }), signal: fetchCtl.signal,
        });
        clearTimeout(timer);
        if (!r.ok) throw new Error(`voice ${r.status}`);
        url = URL.createObjectURL(await r.blob());
        voiceCache.set(clean, url);
      }
      if (gen !== speakGen) return;
      const a = new Audio(url);
      audioEl = a;
      a.onplay = () => { setMood('talk'); lipSync(a, gen); };
      a.onended = () => { if (gen === speakGen) { audioEl = null; doneSpeaking(); } };
      await a.play();
    } catch (err) {
      if (gen !== speakGen) return;
      if (err.name === 'NotAllowedError') { doneSpeaking(); voiceIssue('not-allowed'); return; }
      console.warn("[KIRA] Kapil's voice unavailable, using the browser voice:", err.message);
      browserSpeak(text, l);
    }
  }
  // KIRA's eyes bounce with the loudness of the voice
  function lipSync(a, gen) {
    try {
      audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
      audioCtx.resume();
      const an = audioCtx.createAnalyser();
      an.fftSize = 256;
      audioCtx.createMediaElementSource(a).connect(an);
      an.connect(audioCtx.destination);
      const buf = new Uint8Array(an.frequencyBinCount);
      let last = 0;
      const tick = () => {
        if (gen !== speakGen || a.ended || a.paused) return;
        an.getByteFrequencyData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += buf[i];
        const now = performance.now();
        if (sum / buf.length / 255 > 0.16 && now - last > 110) { core?.talkPulse(); last = now; }
        requestAnimationFrame(tick);
      };
      tick();
    } catch {
      const iv = setInterval(() => { if (gen !== speakGen || a.ended) clearInterval(iv); else core?.talkPulse(); }, 180);
    }
  }

  function browserSpeak(text, l = lang) {
    lastSpoken = { text, lang: l };
    if (!canSpeak || !voiceOn) return;
    const gen = ++speakGen;
    clearTimeout(speakTimer);
    if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
    if (!cands[l].length) pickVoices();
    let clean = text.replace(/\p{Extended_Pictographic}/gu, '').replace(/—/g, ',');
    clean = clean.replace(/3\+/g, l === 'hi' ? 'तीन से ज़्यादा' : '3 plus').replace(/\bAaaS\b/g, 'A-A-S').replace(/\bSaaS\b/g, 'SaaS');
    // short sentence chunks: Chrome silently stops long utterances after ~15s
    const chunks = clean.match(/[^.!?।]+[.!?।]*\s*/g)?.map((c) => c.trim()).filter(Boolean) || [clean];
    let vi = 0;
    let anyStarted = false;
    speaking = true;
    const playChunk = (i) => {
      if (gen !== speakGen) return;
      if (i >= chunks.length) { doneSpeaking(); return; }
      const u = new SpeechSynthesisUtterance(chunks[i]);
      u.lang = l === 'hi' ? 'hi-IN' : 'en-US';
      const v = cands[l][vi];
      if (v) u.voice = v;
      u.rate = l === 'hi' ? 0.98 : 1.03;
      u.pitch = 0.95;
      let started = false;
      u.onstart = () => { started = anyStarted = true; speaking = true; setMood('talk'); };
      u.onend = () => { if (gen === speakGen) playChunk(i + 1); };
      u.onerror = (e) => {
        if (gen !== speakGen || e.error === 'interrupted' || e.error === 'canceled') return;
        if (e.error === 'not-allowed') { doneSpeaking(); voiceIssue('not-allowed'); return; }
        retry(i);
      };
      u.onboundary = () => core?.talkPulse();
      utter = u;
      speechSynthesis.resume();
      speechSynthesis.speak(u);
      setTimeout(() => { if (gen === speakGen && utter === u && !started) retry(i); }, 2000);
    };
    let resets = 0;
    const retry = (i) => {
      if (anyStarted && i > 0) { playChunk(i + 1); return; }
      speechSynthesis.cancel();
      if (resets++ === 0) { speakTimer = setTimeout(() => playChunk(i), 300); return; }
      vi += 1;
      if (vi > cands[l].length) { doneSpeaking(); voiceIssue(speechSynthesis.getVoices().length ? 'no-start' : 'no-voices'); return; }
      speakTimer = setTimeout(() => playChunk(i), 300);
    };
    clearInterval(keepAlive);
    keepAlive = setInterval(() => { if (gen !== speakGen) clearInterval(keepAlive); else if (speechSynthesis.paused) speechSynthesis.resume(); }, 4000);
    speakTimer = setTimeout(() => playChunk(0), 120);
  }
  function voiceIssue(code) {
    if (voiceIssueShown) return;
    voiceIssueShown = true;
    console.warn('[KIRA] speech problem:', code);
    const hi = lang === 'hi';
    const note = el('div', 'msg bot voice-issue');
    const b = el('div', 'bubble');
    b.textContent = code === 'no-voices'
      ? (hi ? 'इस ब्राउज़र में कोई टेक्स्ट-टू-स्पीच आवाज़ इंस्टॉल नहीं है, इसलिए मैं सिर्फ़ लिखकर जवाब दूँगा।' : "This browser has no text-to-speech voices installed, so I'll reply in text only.")
      : code === 'no-start'
        ? (hi ? 'आपके ब्राउज़र का स्पीच इंजन अटक गया है। Chrome को पूरी तरह बंद करके फिर खोलें। तब तक मैं लिखकर जवाब दूँगा।' : "Your browser's speech engine is stuck. Fully quit the browser and reopen it, and I'll speak again. Until then I'll answer in text.")
        : (hi ? `ब्राउज़र ने मेरी आवाज़ रोक दी (${code})। मुझे बोलने देने के लिए नीचे टैप करें।` : `Your browser blocked my voice (${code}). Tap below to let me speak.`);
    note.append(b);
    if (code !== 'no-voices') {
      const btn = el('button', 'hear');
      btn.type = 'button';
      btn.textContent = hi ? '🔊 KIRA को बोलने दें' : '🔊 Let KIRA speak';
      btn.addEventListener('click', () => { voiceIssueShown = false; note.remove(); speechSynthesis.cancel(); setVoice(true, { replay: true }); });
      note.append(btn);
    }
    log.append(note);
    scrollLog();
  }
  const stopSpeaking = () => { speakGen++; clearTimeout(speakTimer); clearInterval(keepAlive); fetchCtl?.abort(); if (audioEl) { audioEl.pause(); audioEl = null; } if (canSpeak) speechSynthesis.cancel(); speaking = false; if (mood === 'talk') setMood('idle'); };

  const voiceBtn = $('#agentVoice');
  function syncVoiceBtn() {
    voiceBtn.setAttribute('aria-pressed', String(voiceOn));
    voiceBtn.querySelector('.lbl').textContent = voiceOn ? t('voiceOn') : t('voiceOff');
    voiceBtn.setAttribute('aria-label', voiceOn ? t('voiceOn') : t('voiceOff'));
    voiceBtn.title = voiceOn ? t('voiceOn') : t('voiceOff');
  }
  function setVoice(on, { replay = false } = {}) {
    voiceOn = on;
    localStorage.setItem('agentVoiceOn', on ? '1' : '0');
    syncVoiceBtn();
    log.querySelectorAll('.hear').forEach((h) => h.remove());
    if (!on) { stopSpeaking(); return; }
    if (canSpeak) {
      if (!voices[lang]) pickVoices();
      if (replay && lastSpoken) speak(lastSpoken.text, lastSpoken.lang);
    }
  }
  voiceBtn.addEventListener('click', () => setVoice(!voiceOn));
  if (!canSpeak && !VOICE_URL) voiceBtn.hidden = true;

  /* ---------- language ---------- */
  const langBtns = [...document.querySelectorAll('[data-lang]')];
  function applyLang() {
    input.placeholder = t('placeholder');
    if (heroInput) heroInput.placeholder = lang === 'hi' ? 'KIRA से कपिल के बारे में पूछिए…' : 'Ask KIRA about Kapil…';
    langBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    chips.forEach((c) => { c.textContent = TOPICS[c.dataset.topic].ask[lang]; });
    const em = log.querySelector('.ac-empty');
    if (em) { em.querySelector('p').textContent = t('empty'); em.querySelector('small').textContent = t('emptySub'); }
    micBtns.forEach((b) => { b.setAttribute('aria-label', t('mic')); b.title = t('mic'); });
    syncVoiceBtn();
    setMood(mood);
    panel.setAttribute('lang', lang === 'hi' ? 'hi' : 'en');
  }
  function setLang(l) {
    if (l === lang) return;
    lang = l;
    localStorage.setItem('agentLang', l);
    applyLang();
    if (voiceOn && !voices[l]) pickVoices();
  }
  langBtns.forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));

  /* ---------- talk to the agent (speech recognition) ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;
  if (!SR) micBtns.forEach((b) => { b.hidden = true; });
  function note(text) {
    const n = el('div', 'tr-line note sys');
    n.textContent = text;
    log.append(n);
    scrollLog();
  }
  function stopListening() { try { rec?.stop(); } catch { /* already stopped */ } }
  micBtns.forEach((micBtn) => micBtn.addEventListener('click', () => {
    if (!SR) return;
    if (rec) { stopListening(); return; }
    stopSpeaking();
    const field = micBtn.id === 'heroMic' ? heroInput : input;
    rec = new SR();
    rec.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    let finalText = '';
    rec.onstart = () => { micBtn.classList.add('on'); setMood('listen'); field.value = ''; field.placeholder = t('listen'); };
    rec.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) finalText += e.results[i][0].transcript;
        else interim += e.results[i][0].transcript;
      }
      field.value = finalText || interim;
    };
    rec.onerror = (e) => {
      openPanel();
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') note(t('micBlocked'));
      else if (e.error === 'no-speech') note(t('micNone'));
      else if (e.error !== 'aborted') note(`${t('micNone')} (${e.error})`);
    };
    rec.onend = () => {
      micBtn.classList.remove('on');
      rec = null;
      applyLang();
      if (mood === 'listen') setMood('idle');
      const q = (finalText || field.value).trim();
      field.value = '';
      if (q) ask(q);
    };
    try { rec.start(); } catch { rec = null; }
  }));

  applyLang();
  setMood('idle');

  return { ask, askTopic, openPanel, closePanel };
}
