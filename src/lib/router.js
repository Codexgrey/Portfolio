/* Hash routes, so every page works on GitHub Pages without server rewrites.
   The paths mirror the breadcrumbs: #work/ci-cd-pipeline, #writing/<post>. */
import { useEffect, useState } from 'react';
import site from '../content/site';
import { findGroup } from './work';

/* Names that open a page at one of its sections: #contact is the about page at "Get in touch". */
export const ANCHORS = { contact: 'about' };
/* Section names from the old one-page site, so old links still land somewhere sensible. */
const LEGACY = { design: 'work', projects: 'work', blog: 'writing' };

export const href = {
  home: '#home', work: '#work', writing: '#writing', about: '#about', contact: '#contact', write: '#write',
  project: (slug) => '#work/' + slug,
  group: (slug) => '#work/' + slug,
  post: (slug) => '#writing/' + slug,
};

export function parse(hash, findPost) {
  let h = String(hash || '').replace(/^#\/?/, '');
  try { h = decodeURIComponent(h); } catch { /* keep it raw */ }
  h = LEGACY[h] || h;
  if (!h || h === 'home') return { name: 'home', hash: h };
  if (ANCHORS[h]) return { name: ANCHORS[h], hash: h, anchor: h };
  if (['work', 'writing', 'about', 'write'].includes(h)) return { name: h, hash: h };
  let m = h.match(/^(?:work\/|project-)([a-z0-9-]+)$/);
  if (m) { const p = site.projects.find((x) => x.slug === m[1]); if (p) return { name: 'project', p, hash: h }; }
  /* A group of the Work page, all its projects: #work/operations, #work/applications. */
  m = h.match(/^work\/([a-z0-9-]+)$/);
  if (m && findGroup(m[1])) return { name: 'group', p: findGroup(m[1]), hash: h };
  m = h.match(/^(?:writing\/|post-)([a-z0-9-]+)$/);
  if (m) { const p = findPost(m[1]); if (p) return { name: 'post', p, hash: h }; }
  return { name: 'notFound', hash: h };
}

/* Which item in the main navigation a page belongs to. */
export function section(name) {
  return { project: 'work', group: 'work', post: 'writing', write: 'writing', notFound: '' }[name] ?? name;
}

export function useHash() {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const on = () => setHash(window.location.hash);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return hash;
}
