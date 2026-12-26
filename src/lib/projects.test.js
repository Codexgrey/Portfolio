import { postProject, repoName, fromRepo, resolveProject } from './projects';

const repo = (name, priv = false) => ({ name, url: `https://github.com/Codexgrey/${name}`, private: priv, created: '' });

describe('postProject', () => {
  test('a listed project links to its page and its code', () => {
    expect(postProject({ project: 'ci-cd-pipeline' })).toEqual({
      name: 'CI/CD pipeline for a Flask service', page: 'ci-cd-pipeline', repos: ['https://github.com/Codexgrey/ci-cd-final-project'],
    });
  });

  test('any other project shows its name, and its code only from a valid link', () => {
    expect(postProject({ project: 'capstone', repo: 'https://github.com/Codexgrey/capstone' })).toEqual({ name: 'capstone', page: '', repos: ['https://github.com/Codexgrey/capstone'] });
    expect(postProject({ project: 'capstone', repo: 'javascript:alert(1)' }).repos).toEqual([]);
    expect(postProject({ project: '' })).toBeNull();
  });

  test('a post can link to several repositories: its own first, then the listed project’s, each once', () => {
    const lab = 'https://github.com/Codexgrey/wtecc-CICD_PracticeCode';
    expect(postProject({ project: 'ci-cd-pipeline', repo: lab }).repos).toEqual([lab, 'https://github.com/Codexgrey/ci-cd-final-project']);
    expect(postProject({ project: 'ci-cd-pipeline', repo: 'https://github.com/Codexgrey/CI-CD-final-project' }).repos).toEqual(['https://github.com/Codexgrey/CI-CD-final-project']);
    const two = ['https://github.com/Codexgrey/graphy_server', 'https://github.com/Codexgrey/fgxgm-SecurityCheckSample'];
    expect(postProject({ project: 'Application security labs', repo: two[0], repos: two }).repos).toEqual(two);
    expect(repoName(two[1])).toBe('fgxgm-SecurityCheckSample');
  });
});

describe('fromRepo', () => {
  test('a repository that is on the Projects page is saved by its slug', () => {
    expect(fromRepo(repo('ci-cd-final-project'))).toEqual({ project: 'ci-cd-pipeline', repo: '' });
  });
  test('a public repository is linked and a private one is only named', () => {
    expect(fromRepo(repo('new-thing'))).toEqual({ project: 'new-thing', repo: 'https://github.com/Codexgrey/new-thing' });
    expect(fromRepo(repo('secret', true))).toEqual({ project: 'secret', repo: '' });
  });
});

describe('resolveProject', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  const listed = [repo('new-thing'), repo('secret', true)];

  test('nothing chosen, or a listed repository', async () => {
    expect(await resolveProject('', '', listed, 'tok')).toEqual({ project: '', repo: '' });
    expect(await resolveProject('repo:secret', '', listed, 'tok')).toEqual({ project: 'secret', repo: '' });
  });

  test('a typed name matching a listed project uses its slug', async () => {
    expect(await resolveProject('other', '  aws and azure automation scripts ', listed, 'tok')).toEqual({ project: 'cloud-automation', repo: '' });
  });

  test('a typed name that is a public repository gets its link; anything else is just the name', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url) => (url.endsWith('/repos/Codexgrey/Older-Repo')
      ? { ok: true, status: 200, json: async () => ({ name: 'Older-Repo', html_url: 'https://github.com/Codexgrey/Older-Repo', private: false, owner: { login: 'Codexgrey' } }) }
      : { ok: false, status: 404, json: async () => ({ message: 'Not Found' }) })));
    expect(await resolveProject('other', 'Older-Repo', listed, 'tok')).toEqual({ project: 'Older-Repo', repo: 'https://github.com/Codexgrey/Older-Repo' });
    expect(await resolveProject('other', 'not-a-repo', listed, 'tok')).toEqual({ project: 'not-a-repo', repo: '' });
    expect(await resolveProject('other', 'My side project: v2', listed, 'tok')).toEqual({ project: 'My side project: v2', repo: '' });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test('if GitHub can’t be reached, the typed name is still saved', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline'); }));
    expect(await resolveProject('other', 'some-repo', [], 'tok')).toEqual({ project: 'some-repo', repo: '' });
  });
});
