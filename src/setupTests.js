import { lock } from './lib/github';

/* jsdom has no layout, so scrolling is a no-op here. */
window.scrollTo = () => {};
Element.prototype.scrollIntoView = function () {};

/* Every test starts with empty storage, no theme chosen and no token held in memory. */
beforeEach(() => {
  localStorage.clear(); sessionStorage.clear(); window.location.hash = '';
  document.documentElement.removeAttribute('data-theme');
  lock();
});
