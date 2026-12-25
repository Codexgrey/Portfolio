/* The posts: the ones built from content/posts, plus, in the owner's browser only, a post
   that was just published and is still deploying, minus one that was just deleted. */
import built from '../generated/posts.json';
import { store } from './util';

const KEY_PENDING = 'pf-pending';
const KEY_GONE = 'pf-gone';
const HOUR = 36e5;
const builtSlugs = new Set(built.map((p) => p.slug));

function pending() {
  const list = store.get(KEY_PENDING);
  if (!Array.isArray(list)) return [];
  /* Once the deploy has the post, or after an hour, the browser's copy is dropped. */
  const keep = list.filter((p) => p && !builtSlugs.has(p.slug) && Date.now() - p.at < HOUR);
  if (keep.length !== list.length) store.set(KEY_PENDING, keep);
  return keep;
}

function gone() {
  const list = store.get(KEY_GONE);
  if (!Array.isArray(list)) return [];
  const keep = list.filter((g) => g && builtSlugs.has(g.slug) && Date.now() - g.at < HOUR);
  if (keep.length !== list.length) store.set(KEY_GONE, keep);
  return keep.map((g) => g.slug);
}

export function allPosts() {
  const hidden = gone();
  return pending().map((p) => ({ ...p, pending: true }))
    .concat(built.filter((p) => !hidden.includes(p.slug)))
    .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}

/* Splits a list of posts, newest first, into [year, posts] pairs, newest year first. */
export function byYear(posts) {
  const years = [];
  for (const p of posts) {
    const y = String(p.date).slice(0, 4), last = years[years.length - 1];
    if (last && last[0] === y) last[1].push(p); else years.push([y, [p]]);
  }
  return years;
}

export const findPost = (slug) => allPosts().find((p) => p.slug === slug);
export const postsFor = (project) => allPosts().filter((p) => p.project === project);
export const slugTaken = (slug) => builtSlugs.has(slug) || pending().some((p) => p.slug === slug);

/* Keeps the just-published post, pictures included, until the deploy serves it.
   If the pictures do not fit in storage, the text is kept and the pictures load once live. */
export function addPending(post, images) {
  const rest = pending().filter((p) => p.slug !== post.slug);
  const entry = { ...post, images, at: Date.now() };
  if (!store.set(KEY_PENDING, [entry, ...rest])) store.set(KEY_PENDING, [{ ...entry, images: {} }, ...rest]);
}

export function markGone(slug) {
  store.set(KEY_PENDING, pending().filter((p) => p.slug !== slug));
  if (builtSlugs.has(slug)) store.set(KEY_GONE, [...(store.get(KEY_GONE) || []), { slug, at: Date.now() }]);
}
