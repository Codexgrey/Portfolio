import { useEffect, useState } from 'react';
import site from '../content/site';
import { href } from '../lib/router';
import { useClock } from '../lib/time';
import { store } from '../lib/util';
import { House, Clock, ThemeIcon } from './Icons';

/* The home button reads like a shell path: the house is ~, then the site's folder.
   Below 720px it shortens to "." for the current directory. */
export const HomePath = () => (
  <>
    <House />
    <span aria-hidden="true">/<span className="long">Codexgrey</span><span className="short">.</span></span>
  </>
);

export const Ext = ({ href: to, className, children }) => (
  <a href={to} rel="noopener" className={'ext' + (className ? ' ' + className : '')}>{children}</a>
);

const HERO = { light: '#0f1a14', dark: '#13221a' };
/* A theme chosen with the button; public/theme.js applies it before the page paints.
   Older buttons saved the theme under pf-theme, often the device's own; theme.js wipes that,
   so everyone starts from their device's theme again. */
const KEY_THEME = 'pf-theme-choice';

const deviceTheme = () => (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
/* 'light' or 'dark' when chosen with the button, 'auto' while following the device. */
const savedMode = () => { const t = store.get(KEY_THEME); return t === 'light' || t === 'dark' ? t : 'auto'; };

/* Where a press goes: every press switches to the theme not shown. Landing on the device's
   theme means following the device again, so the button goes between the two. */
export function nextMode(mode, device) {
  const other = (mode === 'auto' ? device : mode) === 'dark' ? 'light' : 'dark';
  return other === device ? 'auto' : other;
}

function ThemeToggle() {
  const [mode, setMode] = useState(savedMode);
  const [device, setDevice] = useState(deviceTheme);
  useEffect(() => {
    const mq = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
    const on = () => setDevice(deviceTheme());
    if (mq && mq.addEventListener) mq.addEventListener('change', on);
    return () => { if (mq && mq.removeEventListener) mq.removeEventListener('change', on); };
  }, []);
  const shown = mode === 'auto' ? device : mode;
  useEffect(() => {
    const meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.setAttribute('content', HERO[shown]);
  }, [shown]);
  const next = nextMode(mode, device);
  const press = () => {
    const root = document.documentElement;
    if (next === 'auto') { root.removeAttribute('data-theme'); store.drop(KEY_THEME); }
    else { root.setAttribute('data-theme', next); store.set(KEY_THEME, next); }
    setMode(next);
  };
  const label = (mode === 'auto' ? 'Theme follows your device' : `Theme: ${mode}`) + '. '
    + (next === 'auto' ? 'Switch back to following your device' : `Switch to ${next}`);
  return (
    <button type="button" className="theme" onClick={press} aria-label={label} title={label}><ThemeIcon mode={mode} /></button>
  );
}

export function Header({ current }) {
  const now = useClock();
  const nav = [['work', 'Work'], ['writing', 'Writing'], ['about', 'About']];
  return (
    <header className="site">
      <div className="in">
        <a className="path" href={href.home} aria-label="Codexgrey, home"><HomePath /></a>
        <p className="hclock"><Clock />Nicosia <time dateTime={now}>{now}</time></p>
        <nav aria-label="Main">
          {nav.map(([key, label]) => (
            <a key={key} href={href[key]} aria-current={current === key ? 'page' : undefined}>{label}</a>
          ))}
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site">
      <div className="in">
        <nav className="tree" aria-label="Site map">
          <a className="path" href={href.home} aria-label="Codexgrey, home"><HomePath /></a>
          <ul>
            <li><a href={href.work}>work/</a></li>
            <li><a href={href.writing}>writing/</a></li>
            <li><a href={href.about}>about/</a></li>
            <li><Ext href={site.links.github}>github</Ext></li>
            <li><Ext href={site.links.linkedin}>linkedin</Ext></li>
            <li><Ext href={site.links.resume}>résumé.pdf</Ext></li>
          </ul>
        </nav>
        <div className="foot-note">
          <p>{site.name}, {site.place}.</p>
          <p>Built with React, deployed by GitHub Actions. <Ext href="https://github.com/Codexgrey/Portfolio">Source</Ext></p>
        </div>
      </div>
    </footer>
  );
}

/* Breadcrumbs as a path from the same home button: ⌂/Codexgrey/work/ci-cd-pipeline */
export function Crumbs({ dir, current }) {
  const label = dir === 'writing' ? 'Writing' : 'Work';
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      <a href={href.home} aria-label="Codexgrey, home"><HomePath /></a>
      <span className="sep" aria-hidden="true">/</span>
      <a href={href[dir]} aria-label={label}>{dir}</a>
      <span className="sep" aria-hidden="true">/</span>
      <span aria-current="page">{current}</span>
    </nav>
  );
}
