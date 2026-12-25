/* Small helpers shared by the pages: storage, dates and reading time. */
import { words } from './markdown';

/* JSON in the browser's storage, never throwing: storage can be full, switched off or missing.
   `store` keeps things in this browser (localStorage); `session` only in this tab, until the
   tab is closed (sessionStorage). */
function keeper(area) {
  return {
    get(k) { try { return JSON.parse(window[area].getItem(k)); } catch { return null; } },
    set(k, v) { try { window[area].setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
    drop(k) { try { window[area].removeItem(k); } catch { /* nothing to drop */ } },
  };
}
export const store = keeper('localStorage');
export const session = keeper('sessionStorage');

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const pad = (n) => (n < 10 ? '0' : '') + n;
export function today() { const t = new Date(); return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()); }
export function fmtDate(s) { const [y, m, d] = String(s).split('-').map(Number); return d + ' ' + MON[(m || 1) - 1] + ' ' + y; }
/* The same without the year, for lists that already sit under a year heading. */
export function fmtDay(s) { const [, m, d] = String(s).split('-').map(Number); return d + ' ' + MON[(m || 1) - 1]; }
export function readMins(p) { return Math.max(1, Math.round(words(p.body) / 220)); }
