/* =========================================================
   Agent K — Kapil's portfolio agent. He is assembled from the
   Salesforce clouds and technologies Kapil works with, then waits
   for the visitor: he only speaks when he is asked (type, tap a
   suggestion, or talk to him) — in English or Hindi.
   ========================================================= */
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/* ---------- what the agent knows (edit freely) — English + Hindi ---------- */
const TOPICS = {
  about: {
    ask: { en: 'Who is Kapil?', hi: 'कपिल कौन हैं?' },
    trace: { en: ['Querying Developer__c', "SELECT Role__c, Experience__c FROM Developer__c WHERE Name = 'Kapil Makhija'"],
      hi: ['Developer__c से जानकारी ली जा रही है', "SELECT Role__c, Experience__c FROM Developer__c WHERE Name = 'Kapil Makhija'"] },
    text: {
      en: 'Kapil Makhija is a Salesforce Developer at Aptclouds Software Solution in Jaipur, with 3+ years delivering Salesforce CPQ, Billing and Revenue Cloud solutions. He builds Quote-to-Cash end to end, and he is a Salesforce Certified Revenue Cloud Consultant.',
      hi: 'कपिल मखीजा जयपुर में Aptclouds Software Solution में Salesforce Developer हैं, और उन्हें Salesforce CPQ, Billing और Revenue Cloud सॉल्यूशन देने का 3+ साल का अनुभव है। वे पूरा Quote-to-Cash प्रोसेस बनाते हैं, और Salesforce Certified Revenue Cloud Consultant हैं।',
    },
    card: { en: `<div class="k-stats">
      <div><b>3+</b><span>Years on Salesforce</span></div>
      <div><b>7</b><span>Certifications</span></div>
      <div><b>Q2C</b><span>End to end</span></div></div>`,
    hi: `<div class="k-stats">
      <div><b>3+</b><span>साल का अनुभव</span></div>
      <div><b>7</b><span>सर्टिफ़िकेशन</span></div>
      <div><b>Q2C</b><span>शुरू से अंत तक</span></div></div>` },
  },
  skills: {
    ask: { en: 'What are his skills?', hi: 'उनकी स्किल्स क्या हैं?' },
    trace: { en: ['Running action: Get_Skills', 'Ranking by project usage'],
      hi: ['एक्शन चल रहा है: Get_Skills', 'प्रोजेक्ट्स में इस्तेमाल के हिसाब से क्रम'] },
    text: {
      en: 'His core is Salesforce CPQ, Billing and Revenue Cloud: pricing automation, product configuration, contract lifecycle and revenue recognition. He builds with Apex, LWC, Aura, Visualforce, Flows, JavaScript QCP and Logik.io, integrates over REST, SOAP and MuleSoft, and ships with Copado, Opsera, Git and Jenkins.',
      hi: 'उनकी मुख्य ताक़त Salesforce CPQ, Billing और Revenue Cloud है: प्राइसिंग ऑटोमेशन, प्रोडक्ट कॉन्फ़िगरेशन, कॉन्ट्रैक्ट लाइफ़साइकल और रेवेन्यू रिकग्निशन। वे Apex, LWC, Aura, Visualforce, Flows, JavaScript QCP और Logik.io से काम करते हैं, REST, SOAP और MuleSoft से इंटीग्रेशन करते हैं, और Copado, Opsera, Git और Jenkins से डिप्लॉय करते हैं।',
    },
    card: `<div class="k-chips">${['Salesforce CPQ', 'Billing', 'Revenue Cloud', 'Quote-to-Cash', 'Apex', 'LWC', 'Aura', 'Flows',
      'JavaScript QCP', 'Logik.io', 'REST / SOAP', 'MuleSoft', 'Copado', 'Opsera', 'Git & Jenkins', 'Sales & Service Cloud'].map((s) => `<span>${s}</span>`).join('')}</div>`,
  },
  experience: {
    ask: { en: 'Tell me about his experience', hi: 'उनका अनुभव बताइए' },
    trace: { en: ['Querying Experience__c', 'Sorting by Start_Date__c DESC'],
      hi: ['Experience__c से जानकारी ली जा रही है', 'Start_Date__c के हिसाब से क्रम'] },
    text: {
      en: 'Since October 2023 he has been a Salesforce Developer at Aptclouds Software Solution in Jaipur. He implements CPQ, Billing and Revenue Cloud across industries, builds Quote-to-Cash with pricing waterfalls, contract lifecycle and revenue recognition, automates renewals, amendments and approvals with Apex and Flows, and runs releases with Copado, Git and Opsera. He holds a B.Tech with a 9.0 CGPA.',
      hi: 'अक्टूबर 2023 से वे जयपुर में Aptclouds Software Solution में Salesforce Developer हैं। वे अलग-अलग इंडस्ट्रीज़ के लिए CPQ, Billing और Revenue Cloud लागू करते हैं, प्राइसिंग वॉटरफ़ॉल, कॉन्ट्रैक्ट लाइफ़साइकल और रेवेन्यू रिकग्निशन के साथ Quote-to-Cash बनाते हैं, Apex और Flows से रिन्यूअल, अमेंडमेंट और अप्रूवल ऑटोमेट करते हैं, और Copado, Git और Opsera से रिलीज़ संभालते हैं। उन्होंने 9.0 CGPA के साथ B.Tech किया है।',
    },
    card: { en: `<div class="k-tl">
      <div><i></i><b>Salesforce Developer · Aptclouds</b><span>Oct 2023 — Present</span></div>
      <div><i></i><b>B.Tech · CGPA 9.0</b><span>Aryabhatta College, Ajmer</span></div></div>`,
    hi: `<div class="k-tl">
      <div><i></i><b>Salesforce Developer · Aptclouds</b><span>अक्टूबर 2023 — अब तक</span></div>
      <div><i></i><b>B.Tech · CGPA 9.0</b><span>आर्यभट्ट कॉलेज, अजमेर</span></div></div>` },
  },
  projects: {
    ask: { en: 'Show me his projects', hi: 'उनके प्रोजेक्ट्स दिखाइए' },
    trace: { en: ['Querying Project__c', 'Summarizing 3 records'],
      hi: ['Project__c से जानकारी ली जा रही है', '3 रिकॉर्ड का सार बनाया जा रहा है'] },
    text: {
      en: 'Three highlights: Sales and Service Cloud with Revenue Cloud Billing for a payroll company; a Revenue Cloud and CPQ rollout with the Advanced Approvals API for a legal advisory firm; and a CPQ implementation with JavaScript QCP and Logik.io for a cyber security firm.',
      hi: 'तीन ख़ास प्रोजेक्ट्स: एक पेरोल कंपनी के लिए Revenue Cloud Billing के साथ Sales और Service Cloud; एक लीगल एडवाइज़री फ़र्म के लिए Advanced Approvals API के साथ Revenue Cloud और CPQ; और एक साइबर सिक्योरिटी फ़र्म के लिए JavaScript QCP और Logik.io के साथ CPQ।',
    },
    card: `<div class="k-proj">
      <div><span>Sales · Service · Billing</span><b>Payroll Company</b></div>
      <div><span>Revenue Cloud · CPQ</span><b>Legal Advisory Firm</b></div>
      <div><span>CPQ · QCP · Logik.io</span><b>Cyber Security Firm</b></div></div>`,
  },
  certs: {
    ask: { en: 'Is he certified?', hi: 'उनके सर्टिफ़िकेशन क्या हैं?' },
    trace: { en: ['Querying Certification__c', 'Found 7 records'], hi: ['Certification__c से जानकारी ली जा रही है', '7 रिकॉर्ड मिले'] },
    text: {
      en: 'Yes, seven certifications: Salesforce Certified Revenue Cloud Consultant, Data Cloud Consultant, Agentforce Specialist and AI Associate, two Copado Fundamentals I certifications, and Claude Code in Action.',
      hi: 'हाँ, सात सर्टिफ़िकेशन: Salesforce Certified Revenue Cloud Consultant, Data Cloud Consultant, Agentforce Specialist और AI Associate, दो Copado Fundamentals I सर्टिफ़िकेशन, और Claude Code in Action।',
    },
    card: `<div class="k-chips">${['Revenue Cloud Consultant', 'Data Cloud Consultant', 'Agentforce Specialist', 'AI Associate',
      'Copado Fundamentals I · Metadata', 'Copado Fundamentals I · Source Format', 'Claude Code in Action'].map((s) => `<span>${s}</span>`).join('')}</div>`,
  },
  contact: {
    ask: { en: 'How can I contact him?', hi: 'उनसे संपर्क कैसे करें?' },
    trace: { en: ['Checking availability', 'Preparing next best action'],
      hi: ['उपलब्धता जाँची जा रही है', 'अगला बेहतरीन कदम तैयार'] },
    text: {
      en: 'Kapil is open to Salesforce CPQ, Revenue Cloud and developer roles. You can email him or connect on LinkedIn. Tap below.',
      hi: 'कपिल Salesforce CPQ, Revenue Cloud और डेवलपर रोल्स के लिए उपलब्ध हैं। आप उन्हें ईमेल कर सकते हैं या LinkedIn पर जुड़ सकते हैं। नीचे टैप कीजिए।',
    },
    card: { en: `<div class="k-actions">
      <a href="mailto:kapilm3828@gmail.com" class="primary">Email Kapil ↗</a>
      <a href="https://www.linkedin.com/in/kapil-makhija-0314451a6" target="_blank" rel="noopener">LinkedIn ↗</a></div>`,
    hi: `<div class="k-actions">
      <a href="mailto:kapilm3828@gmail.com" class="primary">ईमेल करें ↗</a>
      <a href="https://www.linkedin.com/in/kapil-makhija-0314451a6" target="_blank" rel="noopener">LinkedIn ↗</a></div>` },
  },
  self: {
    trace: { en: ['Running self-diagnostic'], hi: ['सेल्फ़-डायग्नॉस्टिक चल रहा है'] },
    text: {
      en: "I'm Agent K, Kapil's AI agent. I was assembled from the Salesforce stack he works with — CPQ, Revenue Cloud, Apex, LWC and the rest you just saw. Ask me about his skills, experience, projects, certifications, or how to reach him.",
      hi: 'मैं Agent K हूँ, कपिल का AI एजेंट। मुझे उसी Salesforce स्टैक से बनाया गया है जिस पर वे काम करते हैं — CPQ, Revenue Cloud, Apex, LWC और बाक़ी सब जो आपने अभी देखा। मुझसे उनकी स्किल्स, अनुभव, प्रोजेक्ट्स, सर्टिफ़िकेशन या संपर्क के बारे में पूछिए।',
    },
  },
  thanks: {
    trace: { en: ['Logging feedback'], hi: ['फ़ीडबैक दर्ज किया जा रहा है'] },
    text: {
      en: 'Anytime! Is there anything else you would like to know about Kapil?',
      hi: 'आपका स्वागत है! कपिल के बारे में और कुछ जानना चाहेंगे?',
    },
  },
  greeting: {
    trace: { en: ['Recognizing greeting'], hi: ['अभिवादन पहचाना गया'] },
    text: {
      en: "Hey! 👋 I'm Agent K. Ask me about Kapil's skills, experience, projects — or how to contact him. You can talk to me in English or Hindi.",
      hi: 'नमस्ते! 👋 मैं Agent K हूँ। मुझसे कपिल की स्किल्स, अनुभव, प्रोजेक्ट्स — या उनसे संपर्क कैसे करें, इसके बारे में पूछिए। आप मुझसे हिंदी या अंग्रेज़ी में बात कर सकते हैं।',
    },
  },
  fallback: {
    trace: { en: ['Searching portfolio data', 'No grounded answer found'], hi: ['पोर्टफ़ोलियो डेटा खोजा जा रहा है', 'कोई सटीक जवाब नहीं मिला'] },
    text: {
      en: "I'm grounded only on Kapil's portfolio, so I can't answer that one. Try asking about his skills, experience, projects or how to reach him.",
      hi: 'मैं सिर्फ़ कपिल के पोर्टफ़ोलियो की जानकारी पर आधारित हूँ, इसलिए इसका जवाब नहीं दे सकता। उनकी स्किल्स, अनुभव, प्रोजेक्ट्स या संपर्क के बारे में पूछकर देखिए।',
    },
  },
};
// suggestions shown under the chat — tapping one asks it
const SUGGEST = ['about', 'skills', 'experience', 'projects', 'certs', 'contact'];
// questions in English, Hindi or Hinglish; first match wins, so specific topics come first
const ANSWERS = [
  { re: /contact|e-?mail|hire|reach|available|linkedin|phone|call|संपर्क|सम्पर्क|ईमेल|हायर|फ़ोन|फोन|sampark/i, to: 'contact' },
  { re: /certif|certified|badge|credential|सर्टिफ़िके|सर्टिफिके|प्रमाण/i, to: 'certs' },
  { re: /project|built|build|portfolio work|case stud|प्रोजेक्ट|परियोजना|बनाया/i, to: 'projects' },
  { re: /experience|job|company|career|years|role|worked|work|employer|aptclouds|kahan|कहाँ|education|college|degree|b\.?tech|अनुभव|नौकरी|कंपनी|करियर|anubhav|kaam|naukri/i, to: 'experience' },
  { re: /skill|apex|lwc|lightning|flow|soql|stack|tech|know|tools|cpq|billing|revenue|quote|mulesoft|स्किल|कौशल|टेक|क्या आता|kya aata/i, to: 'skills' },
  { re: /who are you|what are you|your name|about you|yourself|agent k\b|tum kaun|aap kaun|tumhara naam|aapka naam|आप कौन|तुम कौन|तुम्हारा नाम|आपका नाम|अपने बारे/i, to: 'self' },
  { re: /who|about|kapil|summary|introduc|कौन|बारे|कपिल|परिचय|kaun|bare|baare/i, to: 'about' },
  { re: /thank|thanks|thx|great|awesome|cool|shukriya|dhanyavad|धन्यवाद|शुक्रिया|बढ़िया/i, to: 'thanks' },
  { re: /\b(hi|hello|hey|yo|namaste|namaskar|hola)\b|नमस्ते|नमस्कार|हेलो|हाय/i, to: 'greeting' },
];
const UI = {
  en: { placeholder: 'Ask Agent K about Kapil…', think: 'Thinking…', talk: 'Responding…', listen: 'Listening…', idle: "Online · grounded on Kapil's data",
    voiceOn: 'Voice on', voiceOff: 'Voice off', hear: '🔊 Tap to hear Agent K speak', noVoice: 'No voice for this language is installed on this device — showing text only.',
    empty: 'Ask me anything about Kapil — type below, tap a suggestion, or press the mic and talk to me.', emptySub: 'I understand English and हिंदी.',
    mic: 'Talk to Agent K', micBlocked: 'Microphone is blocked — allow it in the address bar to talk to me.', micNone: "I didn't catch that — try again?" },
  hi: { placeholder: 'Agent K से कपिल के बारे में पूछिए…', think: 'सोच रहा हूँ…', talk: 'जवाब दे रहा हूँ…', listen: 'सुन रहा हूँ…', idle: 'ऑनलाइन · कपिल के डेटा पर आधारित',
    voiceOn: 'आवाज़ चालू', voiceOff: 'आवाज़ बंद', hear: '🔊 Agent K की आवाज़ सुनने के लिए टैप करें', noVoice: 'इस डिवाइस पर हिंदी आवाज़ इंस्टॉल नहीं है — सिर्फ़ टेक्स्ट दिखाया जा रहा है।',
    empty: 'कपिल के बारे में मुझसे कुछ भी पूछिए — नीचे लिखिए, कोई सुझाव टैप कीजिए, या माइक दबाकर मुझसे बात कीजिए।', emptySub: 'मैं हिंदी और English दोनों समझता हूँ।',
    mic: 'Agent K से बात करें', micBlocked: 'माइक्रोफ़ोन ब्लॉक है — मुझसे बात करने के लिए एड्रेस बार में इसकी अनुमति दें।', micNone: 'मैं सुन नहीं पाया — फिर से बोलिए?' },
};
const pick = (v, lang) => (v && typeof v === 'object' && !Array.isArray(v) && ('en' in v) ? v[lang] : v);

/* ---------- the stack: shown in "Technologies", and what Agent K is built from (edit freely) ----------
   icon: cloud | bolt | db | flow | layers | waves | mail | branch | diamond | grid | rings | up | plane | star | t:<text> */
const STACK = [
  { title: 'Salesforce Clouds', kind: 'cloud', items: [
    ['Salesforce CPQ', 't:CPQ'], ['Salesforce Billing', 't:$'], ['Revenue Cloud', 'up'], ['Sales Cloud', 'star'], ['Service Cloud', 't:?'],
    ['Experience Cloud', 'rings'], ['Partner Cloud', 'grid'], ['Data Cloud', 'db'], ['Agentforce', 'bolt']] },
  { title: 'Development', kind: 'code', items: [
    ['Apex', 't:{ }'], ['Triggers', 'bolt'], ['Batch Apex', 'layers'], ['LWC', 'bolt'], ['Aura', 'rings'], ['Visualforce', 't:VF'],
    ['Flows', 'flow'], ['SOQL / SOSL', 'db'], ['JavaScript QCP', 't:JS'], ['Logik.io', 'diamond']] },
  { title: 'Integration & DevOps', kind: 'code', items: [
    ['REST API', 't:</>'], ['SOAP API', 'mail'], ['MuleSoft', 't:M'], ['Postman', 'plane'], ['Workbench', 't:WB'], ['Copado', 'waves'],
    ['Opsera', 't:Op'], ['Git & GitHub', 'branch'], ['Jenkins', 't:J'], ['Data Loader', 'up'], ['JIRA', 'diamond']] },
];
const ACCENTS = ['#22d3ff', '#8b6cff', '#2ee59d', '#ff9f43', '#ff5ca8', '#5aa2ff'];

export function initAgent({ lenis, getSound, setSound, onSound, clickSound, ensureAudio, reduceMotion }) {
  const $ = (s) => document.querySelector(s);
  const section = $('#agent');
  const canvas = $('#agentCanvas');
  const log = $('#agentLog');
  const consoleEl = $('#agentConsole');
  const statusEl = $('#agentStatus');
  const hudStatus = $('#agentHudStatus');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (t) => t * t * (3 - 2 * t);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  void setSound;

  /* =========================================================
     3D stage with three modes (buttons in the section):
       tech    — every cloud, language and tool, laid out by category
       agent   — the stack is pulled into a vortex and builds Agent K
       explore — Agent K steps aside and the chat opens
     Every transition is reversible: going back to "tech" takes the
     robot apart and the tiles fly back to their places.
     ========================================================= */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  camera.position.set(0, 0.15, 9);

  const keyL = new THREE.DirectionalLight('#ffffff', 1.7); keyL.position.set(3, 4, 5);
  const rimC = new THREE.DirectionalLight('#1ec8ff', 3.2); rimC.position.set(-4, 2, -3);
  const rimV = new THREE.DirectionalLight('#7b5cff', 2.6); rimV.position.set(4, 1, -3);
  const fill = new THREE.HemisphereLight('#cfe3ff', '#0a0f1d', 0.35);
  scene.add(keyL, rimC, rimV, fill);

  const radial = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  })();
  const sprite = (color, opacity) => new THREE.Sprite(new THREE.SpriteMaterial({ map: radial, color, transparent: true, opacity, depthWrite: false }));
  const glowMat = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });

  /* ---------- the robot ---------- */
  const robot = new THREE.Group();
  const head = new THREE.Group();
  robot.add(head);
  scene.add(robot);
  const part = (parent) => { const g = new THREE.Group(); parent.add(g); return g; };
  const P = { collar: part(robot), helmet: part(head), earL: part(head), earR: part(head), visor: part(head), antenna: part(head), face: part(head) };

  const halo = sprite('#1ea8ff', 0); halo.scale.setScalar(5.5); halo.position.z = -1.2; robot.add(halo);

  const HS = new THREE.Vector3(1.05, 0.95, 1);
  const shellMat = new THREE.MeshPhysicalMaterial({ color: '#eef1f6', roughness: 0.42, metalness: 0.05, clearcoat: 0.45, clearcoatRoughness: 0.3 });
  const darkMat = new THREE.MeshPhysicalMaterial({ color: '#2a2f3a', roughness: 0.45, metalness: 0.6 });
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), shellMat);
  helmet.scale.copy(HS);
  P.helmet.add(helmet);
  const visorR = 1.012;
  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(visorR, 96, 48, Math.PI / 2 - 0.95, 1.9, Math.PI / 2 - 0.55, 1.05),
    new THREE.MeshPhysicalMaterial({ color: '#04060c', roughness: 0.1, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.04 }),
  );
  visor.scale.copy(HS);
  P.visor.add(visor);
  const onVisor = (x, y) => {
    const a = HS.x * visorR, b = HS.y * visorR, c = HS.z * visorR;
    return new THREE.Vector3(x, y, c * Math.sqrt(Math.max(0, 1 - (x * x) / (a * a) - (y * y) / (b * b))) + 0.012);
  };
  const faceMat = glowMat('#8ff0ff');
  const eyes = [-0.3, 0.3].map((x) => {
    const e = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.17, 8, 16), faceMat);
    e.position.copy(onVisor(x, 0.1));
    const g = sprite('#5fe3ff', 0.55); g.scale.setScalar(0.55); g.position.z = -0.02; e.add(g);
    P.face.add(e);
    return e;
  });
  const mouth = [-2, -1, 0, 1, 2].map((i) => {
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.045, 4, 8), faceMat);
    b.position.copy(onVisor(i * 0.075, -0.26));
    P.face.add(b);
    return b;
  });
  const earRingMat = glowMat('#1ec8ff');
  const earRings = [-1, 1].map((s) => {
    const host = s < 0 ? P.earL : P.earR;
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.16, 48), darkMat);
    pod.rotation.z = Math.PI / 2;
    pod.position.set(s * 1.04, 0.02, 0);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 12, 64), earRingMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(s * 1.125, 0.02, 0);
    host.add(pod, ring);
    return ring;
  });
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.42, 16), darkMat);
  antenna.position.set(0.32, 1.02, -0.05); antenna.rotation.z = -0.25;
  const tipMat = glowMat('#8ff0ff');
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 24, 24), tipMat);
  tip.position.set(0.37, 1.23, -0.05);
  const tipGlow = sprite('#5fe3ff', 0); tipGlow.scale.setScalar(0.5); tip.add(tipGlow);
  P.antenna.add(antenna, tip);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.09, 24, 96), shellMat);
  collar.rotation.x = Math.PI / 2; collar.position.y = -1.2;
  const collarGlow = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.018, 12, 96), glowMat('#1ec8ff'));
  collarGlow.rotation.x = Math.PI / 2; collarGlow.position.y = -1.29;
  P.collar.add(collar, collarGlow);
  const hover = sprite('#1ea8ff', 0); hover.scale.set(2.4, 0.5, 1); hover.position.y = -1.55; robot.add(hover);

  // energy core the stack pours into
  const energy = new THREE.Group();
  const energyBall = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 3), new THREE.MeshBasicMaterial({ color: '#bff4ff', toneMapped: false, wireframe: true, transparent: true, opacity: 0.9 }));
  const energyGlow = sprite('#4fd8ff', 0.9); energyGlow.scale.setScalar(2.2);
  energy.add(energyGlow, energyBall);
  head.add(energy);
  const energyState = { v: 0 };

  // where each part sits before it bolts on (and where it flies back to)
  const EXPLODE = {
    collar: { p: [0, -2.8, 0.6], r: [0, Math.PI * 2, 0], s: 0.3 },
    helmet: { p: [0, 0, 0], r: [0.7, Math.PI * 1.5, 0.3], s: 0.001 },
    earL: { p: [-2.8, 0.4, 0.4], r: [0, 0, Math.PI * 1.5], s: 0.4 },
    earR: { p: [2.8, 0.4, 0.4], r: [0, 0, -Math.PI * 1.5], s: 0.4 },
    visor: { p: [0, -0.2, 3.2], r: [0, -1.2, 0], s: 0.5 },
    antenna: { p: [0.3, 3, 0], r: [0, 0, 1.6], s: 0.4 },
  };
  const PARTS = Object.keys(EXPLODE);
  PARTS.forEach((k) => { const e = EXPLODE[k]; P[k].position.set(...e.p); P[k].rotation.set(...e.r); P[k].scale.setScalar(e.s); P[k].visible = false; });
  P.face.visible = false;

  /* ---------- shockwaves + flash ---------- */
  const shocks = Array.from({ length: 10 }, () => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.975, 1, 160), new THREE.MeshBasicMaterial({ color: '#8ff0ff', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    m.visible = false; scene.add(m);
    return m;
  });
  let shockI = 0;
  function shock(pos, color, size = 1.4, dur = 0.8) {
    const m = shocks[shockI++ % shocks.length];
    m.visible = true; m.position.copy(pos); m.material.color.set(color);
    gsap.fromTo(m.scale, { x: 0.1, y: 0.1, z: 0.1 }, { x: size, y: size, z: size, duration: dur, ease: 'expo.out' });
    gsap.fromTo(m.material, { opacity: 0.75 }, { opacity: 0, duration: dur, ease: 'power2.out', onComplete: () => { m.visible = false; } });
  }
  const flash = sprite('#ffffff', 0); flash.scale.setScalar(6); scene.add(flash);

  /* ---------- icons (original line icons, drawn on canvas) ---------- */
  function drawIcon(x, kind, cx, cy, r, color) {
    x.save();
    x.strokeStyle = color; x.fillStyle = color; x.lineWidth = 3.2; x.lineCap = 'round'; x.lineJoin = 'round';
    const s = r * 0.5;
    const text = (t, size = 22) => { x.font = `500 ${size}px Poppins, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, cx, cy + 1); };
    x.beginPath();
    switch (kind) {
      case 'cloud':
        x.arc(cx - s * 0.45, cy + s * 0.15, s * 0.5, Math.PI * 0.5, Math.PI * 1.5);
        x.arc(cx, cy - s * 0.2, s * 0.62, Math.PI * 1.05, Math.PI * 1.95);
        x.arc(cx + s * 0.5, cy + s * 0.15, s * 0.5, Math.PI * 1.5, Math.PI * 0.5);
        x.closePath(); x.stroke(); break;
      case 'bolt':
        x.moveTo(cx + s * 0.2, cy - s); x.lineTo(cx - s * 0.5, cy + s * 0.1); x.lineTo(cx, cy + s * 0.1); x.lineTo(cx - s * 0.2, cy + s);
        x.lineTo(cx + s * 0.5, cy - s * 0.1); x.lineTo(cx, cy - s * 0.1); x.closePath(); x.fill(); break;
      case 'db':
        x.ellipse(cx, cy - s * 0.6, s * 0.75, s * 0.3, 0, 0, Math.PI * 2);
        x.moveTo(cx - s * 0.75, cy - s * 0.6); x.lineTo(cx - s * 0.75, cy + s * 0.6);
        x.ellipse(cx, cy + s * 0.6, s * 0.75, s * 0.3, 0, Math.PI, 0, true);
        x.lineTo(cx + s * 0.75, cy - s * 0.6); x.stroke(); break;
      case 'flow':
        x.arc(cx - s * 0.6, cy - s * 0.55, s * 0.28, 0, Math.PI * 2); x.moveTo(cx + s * 0.88, cy - s * 0.55);
        x.arc(cx + s * 0.6, cy - s * 0.55, s * 0.28, 0, Math.PI * 2); x.moveTo(cx + s * 0.28, cy + s * 0.6);
        x.arc(cx, cy + s * 0.6, s * 0.28, 0, Math.PI * 2);
        x.moveTo(cx - s * 0.45, cy - s * 0.3); x.lineTo(cx - s * 0.12, cy + s * 0.35);
        x.moveTo(cx + s * 0.45, cy - s * 0.3); x.lineTo(cx + s * 0.12, cy + s * 0.35); x.stroke(); break;
      case 'layers':
        [-0.45, 0, 0.45].forEach((o) => { x.moveTo(cx - s * 0.8, cy + o * s); x.lineTo(cx, cy + o * s - s * 0.35); x.lineTo(cx + s * 0.8, cy + o * s); x.lineTo(cx, cy + o * s + s * 0.35); x.closePath(); });
        x.stroke(); break;
      case 'waves':
        x.arc(cx - s * 0.5, cy, s * 0.15, 0, Math.PI * 2); x.fill(); x.beginPath();
        x.arc(cx - s * 0.5, cy, s * 0.6, -0.8, 0.8); x.moveTo(cx - s * 0.5 + s * 1.05 * Math.cos(-0.8), cy + s * 1.05 * Math.sin(-0.8));
        x.arc(cx - s * 0.5, cy, s * 1.05, -0.8, 0.8); x.stroke(); break;
      case 'mail':
        x.rect(cx - s * 0.85, cy - s * 0.55, s * 1.7, s * 1.1); x.moveTo(cx - s * 0.85, cy - s * 0.55); x.lineTo(cx, cy + s * 0.1); x.lineTo(cx + s * 0.85, cy - s * 0.55); x.stroke(); break;
      case 'branch':
        x.arc(cx - s * 0.45, cy - s * 0.65, s * 0.22, 0, Math.PI * 2); x.moveTo(cx - s * 0.23, cy + s * 0.65);
        x.arc(cx - s * 0.45, cy + s * 0.65, s * 0.22, 0, Math.PI * 2); x.moveTo(cx + s * 0.67, cy - s * 0.3);
        x.arc(cx + s * 0.45, cy - s * 0.3, s * 0.22, 0, Math.PI * 2);
        x.moveTo(cx - s * 0.45, cy - s * 0.43); x.lineTo(cx - s * 0.45, cy + s * 0.43);
        x.moveTo(cx + s * 0.45, cy - s * 0.08); x.quadraticCurveTo(cx + s * 0.45, cy + s * 0.3, cx - s * 0.4, cy + s * 0.45); x.stroke(); break;
      case 'diamond':
        x.moveTo(cx, cy - s); x.lineTo(cx + s * 0.8, cy); x.lineTo(cx, cy + s); x.lineTo(cx - s * 0.8, cy); x.closePath(); x.stroke();
        x.beginPath(); x.arc(cx, cy, s * 0.2, 0, Math.PI * 2); x.fill(); break;
      case 'grid':
        [[0, -1], [0, 1], [-1, 0], [1, 0], [0, 0]].forEach(([a, b]) => {
          const px = cx + a * s * 0.6, py = cy + b * s * 0.6, k = a === 0 && b === 0 ? 0.42 : 0.24;
          x.moveTo(px - s * k, py); x.lineTo(px + s * k, py); x.moveTo(px, py - s * k); x.lineTo(px, py + s * k);
        });
        x.stroke(); break;
      case 'rings':
        x.arc(cx, cy, s * 0.85, 0, Math.PI * 2); x.moveTo(cx + s * 0.45, cy); x.arc(cx, cy, s * 0.45, 0, Math.PI * 2); x.stroke(); break;
      case 'up':
        x.moveTo(cx, cy + s * 0.8); x.lineTo(cx, cy - s * 0.7); x.moveTo(cx - s * 0.55, cy - s * 0.15); x.lineTo(cx, cy - s * 0.75); x.lineTo(cx + s * 0.55, cy - s * 0.15);
        x.moveTo(cx - s * 0.85, cy + s * 0.85); x.lineTo(cx + s * 0.85, cy + s * 0.85); x.stroke(); break;
      case 'plane':
        x.moveTo(cx - s * 0.9, cy); x.lineTo(cx + s * 0.9, cy - s * 0.7); x.lineTo(cx + s * 0.3, cy + s * 0.85); x.lineTo(cx - s * 0.1, cy + s * 0.15); x.closePath(); x.stroke(); break;
      case 'star':
        for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const rr = i % 2 ? s * 0.35 : s; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
        x.closePath(); x.fill(); break;
      default: text(kind.replace('t:', ''), kind.length > 5 ? 17 : 21);
    }
    x.restore();
  }

  /* ---------- the stack: tiles ---------- */
  let isLight = document.documentElement.dataset.theme === 'light';
  const mkTex = (cv) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  function drawTile(tile) {
    const { name, kind, color, icon, cv } = tile;
    const x = cv.getContext('2d');
    x.font = '500 40px Poppins, sans-serif';
    const tw = Math.ceil(x.measureText(name).width);
    if (kind === 'cloud') { cv.width = tw + 190; cv.height = 150; } else { cv.width = tw + 150; cv.height = 110; }
    const W = cv.width, H = cv.height;
    x.clearRect(0, 0, W, H);
    x.textBaseline = 'middle';
    x.font = '500 40px Poppins, sans-serif';
    if (kind === 'cloud') {
      const g = x.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, '#0b7bff'); g.addColorStop(1, '#22d3ff');
      x.fillStyle = g;
      x.shadowColor = 'rgba(34,211,255,.6)'; x.shadowBlur = 18;
      const pad = 18, base = H - pad - 56;
      x.beginPath();
      x.roundRect(pad, base, W - pad * 2, 56, 28);
      x.arc(pad + 50, base + 8, 34, 0, Math.PI * 2);
      x.moveTo(W / 2 + 54, base);
      x.arc(W / 2 - 4, base - 4, 48, 0, Math.PI * 2);
      x.moveTo(W - pad - 10, base);
      x.arc(W - pad - 56, base + 6, 36, 0, Math.PI * 2);
      x.fill();
      x.shadowBlur = 0;
      drawIcon(x, icon, pad + 46, base + 26, 34, '#ffffff');
      x.fillStyle = '#ffffff';
      x.textAlign = 'left';
      x.font = '500 40px Poppins, sans-serif';
      x.fillText(name, pad + 82, base + 28);
    } else {
      x.shadowColor = color; x.shadowBlur = 16;
      x.beginPath(); x.roundRect(14, 14, W - 28, H - 28, (H - 28) / 2);
      x.fillStyle = isLight ? 'rgba(255,255,255,.97)' : 'rgba(10,16,30,.92)';
      x.fill();
      x.shadowBlur = 0;
      x.lineWidth = 3; x.strokeStyle = color; x.globalAlpha = 0.85; x.stroke(); x.globalAlpha = 1;
      x.beginPath(); x.arc(62, H / 2, 30, 0, Math.PI * 2); x.fillStyle = color; x.globalAlpha = 0.16; x.fill(); x.globalAlpha = 1;
      drawIcon(x, icon, 62, H / 2, 44, color);
      x.fillStyle = isLight ? '#0d1526' : '#eaf6ff';
      x.textAlign = 'left';
      x.font = '500 40px Poppins, sans-serif';
      x.fillText(name, 108, H / 2 + 2);
    }
    tile.tex.needsUpdate = true;
    const h = kind === 'cloud' ? 0.42 : 0.3;
    tile.w = h * (W / H); tile.h = h;
  }
  function drawHeading(hd) {
    const x = hd.cv.getContext('2d');
    x.font = '500 30px Poppins, sans-serif';
    const label = hd.text.toUpperCase().split('').join(' ');
    const tw = Math.ceil(x.measureText(label).width);
    hd.cv.width = tw + 80; hd.cv.height = 60;
    x.font = '500 30px Poppins, sans-serif';
    x.textBaseline = 'middle';
    x.fillStyle = isLight ? '#0a86c9' : '#22d3ff';
    x.beginPath(); x.arc(14, 30, 6, 0, Math.PI * 2); x.fill();
    x.fillStyle = isLight ? '#3d4558' : '#9aa6bd';
    x.fillText(label, 34, 31);
    x.fillStyle = isLight ? 'rgba(10,134,201,.35)' : 'rgba(34,211,255,.35)';
    hd.tex.needsUpdate = true;
    hd.h = 0.17; hd.w = hd.h * (hd.cv.width / hd.cv.height);
  }

  const TRAIL = 10;
  const tiles = [];
  const headings = [];
  let li = 0;
  STACK.forEach((group) => {
    const hcv = document.createElement('canvas');
    const htex = mkTex(hcv);
    const hmesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: htex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 }));
    hmesh.visible = false;
    scene.add(hmesh);
    const hd = { text: group.title, cv: hcv, tex: htex, mesh: hmesh, layout: new THREE.Vector3() };
    drawHeading(hd);
    headings.push(hd);
    group.items.forEach(([name, icon]) => {
      const kind = group.kind;
      const cv = document.createElement('canvas');
      const tex = mkTex(cv);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, opacity: 0 }));
      mesh.visible = false;
      mesh.renderOrder = 2;
      scene.add(mesh);
      const color = kind === 'cloud' ? '#22d3ff' : ACCENTS[li % ACCENTS.length];
      const tg = new THREE.BufferGeometry();
      tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL * 3), 3));
      const col = new Float32Array(TRAIL * 4);
      const c = new THREE.Color(color);
      for (let k = 0; k < TRAIL; k++) col.set([c.r, c.g, c.b, (1 - k / TRAIL) * 0.7], k * 4);
      tg.setAttribute('color', new THREE.BufferAttribute(col, 4));
      const trail = new THREE.Line(tg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false }));
      trail.visible = false; trail.frustumCulled = false;
      scene.add(trail);
      const th = Math.random() * Math.PI * 2;
      const tile = {
        name, kind, icon, color, cv, tex, mesh, trail, hist: [], group: hd, idx: li,
        from: new THREE.Vector3(Math.cos(th) * (9 + Math.random() * 3), Math.sin(th) * (5 + Math.random() * 2), -3 + Math.random() * 6),
        layout: new THREE.Vector3(), lk: 1,
        ang: th, r0: 2.3 + Math.random() * 0.9, y0: (Math.random() - 0.5) * 1.9, spin: (Math.random() - 0.5) * 6,
        fly: 0, swirl: 0, absorb: 0, hover: 0, gone: false,
      };
      drawTile(tile);
      tiles.push(tile);
      li++;
    });
  });
  const N = tiles.length;

  /* ---------- layout for the "tech" view: categories, wrapped rows ---------- */
  let halfW = 4, halfH = 2.5, mobile = false;
  function layoutTech() {
    const maxW = halfW * 2 * (mobile ? 0.92 : 0.84);
    const maxH = halfH * 2 * (mobile ? 0.5 : 0.54);
    const gap = 0.1, rowGap = 0.08, headGap = 0.26;
    let k = mobile ? 0.8 : 1.15, rows;
    for (let it = 0; it < 30; it++) {
      rows = [];
      let total = 0;
      headings.forEach((hd) => {
        const items = tiles.filter((t) => t.group === hd);
        rows.push({ heading: hd, h: hd.h * k });
        total += hd.h * k + 0.06;
        let line = [], lw = 0, lh = 0;
        const flush = () => { if (line.length) { rows.push({ items: line, w: lw - gap * k, h: lh }); total += lh + rowGap * k; } line = []; lw = 0; lh = 0; };
        items.forEach((t) => {
          const w = t.w * k;
          if (lw + w > maxW && line.length) flush();
          line.push(t); lw += w + gap * k; lh = Math.max(lh, t.h * k);
        });
        flush();
        total += headGap * k;
      });
      total -= headGap * k;
      if (total <= maxH || k < 0.35) { rows.total = total; break; }
      k *= 0.94;
    }
    let y = rows.total / 2 + (mobile ? 0.12 : 0.2);
    rows.forEach((r) => {
      if (r.heading) {
        r.heading.layout.set(-(maxW / 2) + r.heading.w * k / 2, y - r.h / 2, 0);
        r.heading.k = k;
        y -= r.h + 0.06;
      } else {
        let x = -r.w / 2;
        r.items.forEach((t) => { t.layout.set(x + (t.w * k) / 2, y - r.h / 2, 0); t.lk = k; x += t.w * k + gap * k; });
        y -= r.h + rowGap * k;
        if (r === rows[rows.length - 1] || rows[rows.indexOf(r) + 1]?.heading) y -= headGap * k;
      }
    });
    // headings align with the widest row of their group
    headings.forEach((hd) => {
      const its = tiles.filter((t) => t.group === hd);
      const left = Math.min(...its.map((t) => t.layout.x - (t.w * t.lk) / 2));
      hd.layout.x = left + (hd.w * hd.k) / 2;
    });
  }

  /* ---------- theme ---------- */
  function applyTheme() {
    isLight = document.documentElement.dataset.theme === 'light';
    shellMat.color.set(isLight ? '#2b303b' : '#eef1f6');
    darkMat.color.set(isLight ? '#cfd5df' : '#2a2f3a');
    halo.material.color.set(isLight ? '#7fc4f0' : '#1ea8ff');
    rimC.intensity = isLight ? 1.6 : 3.2; rimV.intensity = isLight ? 1.2 : 2.6;
    scene.environmentIntensity = isLight ? 0.8 : 0.55;
    energyGlow.material.color.set(isLight ? '#2a9df4' : '#4fd8ff');
    tiles.forEach(drawTile);
    headings.forEach(drawHeading);
    const blend = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    [flash, energyGlow, ...shocks].forEach((o) => { o.material.blending = blend; o.material.needsUpdate = true; });
  }
  applyTheme();
  new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  /* ---------- layout ---------- */
  let baseScale = 0.95;
  const side = { v: 0 };   // 0 = robot centred, 1 = robot moved aside for the chat
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    halfW = halfH * camera.aspect;
    mobile = camera.aspect < 0.9;
    baseScale = mobile ? Math.min(0.55, halfW / 2.6) : 0.88;
    layoutTech();
  }
  resize();
  window.addEventListener('resize', resize);

  /* ---------- state ---------- */
  const mouse = { x: 0, y: 0 };
  const ndc = new THREE.Vector2(-9, -9);
  window.addEventListener('pointermove', (e) => {
    mouse.x = (e.clientX / innerWidth) * 2 - 1;
    mouse.y = (e.clientY / innerHeight) * 2 - 1;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  });
  const ray = new THREE.Raycaster();
  let active = false;
  let mood = 'idle';
  let talk = 0, speaking = false;
  const blink = { v: 1 };
  const power = { v: 0 };
  const vortex = { v: 0 };
  const built = { v: 0 };
  const techVis = { v: 0 };   // headings + tech-view float
  let nextBlink = 2;
  const bumpTalk = () => { talk = Math.min(1, talk + 0.55); };
  const clock = new THREE.Clock();
  let last = 0;
  const lerp = THREE.MathUtils.lerp;
  const center = new THREE.Vector3();
  const tmp = new THREE.Vector3(), orbit = new THREE.Vector3(), lay = new THREE.Vector3();

  /* ---------- mode transitions (GSAP) ---------- */
  const hooks = { caption: () => {}, step: () => {}, built: () => {}, unbuilt: () => {} };
  let tl = null;
  let absorbed = 0;
  let robotUp = false;
  const BUILD_AT = { collar: 0.12, helmet: 0.33, earL: 0.5, earR: 0.54, visor: 0.7, antenna: 0.87 };
  const newTl = () => { tl?.kill(); tl = gsap.timeline(); return tl; };

  function bolt(name, color = '#8ff0ff') {
    const g = P[name];
    if (g.visible && g.scale.x > 0.99) return;
    g.visible = true;
    gsap.to(g.position, { x: 0, y: 0, z: 0, duration: 0.9, ease: 'back.out(1.5)', overwrite: true });
    gsap.to(g.rotation, { x: 0, y: 0, z: 0, duration: 1, ease: 'expo.out', overwrite: true });
    gsap.to(g.scale, { x: 1, y: 1, z: 1, duration: 0.9, ease: 'back.out(1.8)', overwrite: true });
    gsap.delayedCall(0.55, () => { g.getWorldPosition(tmp); shock(tmp, color, (name === 'helmet' ? 2.2 : 1.1) * baseScale, 0.7); });
  }
  function unbolt(name, delay = 0) {
    const g = P[name], e = EXPLODE[name];
    if (!g.visible) return;
    gsap.to(g.position, { x: e.p[0], y: e.p[1], z: e.p[2], duration: 0.7, delay, ease: 'power3.in', overwrite: true });
    gsap.to(g.rotation, { x: e.r[0], y: e.r[1], z: e.r[2], duration: 0.7, delay, ease: 'power2.in', overwrite: true });
    gsap.to(g.scale, { x: e.s, y: e.s, z: e.s, duration: 0.7, delay, ease: 'power2.in', overwrite: true, onComplete: () => { g.visible = false; } });
  }
  function powerOn() {
    robotUp = true;
    head.getWorldPosition(tmp);
    shock(tmp, '#8ff0ff', 3.4 * baseScale, 1.2);
    gsap.delayedCall(0.12, () => shock(tmp, '#8b6cff', 4.6 * baseScale, 1.4));
    flash.position.copy(tmp);
    gsap.fromTo(flash.material, { opacity: isLight ? 0.5 : 1 }, { opacity: 0, duration: 1.1, ease: 'power2.out' });
    gsap.to(energyState, { v: 0, duration: 0.6, overwrite: true });
    P.face.visible = true;
    gsap.timeline()
      .to(power, { v: 1, duration: 0.05 }).to(power, { v: 0.1, duration: 0.06, delay: 0.08 })
      .to(power, { v: 1, duration: 0.05 }).to(power, { v: 0.3, duration: 0.05, delay: 0.1 })
      .to(power, { v: 1, duration: 0.25 });
    gsap.to(built, { v: 1, duration: 1.4, ease: 'power2.out', overwrite: true });
    gsap.fromTo(head.rotation, { x: 0.45 }, { x: 0, duration: 1.6, ease: 'elastic.out(1, 0.45)' });
    gsap.delayedCall(0.5, () => hooks.built());
  }
  const showTiles = () => tiles.forEach((t) => { t.mesh.visible = true; t.gone = false; });

  function toTech() {
    const t = newTl();
    hooks.caption('tech');
    hooks.step(`${N} TOOLS · ${STACK.find((g) => g.kind === 'cloud').items.length} CLOUDS`);
    const wasBuilt = robotUp || absorbed > 0;
    robotUp = false;
    absorbed = 0;
    if (wasBuilt) {
      hooks.unbuilt();
      // take the robot apart, then burst the stack back out of the core
      gsap.to(power, { v: 0, duration: 0.25, overwrite: true });
      gsap.to(built, { v: 0, duration: 0.5, overwrite: true });
      gsap.to(energyState, { v: 0.9, duration: 0.4, overwrite: true });
      [...PARTS].reverse().forEach((k, i) => unbolt(k, 0.05 + i * 0.06));
      t.call(() => { P.face.visible = false; head.getWorldPosition(tmp); shock(tmp, '#8ff0ff', 3 * baseScale, 1); showTiles(); }, null, 0.5);
      t.to(tiles, { absorb: 0, duration: 0.9, ease: 'expo.out', stagger: { each: 0.015, from: 'random' } }, 0.5);
      t.to(energyState, { v: 0, duration: 0.6 }, 0.7);
    } else {
      t.call(showTiles, null, 0);
    }
    t.to(vortex, { v: 0, duration: 1.2, ease: 'power2.inOut' }, wasBuilt ? 0.6 : 0);
    t.to(tiles, { fly: 1, duration: 1.4, ease: 'expo.out', stagger: { each: 0.035, from: 'random' } }, 0);
    t.to(tiles, { swirl: 0, duration: 1.3, ease: 'power3.inOut', stagger: { each: 0.02, from: 'random' } }, wasBuilt ? 0.9 : 0);
    t.to(techVis, { v: 1, duration: 0.8 }, wasBuilt ? 1.6 : 0.9);
    t.to(side, { v: 0, duration: 1 }, 0);
  }

  function toAgent(then) {
    if (robotUp) { then?.(); return; }
    const t = newTl();
    hooks.caption('build');
    hooks.step(`MODULES ${String(absorbed).padStart(2, '0')} / ${N}`);
    t.call(showTiles, null, 0);
    t.to(techVis, { v: 0, duration: 0.4 }, 0);
    t.to(side, { v: 0, duration: 0.8 }, 0);
    t.to(tiles, { fly: 1, duration: 1.2, ease: 'expo.out', stagger: 0.02 }, 0);
    t.to(tiles, { swirl: 1, duration: 1.3, ease: 'power3.inOut', stagger: { each: 0.025, from: 'random' } }, 0.15);
    t.to(vortex, { v: 1, duration: 2.2, ease: 'power2.inOut' }, 0.6);
    t.to(energyState, { v: 0.35, duration: 1.2, ease: 'power2.out' }, 0.6);
    const order = tiles.filter((x) => !x.gone).sort(() => Math.random() - 0.5);
    order.forEach((tile, k) => {
      t.to(tile, {
        absorb: 1, duration: 0.55, ease: 'power3.in',
        onComplete: () => {
          tile.gone = true; tile.mesh.visible = tile.trail.visible = false;
          head.getWorldPosition(tmp);
          shock(tmp, tile.color, 1.4 * baseScale, 0.55);
          absorbed++;
          hooks.step(`MODULES ${String(absorbed).padStart(2, '0')} / ${N}`);
          hooks.caption('absorb', tile.name);
          energyState.v = 0.35 + 0.65 * (absorbed / N);
          PARTS.forEach((p) => { if (absorbed >= Math.round(BUILD_AT[p] * N)) bolt(p, tile.color); });
          if (absorbed === N) { powerOn(); if (then) gsap.delayedCall(0.9, then); }
        },
      }, 1.9 + k * 0.09);
    });
  }

  function toSide(on) { gsap.to(side, { v: on ? 1 : 0, duration: 1.1, ease: 'expo.inOut', overwrite: true }); }

  function instant(mode) {     // reduced motion: jump straight to the end state
    tl?.kill();
    tiles.forEach((t) => { t.fly = 1; const a = mode !== 'tech'; t.swirl = a ? 1 : 0; t.absorb = a ? 1 : 0; t.gone = a; t.mesh.visible = !a; });
    PARTS.forEach((k) => { const on = mode !== 'tech'; P[k].visible = on; if (on) { P[k].position.set(0, 0, 0); P[k].rotation.set(0, 0, 0); P[k].scale.setScalar(1); } });
    P.face.visible = mode !== 'tech'; power.v = built.v = mode !== 'tech' ? 1 : 0; robotUp = mode !== 'tech';
    absorbed = robotUp ? N : 0;
    techVis.v = mode === 'tech' ? 1 : 0; vortex.v = robotUp ? 1 : 0; side.v = mode === 'explore' ? 1 : 0;
  }

  /* ---------- frame loop ---------- */
  function frame() {
    requestAnimationFrame(frame);
    if (!active) { last = clock.getElapsedTime(); return; }
    const t = clock.getElapsedTime();
    const dt = Math.min(0.1, t - last); last = t;
    const S = baseScale;
    const b = built.v;
    const sideX = mobile ? 0 : -halfW * 0.42;
    robot.scale.setScalar(S);
    robot.position.set(lerp(0, sideX, side.v), (mobile ? halfH * 0.46 : 0.05) + Math.sin(t * 1.2) * 0.07 * S * b, 0);
    head.getWorldPosition(center);

    // hover (tech view)
    let hovered = null;
    if (techVis.v > 0.9) {
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(tiles.filter((x) => x.mesh.visible).map((x) => x.mesh), false)[0];
      hovered = hit ? tiles.find((x) => x.mesh === hit.object) : null;
    }
    canvas.style.cursor = hovered ? 'pointer' : '';

    const v = vortex.v;
    const w = 0.4 + v * 2.2;
    const tv = techVis.v;
    headings.forEach((hd) => {
      hd.mesh.visible = tv > 0.01;
      hd.mesh.material.opacity = tv;
      hd.mesh.position.copy(hd.layout);
      hd.mesh.position.x += mouse.x * 0.06;
      hd.mesh.scale.set(hd.w * hd.k, hd.h * hd.k, 1);
    });
    tiles.forEach((tile, i) => {
      if (tile.gone || !tile.mesh.visible) { tile.trail.visible = false; return; }
      tile.ang += dt * w;
      const r = tile.r0 * lerp(1, 0.55, v) * S;
      orbit.set(
        center.x + Math.cos(tile.ang) * r,
        center.y + tile.y0 * lerp(1, 0.3, v) * S + Math.sin(tile.ang) * r * 0.18,
        Math.sin(tile.ang) * r * 0.8,
      );
      // tech layout, with a gentle float + parallax
      lay.copy(tile.layout);
      lay.y += Math.sin(t * 0.9 + i * 0.7) * 0.025 * tv;
      lay.x += mouse.x * 0.08 * tv * (0.6 + (i % 3) * 0.2);
      lay.y -= mouse.y * 0.05 * tv * (0.6 + (i % 3) * 0.2);
      tile.hover += ((tile === hovered ? 1 : 0) - tile.hover) * 0.15;
      lay.z += tile.hover * 0.35;
      tmp.copy(tile.from).lerp(lay, tile.fly);
      tmp.lerp(orbit, smooth(tile.swirl));
      const a = tile.absorb;
      tmp.lerp(center, a * a);
      tile.mesh.position.copy(tmp);
      const sw = tile.swirl;
      tile.mesh.rotation.y = Math.sin(tile.ang) * 0.6 * sw + (1 - tile.fly) * tile.spin + mouse.x * 0.15 * tv;
      tile.mesh.rotation.x = -mouse.y * 0.1 * tv;
      tile.mesh.rotation.z = (1 - tile.fly) * tile.spin * 0.3;
      const k = lerp(tile.lk, S * 0.85, sw) * (1 + tile.hover * 0.12) * (1 - a * 0.85) * (0.6 + 0.4 * tile.fly);
      tile.mesh.scale.set(tile.w * k, tile.h * k, 1);
      tile.mesh.material.opacity = Math.min(1, tile.fly * 3) * (1 - a * a * 0.6);
      // trail only while travelling
      const moving = (tile.fly > 0.05 && tile.fly < 0.97) || (sw > 0.02 && a < 1);
      tile.trail.visible = moving;
      tile.hist.unshift(tmp.x, tmp.y, tmp.z);
      if (tile.hist.length > TRAIL * 3) tile.hist.length = TRAIL * 3;
      if (moving) {
        const arr = tile.trail.geometry.attributes.position.array;
        for (let q = 0; q < TRAIL * 3; q++) arr[q] = tile.hist[q] ?? tile.hist[q % 3];
        tile.trail.geometry.attributes.position.needsUpdate = true;
      }
    });

    const e = energyState.v;
    energy.visible = e > 0.01;
    energyBall.scale.setScalar(Math.max(0.001, e * (1 + 0.08 * Math.sin(t * 14))));
    energyBall.rotation.x += dt * 1.5; energyBall.rotation.y += dt * 2.3;
    energyGlow.scale.setScalar(2.4 * e * (1 + 0.15 * Math.sin(t * 9)));
    energyGlow.material.opacity = isLight ? 0.6 * e : 0.95 * e;

    // personality
    const thinking = mood === 'think', listening = mood === 'listen';
    if (speaking) talk = Math.max(talk, 0.35 + 0.25 * Math.sin(t * 17));
    talk *= 0.9;
    head.rotation.y += ((mouse.x * 0.5) * b - head.rotation.y) * 0.06;
    if (b > 0.98) head.rotation.x += ((listening ? -0.12 : mouse.y * 0.25) - head.rotation.x) * 0.06;
    head.rotation.z = Math.sin(t * 0.8) * 0.04 * b + (listening ? 0.12 : 0) * b;
    earRings.forEach((r, i) => { r.rotation.x += (thinking ? 0.12 : listening ? 0.08 : 0.02) * (i ? -1 : 1); });
    const lp = listening ? 0.6 + 0.4 * Math.sin(t * 10) : 1;
    earRingMat.color.set(listening ? '#2ee59d' : '#1ec8ff').multiplyScalar(lp);
    const pulse = thinking ? 0.5 + 0.5 * Math.sin(t * 14) : 0.75 + 0.25 * Math.sin(t * 2);
    tipMat.color.setRGB(0.56 * pulse + 0.2, 0.94 * pulse + 0.1, 1);
    tipGlow.material.opacity = (0.3 + 0.5 * pulse) * b;
    hover.material.opacity = 0.5 * b;
    halo.material.opacity = (isLight ? 0.35 : 0.4) * b;
    collarGlow.rotation.z += 0.01;
    if (t > nextBlink && !thinking && b > 0.98) {
      nextBlink = t + 2.5 + Math.random() * 3;
      gsap.timeline().to(blink, { v: 0.08, duration: 0.07 }).to(blink, { v: 1, duration: 0.12 });
    }
    const squint = thinking ? 0.35 : listening ? 1.25 : mood === 'talk' ? 0.8 : 1;
    const on = power.v;
    eyes.forEach((el) => { el.scale.set(on, Math.max(0.0001, on * blink.v * squint), on); });
    mouth.forEach((m, i) => {
      const h = 0.25 + talk * (0.55 + 0.45 * Math.sin(t * 22 + i * 1.7)) * 2.4;
      m.scale.set(on, Math.max(0.0001, on * h), on);
    });
    renderer.render(scene, camera);
  }
  frame();

  /* =========================================================
     Language (English / Hindi) + voice (Web Speech API)
     ========================================================= */
  let lang = localStorage.getItem('agentLang') === 'hi' ? 'hi' : 'en';
  const canSpeak = 'speechSynthesis' in window;
  const voices = { en: null, hi: null };
  // Ranked candidates per language. Built-in (offline) voices come first: Chrome's online
  // "Google …" voices on macOS often never start speaking.
  const cands = { en: [], hi: [] };
  function pickVoices() {
    if (!canSpeak) return;
    const vs = speechSynthesis.getVoices();
    const rank = (v, pref) => (v.localService ? 0 : 10) + (pref.findIndex((r) => r.test(v.name)) + 1 || 5);
    const enPref = [/Rishi/i, /Samantha/i, /Daniel/i, /Karen|Moira|Tessa/i, /Alex/i, /Microsoft (Ravi|Heera|Aria|Guy|Jenny)/i];
    const hiPref = [/Lekha/i, /Microsoft (Swara|Madhur|Hemant|Kalpana)/i, /Google/i];
    // macOS ships novelty voices (Bells, Bubbles, Zarvox…) — never use those
    const novelty = /Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Fred|Junior|Ralph|Kathy|Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley/i;
    const ok = (v) => !novelty.test(v.name);
    cands.en = vs.filter((v) => /^en/i.test(v.lang) && ok(v)).sort((x, y) => rank(x, enPref) - rank(y, enPref)).slice(0, 2);
    cands.hi = vs.filter((v) => /^hi/i.test(v.lang) && ok(v)).sort((x, y) => rank(x, hiPref) - rank(y, hiPref)).slice(0, 2);
    voices.en = cands.en[0] || null;
    voices.hi = cands.hi[0] || null;
  }
  if (canSpeak) {
    pickVoices();
    speechSynthesis.addEventListener?.('voiceschanged', pickVoices);
  }

  // Voice is its own setting (not tied to keyboard clicks). Remembered per visitor.
  // Agent K talks by default; the visitor can switch his voice off (remembered).
  const savedVoice = localStorage.getItem('agentVoiceOn');
  let voiceOn = savedVoice ? savedVoice === '1' : true;
  let voiceIssueShown = false;
  let utter = null;          // keep a reference: Chrome can garbage-collect a playing utterance
  let speakTimer = 0;
  let lastSpoken = null;     // { text, lang } of the latest reply, replayed when voice is switched on

  let speakGen = 0;           // bumps on every new reply / stop, so stale chunks never play
  let keepAlive = 0;
  function speak(text, l = lang) {
    lastSpoken = { text, lang: l };
    if (!canSpeak || !voiceOn) return;
    const gen = ++speakGen;
    clearTimeout(speakTimer);
    if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
    if (!cands[l].length) pickVoices();
    let clean = text.replace(/\p{Extended_Pictographic}/gu, '').replace(/↔/g, l === 'hi' ? 'से' : 'to').replace(/—/g, ',');
    clean = clean.replace(/3\+/g, l === 'hi' ? 'तीन से ज़्यादा' : '3 plus');
    // short sentence chunks: Chrome silently stops long utterances after ~15s
    const chunks = clean.match(/[^.!?।]+[.!?।]*\s*/g)?.map((c) => c.trim()).filter(Boolean) || [clean];
    let vi = 0;            // which candidate voice we're on
    let anyStarted = false;
    const playChunk = (i) => {
      if (gen !== speakGen || i >= chunks.length) { if (gen === speakGen) { speaking = false; clearInterval(keepAlive); } return; }
      const u = new SpeechSynthesisUtterance(chunks[i]);
      u.lang = l === 'hi' ? 'hi-IN' : 'en-US';
      const v = cands[l][vi];
      if (v) u.voice = v;          // past the last candidate: let the browser use its default
      u.rate = l === 'hi' ? 0.98 : 1.03;
      u.pitch = 0.95;
      let started = false;
      u.onstart = () => { started = anyStarted = true; speaking = true; };
      u.onend = () => { if (gen === speakGen) playChunk(i + 1); };
      u.onerror = (e) => {
        if (gen !== speakGen || e.error === 'interrupted' || e.error === 'canceled') return;
        if (e.error === 'not-allowed') { speaking = false; voiceIssue('not-allowed'); return; }
        retry(i);
      };
      u.onboundary = bumpTalk;
      utter = u;                   // keep a reference: Chrome can garbage-collect a playing utterance
      speechSynthesis.resume();
      speechSynthesis.speak(u);
      // watchdog: a voice that hasn't started in 2.5s is stuck -> try the next one
      setTimeout(() => { if (gen === speakGen && utter === u && !started) retry(i); }, 2000);
    };
    let resets = 0;
    const retry = (i) => {
      if (anyStarted && i > 0) { playChunk(i + 1); return; }
      speechSynthesis.cancel();                 // a stuck queue is usually freed by one reset
      if (resets++ === 0) { speakTimer = setTimeout(() => playChunk(i), 300); return; }
      vi += 1;
      if (vi > cands[l].length) { speaking = false; voiceIssue(speechSynthesis.getVoices().length ? 'no-start' : 'no-voices'); return; }
      console.warn('[Agent K] voice did not start, trying', cands[l][vi]?.name || 'browser default');
      speakTimer = setTimeout(() => playChunk(i), 300);
    };
    // Chrome sometimes pauses the queue on its own; nudge it while we talk
    clearInterval(keepAlive);
    keepAlive = setInterval(() => { if (gen !== speakGen) clearInterval(keepAlive); else if (speechSynthesis.paused) speechSynthesis.resume(); }, 4000);
    // Chrome drops an utterance queued in the same tick as cancel(), so wait a moment
    speakTimer = setTimeout(() => playChunk(0), 120);
  }
  function voiceIssue(code) {
    if (voiceIssueShown) return;
    voiceIssueShown = true;
    console.warn('[Agent K] speech problem:', code);
    const hi = lang === 'hi';
    const note = document.createElement('div');
    note.className = 'msg bot voice-issue';
    const b = document.createElement('div');
    b.className = 'bubble';
    b.textContent = code === 'no-voices'
      ? (hi ? 'इस ब्राउज़र में कोई टेक्स्ट-टू-स्पीच आवाज़ इंस्टॉल नहीं है, इसलिए मैं सिर्फ़ लिखकर जवाब दूँगा।' : "This browser has no text-to-speech voices installed, so I'll reply in text only.")
      : code === 'no-start'
        ? (hi ? 'आपके ब्राउज़र का स्पीच इंजन अटक गया है, इसलिए मैं बोल नहीं पा रहा। Chrome को पूरी तरह बंद (Cmd+Q) करके फिर खोलें — उसके बाद मैं बोलूँगा। तब तक मैं लिखकर जवाब दूँगा।' : "Your browser's speech engine is stuck, so I can't talk right now. Fully quit Chrome (Cmd+Q) and reopen it, and I'll speak again. Until then I'll answer in text.")
        : (hi ? `ब्राउज़र ने मेरी आवाज़ रोक दी (${code})। मुझे बोलने देने के लिए नीचे टैप करें।` : `Your browser blocked my voice (${code}). Tap below to let me speak.`);
    note.append(b);
    if (code !== 'no-voices') {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'hear';
      btn.textContent = hi ? '🔊 Agent K को बोलने दें' : '🔊 Let Agent K speak';
      btn.addEventListener('click', () => { voiceIssueShown = false; note.remove(); speechSynthesis.cancel(); setVoice(true, { replay: true }); });
      note.append(btn);
    }
    log.append(note);
    log.scrollTop = log.scrollHeight;
  }
  const stopSpeaking = () => { speakGen++; clearTimeout(speakTimer); clearInterval(keepAlive); if (canSpeak) speechSynthesis.cancel(); speaking = false; };

  const voiceBtn = $('#agentVoice');
  const t = (k) => UI[lang][k];
  function syncVoiceBtn() {
    voiceBtn.setAttribute('aria-pressed', String(voiceOn));
    voiceBtn.querySelector('.lbl').textContent = voiceOn ? t('voiceOn') : t('voiceOff');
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
  // toggling the voice never reads anything out by itself: Agent K only talks in reply to a question
  voiceBtn.addEventListener('click', () => setVoice(!voiceOn));
  // keyboard click sounds and the agent's voice are separate settings
  void onSound;
  syncVoiceBtn();

  // language switch — switching never makes Agent K talk on his own
  const langBtns = [...document.querySelectorAll('#agentLang button')];
  const micBtn = $('#agentMic');
  function applyLang() {
    input.placeholder = t('placeholder');
    langBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    chips.forEach((c) => { c.textContent = TOPICS[c.dataset.topic].ask[lang]; });
    const em = log.querySelector('.ac-empty');
    if (em) { em.querySelector('p').textContent = t('empty'); em.querySelector('small').textContent = t('emptySub'); }
    micBtn.setAttribute('aria-label', t('mic'));
    micBtn.title = t('mic');
    syncVoiceBtn();
    setMood(mood);
    consoleEl.setAttribute('lang', lang === 'hi' ? 'hi' : 'en');
  }
  function setLang(l) {
    if (l === lang) return;
    lang = l;
    localStorage.setItem('agentLang', l);
    applyLang();
    if (voiceOn && !voices[l]) pickVoices();
  }
  langBtns.forEach((b) => b.addEventListener('click', () => {
    setLang(b.dataset.lang);
  }));

  /* =========================================================
     Conversation — Agent K only ever answers a question
     ========================================================= */
  const el = (tag, cls) => { const n = document.createElement(tag); if (cls) n.className = cls; return n; };
  const scrollLog = () => { log.scrollTop = log.scrollHeight; };
  const jobs = [];
  let running = false;
  function enqueue(fn) {
    jobs.push(fn);
    if (!running) runJobs();
  }
  async function runJobs() {
    running = true;
    while (jobs.length) {
      const fn = jobs.shift();
      try { await fn(); } catch (err) { console.error('[Agent K]', err); setMood('idle'); }
    }
    running = false;
  }
  const hurry = () => jobs.length > 0 || reduceMotion;   // finish quickly when another question is waiting
  function setMood(m) {
    mood = m;
    statusEl.textContent = t(m === 'think' ? 'think' : m === 'talk' ? 'talk' : m === 'listen' ? 'listen' : 'idle');
    hudStatus.textContent = m === 'think' ? '◌ REASONING' : m === 'talk' ? '◉ TRANSMITTING' : m === 'listen' ? '◎ LISTENING' : '● LINK ESTABLISHED';
  }

  let hintShown = false;
  async function say(topic, l = lang) {
    const msg = el('div', 'msg bot');
    msg.lang = l;
    const trace = el('div', 'trace');
    msg.append(trace);
    log.append(msg);
    scrollLog();
    setMood('think');
    for (const line of pick(topic.trace, l)) {
      const row = el('div', 'tr-line');
      const icon = el('span', 'spin');
      const txt = el('span');
      txt.textContent = line;
      row.append(icon, txt);
      trace.append(row);
      scrollLog();
      await wait(hurry() ? 60 : 420);
      row.classList.add('done');
    }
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
      bumpTalk();
      if (i % 3 === 0) scrollLog();
      if (!hurry()) await wait(34 + Math.random() * 38);
    }
    const cardHtml = pick(topic.card, l);
    if (cardHtml) {
      const card = el('div', 'kcard');
      card.innerHTML = cardHtml;
      bubble.append(card);
      gsap.from(card.firstElementChild ? card.firstElementChild.children : card, { opacity: 0, y: 14, duration: 0.6, stagger: 0.06, ease: 'power3.out' });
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
    setMood('idle');
  }

  // a question from the visitor: typed, tapped or spoken
  function ask(q) {
    q = q.trim();
    if (!q) return;
    if (/[ऀ-ॿ]/.test(q)) setLang('hi');
    log.querySelector('.ac-empty')?.remove();
    const um = el('div', 'msg user');
    const b = el('div', 'bubble');
    b.textContent = q;
    um.append(b);
    log.append(um);
    scrollLog();
    const hit = ANSWERS.find((a) => a.re.test(q));
    enqueue(() => say(TOPICS[hit ? hit.to : 'fallback']));
  }

  // links inside cards
  log.addEventListener('click', (e) => {
    const a = e.target.closest('[data-go]');
    if (!a) return;
    e.preventDefault();
    lenis.scrollTo(a.dataset.go, { duration: 2 });
  });

  const form = $('#agentForm');
  const input = $('#agentInput');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value;
    input.value = '';
    ask(q);
  });

  // suggestions
  const chipsEl = $('#agentChips');
  const chips = SUGGEST.map((k) => {
    const b = el('button');
    b.type = 'button';
    b.dataset.topic = k;
    b.addEventListener('click', () => ask(TOPICS[k].ask[lang]));
    chipsEl.append(b);
    return b;
  });

  // empty state: instructions only, never spoken
  const empty = el('div', 'ac-empty');
  empty.append(el('p'), el('small'));
  log.append(empty);

  /* ---------- talk to Agent K (speech recognition) ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;
  if (!SR) micBtn.hidden = true;
  function note(text) {
    const n = el('div', 'tr-line note sys');
    n.textContent = text;
    log.append(n);
    scrollLog();
  }
  function stopListening() { try { rec?.stop(); } catch { /* already stopped */ } }
  micBtn.addEventListener('click', () => {
    if (!SR) return;
    if (rec) { stopListening(); return; }
    stopSpeaking();
    rec = new SR();
    rec.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    let finalText = '';
    rec.onstart = () => { micBtn.classList.add('on'); setMood('listen'); input.value = ''; input.placeholder = t('listen'); };
    rec.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) finalText += e.results[i][0].transcript;
        else interim += e.results[i][0].transcript;
      }
      input.value = finalText || interim;
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') note(t('micBlocked'));
      else if (e.error === 'no-speech') note(t('micNone'));
      else if (e.error !== 'aborted') note(`${t('micNone')} (${e.error})`);
    };
    rec.onend = () => {
      micBtn.classList.remove('on');
      rec = null;
      input.placeholder = t('placeholder');
      if (mood === 'listen') setMood('idle');
      const q = (finalText || input.value).trim();
      input.value = '';
      if (q) ask(q);
    };
    try { rec.start(); } catch { rec = null; }
  });

  applyLang();

  /* =========================================================
     Section: three buttons drive the stage
       Technologies → the stack   Agent → build Agent K   Explore → chat
     ========================================================= */
  const nameEl = $('#agentName');
  const boot = $('#agentBoot');
  const bootK = $('#agentBootLine');
  const bootT = $('#agentBootTitle');
  const stepEl = $('#agentStep');
  const modeBtns = [...document.querySelectorAll('#agentModes button')];
  gsap.set(consoleEl, { autoAlpha: 0, y: 40 });
  gsap.set(nameEl, { autoAlpha: 0 });
  let mode = null;
  let chatOpen = false;

  hooks.step = (s) => { stepEl.textContent = s; };
  hooks.caption = (kind, name) => {
    if (kind === 'tech') { bootK.textContent = 'My stack'; bootT.innerHTML = 'Tools, technologies &amp; <b>clouds</b> I work with'; }
    if (kind === 'build') { bootK.textContent = 'Collecting the Salesforce stack'; bootT.innerHTML = 'Assembling <b>Agent K</b>'; }
    if (kind === 'absorb') bootK.textContent = `Absorbed ${name}`;
    if (!chatOpen) gsap.to(boot, { autoAlpha: 1, duration: 0.4, overwrite: true });
  };
  hooks.built = () => {
    gsap.to(boot, { autoAlpha: 0, duration: 0.5, overwrite: true });
    gsap.to(nameEl, { autoAlpha: 1, duration: 0.6, delay: 0.2, overwrite: true });
    if (!chatOpen) stepEl.textContent = 'AGENT ONLINE';
  };
  hooks.unbuilt = () => { gsap.to(nameEl, { autoAlpha: 0, duration: 0.3, overwrite: true }); };

  function openChat() {
    if (mode !== 'explore') return;
    chatOpen = true;
    toSide(true);
    section.dataset.side = '1';
    gsap.to(boot, { autoAlpha: 0, duration: 0.4, overwrite: true });
    gsap.to(consoleEl, { autoAlpha: 1, y: 0, duration: 0.8, delay: 0.15, ease: 'expo.out', overwrite: true });
    stepEl.textContent = 'READY · EN / हिं';
    setMood('idle');
  }
  function closeChat() {
    if (!chatOpen) return;
    chatOpen = false;
    stopSpeaking(); stopListening();
    section.dataset.side = '0';
    gsap.to(consoleEl, { autoAlpha: 0, y: 40, duration: 0.5, ease: 'power2.in', overwrite: true });
    toSide(false);
  }
  function setMode(m) {
    if (m === mode) return;
    mode = m;
    section.dataset.mode = m;
    modeBtns.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.mode === m)));
    if (m !== 'explore') closeChat();
    if (reduceMotion) {
      instant(m);
      if (m === 'tech') hooks.caption('tech'); else hooks.built();
      if (m === 'explore') openChat();
      return;
    }
    if (m === 'tech') toTech();
    if (m === 'agent') toAgent();
    if (m === 'explore') { toAgent(); openChat(); }   // chat is usable at once; Agent K assembles beside it
  }
  modeBtns.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));

  // the laptop terminal can ask for a mode ("agent" → build him)
  let entered = false;
  let wanted = null;
  window.addEventListener('agentk:mode', (e) => {
    wanted = e.detail;
    if (entered) setMode(wanted);
  });
  ScrollTrigger.create({
    trigger: section, start: 'top 65%', end: 'bottom 35%',
    onEnter: () => { entered = true; if (!mode) setMode(wanted || 'tech'); },
    onEnterBack: () => { entered = true; if (!mode) setMode(wanted || 'tech'); },
    onLeave: () => { stopSpeaking(); stopListening(); },
    onLeaveBack: () => { stopSpeaking(); stopListening(); },
  });
  ScrollTrigger.create({
    trigger: section, start: 'top bottom', end: 'bottom top',
    onToggle: (s) => { active = s.isActive; },
  });
}
