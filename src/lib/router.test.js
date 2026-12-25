import { parse, section } from './router';
import site from '../content/site';
import { GROUPS } from './work';

const posts = { 'a-post': { slug: 'a-post', title: 'A post' } };
const find = (slug) => posts[slug];

test.each([
  ['', 'home'], ['#', 'home'], ['#home', 'home'], ['#/home', 'home'],
  ['#work', 'work'], ['#writing', 'writing'], ['#about', 'about'], ['#write', 'write'],
  ['#design', 'work'], ['#projects', 'work'], ['#blog', 'writing'],
  ['#work/ci-cd-pipeline', 'project'], ['#project-ci-cd-pipeline', 'project'],
  ['#work/operations', 'group'], ['#work/applications', 'group'],
  ['#writing/a-post', 'post'], ['#post-a-post', 'post'],
  ['#work/nothing-here', 'notFound'], ['#writing/nothing-here', 'notFound'], ['#nope', 'notFound'],
])('%s opens %s', (hash, name) => {
  expect(parse(hash, find).name).toBe(name);
});

test('#contact opens the about page at Get in touch', () => {
  expect(parse('#contact', find)).toMatchObject({ name: 'about', anchor: 'contact' });
});

test('an encoded hash still parses', () => {
  expect(parse('#writing%2Fa-post', find)).toMatchObject({ name: 'post', p: posts['a-post'] });
});

test('project and post pages mark their section in the navigation', () => {
  expect(section('project')).toBe('work');
  expect(section('group')).toBe('work');
  expect(section('post')).toBe('writing');
  expect(section('write')).toBe('writing');
  expect(section('notFound')).toBe('');
});

test('no project shares its address with a group of the Work page', () => {
  for (const g of GROUPS) expect(site.projects.map((p) => p.slug)).not.toContain(g.slug);
});
