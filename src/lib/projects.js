/* What a post is about. A post names a project from the Work page by its slug, or any other
   project by name. A public repository gets a link at the end of the post: a Work project's
   comes from src/content/site.js, any other one from the post's own repo field. */
import site from '../content/site';
import { findRepo } from './github';

/* The same rule as REPO_URL in scripts/build-posts.js: a post only links to a repository on GitHub. */
export const REPO_URL = /^https:\/\/github\.com\/[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/;

export const workProject = (slug) => site.projects.find((p) => p.slug === slug);
const same = (a, b) => String(a || '').toLowerCase().replace(/(\.git|\/)+$/, '') === String(b || '').toLowerCase().replace(/(\.git|\/)+$/, '');
const linkable = (url) => (REPO_URL.test(url || '') ? url : '');

/* The end of a post: the project's name, its Work page if it has one, and its code if public. */
export function postProject(p) {
  if (!p || !p.project) return null;
  const w = workProject(p.project);
  if (w) return { name: w.title, page: w.slug, repo: linkable(w.repo) };
  return { name: p.project, page: '', repo: linkable(p.repo) };
}

/* A repository as a post saves it. One that is also on the Work page is saved by its slug,
   so the post is listed on that project's page as well. A private one is named, not linked. */
export function fromRepo(r) {
  const w = site.projects.find((p) => same(p.repo, r.url));
  if (w) return { project: w.slug, repo: '' };
  return { project: r.name, repo: r.private ? '' : linkable(r.url) };
}

/* A typed name that matches a Work project (by title or slug) or a listed repository. */
export function matchName(name, repos) {
  const k = name.trim().toLowerCase();
  const w = site.projects.find((p) => p.slug === k || p.title.toLowerCase() === k);
  if (w) return { project: w.slug, repo: '' };
  const r = repos.find((x) => x.name.toLowerCase() === k);
  return r ? fromRepo(r) : null;
}

/* The write page's choice: '' for none, 'repo:<name>' for a listed repository, 'other' for a typed name.
   A typed name that is the exact name of a public repository links to it too. */
export async function resolveProject(choice, typed, repos, token) {
  if (!choice) return { project: '', repo: '' };
  if (choice.startsWith('repo:')) {
    const name = choice.slice(5);
    let r = repos.find((x) => x.name === name);
    if (!r) { try { r = await findRepo(token, name); } catch { r = null; } }
    return r ? fromRepo(r) : { project: name, repo: '' };
  }
  const name = typed.trim();
  const hit = matchName(name, repos);
  if (hit) return hit;
  if (/^[A-Za-z0-9._-]{1,100}$/.test(name)) {
    let r = null;
    try { r = await findRepo(token, name); } catch { /* no link, just the name */ }
    if (r) return fromRepo(r);
  }
  return { project: name, repo: '' };
}
