/* Publishing from the write page. A post is a commit to this repository, made in the browser
   with the owner's fine-grained GitHub token (Contents: read and write, this repository only).
   The push starts the deploy workflow, which rebuilds the site with the new post.
   Without a token that can write here, there is nothing to publish with. */
import { store, session } from './util';

export const OWNER = 'Codexgrey';
export const REPO = 'Portfolio';
const API = 'https://api.github.com';
const KEY_TOKEN = 'pf-gh-token';

/* GitHub Pages can't send a header that stops other sites from showing this one in a frame, so
   the owner's controls refuse to appear inside one: nobody can lay a decoy over them to steer a
   click onto Publish or Delete. */
export const framed = () => { try { return window.self !== window.top; } catch { return true; } };

/* The token belongs to one tab. While a page is open it lives only in that page's memory, which
   no other tab can get: a tab opened or duplicated from this one starts with a copy of its
   sessionStorage, and the token is never in there while the page is open. To survive a reload,
   the page hands the token over through sessionStorage as it unloads, and the next page load
   takes it straight back out, keeping it only when that load is a reload. Any other load (a new,
   copied or restored tab, coming back after leaving the site) drops it. */
let held = '';

const loadType = () => {
  try { const n = performance.getEntriesByType('navigation')[0]; return n ? n.type : ''; } catch { return ''; }
};

/* Runs as the page loads. `type` is how it loaded: 'reload', 'navigate', 'back_forward'. */
export function resume(type = loadType()) {
  const handed = session.get(KEY_TOKEN);
  session.drop(KEY_TOKEN);
  /* An earlier version kept the token in localStorage for good: it moves to this tab once and is wiped. */
  const old = store.get(KEY_TOKEN);
  store.drop(KEY_TOKEN);
  held = (type === 'reload' && handed) || old || '';
}

if (typeof window !== 'undefined') {
  resume();
  window.addEventListener('pagehide', () => { if (held) session.set(KEY_TOKEN, held); });
  /* Back from the back-forward cache, the page kept its memory: take the handover out again. */
  window.addEventListener('pageshow', (e) => { if (e.persisted) session.drop(KEY_TOKEN); });
}

export const getToken = () => held;
export const isOwner = () => !framed() && Boolean(held);
export const lock = () => { held = ''; session.drop(KEY_TOKEN); store.drop(KEY_TOKEN); };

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
  } catch {
    throw new GitHubError('GitHub could not be reached. Check your connection and try again.', 0);
  }
  if (!r.ok) {
    let detail = '';
    try { detail = (await r.json()).message || ''; } catch { /* no body */ }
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
  held = token;
  session.drop(KEY_TOKEN);
  store.drop(KEY_TOKEN);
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

/* Repositories for the write page's project list. Only what a post needs is kept. */
const repoInfo = (r) => ({ name: r.name, url: r.html_url, private: Boolean(r.private), created: r.created_at || '' });
const mine = (r) => r && r.owner && r.owner.login.toLowerCase() === OWNER.toLowerCase();
/* The account's own settings repositories are not projects. Forks are: course labs often start as one. */
const SETTINGS = new Set(['.github', OWNER.toLowerCase()]);

/* The owner's newest repositories, newest first. Public ones come from the account's public list;
   private ones show up too when the token was given access to them. With only the two settings
   repositories left out, one page of 30 always holds seven when the account has that many. */
export async function newestRepos(token, n = 7) {
  const asked = await Promise.allSettled([
    gh(token, `/users/${OWNER}/repos?type=owner&sort=created&direction=desc&per_page=30`),
    gh(token, '/user/repos?affiliation=owner&sort=created&direction=desc&per_page=30'),
  ]);
  if (asked.every((a) => a.status === 'rejected')) throw asked[0].reason;
  const found = new Map();
  asked.forEach((a) => {
    if (a.status !== 'fulfilled' || !Array.isArray(a.value)) return;
    a.value.forEach((r) => {
      if (mine(r) && !SETTINGS.has(r.name.toLowerCase()) && !found.has(r.name)) found.set(r.name, repoInfo(r));
    });
  });
  return [...found.values()].sort((a, b) => b.created.localeCompare(a.created)).slice(0, n);
}

/* One of the owner's repositories by name, or null when there is none this token can see. */
export async function findRepo(token, name) {
  try { const r = await gh(token, `/repos/${OWNER}/${encodeURIComponent(name)}`); return mine(r) ? repoInfo(r) : null; }
  catch (e) { if (e.status === 404 || e.status === 403) return null; throw e; }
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
  /* A project slug from the Projects page stays bare; any other name is quoted, so colons and quotes are safe. */
  if (post.project) head.push(`project: ${/^[a-z0-9-]+$/.test(post.project) ? post.project : JSON.stringify(post.project)}`);
  if (post.repo) head.push(`repo: ${post.repo}`);
  if (post.summary) head.push(`summary: ${JSON.stringify(post.summary)}`);
  const file = head.concat('---', '', body.trim(), '').join('\n');
  add.unshift({ path: `content/posts/${post.slug}.md`, content: file });
  return { add, images, body: body.trim() };
}
