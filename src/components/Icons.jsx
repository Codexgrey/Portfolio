/* One stroke icon family, 1.8px at 20px, matching the text beside it. */
export const House = () => (
  <svg className="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M2.75 9.75 10 3.5l7.25 6.25M4.75 8.25v8.25h10.5V8.25M8.25 16.5v-4.25h3.5v4.25" /></svg>
);

export const Clock = () => (
  <svg className="i" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.5" /><path d="M10 6v4l2.5 2" /></svg>
);

/* The theme button shows its mode: a half-filled circle while it follows the device, a sun for
   light, a moon for dark. */
export const ThemeIcon = ({ mode = 'auto' }) => (
  <svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    {mode === 'light' ? (
      <><circle cx="10" cy="10" r="3.75" /><path d="M10 1.75v1.75M10 16.5v1.75M1.75 10h1.75M16.5 10h1.75M4.17 4.17l1.24 1.24M14.59 14.59l1.24 1.24M4.17 15.83l1.24-1.24M14.59 5.41l1.24-1.24" /></>
    ) : mode === 'dark' ? (
      <path d="M16.75 12.4A7 7 0 0 1 7.6 3.25a7 7 0 1 0 9.15 9.15z" />
    ) : (
      <><circle cx="10" cy="10" r="8.25" /><path d="M10 1.75a8.25 8.25 0 0 1 0 16.5z" fill="currentColor" stroke="none" /></>
    )}
  </svg>
);

const STAGE = {
  push: 'M11 18V5M6 10l5-5 5 5',
  lint: 'M4 6h14M4 11h10M4 16h7M15 15l2 2 4-4',
  test: 'M5 12l4 4 9-9',
  build: 'M4 8l7-4 7 4v8l-7 4-7-4zM4 8l7 4 7-4M11 12v8',
  serve: 'M3 11h4l2-5 4 10 2-5h4',
  fail: 'M6 6l10 10M16 6L6 16',
};

export const Stage = ({ name }) => (
  <svg viewBox="0 0 22 22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={STAGE[name]} /></svg>
);
