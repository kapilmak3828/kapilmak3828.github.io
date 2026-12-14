# KIRA voice (Kapil's own cloned voice)

KIRA speaks its replies in Kapil's own voice, cloned with ElevenLabs.
This folder is a small Cloudflare Worker that keeps the ElevenLabs key secret.
Until it's set up, the site simply uses the browser's built-in voice.

## 1. Clone your voice (ElevenLabs)
1. Record 1–3 minutes of yourself speaking (half Hindi, half English), in a quiet room,
   one steady distance from the mic. Save it as MP3 or WAV.
2. On elevenlabs.io (Starter plan or above): **Voices → Add a new voice → Instant Voice Clone**,
   upload the recording, confirm it is your own voice, and save.
3. Open the voice and copy its **Voice ID**.
4. **Profile → API keys → Create key** (allow Text to Speech). Keep it private: never commit it or paste it in chat.

## 2. Deploy the worker (Cloudflare, free)
```bash
cd voice-worker
npx wrangler login                          # opens the browser once
# edit wrangler.toml: VOICE_ID and ALLOWED_ORIGINS
npx wrangler secret put ELEVENLABS_API_KEY  # paste the key when asked
npx wrangler deploy                         # prints https://kira-voice.<you>.workers.dev
```

## 3. Point the site at it
- **Local:** create `.env.local` in the project root with
  `VITE_VOICE_URL=https://kira-voice.<you>.workers.dev`, then restart `npm run dev`.
- **Live site:** GitHub repo → Settings → Secrets and variables → Actions → **Variables** →
  New variable `VITE_VOICE_URL` with the same URL. The deploy workflow passes it to the build.

Each sentence is generated once and cached, and replies are capped at 600 characters,
so the monthly ElevenLabs quota lasts.
