import '@testing-library/jest-dom';

/* jsdom has no layout, so scrolling is a no-op here. */
window.scrollTo = () => {};
Element.prototype.scrollIntoView = function () {};

beforeEach(() => { localStorage.clear(); window.location.hash = ''; });
