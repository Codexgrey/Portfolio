/* Collins's local time, and how it compares with the visitor's. */
import { useEffect, useState } from 'react';
import site from '../content/site';
import { pad } from './util';

export function nicosiaTime(d = new Date()) {
  try { return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: site.tz }).format(d); }
  catch (e) { return ''; }
}

/* Re-renders every 15 seconds, so the minute never lags by much. */
export function useClock() {
  const [now, setNow] = useState(() => nicosiaTime());
  useEffect(() => {
    const id = setInterval(() => setNow(nicosiaTime()), 15000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/* Minutes the site's time zone is ahead of UTC, or null if the browser cannot tell. */
export function tzOffset(d) {
  try {
    const o = {}, t = Math.floor(d.getTime() / 60000) * 60000;
    new Intl.DateTimeFormat('en-US', { timeZone: site.tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
      .formatToParts(new Date(t)).forEach((p) => { o[p.type] = p.value; });
    return Math.round((Date.UTC(+o.year, +o.month - 1, +o.day, +o.hour % 24, +o.minute) - t) / 60000);
  } catch (e) { return null; }
}

/* { utc: "UTC+2", diff: "2 hours ahead of you" }, worked out for the visitor's own clock. */
export function tzNote(d = new Date()) {
  const mine = tzOffset(d);
  if (mine == null) return { utc: '', diff: '' };
  const hm = (m) => { const h = Math.floor(m / 60), r = m % 60; return h + (r ? ':' + pad(r) : ''); };
  const utc = 'UTC' + (mine < 0 ? '−' : '+') + hm(Math.abs(mine));
  const diff = mine + d.getTimezoneOffset(), a = Math.abs(diff), h = Math.floor(a / 60), m = a % 60;
  const span = (h ? h + (h === 1 ? ' hour' : ' hours') : '') + (h && m ? ' ' : '') + (m ? m + ' minutes' : '');
  return { utc, diff: diff === 0 ? 'the same time as you' : span + (diff > 0 ? ' ahead of you' : ' behind you') };
}
