/* How many projects each list shows. A list with more than its maximum shows the first ones,
   in the order of src/content/site.js, and an "All N projects" link to the rest. */
import site from '../content/site';

/* Selected projects on the home page, in this order. Its link goes to the Projects page. */
export const FEATURED = ['devops-capstone', 'ci-cd-pipeline', 'product-catalog-tdd', 'rag-system', 'threadnought', 'slide-generator'];
export const FEATURED_MAX = 6;

/* The Projects page's groups. A group's link goes to its own page, #projects/<slug>, which lists them all. */
export const GROUPS = [
  { kind: 'ops', slug: 'operations', title: 'Operations and automation', max: 3 },
  { kind: 'dev', slug: 'applications', title: 'Applications', max: 6 },
];

export const projectsOf = (kind) => site.projects.filter((p) => p.kind === kind);
export const findGroup = (slug) => GROUPS.find((g) => g.slug === slug);
export const featured = () => FEATURED.map((s) => site.projects.find((p) => p.slug === s)).filter(Boolean).slice(0, FEATURED_MAX);
