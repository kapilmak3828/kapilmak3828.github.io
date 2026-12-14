/* =========================================================
   What KIRA knows: every answer, in English and Hindi.
   The agent only answers from this data (edit freely).
   ========================================================= */
export const TOPICS = {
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
      en: 'Kapil is open to Salesforce CPQ, Revenue Cloud and developer roles. You can also find him on LinkedIn.',
      hi: 'कपिल Salesforce CPQ, Revenue Cloud और डेवलपर रोल्स के लिए उपलब्ध हैं। आप उन्हें LinkedIn पर भी पा सकते हैं।',
    },
    card: { en: `<div class="k-actions">
      <a href="https://www.linkedin.com/in/kapil-makhija-0314451a6" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a></div>`,
    hi: `<div class="k-actions">
      <a href="https://www.linkedin.com/in/kapil-makhija-0314451a6" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a></div>` },
  },
  aaas: {
    ask: { en: 'What is Agent-as-a-Service?', hi: 'Agent-as-a-Service क्या है?' },
    trace: { en: ['Loading concept: AaaS', 'Comparing SaaS and AaaS'], hi: ['कॉन्सेप्ट लोड हो रहा है: AaaS', 'SaaS और AaaS की तुलना'] },
    text: {
      en: "SaaS gave you software to operate. Agent-as-a-Service gives you an agent that does the work for you. This portfolio works the same way: you don't click through pages, you ask, and I answer from Kapil's data and take you to the right place. Kapil builds this kind of agent on Salesforce, as a certified Agentforce Specialist.",
      hi: 'SaaS आपको ऐसा सॉफ़्टवेयर देता था जिसे आपको ख़ुद चलाना पड़ता था। Agent-as-a-Service आपको एक एजेंट देता है जो काम आपके लिए करता है। यह पोर्टफ़ोलियो भी ऐसे ही काम करता है: आपको पेज खोजने नहीं पड़ते, आप पूछते हैं, और मैं कपिल के डेटा से जवाब देकर आपको सही जगह ले जाता हूँ। कपिल Salesforce पर ऐसे ही एजेंट बनाते हैं, और वे सर्टिफ़ाइड Agentforce Specialist हैं।',
    },
    card: { en: `<div class="k-vs">
      <div><span>SaaS</span><b>Software you operate</b></div>
      <div class="on"><span>AaaS</span><b>An agent that does the work</b></div></div>`,
    hi: `<div class="k-vs">
      <div><span>SaaS</span><b>जिसे आप चलाते हैं</b></div>
      <div class="on"><span>AaaS</span><b>जो काम आपके लिए करे</b></div></div>` },
  },
  self: {
    trace: { en: ['Running self-diagnostic'], hi: ['सेल्फ़-डायग्नॉस्टिक चल रहा है'] },
    text: {
      en: "I'm KIRA: Kapil's Intelligent Responsive Assistant, his portfolio agent. This whole site runs through me: ask a question and I'll answer from Kapil's data, call the right tools, and take you to the right section. Ask me about his skills, experience, projects, certifications, or how to reach him.",
      hi: 'मैं KIRA हूँ (Kapil\'s Intelligent Responsive Assistant), कपिल का पोर्टफ़ोलियो एजेंट। यह पूरी साइट मेरे ज़रिए चलती है: सवाल पूछिए, मैं कपिल के डेटा से जवाब दूँगा, सही टूल चलाऊँगा, और आपको सही सेक्शन तक ले जाऊँगा। मुझसे उनकी स्किल्स, अनुभव, प्रोजेक्ट्स, सर्टिफ़िकेशन या संपर्क के बारे में पूछिए।',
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
      en: "Hey! 👋 I'm KIRA, Kapil's Intelligent Responsive Assistant. Ask me about Kapil's skills, experience, projects — or how to contact him. You can talk to me in English or Hindi.",
      hi: 'नमस्ते! 👋 मैं KIRA हूँ। मुझसे कपिल की स्किल्स, अनुभव, प्रोजेक्ट्स — या उनसे संपर्क कैसे करें, इसके बारे में पूछिए। आप मुझसे हिंदी या अंग्रेज़ी में बात कर सकते हैं।',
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
export const SUGGEST = ['about', 'skills', 'experience', 'projects', 'certs', 'contact', 'aaas'];
// the short list under the hero command bar
export const HERO_SUGGEST = ['about', 'skills', 'projects', 'contact'];
// questions in English, Hindi or Hinglish; first match wins, so specific topics come first
export const ANSWERS = [
  { re: /aaas|agent.?as.?a.?service|saas|agentic|एजेंट.?एज़|सास/i, to: 'aaas' },
  { re: /leave (a )?message|send (a )?message|message (to|for) kapil|query|enquir|inquir|get in touch|संदेश|मैसेज|sandesh|contact|e-?mail|hire|reach|available|linkedin|phone|call|संपर्क|सम्पर्क|ईमेल|हायर|फ़ोन|फोन|sampark/i, to: 'contact' },
  { re: /certif|certified|badge|credential|सर्टिफ़िके|सर्टिफिके|प्रमाण/i, to: 'certs' },
  { re: /project|built|build|portfolio work|case stud|प्रोजेक्ट|परियोजना|बनाया/i, to: 'projects' },
  { re: /experience|job|company|career|years|role|worked|work|employer|aptclouds|kahan|कहाँ|education|college|degree|b\.?tech|अनुभव|नौकरी|कंपनी|करियर|anubhav|kaam|naukri/i, to: 'experience' },
  { re: /skill|apex|lwc|lightning|flow|soql|stack|tech|know|tools|cpq|billing|revenue|quote|mulesoft|स्किल|कौशल|टेक|क्या आता|kya aata/i, to: 'skills' },
  { re: /who are you|what are you|how does this (site|portfolio) work|how do you work|your name|about you|yourself|agent k\b|kira|किरा|tum kaun|aap kaun|tumhara naam|aapka naam|आप कौन|तुम कौन|तुम्हारा नाम|आपका नाम|अपने बारे/i, to: 'self' },
  { re: /who|about|kapil|summary|introduc|कौन|बारे|कपिल|परिचय|kaun|bare|baare/i, to: 'about' },
  { re: /thank|thanks|thx|great|awesome|cool|shukriya|dhanyavad|धन्यवाद|शुक्रिया|बढ़िया/i, to: 'thanks' },
  { re: /\b(hi|hello|hey|yo|namaste|namaskar|hola)\b|नमस्ते|नमस्कार|हेलो|हाय/i, to: 'greeting' },
];
export const UI = {
  en: { placeholder: 'Ask KIRA about Kapil…', think: 'Thinking…', talk: 'Responding…', listen: 'Listening…', idle: "Online · grounded on Kapil's data",
    voiceOn: 'Voice on', voiceOff: 'Voice off', hear: '🔊 Tap to hear KIRA speak', noVoice: 'No voice for this language is installed on this device — showing text only.',
    empty: 'Ask me anything about Kapil — type below, tap a suggestion, or press the mic and talk to me.', emptySub: 'I understand English and हिंदी.',
    mic: 'Talk to KIRA', micBlocked: 'Microphone is blocked — allow it in the address bar to talk to me.', micNone: "I didn't catch that — try again?" },
  hi: { placeholder: 'KIRA से कपिल के बारे में पूछिए…', think: 'सोच रहा हूँ…', talk: 'जवाब दे रहा हूँ…', listen: 'सुन रहा हूँ…', idle: 'ऑनलाइन · कपिल के डेटा पर आधारित',
    voiceOn: 'आवाज़ चालू', voiceOff: 'आवाज़ बंद', hear: '🔊 KIRA की आवाज़ सुनने के लिए टैप करें', noVoice: 'इस डिवाइस पर हिंदी आवाज़ इंस्टॉल नहीं है — सिर्फ़ टेक्स्ट दिखाया जा रहा है।',
    empty: 'कपिल के बारे में मुझसे कुछ भी पूछिए — नीचे लिखिए, कोई सुझाव टैप कीजिए, या माइक दबाकर मुझसे बात कीजिए।', emptySub: 'मैं हिंदी और English दोनों समझता हूँ।',
    mic: 'KIRA से बात करें', micBlocked: 'माइक्रोफ़ोन ब्लॉक है — मुझसे बात करने के लिए एड्रेस बार में इसकी अनुमति दें।', micNone: 'मैं सुन नहीं पाया — फिर से बोलिए?' },
};
export const pick = (v, lang) => (v && typeof v === 'object' && !Array.isArray(v) && ('en' in v) ? v[lang] : v);

/* ---------- how each answer shows up on the site ----------
   tool: the "function" the agent calls (shown in the trace and on the 3D core)
   go:   the section the agent can take the visitor to
   nodes: which tool nodes on the 3D core light up */
export const ACTIONS = {
  about: { tool: 'get_profile', go: '#about', nodes: ['Salesforce CPQ', 'Revenue Cloud', 'Salesforce Billing', 'Apex'] },
  skills: { tool: 'list_tools', go: '#tools', nodes: ['Apex', 'LWC', 'Flows', 'JavaScript QCP', 'MuleSoft', 'Salesforce CPQ', 'Logik.io', 'SOQL / SOSL'] },
  experience: { tool: 'get_experience', go: '#experience', nodes: ['Salesforce CPQ', 'Salesforce Billing', 'Revenue Cloud', 'Copado', 'Git & GitHub', 'Flows'] },
  projects: { tool: 'run_case_studies', go: '#projects', nodes: ['Sales Cloud', 'Service Cloud', 'Revenue Cloud', 'Salesforce CPQ', 'Logik.io', 'JavaScript QCP', 'REST API'] },
  certs: { tool: 'verify_credentials', go: '#certifications', nodes: ['Revenue Cloud', 'Data Cloud', 'Agentforce', 'Copado'] },
  contact: { tool: 'handoff_to_human', go: '#contact', nodes: '*' },
  aaas: { tool: 'explain_aaas', go: '#how', nodes: ['Agentforce', 'Data Cloud', 'Flows', 'Apex'] },
  self: { tool: 'describe_agent', go: null, nodes: ['Agentforce', 'Data Cloud'] },
  greeting: { tool: 'greet', go: null, nodes: [] },
  thanks: { tool: 'log_feedback', go: null, nodes: [] },
  fallback: { tool: 'search_portfolio', go: null, nodes: [] },
};

/* ---------- the tools on the 3D core: three orbits ---------- */
export const ORBITS = [
  { title: 'Clouds', items: ['Salesforce CPQ', 'Salesforce Billing', 'Revenue Cloud', 'Sales Cloud', 'Service Cloud', 'Experience Cloud', 'Partner Cloud', 'Data Cloud', 'Agentforce'] },
  { title: 'Build', items: ['Apex', 'Triggers', 'Batch Apex', 'LWC', 'Aura', 'Visualforce', 'Flows', 'SOQL / SOSL', 'JavaScript QCP', 'Logik.io'] },
  { title: 'Connect & ship', items: ['REST API', 'SOAP API', 'MuleSoft', 'Postman', 'Workbench', 'Copado', 'Opsera', 'Git & GitHub', 'Jenkins', 'Data Loader', 'JIRA'] },
];
