/* Applies the saved theme before the page paints, so a dark-mode visitor never sees a white flash.
   A file rather than an inline script, so the Content Security Policy can forbid inline scripts. */
try {
  localStorage.removeItem('pf-theme'); /* the older buttons' key: see KEY_THEME in Layout.jsx */
  var t = JSON.parse(localStorage.getItem('pf-theme-choice'));
  if (t === 'light' || t === 'dark') {
    document.documentElement.setAttribute('data-theme', t);
    document.querySelector('meta[name=theme-color]').setAttribute('content', t === 'dark' ? '#13221a' : '#0f1a14');
  }
} catch (e) { /* storage unavailable: follow the system theme */ }
