/* Small helpers shared by the pages: storage, dates and reading time. */
import { words } from './markdown';

export const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  drop(k) { try { localStorage.removeItem(k); } catch (e) { /* nothing to drop */ } },
};

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const pad = (n) => (n < 10 ? '0' : '') + n;
export function today() { const t = new Date(); return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()); }
export function fmtDate(s) { const [y, m, d] = String(s).split('-').map(Number); return d + ' ' + MON[(m || 1) - 1] + ' ' + y; }
export function readMins(p) { return Math.max(1, Math.round(words(p.body) / 220)); }
