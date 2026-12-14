# Kapil Makhija — Portfolio, delivered as an agent

Portfolio of Kapil Makhija, Salesforce Developer (CPQ, Billing & Revenue Cloud), presented by
**KIRA** (Kapil's Intelligent Responsive Assistant) and built as
**Agent-as-a-Service**: you don't read it, you ask it.
Built with **Three.js**, **GSAP + ScrollTrigger** and **Lenis**, bundled by **Vite**.

## Highlights

- **Loading screen**: KIRA forms and opens its eyes, with the skills running along the bottom. Scrolling brings in the ask screen
- **Ask it**: the hero is a command bar. KIRA answers in English or Hindi, by text or voice,
  shows its tool calls (`list_tools()`, `get_experience()`…) and offers to take you to the right section
- **Portfolio first**: the hero is Kapil's name and role; scrolling zooms it out Apple-style
- **KIRA, the assistant**: a minimal 3D agent (a dark glossy orb with two soft eyes and a ring of light).
  It blinks, follows your cursor, scans while thinking and bounces while talking, then glides into the corner as you scroll
- **Skills, one per screen**: a pinned crossfade through six stacks
- **Cinematic scenes, no cards**: the about statement lights up word by word, experience plays one line at a time, projects run as full-screen slides, and
  certifications roll like credits. Every scene reads without JavaScript
- Black & titanium, Apple-style: white type on black, one blue accent, no gradients
- KIRA stays docked in a corner everywhere on the page
- On phones and small screens the nav folds into a 9-dot menu (top left); the dots turn into an ✕ and the section links rise in
- **KIRA takes messages:** ask to contact Kapil and KIRA collects name, email and question, emails them to Kapil and
  sends the visitor a thank-you, through EmailJS. Setup: [EMAILJS.md](EMAILJS.md)
- **Security:** strict Content-Security-Policy, referrer policy, clickjacking guard, `security.txt`; messages are
  validated, length-capped, bot-checked and limited to 3 an hour per visitor
- Dark and light themes
- **KIRA speaks in Kapil's own voice** (ElevenLabs voice clone, Hindi and English) through a small Cloudflare Worker,
  with the browser voice as a fallback. Setup: [voice-worker/README.md](voice-worker/README.md)

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
```

## Build

```bash
npm run build    # static site in ./dist
```

Pushing to `main` deploys the site to GitHub Pages through `.github/workflows/deploy.yml`.

## Where things live

- `index.html` — page structure and content
- `src/knowledge.js` — everything the agent knows (English + Hindi), its tool names and which tools each answer calls
- `src/agent.js` — the agent runtime: questions, tool-call traces, voice in and out, the docked panel
- `src/core.js` — KIRA in 3D: the orb, eyes, ring, moods and docking
- `src/main.js` — boot sequence, scrolling, section animations, theme and cursor
- `src/style.css` — styles (Poppins)
