import { render, screen } from '@testing-library/react';
import App from './App';

function at(hash) {
  window.location.hash = hash;
  return render(<App />);
}

test('the home page leads with the name and the role', () => {
  at('');
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Collins Ovuakporaye');
  expect(document.title).toBe('Collins Ovuakporaye, DevOps and software engineer');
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
