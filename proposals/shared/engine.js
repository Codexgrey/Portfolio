/* Shared prototype engine for the three proposals.
   Routing on plain #names, theme toggle, a small Markdown renderer,
   posts kept in this browser, and the write and contact forms.
   Each proposal supplies its own render functions and CSS. */
(function () {
  'use strict';
  var C = window.CONTENT;
  var KEY_THEME = 'pf-theme', KEY_POSTS = 'pf-posts', KEY_IMAGES = 'pf-images', KEY_OWNER = 'pf-owner';
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var R = {}, flash = '';

  var store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function today() { var t = new Date(); return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()); }
  function parts(s) { var p = String(s).split('-').map(Number); return { y: p[0], m: p[1] || 1, d: p[2] || 1 }; }
  function fmtDate(s) { var p = parts(s); return p.d + ' ' + MON[p.m - 1] + ' ' + p.y; }
  function fmtShort(s) { var p = parts(s); return p.d + ' ' + MON[p.m - 1]; }
  function words(s) { return String(s || '').trim().split(/\s+/).filter(Boolean).length; }
  function readMins(p) { return Math.max(1, Math.round(words(p.body) / 220)); }

  /* ---------- Markdown ---------- */
  function inline(s) {
    var codes = [];
    var out = esc(s).replace(/`([^`]+)`/g, function (_, c) { codes.push(c); return '\u0000' + (codes.length - 1) + '\u0000'; });
    out = out
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, t, u) {
        var ok = /^(https?:|#[a-z0-9-]+$|mailto:)/i.test(u);
        var ext = /^https?:/i.test(u);
        return '<a href="' + (ok ? u : '#home') + '"' + (ext ? ' rel="noopener"' : '') + '>' + t + '</a>';
      })
      .replace(/==([^=]+)==/g, '<mark>$1</mark>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*\w])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
      .replace(/(\w)&#39;(\w)/g, '$1’$2')
      .replace(/&#39;/g, '’')
      .replace(/&quot;([^&]*?)&quot;/g, '“$1”')
      .replace(/\u0000(\d+)\u0000/g, function (_, i) { return '<code>' + codes[i] + '</code>'; });
    return out;
  }
  var BLOCK = /^(```|#{1,3}\s|>\s?|[-*]\s|\d+\.\s|!\[)/;
  var IMG = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+=(\d+)x(\d+))?(?:\s+"([^"]*)")?\)\s*$/;
  /* A picture on its own line becomes a figure. Sources: https, a relative path, or local:<id> for
     pictures added on the write page and kept in this browser. Anything else is dropped. */
  function figure(alt, src, w, h, cap) {
    w = w || ''; h = h || '';
    if (/^local:/.test(src)) {
      var pic = images()[src.slice(6)]; if (!pic) return '';
      src = pic.src; w = pic.w; h = pic.h;
    } else if (!/^(https:\/\/|\.{0,2}\/)?[\w\-.\/%]+$/i.test(src) || /^[a-z]+:(?!\/\/)/i.test(src)) return '';
    return '<figure class="pic"><img src="' + esc(src) + '" alt="' + esc(alt) + '"' + (w ? ' width="' + w + '" height="' + h + '"' : '') +
      ' loading="lazy" decoding="async">' + (cap ? '<figcaption>' + inline(cap) + '</figcaption>' : '') + '</figure>';
  }
  function md(src) {
    var lines = String(src || '').replace(/\r/g, '').split('\n'), html = '', i = 0, buf, l;
    while (i < lines.length) {
      l = lines[i];
      if (/^```/.test(l)) {
        var lang = l.slice(3).trim(); buf = []; i++;
        while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
        i++;
        html += '<figure class="code"><figcaption><span>' + esc(lang || 'code') + '</span>' +
          '<button type="button" class="copy" data-copy>Copy</button></figcaption>' +
          '<pre tabindex="0"><code>' + esc(buf.join('\n')) + '</code></pre></figure>';
        continue;
      }
      if (/^#{1,3}\s/.test(l)) {
        var lv = Math.max(2, l.match(/^#+/)[0].length), text = l.replace(/^#+\s/, '');
        html += '<h' + lv + ' id="' + slugify(text) + '">' + inline(text) + '</h' + lv + '>'; i++; continue;
      }
      if (/^>\s?/.test(l)) {
        buf = []; while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''));
        html += '<blockquote><p>' + inline(buf.join(' ')) + '</p></blockquote>'; continue;
      }
      if (/^[-*]\s/.test(l)) {
        buf = []; while (i < lines.length && /^[-*]\s/.test(lines[i])) buf.push(lines[i++].replace(/^[-*]\s/, ''));
        html += '<ul>' + buf.map(function (x) { return '<li>' + inline(x) + '</li>'; }).join('') + '</ul>'; continue;
      }
      if (/^\d+\.\s/.test(l)) {
        buf = []; while (i < lines.length && /^\d+\.\s/.test(lines[i])) buf.push(lines[i++].replace(/^\d+\.\s/, ''));
        html += '<ol>' + buf.map(function (x) { return '<li>' + inline(x) + '</li>'; }).join('') + '</ol>'; continue;
      }
      if (IMG.test(l)) { var im = l.match(IMG); html += figure(im[1], im[2], im[3], im[4], im[5]); i++; continue; }
      if (!l.trim()) { i++; continue; }
      buf = []; while (i < lines.length && lines[i].trim() && !BLOCK.test(lines[i])) buf.push(lines[i++]);
      html += '<p>' + inline(buf.join(' ')) + '</p>';
    }
    return html;
  }
  function headings(src) {
    return String(src || '').split('\n').filter(function (l) { return /^##?\s/.test(l); })
      .map(function (l) { var t = l.replace(/^#+\s/, ''); return { id: slugify(t), text: t }; });
  }
  function slugify(s) {
    return String(s).toLowerCase().replace(/[`*_=]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'post';
  }

  /* ---------- Content ---------- */
  function localPosts() { var p = store.get(KEY_POSTS); return Array.isArray(p) ? p : []; }
  function images() { var m = store.get(KEY_IMAGES); return m && typeof m === 'object' ? m : {}; }
  function isOwner() { return store.get(KEY_OWNER) === true; }
  /* Pictures are resized in the browser before they are kept: 1600px wide at most, WebP where the
     browser can write it, JPEG otherwise. */
  function prepImage(file, done) {
    if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type)) return done('Choose a PNG, JPEG or WebP picture.');
    if (file.size > 15 * 1024 * 1024) return done('That picture is over 15 MB. Choose a smaller one.');
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      var k = Math.min(1, 1600 / img.naturalWidth), w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url);
      var src = c.toDataURL('image/webp', 0.82);
      if (src.indexOf('data:image/webp') !== 0) src = c.toDataURL('image/jpeg', 0.85);
      done('', { src: src, w: w, h: h });
    };
    img.onerror = function () { URL.revokeObjectURL(url); done('This browser could not open that picture. Try another file.'); };
    img.src = url;
  }
  function saveImage(pic) {
    var all = images(), id = 'img-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    all[id] = pic; return store.set(KEY_IMAGES, all) ? id : '';
  }
  function dropImages(body) {
    var all = images(), keep = localPosts().map(function (p) { return p.body; }).join('\n');
    (String(body).match(/local:(img-[a-z0-9]+)/g) || []).forEach(function (r) { var id = r.slice(6); if (keep.indexOf(r) < 0) delete all[id]; });
    store.set(KEY_IMAGES, all);
  }
  function posts() {
    var seen = {}, all = localPosts().map(function (p) { p.local = true; return p; }).concat(C.posts);
    return all.filter(function (p) { if (seen[p.slug]) return false; seen[p.slug] = 1; return true; })
      .sort(function (a, b) { return b.date.localeCompare(a.date); });
  }
  function post(slug) { return posts().filter(function (p) { return p.slug === slug; })[0]; }
  function project(slug) { return C.projects.filter(function (p) { return p.slug === slug; })[0]; }
  function postsFor(slug) { return posts().filter(function (p) { return p.project === slug; }); }
  function projectsOf(kind) { return C.projects.filter(function (p) { return p.kind === kind; }); }

  /* ---------- Routing ---------- */
  var PAGES = ['home', 'projects', 'blog', 'about', 'write'];
  /* Names that open a page at one of its sections: #contact is the about page at "Get in touch". */
  var ANCHORS = { contact: 'about' };
  function parse() {
    var h = location.hash.slice(1), m;
    try { h = decodeURIComponent(h); } catch (e) { /* keep raw */ }
    if (!h || h === 'home') return { name: 'home', hash: h };
    if (ANCHORS[h]) return { name: ANCHORS[h], hash: h, anchor: h };
    if (PAGES.indexOf(h) > -1) return { name: h, hash: h };
    if ((m = h.match(/^project-([a-z0-9-]+)$/)) && project(m[1])) return { name: 'project', p: project(m[1]), hash: h };
    if ((m = h.match(/^post-([a-z0-9-]+)$/)) && post(m[1])) return { name: 'post', p: post(m[1]), hash: h };
    return { name: 'notFound', hash: h };
  }
  function section(name) {
    return { project: 'projects', post: 'blog', write: 'blog', notFound: '' }[name] || name;
  }
  function render(first) {
    var r = parse(), main = document.getElementById('main');
    var out = (R[r.name] || R.notFound)(r.p, r);
    main.innerHTML = out.html;
    document.title = out.title ? out.title + ' | ' + C.name : C.name + ', ' + C.role;
    var cur = section(r.name);
    document.querySelectorAll('[data-nav]').forEach(function (a) {
      if (a.getAttribute('data-nav') === cur) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    var target = r.anchor && document.getElementById(r.anchor);
    if (!target && !first) { window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
    main.classList.remove('enter'); void main.offsetWidth; main.classList.add('enter');
    bindWrite(main); bindContact(main); bindDeletes(main);
    if (R.after) R.after(r, main);
    if (target) {
      var go = function () { target.scrollIntoView({ block: 'start' }); };
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true }); go();
      if (first && document.fonts && document.fonts.ready) document.fonts.ready.then(go);
    }
  }

  /* ---------- Theme ---------- */
  function effective() {
    var t = document.documentElement.getAttribute('data-theme');
    if (t === 'light' || t === 'dark') return t;
    return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function syncToggle() {
    var e = effective(), next = e === 'dark' ? 'light' : 'dark';
    document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
      if (b.hasAttribute('data-icon')) b.setAttribute('aria-label', 'Switch to ' + next + ' theme');
      b.setAttribute('data-mode', e);
      var l = b.querySelector('[data-label]'); if (l) l.textContent = next;
    });
    var meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.setAttribute('content', getComputedStyle(document.body).backgroundColor);
  }
  function toggleTheme() {
    var next = effective() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    store.set(KEY_THEME, next);
    syncToggle();
  }

  /* ---------- Forms ---------- */
  function field(id, label, input, hint) {
    return '<div class="field"><label for="' + id + '">' + label + '</label>' +
      (hint ? '<p class="hint" id="' + id + '-hint">' + hint + '</p>' : '') + input +
      '<p class="err" id="' + id + '-err" hidden></p></div>';
  }
  function writeForm(opts) {
    opts = opts || {};
    var o = C.projects.map(function (p) { return '<option value="' + p.slug + '">' + esc(p.title) + '</option>'; }).join('');
    return '<form class="form write" data-write novalidate>' +
      field('w-title', 'Title', '<input id="w-title" name="title" required maxlength="120" autocomplete="off" aria-describedby="w-title-err">') +
      '<div class="row2">' +
      field('w-project', 'Project', '<select id="w-project" name="project"><option value="">Not about one project</option>' + o + '</select>') +
      field('w-date', 'Date', '<input id="w-date" name="date" type="date" required value="' + today() + '" aria-describedby="w-date-err">') +
      '</div>' +
      field('w-summary', 'Summary', '<input id="w-summary" name="summary" maxlength="200" autocomplete="off" aria-describedby="w-summary-hint">', 'One sentence for the post list.') +
      field('w-body', 'Post', '<textarea id="w-body" name="body" rows="14" required spellcheck="true" aria-describedby="w-body-hint w-body-err"></textarea>',
        'Markdown: ## heading, **bold**, `code`, fenced ``` blocks, - lists, &gt; quotes, ==highlight==.' + (opts.pictures ? ' Pictures go in with the field below.' : '')) +
      (opts.pictures ? field('w-image', 'Add a picture', '<input id="w-image" name="image" type="file" accept="image/png,image/jpeg,image/webp" aria-describedby="w-image-hint w-image-err">',
        'PNG, JPEG or WebP. It is resized to 1600px wide at most and goes in where your cursor was in the post.') +
      '<div class="img-step" data-img-step hidden><img data-img-preview alt="" width="160" height="100">' +
      field('w-alt', 'Describe the picture', '<input id="w-alt" name="alt" autocomplete="off" maxlength="200" aria-describedby="w-alt-hint w-alt-err">',
        'For people who can’t see it, for example “The workflow run, with the lint step failing”.') +
      field('w-caption', 'Caption, optional', '<input id="w-caption" name="caption" autocomplete="off" maxlength="200">') +
      '<div class="actions"><button type="button" class="btn small" data-img-insert>Insert picture</button><button type="button" class="btn small" data-img-cancel>Cancel</button></div></div>' : '') +
      '<div class="actions"><button type="submit" class="btn primary">Publish post</button>' +
      (opts.live ? '' : '<button type="button" class="btn" data-preview aria-expanded="false">Preview</button>') + '</div>' +
      '<p class="status" role="status" aria-live="polite"></p></form>';
  }
  function setErr(inp, msg) {
    var e = document.getElementById(inp.id + '-err'); if (!e) return;
    e.textContent = msg || ''; e.hidden = !msg;
    if (msg) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid');
  }
  var RULES = {
    title: function (v) { return v.trim() ? '' : 'Give the post a title.'; },
    body: function (v) { return words(v) >= 5 ? '' : 'Write at least a few sentences before publishing.'; },
    date: function (v) { return /^\d{4}-\d{2}-\d{2}$/.test(v) ? '' : 'Pick a date, for example ' + today() + '.'; },
    name: function (v) { return v.trim() ? '' : 'Tell me your name.'; },
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Enter an email address like name@example.com.'; },
    message: function (v) { return v.trim().length >= 10 ? '' : 'Write a little more, at least a sentence.'; }
  };
  function validate(form, names) {
    var first = null;
    names.forEach(function (n) {
      var inp = form.elements[n], msg = RULES[n](inp.value);
      setErr(inp, msg); if (msg && !first) first = inp;
    });
    return first;
  }
  function onBlur(form, names) {
    names.forEach(function (n) {
      var inp = form.elements[n];
      inp.addEventListener('blur', function () { if (inp.value) setErr(inp, RULES[n](inp.value)); });
      inp.addEventListener('input', function () { if (inp.getAttribute('aria-invalid')) setErr(inp, RULES[n](inp.value)); });
    });
  }
  function bindWrite(root) {
    var form = root.querySelector('[data-write]'); if (!form) return;
    var names = ['title', 'date', 'body'];
    onBlur(form, names);
    var prev = root.querySelector('[data-preview-out]');
    var live = prev && prev.hasAttribute('data-live');
    function draw() {
      if (!prev) return;
      var b = form.elements.body.value;
      prev.innerHTML = b.trim() ? md(b) : '<p class="empty">The preview appears here as you type.</p>';
    }
    if (live) { draw(); form.elements.body.addEventListener('input', draw); }
    var pb = form.querySelector('[data-preview]');
    if (pb && prev) pb.addEventListener('click', function () {
      var open = prev.hidden; draw(); prev.hidden = !open;
      pb.setAttribute('aria-expanded', String(open)); pb.textContent = open ? 'Hide preview' : 'Preview';
    });
    var file = form.elements.image, step = form.querySelector('[data-img-step]'), pending = null;
    var body = form.elements.body, sel = null;
    if (file && step) bindPictures();
    function bindPictures() {
    body.addEventListener('blur', function () { sel = [body.selectionStart, body.selectionEnd]; });
    function closeStep() { pending = null; step.hidden = true; file.value = ''; form.elements.alt.value = ''; form.elements.caption.value = ''; setErr(form.elements.alt, ''); }
    file.addEventListener('change', function () {
      setErr(file, ''); if (!file.files[0]) return;
      prepImage(file.files[0], function (err, pic) {
        if (err) { setErr(file, err); file.value = ''; return; }
        pending = pic; step.hidden = false;
        var pv = step.querySelector('[data-img-preview]'); pv.src = pic.src; pv.width = 160; pv.height = Math.round(160 * pic.h / pic.w);
        form.elements.alt.focus();
      });
    });
    step.querySelector('[data-img-cancel]').addEventListener('click', function () { closeStep(); file.focus(); });
    step.querySelector('[data-img-insert]').addEventListener('click', function () {
      var alt = form.elements.alt.value.trim().replace(/[\[\]]/g, ''), cap = form.elements.caption.value.trim().replace(/"/g, '”');
      if (!alt) { setErr(form.elements.alt, 'Describe the picture in a few words.'); form.elements.alt.focus(); return; }
      var id = saveImage(pending);
      if (!id) { setErr(file, 'This browser has no room left for pictures. Remove an older post with pictures, or use a smaller one.'); return; }
      var at = sel || [body.value.length, body.value.length];
      var snippet = '\n\n![' + alt + '](local:' + id + (cap ? ' "' + cap + '"' : '') + ')\n\n';
      body.setRangeText(snippet, at[0], at[1], 'end'); sel = [body.selectionStart, body.selectionStart];
      setErr(body, ''); body.dispatchEvent(new Event('input')); closeStep(); body.focus();
    });
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = validate(form, names); if (bad) { bad.focus(); return; }
      var btn = form.querySelector('[type=submit]'), status = form.querySelector('.status');
      if (btn.disabled) return;
      btn.style.minWidth = btn.offsetWidth + 'px'; btn.disabled = true; btn.textContent = 'Publishing…';
      var f = form.elements, slug = slugify(f.title.value), taken = posts().map(function (p) { return p.slug; }), n = 2, base = slug;
      while (taken.indexOf(slug) > -1) slug = base + '-' + n++;
      var p = { slug: slug, title: f.title.value.trim(), date: f.date.value, project: f.project.value || '',
        summary: f.summary.value.trim(), body: f.body.value };
      var list = localPosts(); list.unshift(p);
      setTimeout(function () {
        if (!store.set(KEY_POSTS, list)) {
          btn.disabled = false; btn.textContent = 'Publish post';
          status.textContent = 'This browser blocked local storage, so the post could not be kept. Your text is still in the form.';
          return;
        }
        flash = 'Published in this browser only. On the built site this button commits content/posts/' + slug + '.md, and any pictures beside it, to GitHub and the deploy workflow puts it live.';
        location.hash = 'post-' + slug;
      }, 450);
    });
  }
  function bindDeletes(root) {
    root.querySelectorAll('[data-delete]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.getAttribute('data-armed') !== '1') {
          b.setAttribute('data-armed', '1'); b.textContent = 'Delete for good?';
          setTimeout(function () { b.removeAttribute('data-armed'); b.textContent = 'Delete'; }, 4000);
          return;
        }
        var slug = b.getAttribute('data-delete'), gone = localPosts().filter(function (p) { return p.slug === slug; })[0];
        store.set(KEY_POSTS, localPosts().filter(function (p) { return p.slug !== slug; }));
        if (gone) dropImages(gone.body);
        if (location.hash === '#write') render(false); else location.hash = 'blog';
      });
    });
  }
  function contactForm() {
    return '<form class="form contact" data-contact novalidate>' +
      '<div class="row2">' +
      field('c-name', 'Name', '<input id="c-name" name="name" required autocomplete="name" aria-describedby="c-name-err">') +
      field('c-email', 'Email', '<input id="c-email" name="email" type="email" inputmode="email" required autocomplete="email" aria-describedby="c-email-err">') +
      '</div>' +
      field('c-message', 'Message', '<textarea id="c-message" name="message" rows="5" required aria-describedby="c-message-err"></textarea>') +
      '<div class="actions"><button type="submit" class="btn primary">Send message</button></div>' +
      '<p class="status" role="status" aria-live="polite"></p></form>';
  }
  function bindContact(root) {
    var form = root.querySelector('[data-contact]'); if (!form) return;
    var names = ['name', 'email', 'message']; onBlur(form, names);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = validate(form, names); if (bad) { bad.focus(); return; }
      var btn = form.querySelector('[type=submit]'), status = form.querySelector('.status');
      btn.style.minWidth = btn.offsetWidth + 'px'; btn.disabled = true; btn.textContent = 'Sending…';
      setTimeout(function () {
        btn.disabled = false; btn.textContent = 'Send message';
        status.textContent = 'Not sent: this prototype has no mail service. The built site sends it through EmailJS, as the current one does. Your message is still in the form.';
      }, 600);
    });
  }

  /* ---------- Small helpers for pages ---------- */
  function takeFlash(cls) {
    if (!flash) return '';
    var f = flash; flash = '';
    return '<p class="' + (cls || 'flash') + '" role="status">' + esc(f) + '</p>';
  }
  function localList() {
    var l = localPosts();
    if (!l.length) return '<p class="empty">No posts saved in this browser yet.</p>';
    return '<ul class="local">' + l.map(function (p) {
      return '<li><a href="#post-' + p.slug + '">' + esc(p.title) + '</a> <span class="when">' + fmtDate(p.date) + '</span>' +
        '<button type="button" class="btn small" data-delete="' + p.slug + '">Delete</button></li>';
    }).join('') + '</ul>';
  }
  function clock(el) {
    if (!el) return;
    var f, id;
    try { f = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: C.tz }); }
    catch (e) { el.textContent = ''; return; }
    function tick() {
      if (!el.isConnected) { clearInterval(id); return; }
      el.textContent = f.format(new Date()); el.setAttribute('datetime', el.textContent);
    }
    tick(); id = setInterval(tick, 15000);
  }
  /* Minutes the site owner's time zone is ahead of UTC, or null if the browser cannot tell. */
  function tzOffset(d) {
    try {
      var o = {}, t = Math.floor(d.getTime() / 60000) * 60000;
      new Intl.DateTimeFormat('en-US', { timeZone: C.tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
        .formatToParts(new Date(t)).forEach(function (p) { o[p.type] = p.value; });
      return Math.round((Date.UTC(+o.year, +o.month - 1, +o.day, +o.hour % 24, +o.minute) - t) / 60000);
    } catch (e) { return null; }
  }
  /* "UTC+2" and "2 hours ahead of you", worked out for the visitor's own clock. */
  function tzNote() {
    var d = new Date(), mine = tzOffset(d);
    if (mine == null) return { utc: '', diff: '' };
    var hm = function (m) { var h = Math.floor(m / 60), r = m % 60; return h + (r ? ':' + pad(r) : ''); };
    var utc = 'UTC' + (mine < 0 ? '\u2212' : '+') + hm(Math.abs(mine));
    var diff = mine + d.getTimezoneOffset(), a = Math.abs(diff), h = Math.floor(a / 60), m = a % 60;
    var span = (h ? h + (h === 1 ? ' hour' : ' hours') : '') + (h && m ? ' ' : '') + (m ? m + ' minutes' : '');
    return { utc: utc, diff: diff === 0 ? 'the same time as you' : span + (diff > 0 ? ' ahead of you' : ' behind you') };
  }
  function bindGlobal() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]:not([data-skip])');
      if (a && a.getAttribute('href') === location.hash && ANCHORS[location.hash.slice(1)]) { e.preventDefault(); render(false); return; }
      var o = e.target.closest && e.target.closest('[data-owner]');
      if (o) {
        var on = o.getAttribute('data-owner') === 'on';
        store.set(KEY_OWNER, on); render(false);
        var t1 = on && document.getElementById('w-title'); if (t1) t1.focus();
        return;
      }
      var t = e.target.closest && e.target.closest('[data-theme-toggle],[data-copy],[data-skip]');
      if (!t) return;
      if (t.hasAttribute('data-theme-toggle')) toggleTheme();
      else if (t.hasAttribute('data-skip')) { e.preventDefault(); document.getElementById('main').focus(); }
      else {
        var code = t.closest('figure').querySelector('code').textContent;
        var done = function (msg) { t.textContent = msg; setTimeout(function () { t.textContent = 'Copy'; }, 1800); };
        try { navigator.clipboard.writeText(code).then(function () { done('Copied'); }, function () { done('Copy blocked'); }); }
        catch (err) { done('Copy blocked'); }
      }
    });
    window.addEventListener('hashchange', function () { render(false); });
    if (window.matchMedia) {
      var mq = matchMedia('(prefers-color-scheme: dark)');
      if (mq.addEventListener) mq.addEventListener('change', syncToggle);
    }
    new MutationObserver(syncToggle).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }

  window.Site = {
    C: C, esc: esc, md: md, inline: inline, headings: headings, fmtDate: fmtDate, fmtShort: fmtShort, readMins: readMins,
    posts: posts, post: post, project: project, postsFor: postsFor, projectsOf: projectsOf, today: today,
    writeForm: writeForm, contactForm: contactForm, takeFlash: takeFlash, localList: localList, clock: clock, tzNote: tzNote, isOwner: isOwner,
    start: function (renderers) {
      R = renderers; bindGlobal(); render(true); syncToggle();
    }
  };
})();
