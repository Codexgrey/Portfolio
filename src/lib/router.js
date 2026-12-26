/* Hash routes, so every page works on GitHub Pages without server rewrites.
   The paths mirror the breadcrumbs: #projects/ci-cd-pipeline, #writing/<post>. */
import { useEffect, useState } from 'react';
import site from '../content/site';
import { findGroup } from './work';

/* Names that open a page at one of its sections: #contact is the about page at "Get in touch". */
export const ANCHORS = { contact: 'about' };
/* Older addresses, so old links still land somewhere sensible: #design and #blog from the old
   one-page site, and #work from before the Work page was renamed Projects. */
const LEGACY = { design: 'projects', work: 'projects', blog: 'writing' };

export const href = {
  home: '#home', projects: '#projects', writing: '#writing', about: '#about', contact: '#contact', write: '#write',
  project: (slug) => '#projects/' + slug,
  group: (slug) => '#projects/' + slug,
  post: (slug) => '#writing/' + slug,
};

export function parse(hash, findPost) {
  let h = String(hash || '').replace(/^#\/?/, '');
  try { h = decodeURIComponent(h); } catch { /* keep it raw */ }
  h = LEGACY[h] || h;
  if (!h || h === 'home') return { name: 'home', hash: h };
  if (ANCHORS[h]) return { name: ANCHORS[h], hash: h, anchor: h };
  if (['projects', 'writing', 'about', 'write'].includes(h)) return { name: h, hash: h };
  /* A project page: #projects/<slug>, or the older #work/<slug> and #project-<slug>. */
  let m = h.match(/^(?:projects\/|work\/|project-)([a-z0-9-]+)$/);
  if (m) { const p = site.projects.find((x) => x.slug === m[1]); if (p) return { name: 'project', p, hash: h }; }
  /* A group of the Projects page, all its projects: #projects/operations, #projects/applications. */
  m = h.match(/^(?:projects|work)\/([a-z0-9-]+)$/);
  if (m && findGroup(m[1])) return { name: 'group', p: findGroup(m[1]), hash: h };
  m = h.match(/^(?:writing\/|post-)([a-z0-9-]+)$/);
  if (m) { const p = findPost(m[1]); if (p) return { name: 'post', p, hash: h }; }
  return { name: 'notFound', hash: h };
}

/* Which item in the main navigation a page belongs to. */
export function section(name) {
  return { project: 'projects', group: 'projects', post: 'writing', write: 'writing', notFound: '' }[name] ?? name;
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
