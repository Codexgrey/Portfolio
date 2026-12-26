import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import App from './App';
import site from './content/site';
import { parse } from './lib/router';
import { findPost, allPosts } from './lib/posts';
import { nextMode } from './components/Layout';
import { resume, lock } from './lib/github';
import { FEATURED_MAX, GROUPS, projectsOf } from './lib/work';

function at(hash) {
  window.location.hash = hash;
  return render(<App />);
}

/* A tab the owner unlocked, as a reload hands it the token. */
const unlockedTab = () => { sessionStorage.setItem('pf-gh-token', JSON.stringify('tok')); resume('reload'); };

/* How a link is written in a "now" text in site.js: [text](address). */
const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;

test('the home page leads with the name and the role', () => {
  at('');
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Collins Ovuakporaye');
  expect(document.title).toBe('Codexgrey');
});

/* These two read the Now list from site.js, so its texts can change without changing a test. */
test('Now shows each line from site.js after the local time, with its links', () => {
  at('');
  const rows = [...document.querySelectorAll('#now-h + dl > div')];
  expect(rows.map((r) => r.querySelector('dt').textContent)).toEqual(['Local time', ...site.now.map((n) => n.label)]);
  site.now.forEach((n, i) => {
    const dd = rows[i + 1].querySelector('dd');
    expect(dd.textContent, n.label).toBe(n.text.replace(LINK, '$1'));
    const links = [...dd.querySelectorAll('a')].map((a) => [a.textContent, a.getAttribute('href'), a.classList.contains('ext')]);
    expect(links, n.label).toEqual([...n.text.matchAll(LINK)].map(([, text, to]) => [text, to, !to.startsWith('#')]));
  });
});

test('each Now line has a label and a text, and every link in it goes somewhere', () => {
  expect(site.now.length).toBeGreaterThan(0);
  site.now.forEach((n) => {
    expect(n.label.trim(), 'a label').not.toBe('');
    expect(n.text.trim(), n.label).not.toBe('');
    for (const [, text, to] of n.text.matchAll(LINK)) {
      if (to.startsWith('#')) expect(parse(to, findPost).name, `${n.label}: [${text}](${to}) is not a page of the site`).not.toBe('notFound');
      else expect(to, `${n.label}: [${text}](${to}) must start with https://`).toMatch(/^https:\/\/[^\s"'<>]+$/);
    }
  });
});

test('visitors do not see the write button; the owner does', () => {
  const { unmount } = at('#writing');
  expect(screen.queryByRole('link', { name: 'Write a post' })).toBeNull();
  unmount();
  unlockedTab();
  try {
    at('#writing');
    expect(screen.getByRole('link', { name: 'Write a post' }).getAttribute('href')).toBe('#write');
  } finally {
    /* setupTests.js also clears storage before every test; this keeps the test whole on its own. */
    lock();
  }
});

test('the writing page lists every post under a heading for its year', () => {
  at('#writing');
  const years = [...new Set(allPosts().map((p) => p.date.slice(0, 4)))];
  expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(years);
  for (const y of years) {
    const section = screen.getByRole('region', { name: y });
    const titles = [...section.querySelectorAll('h3')].map((h) => h.textContent);
    expect(titles).toEqual(allPosts().filter((p) => p.date.startsWith(y)).map((p) => p.title));
    /* Under its year heading, a date leaves the year out. */
    for (const t of section.querySelectorAll('time')) expect(t.textContent).not.toMatch(/\d{4}/);
  }
});

test('the write page asks a visitor for a token and shows no editor', () => {
  at('#write');
  expect(screen.getByLabelText('GitHub token')).toBeTruthy();
  expect(screen.queryByLabelText('Title')).toBeNull();
});

test('a post page renders its Markdown', () => {
  at('#writing/ci-workflow-for-a-flask-service');
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('The CI workflow behind my Flask counter service');
  expect(screen.getByRole('img', { name: /Diagram of the CI workflow/ }).getAttribute('src')).toMatch(/^\/(Portfolio\/)?posts\/ci-workflow-for-a-flask-service\/ci-workflow\.svg$/);
});

test('an unknown address gets the 404 page', () => {
  at('#nope');
  expect(document.title).toMatch(/^Not found/);
});

test('a post about a project ends with a link to its code', () => {
  at('#writing/ci-workflow-for-a-flask-service');
  expect(screen.getByRole('link', { name: /Source on GitHub/ }).getAttribute('href')).toBe('https://github.com/Codexgrey/ci-cd-final-project');
});

test('a post about several repositories links to each by name', () => {
  at('#writing/letting-snyk-pick-the-base-image');
  expect(screen.getByRole('link', { name: /^graphy_server on GitHub/ }).getAttribute('href')).toBe('https://github.com/Codexgrey/graphy_server');
  expect(screen.getByRole('link', { name: /^fgxgm-SecurityCheckSample on GitHub/ }).getAttribute('href')).toBe('https://github.com/Codexgrey/fgxgm-SecurityCheckSample');
  expect(screen.queryByRole('link', { name: /Source on GitHub/ })).toBeNull();
});

test('every post ends with a link to its code', () => {
  for (const p of allPosts()) {
    at('#writing/' + p.slug);
    expect(document.querySelectorAll('.links a[href^="https://github.com/Codexgrey/"]').length).toBeGreaterThan(0);
    cleanup();
  }
});

test('the owner picks a project from their newest repositories, or types one', async () => {
  const repo = (name, created, priv = false) => ({ name, html_url: `https://github.com/Codexgrey/${name}`, private: priv, fork: false, created_at: created, owner: { login: 'Codexgrey' } });
  vi.stubGlobal('fetch', vi.fn(async (url) => ({
    ok: true, status: 200,
    json: async () => (url.includes('/users/') ? [repo('public-one', '2026-12-01T00:00:00Z')] : [repo('private-one', '2026-12-10T00:00:00Z', true)]),
  })));
  unlockedTab();
  try {
    at('#write');
    const select = screen.getByLabelText('Project');
    await screen.findByRole('option', { name: 'private-one (private)' });
    expect([...select.options].map((o) => o.textContent)).toEqual(['Not about one project', 'private-one (private)', 'public-one', 'Another project…']);
    expect(screen.queryByLabelText('Project name')).toBeNull();
    fireEvent.change(select, { target: { value: 'repo:public-one' } });
    expect(screen.getByText('Public, so the post ends with a link to it.')).toBeTruthy();
    fireEvent.change(select, { target: { value: 'other' } });
    expect(screen.getByLabelText('Project name')).toBeTruthy();
  } finally {
    lock();
    vi.unstubAllGlobals();
  }
});

test('other pages put their own name before Codexgrey in the tab', () => {
  at('#projects');
  expect(document.title).toBe('Projects | Codexgrey');
});

/* The project titles listed under a heading. */
const titlesUnder = (headingId) => [...document.getElementById(headingId).closest('section').querySelectorAll('h3')].map((h) => h.textContent);
const title = (slug) => site.projects.find((p) => p.slug === slug).title;

test('Selected projects leads with the capstone, shows at most its maximum, and links to the rest', () => {
  at('');
  const shown = titlesUnder('work-h');
  expect(shown[0]).toBe(title('devops-capstone'));
  expect(shown).not.toContain(title('cloud-automation'));
  expect(shown.length).toBeLessThanOrEqual(FEATURED_MAX);
  const all = screen.queryByRole('link', { name: `All ${site.projects.length} projects` });
  if (site.projects.length > FEATURED_MAX) expect(all.getAttribute('href')).toBe('#projects');
  else expect(all).toBeNull();
});

test('each Projects group shows up to its maximum, with a link to all of them only when it has more', () => {
  at('#projects');
  for (const g of GROUPS) {
    const list = projectsOf(g.kind);
    expect(titlesUnder(g.kind + '-h'), g.title).toEqual(list.slice(0, g.max).map((p) => p.title));
    const link = document.getElementById(g.kind + '-h').closest('section').querySelector('a.go');
    if (list.length > g.max) {
      expect(link.textContent).toBe(`All ${list.length} projects`);
      expect(link.getAttribute('href')).toBe('#projects/' + g.slug);
    } else expect(link, g.title).toBeNull();
  }
});

test('Operations and automation leads with the capstone and moves the AWS and Azure scripts behind its link', () => {
  at('#projects');
  const shown = titlesUnder('ops-h');
  expect(shown[0]).toBe(title('devops-capstone'));
  expect(shown).not.toContain(title('cloud-automation'));
});

test('a group page lists every project in the group', () => {
  for (const g of GROUPS) {
    at('#projects/' + g.slug);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(g.title);
    expect(document.title).toBe(`${g.title} | Codexgrey`);
    expect([...document.querySelectorAll('main h3')].map((h) => h.textContent)).toEqual(projectsOf(g.kind).map((p) => p.title));
    cleanup();
  }
});

test('the capstone post links to the capstone project, and the project lists the post', () => {
  at('#writing/an-accounts-service-from-stories-to-openshift');
  expect(screen.getByRole('link', { name: title('devops-capstone') }).getAttribute('href')).toBe('#projects/devops-capstone');
  cleanup();
  at('#projects/devops-capstone');
  expect(screen.getByRole('link', { name: 'My DevOps capstone, from user stories to OpenShift' })).toBeTruthy();
});

test('the navigation and footer say Projects, and the page they open is Projects', () => {
  at('');
  const nav = screen.getByRole('navigation', { name: 'Main' });
  expect([...nav.querySelectorAll('a')].map((a) => a.textContent)).toEqual(['Projects', 'Writing', 'About']);
  expect(nav.querySelector('a').getAttribute('href')).toBe('#projects');
  expect(screen.getByRole('link', { name: 'projects/' }).getAttribute('href')).toBe('#projects');
  expect(screen.getByRole('heading', { name: 'Selected projects' })).toBeTruthy();
  cleanup();
  at('#projects');
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Projects');
});

test('a project page shows its path under projects in the breadcrumbs', () => {
  at('#projects/devops-capstone');
  const crumbs = screen.getByRole('navigation', { name: 'Breadcrumb' });
  expect(crumbs.textContent).toContain('projects/devops-capstone');
  expect(crumbs.querySelector('a[aria-label="Projects"]').getAttribute('href')).toBe('#projects');
});

test.each([
  ['#work', 'Projects'],
  ['#work/devops-capstone', title('devops-capstone')],
  ['#work/operations', 'Operations and automation'],
])('the older address %s still opens its page', (hash, heading) => {
  at(hash);
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(heading);
});

test('the Now section says what is being built, linked to the live project', () => {
  at('');
  const building = [...document.querySelectorAll('dt')].find((d) => d.textContent === 'Building').nextElementSibling;
  expect(building.textContent).toContain('Threadnought');
  expect(building.querySelector('a').getAttribute('href')).toBe(site.projects.find((p) => p.slug === 'threadnought').live);
});

describe('the theme button', () => {
  /* A device set to dark or light, as prefers-color-scheme reports it. */
  const device = (dark) => vi.stubGlobal('matchMedia', (q) => ({
    matches: dark && q.includes('dark'), addEventListener() {}, removeEventListener() {},
  }));
  afterEach(() => { vi.unstubAllGlobals(); });
  const button = () => screen.getByRole('button', { name: /^Theme/ });
  const attr = () => document.documentElement.getAttribute('data-theme');
  const stored = () => localStorage.length + sessionStorage.length;
  /* What a reload leaves: storage as it was, and a new page with no theme on it. */
  const reload = (view, hash = '') => {
    view.unmount();
    document.documentElement.removeAttribute('data-theme');
    return at(hash);
  };

  test.each([['light', 'dark'], ['dark', 'light']])(
    'on a %s device it goes to %s, then back to following the device, saving nothing',
    (mine, other) => {
      device(mine === 'dark');
      at('');
      expect(button().getAttribute('aria-label')).toBe(`Theme follows your device. Switch to ${other}`);
      expect(attr()).toBe(null);

      fireEvent.click(button());
      expect(attr()).toBe(other);
      expect(button().getAttribute('aria-label')).toBe(`Theme: ${other}. Switch back to following your device`);

      fireEvent.click(button());
      expect(attr()).toBe(null);
      expect(button().getAttribute('aria-label')).toBe(`Theme follows your device. Switch to ${other}`);
      expect(stored()).toBe(0);
    },
  );

  test('a reload goes back to the device’s theme, even after switching to the other one', () => {
    device(false);
    const view = at('');
    fireEvent.click(button());
    expect(attr()).toBe('dark');
    expect(stored()).toBe(0);

    reload(view);
    expect(attr()).toBe(null);
    expect(button().getAttribute('aria-label')).toBe('Theme follows your device. Switch to dark');
  });

  test('the other theme stays while moving between pages', () => {
    device(false);
    const view = at('');
    fireEvent.click(button());
    view.unmount();
    at('#projects');
    expect(attr()).toBe('dark');
    expect(button().getAttribute('aria-label')).toBe('Theme: dark. Switch back to following your device');
  });

  test('a theme the older buttons saved is wiped and not used', () => {
    device(false);
    localStorage.setItem('pf-theme', JSON.stringify('dark'));
    at('');
    expect(button().getAttribute('aria-label')).toBe('Theme follows your device. Switch to dark');
    expect(localStorage.getItem('pf-theme')).toBe(null);
  });
});

/* Every press shows the other theme. The last two rows: a theme chosen when the device was
   the other way round, which the device has since switched to. */
test.each([
  ['auto', 'light', 'dark'], ['auto', 'dark', 'light'],
  ['dark', 'light', 'auto'], ['light', 'dark', 'auto'],
  ['dark', 'dark', 'light'], ['light', 'light', 'dark'],
])('the theme button goes from %s on a %s device to %s', (mode, dev, next) => {
  expect(nextMode(mode, dev)).toBe(next);
});
