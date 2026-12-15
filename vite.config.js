/* Builds the site for GitHub Pages, where it lives under /Portfolio/. */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/* Only the site's own scripts run, and it only talks to GitHub (publishing) and EmailJS (the
   contact form). Added to built pages only: the dev server needs an inline script for hot reload. */
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self'",
  "connect-src 'self' https://api.github.com https://api.emailjs.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

function contentSecurityPolicy() {
  const charset = '<meta charset="utf-8" />';
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml(html) {
      if (!html.includes(charset)) throw new Error('index.html needs ' + charset + ' so the policy can follow it');
      return html.replace(charset, `${charset}\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`);
    },
  };
}

export default defineConfig({
  base: '/Portfolio/',
  plugins: [react(), contentSecurityPolicy()],
  build: { outDir: 'build' },
  server: { port: 3000, open: true },
  preview: { port: 3000 },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/setupTests.js',
  },
});
