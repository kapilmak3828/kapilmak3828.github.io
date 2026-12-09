# Kapil Makhija — Portfolio

Interactive 3D portfolio of Kapil Makhija, Salesforce Developer (CPQ, Billing & Revenue Cloud).
Built with **Three.js**, **GSAP + ScrollTrigger** and **Lenis**, bundled by **Vite**.

## Highlights

- Loading screen where a colony of 3D ants builds the name while the skills light up
- 3D laptop hero with a live terminal (try typing `help` or `agent`)
- A dive through the screen into a running CPU
- **Agent K** — an AI-style guide that answers questions in English and Hindi, by text or voice
- Dark and light themes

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
- `src/main.js` — laptop hero, terminal, scrolling and section animations
- `src/colony.js` — loading-screen ant colony and story
- `src/insect.js` — the beetle that writes the name on the hero
- `src/deepdive.js` — the dive into the CPU
- `src/agent.js` — Agent K: knowledge, voice, chat and 3D build
- `src/style.css` — styles (Poppins)
