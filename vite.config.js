import { defineConfig, loadEnv } from 'vite';
import { createHash } from 'node:crypto';

/* Security for the published site.
   GitHub Pages can't send custom HTTP headers, so the policy ships inside the page:
   a strict Content-Security-Policy (only this site's own code may run; inline
   scripts are allowed by exact hash), a referrer policy, and no plugins/objects.
   Added to the production build only, so the dev server keeps hot reload. */
function securityHeaders(env) {
  const origin = (u) => { try { return u ? new URL(u).origin : ''; } catch { return ''; } };
  const services = ['https://api.emailjs.com', origin(env.VITE_VOICE_URL)].filter(Boolean);
  return {
    name: 'kira-security',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const hashes = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)]
          .map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
        const csp = [
          "default-src 'self'",
          `script-src 'self' ${hashes.join(' ')}`,
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data: blob:",
          "font-src 'self' data:",
          "media-src 'self' blob:",
          `connect-src 'self' ${services.join(' ')}`,
          "frame-src 'none'",
          "worker-src 'self' blob:",
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'self'",
          'upgrade-insecure-requests',
        ].join('; ');
        const meta = `<meta http-equiv="Content-Security-Policy" content="${csp}" />\n    <meta name="referrer" content="strict-origin-when-cross-origin" />\n    <meta http-equiv="X-Content-Type-Options" content="nosniff" />\n    `;
        return html.replace('<meta name="viewport"', `${meta}<meta name="viewport"`);
      },
    },
  };
}

// relative asset paths, so the built site works from any folder or GitHub Pages URL
export default defineConfig(({ mode }) => ({
  base: './',
  build: { chunkSizeWarningLimit: 1500 },
  plugins: [securityHeaders(loadEnv(mode, process.cwd(), 'VITE_'))],
}));
