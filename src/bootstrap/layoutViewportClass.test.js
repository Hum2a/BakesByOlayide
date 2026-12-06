import { syncLayoutViewportNarrow } from './layoutViewportClass';

function setWidth(width) {
  window.innerWidth = width;
  Object.defineProperty(document.documentElement, 'clientWidth', {
    configurable: true,
    get: () => width,
  });
  window.matchMedia = (query) => ({
    matches: /max-width:\s*900px/.test(query) && width <= 900,
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  });
}

describe('syncLayoutViewportNarrow', () => {
  afterEach(() => {
    document.documentElement.classList.remove('layout-narrow');
    delete window.visualViewport;
  });

  it('marks a phone-width viewport as narrow', () => {
    setWidth(390);
    syncLayoutViewportNarrow();
    expect(document.documentElement.classList.contains('layout-narrow')).toBe(true);
  });

  it('clears the class on a wide viewport', () => {
    document.documentElement.classList.add('layout-narrow');
    setWidth(1280);
    syncLayoutViewportNarrow();
    expect(document.documentElement.classList.contains('layout-narrow')).toBe(false);
  });

  it('uses the smaller visual viewport when the window width is the full desktop', () => {
    setWidth(1400);
    window.visualViewport = { width: 420, addEventListener() {}, removeEventListener() {} };
    syncLayoutViewportNarrow();
    expect(document.documentElement.classList.contains('layout-narrow')).toBe(true);
  });
});
