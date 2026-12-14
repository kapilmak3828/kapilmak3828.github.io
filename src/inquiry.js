/* =========================================================
   KIRA takes a message for Kapil.
   The visitor asks to contact Kapil; KIRA asks for their name,
   email and question, one at a time, then sends it straight away
   with EmailJS (setup: EMAILJS.md):
     - Kapil gets the query by email (reply goes straight to the visitor)
     - the visitor gets a "thanks for reaching out to Kapil" email
   Protection: strict validation and length caps, a too-fast (bot) check,
   at most 3 messages an hour per browser, and EmailJS's own domain
   allow-list and rate limit (set in the EmailJS dashboard).
   ========================================================= */
import gsap from 'gsap';

// EmailJS IDs are public by design (they identify, they don't authorise)
const EJ = {
  key: import.meta.env.VITE_EMAILJS_PUBLIC_KEY || '',
  service: import.meta.env.VITE_EMAILJS_SERVICE_ID || '',
  toKapil: import.meta.env.VITE_EMAILJS_TEMPLATE_KAPIL || '',
  thanks: import.meta.env.VITE_EMAILJS_TEMPLATE_THANKS || '',
};
// the thank-you template is optional: without it, only Kapil's email is sent
const EJ_READY = Boolean(EJ.key && EJ.service && EJ.toKapil);
const LIMIT = { count: 3, windowMs: 60 * 60 * 1000 };
const sentRecently = () => {
  try { return JSON.parse(localStorage.getItem('kiraSent') || '[]').filter((t) => Date.now() - t < LIMIT.windowMs); } catch { return []; }
};
const markSent = () => { try { localStorage.setItem('kiraSent', JSON.stringify([...sentRecently(), Date.now()])); } catch { /* private mode */ } };
async function emailjs(template, params) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 15000);
  try {
    const r = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ service_id: EJ.service, template_id: template, user_id: EJ.key, template_params: params }),
      signal: ctl.signal, credentials: 'omit',
    });
    if (!r.ok) throw new Error(`EmailJS ${r.status}: ${(await r.text()).slice(0, 120)}`);
  } finally { clearTimeout(timer); }
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]{1,64}@[^\s@<>()[\]\\,;:"]{1,180}\.[a-z]{2,24}$/i;
const CANCEL_RE = /^\s*(cancel|stop|exit|quit|never ?mind|no thanks|nahi|nahin|रद्द|रहने दो|नहीं)\b/i;

const L = {
  en: {
    intro: "I can pass a message to Kapil right now and he'll reply by email. What's your name? (Type cancel anytime.)",
    badName: 'Just your name, please (2 to 80 characters).',
    askEmail: (n) => `Thanks, ${n}. What's your email, so Kapil can reply?`,
    badEmail: "That doesn't look like an email address. Could you check it?",
    askMsg: 'And what would you like to ask or tell Kapil?',
    badMsg: 'Could you say a little more? (10 to 2000 characters.)',
    sendingNow: 'Got it. Sending this to Kapil now:',
    sending: ['Checking your details', 'Emailing Kapil your query', 'Sending you a thank-you'],
    limited: "You've already sent Kapil a few messages this hour, so he'll be in touch soon. Anything else I can tell you about him?",
    thanks: (first) => ({ subject: 'Thanks for reaching out to Kapil', greeting: `Hi ${first},`, body: 'Thanks for reaching out to Kapil Makhija. Your message has reached him, and he usually replies within a day or two.', signature: "KIRA, Kapil's AI assistant" }),
    done: (e) => `Sent! Kapil has your message, and I've emailed a thank-you to ${e}. He usually replies within a day or two.`,
    fail: "I couldn't send it just now, the connection dropped. Your message is safe with me; tap below to try again.",
    retry: 'Try again',
    doneKapil: 'Sent! Kapil has your message and will reply to you by email, usually within a day or two.',
    notReady: "My mail service isn't connected yet, so I can't send messages right now. You can still reach Kapil on LinkedIn.",
    cancelled: 'No problem, cancelled. Ask me anything else about Kapil.',
    ph: { name: 'Your name…', email: 'you@example.com', message: 'Your message for Kapil…' },
    labels: { name: 'Name', email: 'Email', message: 'Message' },
  },
  hi: {
    intro: 'मैं अभी आपका संदेश कपिल तक पहुँचा सकता हूँ, वे ईमेल से जवाब देंगे। आपका नाम क्या है? (कभी भी "रद्द" लिखकर रोक सकते हैं।)',
    badName: 'कृपया सिर्फ़ अपना नाम लिखें (2 से 80 अक्षर)।',
    askEmail: (n) => `धन्यवाद, ${n}। आपका ईमेल क्या है, ताकि कपिल जवाब दे सकें?`,
    badEmail: 'यह ईमेल पता सही नहीं लग रहा। एक बार जाँच लीजिए?',
    askMsg: 'आप कपिल से क्या पूछना या कहना चाहेंगे?',
    badMsg: 'थोड़ा और विस्तार से बताइए (10 से 2000 अक्षर)।',
    sendingNow: 'मिल गया। यह संदेश अभी कपिल को भेज रहा हूँ:',
    sending: ['आपकी जानकारी जाँच रहा हूँ', 'कपिल को आपका सवाल ईमेल कर रहा हूँ', 'आपको धन्यवाद ईमेल भेज रहा हूँ'],
    limited: 'आप इस घंटे कपिल को कुछ संदेश भेज चुके हैं, वे जल्द संपर्क करेंगे। उनके बारे में और कुछ बताऊँ?',
    thanks: (first) => ({ subject: 'कपिल से संपर्क करने के लिए धन्यवाद', greeting: `नमस्ते ${first},`, body: 'कपिल मखीजा से संपर्क करने के लिए धन्यवाद। आपका संदेश उन तक पहुँच गया है, और वे आमतौर पर एक-दो दिन में जवाब देते हैं।', signature: 'KIRA, कपिल की AI सहायक' }),
    done: (e) => `भेज दिया! कपिल को आपका संदेश मिल गया है, और मैंने ${e} पर धन्यवाद ईमेल भेजा है। वे आमतौर पर एक-दो दिन में जवाब देते हैं।`,
    fail: 'अभी भेज नहीं पाया, कनेक्शन टूट गया। आपका संदेश मेरे पास सुरक्षित है; फिर से कोशिश करने के लिए नीचे टैप करें।',
    retry: 'फिर से भेजें',
    doneKapil: 'भेज दिया! कपिल को आपका संदेश मिल गया है, वे आमतौर पर एक-दो दिन में ईमेल से जवाब देंगे।',
    notReady: 'मेरी मेल सेवा अभी जुड़ी नहीं है, इसलिए मैं अभी संदेश नहीं भेज सकता। आप कपिल से LinkedIn पर संपर्क कर सकते हैं।',
    cancelled: 'ठीक है, रद्द कर दिया। कपिल के बारे में कुछ और पूछिए।',
    ph: { name: 'आपका नाम…', email: 'you@example.com', message: 'कपिल के लिए आपका संदेश…' },
    labels: { name: 'नाम', email: 'ईमेल', message: 'संदेश' },
  },
};

export function createInquiry({ el, log, scrollLog, input, speak, setMood, getLang, restorePlaceholder, core }) {
  let state = null; // { step, data, started }
  const tx = () => L[getLang()];

  async function line(text, { speakIt = true } = {}) {
    const msg = el('div', 'msg bot');
    msg.lang = getLang();
    const bubble = el('div', 'bubble');
    const p = el('p');
    bubble.append(p);
    msg.append(bubble);
    log.append(msg);
    setMood('talk');
    if (speakIt) speak(text, getLang());
    const words = text.split(' ');
    for (let i = 0; i < words.length; i++) {
      p.textContent += (i ? ' ' : '') + words[i];
      core?.talkPulse();
      if (i % 3 === 0) scrollLog();
      await wait(18 + Math.random() * 20);
    }
    scrollLog();
    setMood('idle');
    return bubble;
  }
  const placeholder = (k) => { input.placeholder = tx().ph[k]; input.focus({ preventScroll: true }); };

  function finish() {
    state = null;
    input.removeAttribute('inputmode');
    input.setAttribute('autocomplete', 'off');
    input.maxLength = 500;
    restorePlaceholder();
  }

  async function start() {
    if (sentRecently().length >= LIMIT.count) { await line(tx().limited); return; }
    state = { step: 'name', data: {}, started: Date.now() };
    await line(tx().intro);
    input.setAttribute('autocomplete', 'name');
    input.maxLength = 80;
    placeholder('name');
  }

  async function cancel() { finish(); await line(tx().cancelled); }

  async function handle(raw) {
    const q = raw.trim().replace(/\s+/g, ' ');
    if (CANCEL_RE.test(q)) return cancel();
    const T = tx();
    if (state.step === 'name') {
      const name = q.replace(/^(my name is|i am|i'm|mera naam|मेरा नाम)\s+/i, '').replace(/[<>{}\[\]\\]/g, '').slice(0, 80);
      if (name.length < 2 || /https?:|@/.test(name)) return line(T.badName);
      state.data.name = name;
      state.step = 'email';
      await line(T.askEmail(name.split(' ')[0]));
      input.setAttribute('inputmode', 'email');
      input.setAttribute('autocomplete', 'email');
      input.maxLength = 254;
      return placeholder('email');
    }
    if (state.step === 'email') {
      const email = q.replace(/\s/g, '').toLowerCase();
      if (!EMAIL_RE.test(email) || email.length > 254) return line(T.badEmail);
      state.data.email = email;
      state.step = 'message';
      await line(T.askMsg);
      input.removeAttribute('inputmode');
      input.setAttribute('autocomplete', 'off');
      input.maxLength = 2000;
      return placeholder('message');
    }
    if (state.step === 'message') {
      if (raw.trim().length < 10) return line(T.badMsg);
      state.data.message = raw.trim().slice(0, 2000);
      state.step = 'confirm';
      // captured: send it straight to Kapil, no extra confirmation step
      await summaryCard();
      return send();
    }
    // a send failed and KIRA is holding the message: resend, or move on to the new question
    if (state.step === 'confirm' && !state.sending) {
      if (/^\s*(try again|retry|again|resend|yes|send|ok|haan|हाँ|फिर)/i.test(q)) {
        log.querySelectorAll('.msg.bot .k-go').forEach((b) => { if (b.tagName === 'BUTTON') b.remove(); });
        return send();
      }
      finish();
      return 'pass';
    }
    return undefined;
  }

  async function summaryCard() {
    const T = tx();
    const bubble = await line(T.sendingNow);
    const card = el('div', 'kcard k-inquiry');
    const dl = el('dl');
    for (const k of ['name', 'email', 'message']) {
      const dt = el('dt'); dt.textContent = T.labels[k];
      const dd = el('dd'); dd.textContent = state.data[k]; // textContent: visitor text is never parsed as HTML
      dl.append(dt, dd);
    }
    card.append(dl);
    bubble.append(card);
    gsap.from(card.children, { opacity: 0, y: 12, duration: 0.5, stagger: 0.07, ease: 'power3.out' });
    scrollLog();
    input.placeholder = '';
    state.card = card;
  }

  async function send() {
    if (!state || state.step !== 'confirm' || state.sending) return;
    state.sending = true;
    const T = tx();
    const d = state.data;
    // a small live trace, like KIRA's other tool calls
    const msg = el('div', 'msg bot');
    const trace = el('div', 'trace');
    trace.innerHTML = '<div class="tr-call"><span class="fn">send_message</span><span class="args">(to: "Kapil")</span></div>';
    msg.append(trace);
    log.append(msg);
    setMood('think');
    const rows = T.sending.map((s) => {
      const row = el('div', 'tr-line');
      const icon = el('span', 'spin'); const txt = el('span'); txt.textContent = s;
      row.append(icon, txt); trace.append(row); return row;
    });
    scrollLog();
    try {
      if (!EJ_READY) throw new Error('EmailJS is not configured yet (see EMAILJS.md)');
      if (Date.now() - state.started < 4000) throw new Error('too fast');
      rows[0].classList.add('done');
      const l = getLang();
      // 1. Kapil gets the query (sent once, even if the thank-you needs a retry)
      if (!state.kapilSent) {
        await emailjs(EJ.toKapil, {
          from_name: d.name, from_email: d.email, reply_to: d.email, message: d.message,
          lang: l === 'hi' ? 'Hindi' : 'English', sent_at: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST',
          // the same values under EmailJS's default "Contact Us" template names
          name: d.name, email: d.email, title: `Message via KIRA (${l === 'hi' ? 'Hindi' : 'English'})`,
          time: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST',
        });
        state.kapilSent = true;
        markSent();
      }
      rows[1].classList.add('done');
      // 2. the visitor gets a fixed thank-you (never repeats their message, so it can't carry spam)
      if (EJ.thanks) {
        await emailjs(EJ.thanks, { to_email: d.email, to_name: d.name, ...T.thanks(d.name.split(' ')[0].slice(0, 40)) });
        rows[2].classList.add('done');
      } else rows[2].remove();
      const ok = el('div', 'tr-ok'); ok.textContent = `200 OK · ${EJ.thanks ? 2 : 1} email${EJ.thanks ? 's' : ''} sent`; trace.append(ok);
      core?.toolCall('*');
      await line(EJ.thanks ? T.done(d.email) : T.doneKapil);
    } catch (err) {
      console.warn('[KIRA] message not sent:', err.message);
      rows.forEach((r) => r.classList.add('fail'));
      state.sending = false; // holding the message: a typed "try again" or the button resends
      if (!EJ_READY) {
        // not a network problem: retrying can't help, so say so plainly
        const bubble = await line(T.notReady);
        const a = el('a', 'k-go'); a.href = 'https://www.linkedin.com/in/kapil-makhija-0314451a6';
        a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = 'LinkedIn ↗';
        bubble.append(a);
        return finish();
      }
      const bubble = await line(T.fail);
      // KIRA keeps the message and sends it itself on retry
      const again = el('button', 'k-go'); again.type = 'button'; again.textContent = T.retry;
      again.addEventListener('click', () => { again.remove(); send(); }, { once: true });
      bubble.append(again);
      return;
    }
    finish();
  }

  return { active: () => !!state, start, handle, cancel, abort: finish };
}
