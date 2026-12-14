/* =========================================================
   KIRA voice: a tiny Cloudflare Worker that turns KIRA's replies into
   speech in Kapil's own (cloned) ElevenLabs voice.
   The ElevenLabs key lives here as a secret, never in the website.

   Secrets / vars (set with wrangler, see voice-worker/README.md):
     ELEVENLABS_API_KEY  secret: your ElevenLabs API key
     VOICE_ID            var:    the voice ID of your Instant Voice Clone
     ALLOWED_ORIGINS     var:    comma-separated sites allowed to call this,
                                 e.g. https://<you>.github.io,http://localhost:5173
   ========================================================= */
const MAX_CHARS = 600; // one KIRA reply; protects your monthly character quota

export default {
  async fetch(req, env, ctx) {
    const origin = req.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
    const ok = allowed.includes(origin);
    const cors = {
      'Access-Control-Allow-Origin': ok ? origin : allowed[0] || '',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      Vary: 'Origin',
    };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'POST') return new Response('POST only', { status: 405, headers: cors });
    if (!ok) return new Response('Origin not allowed', { status: 403, headers: cors });

    let body;
    try { body = await req.json(); } catch { return new Response('Bad JSON', { status: 400, headers: cors }); }
    const text = String(body?.text || '').trim().slice(0, MAX_CHARS);
    if (!text) return new Response('No text', { status: 400, headers: cors });

    // the same sentence is only ever generated once: cache the audio at the edge
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${env.VOICE_ID}|${text}`));
    const key = new Request(`https://kira-voice.cache/${[...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')}`);
    const cache = caches.default;
    const hit = await cache.match(key);
    if (hit) return new Response(hit.body, { headers: { ...cors, 'Content-Type': 'audio/mpeg', 'X-Cache': 'HIT' } });

    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${env.VOICE_ID}?output_format=mp3_44100_64`, {
      method: 'POST',
      headers: { 'xi-api-key': env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify({
        text,
        model_id: 'eleven_multilingual_v2', // speaks Hindi and English in the same cloned voice
        voice_settings: { stability: 0.5, similarity_boost: 0.85, style: 0.15, use_speaker_boost: true },
      }),
    });
    if (!r.ok) return new Response(`Voice service error ${r.status}`, { status: 502, headers: cors });

    const audio = await r.arrayBuffer();
    ctx.waitUntil(cache.put(key, new Response(audio, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=2592000' } })));
    return new Response(audio, { headers: { ...cors, 'Content-Type': 'audio/mpeg', 'X-Cache': 'MISS' } });
  },
};
