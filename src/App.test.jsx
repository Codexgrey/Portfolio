import { render, screen, fireEvent } from '@testing-library/react';
import App from './App';

function at(hash) {
  window.location.hash = hash;
  return render(<App />);
}

test('the home page leads with the name and the role', () => {
  at('');
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Collins Ovuakporaye');
  expect(document.title).toBe('Codexgrey');
});

test('Now says what is being built', () => {
  at('');
  expect(screen.getByText(/My capstone project, course 15 of the/)).toBeTruthy();
});

test('visitors do not see the write button; the owner does', () => {
  const { unmount } = at('#writing');
  expect(screen.queryByRole('link', { name: 'Write a post' })).toBeNull();
  unmount();
  localStorage.setItem('pf-gh-token', JSON.stringify('tok'));
  try {
    at('#writing');
    expect(screen.getByRole('link', { name: 'Write a post' }).getAttribute('href')).toBe('#write');
  } finally {
    /* setupTests.js also clears storage before every test; this keeps the test whole on its own. */
    localStorage.removeItem('pf-gh-token');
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

test('the owner picks a project from their newest repositories, or types one', async () => {
  const repo = (name, created, priv = false) => ({ name, html_url: `https://github.com/Codexgrey/${name}`, private: priv, fork: false, created_at: created, owner: { login: 'Codexgrey' } });
  vi.stubGlobal('fetch', vi.fn(async (url) => ({
    ok: true, status: 200,
    json: async () => (url.includes('/users/') ? [repo('public-one', '2026-12-01T00:00:00Z')] : [repo('private-one', '2026-12-10T00:00:00Z', true)]),
  })));
  localStorage.setItem('pf-gh-token', JSON.stringify('tok'));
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
    localStorage.removeItem('pf-gh-token');
    vi.unstubAllGlobals();
  }
});

test('other pages put their own name before Codexgrey in the tab', () => {
  at('#work');
  expect(document.title).toBe('Work | Codexgrey');
});
