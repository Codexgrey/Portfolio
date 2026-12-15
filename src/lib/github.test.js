import { postFiles, commit, unlock, getToken, isOwner, lock } from './github';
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

describe('parsePost', () => {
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
