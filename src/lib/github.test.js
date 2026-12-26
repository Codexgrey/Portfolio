import { postFiles, commit, unlock, getToken, isOwner, lock, resume, newestRepos, findRepo } from './github';
import { parsePost } from '../../scripts/build-posts';

const pic = (type) => ({ src: `data:image/${type};base64,QUJD`, w: 1600, h: 900 });

describe('postFiles', () => {
  const post = {
    slug: 'a-post', title: 'Quotes "and": colons', date: '2026-12-15', project: 'ci-cd-pipeline',
    summary: 'One line, with "quotes".',
    body: 'Intro.\n\n![First](local:p1 "Cap")\n\n![Second](local:p2)\n\n![Gone](local:missing)\n',
  };

  test('each draft picture becomes a numbered file under public/posts', () => {
    const { add, images, body } = postFiles(post, { p1: pic('webp'), p2: pic('jpeg') });
    expect(add.map((f) => f.path)).toEqual(['content/posts/a-post.md', 'public/posts/a-post/1.webp', 'public/posts/a-post/2.jpg']);
    expect(add[1]).toMatchObject({ content: 'QUJD', base64: true });
    expect(Object.keys(images)).toEqual(['posts/a-post/1.webp', 'posts/a-post/2.jpg']);
    expect(body).toContain('![First](posts/a-post/1.webp =1600x900 "Cap")');
    expect(body).toContain('![Second](posts/a-post/2.jpg =1600x900)');
    expect(body).toContain('![Gone](local:missing)');
  });

  test('the committed file reads back the same through the build script', () => {
    const { add, body } = postFiles(post, { p1: pic('webp'), p2: pic('jpeg') });
    expect(parsePost(add[0].content, 'a-post.md')).toEqual({
      slug: 'a-post', title: post.title, date: post.date, project: post.project, summary: post.summary, body,
    });
  });
});

describe('postFiles with a project that is not on the Projects page', () => {
  test('quotes the name, adds the repository link, and reads back the same', () => {
    const post = { slug: 'b', title: 'T', date: '2026-12-15', project: 'capstone_RAG: part 2', repo: 'https://github.com/Codexgrey/capstone_RAG', summary: '', body: 'Some words here for the body.' };
    const { add } = postFiles(post, {});
    expect(add[0].content).toContain('project: "capstone_RAG: part 2"\nrepo: https://github.com/Codexgrey/capstone_RAG\n');
    expect(parsePost(add[0].content, 'b.md')).toMatchObject({ project: 'capstone_RAG: part 2', repo: 'https://github.com/Codexgrey/capstone_RAG' });
  });

  test('writes no repo line for a private repository or a typed name', () => {
    const { add } = postFiles({ slug: 'c', title: 'T', date: '2026-12-15', project: 'secret-thing', repo: '', summary: '', body: 'x' }, {});
    expect(add[0].content).toContain('project: secret-thing\n');
    expect(add[0].content).not.toContain('repo:');
  });
});

describe('parsePost', () => {
  test('only links to a repository on GitHub', () => {
    const head = (repo) => `---\ntitle: "T"\ndate: 2026-01-01\nrepo: ${repo}\n---\nx`;
    expect(parsePost(head('https://github.com/Codexgrey/my.repo_1'), 'a.md').repo).toBe('https://github.com/Codexgrey/my.repo_1');
    ['javascript:alert(1)', 'http://github.com/Codexgrey/x', 'https://evil.example/Codexgrey/x', 'https://github.com/Codexgrey/x/issues', '"https://github.com/a/b onclick=x"']
      .forEach((bad) => expect(() => parsePost(head(bad), 'a.md')).toThrow(/repo must be/));
  });

  test('several repositories are separated by commas, and each must be on GitHub', () => {
    const head = (repo) => `---\ntitle: "T"\ndate: 2026-01-01\nrepo: ${repo}\n---\nx`;
    const post = parsePost(head('https://github.com/Codexgrey/a, https://github.com/Codexgrey/b'), 'a.md');
    expect(post.repo).toBe('https://github.com/Codexgrey/a');
    expect(post.repos).toEqual(['https://github.com/Codexgrey/a', 'https://github.com/Codexgrey/b']);
    expect(parsePost(head('https://github.com/Codexgrey/a'), 'a.md').repos).toBeUndefined();
    expect(() => parsePost(head('https://github.com/Codexgrey/a, javascript:alert(1)'), 'a.md')).toThrow(/repo must be/);
  });

  test('rejects a post without a title or date', () => {
    expect(() => parsePost('---\ndate: 2026-01-01\n---\nx', 'a.md')).toThrow(/title/);
    expect(() => parsePost('---\ntitle: "T"\n---\nx', 'a.md')).toThrow(/date/);
    expect(() => parsePost('no header', 'a.md')).toThrow(/header/);
    expect(() => parsePost('---\ntitle: "T"\ndate: 2026-01-01\n---\nx', 'Bad Name.md')).toThrow(/file names/);
  });
});

/* A fake api.github.com: answers by method and path, and records every call. */
function fakeGitHub(routes) {
  const calls = [];
  vi.stubGlobal('fetch', vi.fn(async (url, opts = {}) => {
    const method = opts.method || 'GET';
    const path = url.replace('https://api.github.com', '');
    calls.push({ method, path, body: opts.body ? JSON.parse(opts.body) : undefined, auth: opts.headers.Authorization });
    const hit = routes[`${method} ${path}`];
    const [status, json] = typeof hit === 'function' ? hit(calls) : hit || [404, { message: 'Not Found' }];
    return { ok: status < 300, status, json: async () => json };
  }));
  return calls;
}

const R = '/repos/Codexgrey/Portfolio';

describe('unlock', () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  test('keeps a token that can push to the repository', async () => {
    fakeGitHub({ [`GET ${R}`]: [200, { default_branch: 'master', permissions: { push: true } }] });
    expect(isOwner()).toBe(false);
    await unlock('  tok  ');
    expect(getToken()).toBe('tok');
    expect(isOwner()).toBe(true);
    lock();
    expect(isOwner()).toBe(false);
  });

  test.each([
    [401, /didn’t accept/],
    [404, /can’t see Codexgrey\/Portfolio/],
  ])('explains a %s', async (status, msg) => {
    fakeGitHub({ [`GET ${R}`]: [status, { message: 'x' }] });
    await expect(unlock('tok')).rejects.toThrow(msg);
    expect(isOwner()).toBe(false);
  });

  test('refuses a read-only token', async () => {
    fakeGitHub({ [`GET ${R}`]: [200, { default_branch: 'master', permissions: { push: false } }] });
    await expect(unlock('tok')).rejects.toThrow(/Read and write/);
    expect(isOwner()).toBe(false);
  });
});

describe('the token stays in one tab', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  const inSession = () => sessionStorage.getItem('pf-gh-token');
  const inLocal = () => localStorage.getItem('pf-gh-token');
  const unlocked = async () => {
    fakeGitHub({ [`GET ${R}`]: [200, { default_branch: 'master', permissions: { push: true } }] });
    await unlock('tok');
  };
  /* The page unloading, then the next page load in the same tab. */
  const leave = (persisted = false) => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted }));

  test('unlocked, it is held in memory and in no storage a copied tab could start with', async () => {
    await unlocked();
    expect(getToken()).toBe('tok');
    expect([inSession(), inLocal()]).toEqual([null, null]);
  });

  test('a reload keeps it: handed over as the page unloads, taken straight back out', async () => {
    await unlocked();
    leave();
    expect(JSON.parse(inSession())).toBe('tok');
    resume('reload');
    expect(getToken()).toBe('tok');
    expect(inSession()).toBeNull();
  });

  test.each(['navigate', 'back_forward', ''])('a %s load drops a handed-over token, so a new, copied or restored tab gets none', async (type) => {
    await unlocked();
    leave();
    resume(type);
    expect(getToken()).toBe('');
    expect(inSession()).toBeNull();
  });

  test('a tab opened from an unlocked one starts with a copy of its sessionStorage, and finds no token there', async () => {
    await unlocked();
    const copy = { ...sessionStorage };
    expect(copy['pf-gh-token']).toBeUndefined();
  });

  test('back from the back-forward cache, the handover is taken out of storage again', async () => {
    await unlocked();
    leave(true);
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    expect(getToken()).toBe('tok');
    expect(inSession()).toBeNull();
  });

  test('a token an earlier version kept in localStorage moves to this tab once and is wiped there', () => {
    localStorage.setItem('pf-gh-token', JSON.stringify('old'));
    resume('navigate');
    expect(getToken()).toBe('old');
    expect([inSession(), inLocal()]).toEqual([null, null]);
    resume('navigate');
    expect(getToken()).toBe('');
  });

  test('locking forgets it everywhere', async () => {
    await unlocked();
    leave();
    localStorage.setItem('pf-gh-token', JSON.stringify('old'));
    lock();
    expect([getToken(), isOwner(), inSession(), inLocal()]).toEqual(['', false, null, null]);
  });
});

describe('commit', () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  const routes = (refAnswers) => ({
    [`GET ${R}`]: [200, { default_branch: 'master' }],
    [`GET ${R}/git/ref/heads/master`]: (calls) => [200, { object: { sha: calls.filter((c) => c.path.endsWith('/ref/heads/master')).length === 1 ? 'tip1' : 'tip2' } }],
    [`GET ${R}/git/commits/tip1`]: [200, { sha: 'tip1', tree: { sha: 'tree1' } }],
    [`GET ${R}/git/commits/tip2`]: [200, { sha: 'tip2', tree: { sha: 'tree2' } }],
    [`POST ${R}/git/blobs`]: [201, { sha: 'blob' }],
    [`POST ${R}/git/trees`]: [201, { sha: 'newtree' }],
    [`POST ${R}/git/commits`]: [201, { sha: 'made', html_url: 'https://github.com/c' }],
    [`PATCH ${R}/git/refs/heads/master`]: refAnswers,
  });

  test('adds and removes files in one commit on the default branch', async () => {
    const calls = fakeGitHub(routes([200, {}]));
    const url = await commit('tok', {
      message: 'Publish “A post”',
      add: [{ path: 'content/posts/a.md', content: 'x' }, { path: 'public/posts/a/1.webp', content: 'QUJD', base64: true }],
      remove: ['public/posts/old/1.jpg'],
    });
    expect(url).toBe('https://github.com/c');
    expect(calls.every((c) => c.auth === 'Bearer tok')).toBe(true);
    const blobs = calls.filter((c) => c.path.endsWith('/git/blobs')).map((c) => c.body.encoding);
    expect(blobs).toEqual(['utf-8', 'base64']);
    const tree = calls.find((c) => c.path.endsWith('/git/trees')).body;
    expect(tree.base_tree).toBe('tree1');
    expect(tree.tree).toContainEqual({ path: 'public/posts/old/1.jpg', mode: '100644', type: 'blob', sha: null });
    const patch = calls.find((c) => c.method === 'PATCH').body;
    expect(patch).toEqual({ sha: 'made', force: false });
  });

  test('starts again from the new tip once if the branch moved', async () => {
    const calls = fakeGitHub(routes((c) => (c.filter((x) => x.method === 'PATCH').length === 1 ? [422, { message: 'Update is not a fast forward' }] : [200, {}])));
    await commit('tok', { message: 'm', add: [{ path: 'a', content: 'x' }] });
    const parents = calls.filter((c) => c.method === 'POST' && c.path.endsWith('/git/commits')).map((c) => c.body.parents[0]);
    expect(parents).toEqual(['tip1', 'tip2']);
  });

  test('gives up after the second refusal', async () => {
    fakeGitHub(routes([422, { message: 'Update is not a fast forward' }]));
    await expect(commit('tok', { message: 'm', add: [{ path: 'a', content: 'x' }] })).rejects.toThrow(/fast forward/);
  });
});

describe('newestRepos', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  const PUB = 'GET /users/Codexgrey/repos?type=owner&sort=created&direction=desc&per_page=30';
  const ALL = 'GET /user/repos?affiliation=owner&sort=created&direction=desc&per_page=30';
  const repo = (name, created, more = {}) => ({ name, html_url: `https://github.com/Codexgrey/${name}`, private: false, fork: false, created_at: created, owner: { login: 'Codexgrey' }, ...more });

  test('puts public and private repositories together, forks included, newest first, seven at most', async () => {
    const pub = ['a', 'b', 'c', 'd', 'e', 'f'].map((n, i) => repo(n, `2026-0${i + 1}-01T00:00:00Z`));
    fakeGitHub({
      [PUB]: [200, [...pub, repo('.github', '2026-12-15T00:00:00Z'), repo('Codexgrey', '2026-12-14T00:00:00Z'), repo('forked', '2026-12-13T00:00:00Z', { fork: true })]],
      [ALL]: [200, [repo('hidden', '2026-11-01T00:00:00Z', { private: true }), repo('f', '2026-06-01T00:00:00Z'), repo('theirs', '2026-12-01T00:00:00Z', { owner: { login: 'someone' } })]],
    });
    const list = await newestRepos('tok');
    expect(list.map((r) => r.name)).toEqual(['forked', 'hidden', 'f', 'e', 'd', 'c', 'b']);
    expect(list[1]).toEqual({ name: 'hidden', url: 'https://github.com/Codexgrey/hidden', private: true, created: '2026-11-01T00:00:00Z' });
  });

  test('still lists the public ones when the token can only see this site', async () => {
    fakeGitHub({ [PUB]: [200, [repo('a', '2026-01-01T00:00:00Z')]], [ALL]: [403, { message: 'Resource not accessible' }] });
    expect((await newestRepos('tok')).map((r) => r.name)).toEqual(['a']);
  });

  test('fails when GitHub answers neither list', async () => {
    fakeGitHub({});
    await expect(newestRepos('tok')).rejects.toThrow();
  });

  test('findRepo gives null for a repository that is not there', async () => {
    fakeGitHub({ 'GET /repos/Codexgrey/real': [200, repo('real', '2026-01-01T00:00:00Z')] });
    expect(await findRepo('tok', 'nope')).toBeNull();
    expect((await findRepo('tok', 'real')).url).toBe('https://github.com/Codexgrey/real');
  });
});
