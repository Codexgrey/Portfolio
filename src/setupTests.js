/* jsdom has no layout, so scrolling is a no-op here. */
window.scrollTo = () => {};
Element.prototype.scrollIntoView = function () {};

beforeEach(() => {
  localStorage.clear(); sessionStorage.clear(); window.location.hash = '';
  document.documentElement.removeAttribute('data-theme');
});
