import { byYear } from './posts';
import { fmtDay } from './util';

const post = (slug, date) => ({ slug, date });

test('byYear groups posts under their year, newest year first, keeping their order', () => {
  const posts = [post('c', '2027-01-04'), post('b', '2026-12-23'), post('a', '2026-08-24')];
  expect(byYear(posts)).toEqual([
    ['2027', [posts[0]]],
    ['2026', [posts[1], posts[2]]],
  ]);
});

test('byYear gives nothing for no posts', () => {
  expect(byYear([])).toEqual([]);
});

test('fmtDay leaves the year out', () => {
  expect(fmtDay('2026-12-23')).toBe('23 Dec');
  expect(fmtDay('2027-01-04')).toBe('4 Jan');
});
