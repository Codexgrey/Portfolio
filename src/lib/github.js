/* Publishing from the write page. A post is a commit to this repository, made in the browser
   with the owner's fine-grained GitHub token (Contents: read and write, this repository only).
   The push starts the deploy workflow, which rebuilds the site with the new post.
   Without a token that can write here, there is nothing to publish with. */
import { store } from './util';

export const OWNER = 'Codexgrey';
export const REPO = 'Portfolio';
const API = 'https://api.github.com';
const KEY_TOKEN = 'pf-gh-token';

/* GitHub Pages can't send a header that stops other sites from showing this one in a frame, so
   the owner's controls refuse to appear inside one: nobody can lay a decoy over them to steer a
   click onto Publish or Delete. */
export const framed = () => { try { return window.self !== window.top; } catch (e) { return true; } };

export const getToken = () => store.get(KEY_TOKEN) || '';
export const isOwner = () => !framed() && Boolean(getToken());
export const lock = () => store.drop(KEY_TOKEN);

export class GitHubError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

async function gh(token, path, opts = {}) {
  let r;
  try {
    r = await fetch(API + path, {
      ...opts,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: 'Bearer ' + token,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
      },
    });
  } catch (e) {
    throw new GitHubError('GitHub could not be reached. Check your connection and try again.', 0);
  }
  if (!r.ok) {
    let detail = '';
    try { detail = (await r.json()).message || ''; } catch (e) { /* no body */ }
    throw new GitHubError(detail || 'GitHub answered ' + r.status + '.', r.status);
  }
  return r.status === 204 ? null : r.json();
}

/* Checks a token before keeping it: it must reach this repository and be allowed to push. */
export async function unlock(token) {
  token = String(token || '').trim();
  if (!token) throw new GitHubError('Paste your GitHub token.', 0);
  let repo;
  try { repo = await gh(token, `/repos/${OWNER}/${REPO}`); }
  catch (e) {
    if (e.status === 401) throw new GitHubError('GitHub didn’t accept this token. Check that it was copied whole and hasn’t expired.', 401);
    if (e.status === 404 || e.status === 403) throw new GitHubError(`This token can’t see ${OWNER}/${REPO}. Give it access to that repository.`, e.status);
    throw e;
  }
  if (!repo.permissions || !repo.permissions.push) {
    throw new GitHubError('This token can read the repository but not change it. Set Contents to “Read and write”.', 403);
  }
  store.set(KEY_TOKEN, token);
  return repo.default_branch;
}

async function branchOf(token) {
  return (await gh(token, `/repos/${OWNER}/${REPO}`)).default_branch;
}

/* One commit with every file added and every path removed, on top of the default branch.
   If someone else pushed in the meantime, it starts again from the new tip, once. */
export async function commit(token, { message, add = [], remove = [] }, retry = true) {
  const R = `/repos/${OWNER}/${REPO}`;
  const branch = await branchOf(token);
  const ref = await gh(token, `${R}/git/ref/heads/${encodeURIComponent(branch)}`);
  const parent = await gh(token, `${R}/git/commits/${ref.object.sha}`);
  const blobs = [];
  for (const f of add) {
    const b = await gh(token, `${R}/git/blobs`, { method: 'POST', body: JSON.stringify({ content: f.content, encoding: f.base64 ? 'base64' : 'utf-8' }) });
    blobs.push({ path: f.path, mode: '100644', type: 'blob', sha: b.sha });
  }
  const tree = await gh(token, `${R}/git/trees`, {
    method: 'POST',
    body: JSON.stringify({ base_tree: parent.tree.sha, tree: blobs.concat(remove.map((path) => ({ path, mode: '100644', type: 'blob', sha: null }))) }),
  });
  const made = await gh(token, `${R}/git/commits`, { method: 'POST', body: JSON.stringify({ message, tree: tree.sha, parents: [parent.sha] }) });
  try {
    await gh(token, `${R}/git/refs/heads/${encodeURIComponent(branch)}`, { method: 'PATCH', body: JSON.stringify({ sha: made.sha, force: false }) });
  } catch (e) {
    if (retry && e.status === 422) return commit(token, { message, add, remove }, false);
    throw e;
  }
  return made.html_url;
}

export async function exists(token, path) {
  try { await gh(token, `/repos/${OWNER}/${REPO}/contents/${path}`); return true; }
  catch (e) { if (e.status === 404) return false; throw e; }
}

export async function listDir(token, path) {
  try { const l = await gh(token, `/repos/${OWNER}/${REPO}/contents/${path}`); return Array.isArray(l) ? l.map((f) => f.path) : []; }
  catch (e) { if (e.status === 404) return []; throw e; }
}

/* Turns a post and its pictures into the files to commit. Pictures added on the write page are
   written as local:<id> in the text; each becomes public/posts/<slug>/<n>.<ext>, with its size. */
export function postFiles(post, pictures) {
  const images = {}, add = [];
  let n = 0;
  const body = post.body.replace(/\]\(local:([a-z0-9-]+)/g, (whole, id) => {
    const pic = pictures[id];
    if (!pic) return whole;
    const ext = /^data:image\/webp/.test(pic.src) ? 'webp' : 'jpg';
    const site = `posts/${post.slug}/${++n}.${ext}`;
    images[site] = pic.src;
    add.push({ path: 'public/' + site, content: pic.src.split(',')[1], base64: true });
    return `](${site} =${pic.w}x${pic.h}`;
  });
  const head = ['---', `title: ${JSON.stringify(post.title)}`, `date: ${post.date}`];
  if (post.project) head.push(`project: ${post.project}`);
  if (post.summary) head.push(`summary: ${JSON.stringify(post.summary)}`);
  const file = head.concat('---', '', body.trim(), '').join('\n');
  add.unshift({ path: `content/posts/${post.slug}.md`, content: file });
  return { add, images, body: body.trim() };
}
