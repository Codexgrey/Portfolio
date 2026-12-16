/* A small Markdown renderer for the posts. Everything is escaped first, so a post can
   never inject HTML or script. Supported: ## and ### headings, paragraphs, **bold**,
   *italic*, `code`, fenced ``` blocks (with a Copy button), - and 1. lists, > quotes,
   [links](https://…) to other sites or [links](#writing/a-post) to pages here, and a picture
   on its own line:
     ![What it shows](posts/my-post/1.webp =1600x900 "Optional caption") */

export function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function slugify(s) {
  return String(s).toLowerCase().replace(/[`*_=]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'post';
}

export function words(s) {
  return String(s || '').trim().split(/\s+/).filter(Boolean).length;
}

export function inline(s) {
  const codes = [];
  // Code spans are parked behind a private-use character so the rules below leave them alone.
  let out = esc(s.replace(/\uE000/g, '')).replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return '\uE000' + (codes.length - 1) + '\uE000'; });
  out = out
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => {
      const ok = /^(https?:|#[a-z0-9][a-z0-9/-]*$|mailto:)/i.test(u);
      const ext = /^https?:/i.test(u);
      return '<a href="' + (ok ? u : '#home') + '"' + (ext ? ' rel="noopener"' : '') + '>' + t + '</a>';
    })
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
    .replace(/(\w)&#39;(\w)/g, '$1’$2')
    .replace(/&#39;/g, '’')
    .replace(/&quot;([^&]*?)&quot;/g, '“$1”')
    .replace(/\uE000(\d+)\uE000/g, (_, i) => '<code>' + codes[i] + '</code>');
  return out;
}

/* A short text from src/content/site.js, split into parts for a page to render as React
   elements: { text } for plain text, { text, href, ext } for a link. Only https:// links to
   other sites (ext) and #pages of this site become links; any other link keeps just its text. */
export function linkParts(s) {
  const text = String(s == null ? '' : s), parts = [], link = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  let at = 0, m;
  while ((m = link.exec(text))) {
    if (m.index > at) parts.push({ text: text.slice(at, m.index) });
    const [, label, to] = m;
    if (/^https:\/\/[^\s"'<>]+$/i.test(to)) parts.push({ text: label, href: to, ext: true });
    else if (/^#[a-z0-9][a-z0-9/-]*$/i.test(to)) parts.push({ text: label, href: to, ext: false });
    else parts.push({ text: label });
    at = link.lastIndex;
  }
  if (at < text.length) parts.push({ text: text.slice(at) });
  return parts;
}

const BLOCK = /^(```|#{1,3}\s|>\s?|[-*]\s|\d+\.\s|!\[)/;
export const IMG = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+=(\d+)x(\d+))?(?:\s+"([^"]*)")?\)\s*$/;

/* Where a picture's address points:
   - local:<id>   a picture added on the write page and not yet published (opts.local)
   - posts/…      a picture committed with a post, served from public/posts; while a new
                  post is still deploying, opts.pending holds its pictures as data URLs
   - https://…    a picture hosted elsewhere
   Anything else is dropped. */
export function resolveSrc(src, opts = {}) {
  if (/^local:/.test(src)) {
    const pic = opts.local && opts.local[src.slice(6)];
    return pic ? { src: pic.src, w: pic.w, h: pic.h } : null;
  }
  const site = src.replace(/^\//, '');
  if (/^posts\/[a-z0-9-]+\/[\w.-]+\.(webp|jpe?g|png|svg|gif|avif)$/i.test(site)) {
    if (opts.pending && opts.pending[site]) return { src: opts.pending[site] };
    return { src: (opts.base || '') + '/' + site };
  }
  if (/^https:\/\/[\w.-]+\/[\w\-./%~+]*$/i.test(src)) return { src };
  return null;
}

function figure(alt, src, w, h, cap, opts) {
  const r = resolveSrc(src, opts);
  if (!r) return '';
  w = r.w || w; h = r.h || h;
  return '<figure class="pic"><img src="' + esc(r.src) + '" alt="' + esc(alt) + '"' +
    (w && h ? ' width="' + esc(w) + '" height="' + esc(h) + '"' : '') + ' loading="lazy" decoding="async">' +
    (cap ? '<figcaption>' + inline(cap) + '</figcaption>' : '') + '</figure>';
}

export function md(src, opts = {}) {
  const lines = String(src || '').replace(/\r/g, '').split('\n');
  let html = '', i = 0, buf, l;
  while (i < lines.length) {
    l = lines[i];
    if (/^```/.test(l)) {
      const lang = l.slice(3).trim(); buf = []; i++;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      i++;
      html += '<figure class="code"><figcaption><span>' + esc(lang || 'code') + '</span>' +
        '<button type="button" class="copy" data-copy>Copy</button></figcaption>' +
        '<pre tabindex="0"><code>' + esc(buf.join('\n')) + '</code></pre></figure>';
      continue;
    }
    if (/^#{1,3}\s/.test(l)) {
      const lv = Math.max(2, l.match(/^#+/)[0].length), text = l.replace(/^#+\s/, '');
      html += '<h' + lv + ' id="h-' + slugify(text) + '">' + inline(text) + '</h' + lv + '>'; i++; continue;
    }
    if (/^>\s?/.test(l)) {
      buf = []; while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''));
      html += '<blockquote><p>' + inline(buf.join(' ')) + '</p></blockquote>'; continue;
    }
    if (/^[-*]\s/.test(l)) {
      buf = []; while (i < lines.length && /^[-*]\s/.test(lines[i])) buf.push(lines[i++].replace(/^[-*]\s/, ''));
      html += '<ul>' + buf.map((x) => '<li>' + inline(x) + '</li>').join('') + '</ul>'; continue;
    }
    if (/^\d+\.\s/.test(l)) {
      buf = []; while (i < lines.length && /^\d+\.\s/.test(lines[i])) buf.push(lines[i++].replace(/^\d+\.\s/, ''));
      html += '<ol>' + buf.map((x) => '<li>' + inline(x) + '</li>').join('') + '</ol>'; continue;
    }
    if (IMG.test(l)) { const m = l.match(IMG); html += figure(m[1], m[2], m[3], m[4], m[5], opts); i++; continue; }
    if (!l.trim()) { i++; continue; }
    /* The first line always belongs to this paragraph, so a line that only looks like a
       block (a broken picture, say) is shown as text instead of stalling the loop. */
    buf = [lines[i++]]; while (i < lines.length && lines[i].trim() && !BLOCK.test(lines[i])) buf.push(lines[i++]);
    html += '<p>' + inline(buf.join(' ')) + '</p>';
  }
  return html;
}
