/* Reads content/posts/*.md and writes src/generated/posts.json, newest first.
   Runs before `start`, `build` and `test`, so a post committed from the write page
   is picked up by the next deploy without anything else to edit.

   A post starts with a small header:
     ---
     title: "The CI workflow behind my Flask counter service"
     date: 2026-11-20
     project: ci-cd-pipeline        (optional: a project slug from src/content/site.js, or any name)
     repo: https://github.com/Codexgrey/ci-cd-final-project   (optional, a public repository to link to;
                                                               several are separated by commas)
     summary: "One sentence for the post list."   (optional)
     ---
   Quoted values are read as JSON strings, so quotes and colons inside them are safe. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'content', 'posts');
const OUT = path.join(ROOT, 'src', 'generated', 'posts.json');
/* The same rule as REPO_URL in src/lib/projects.js: a post only links to a repository on GitHub. */
const REPO_URL = /^https:\/\/github\.com\/[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/;

/* Reads one post. `file` is its file name, which gives the slug and names it in errors. */
export function parsePost(text, file) {
  const raw = String(text).replace(/\r\n/g, '\n');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) throw new Error(`${file}: missing the --- header`);
  const meta = {};
  for (const line of m[1].split('\n')) {
    if (!line.trim()) continue;
    const kv = line.match(/^([a-z]+):\s*(.*)$/);
    if (!kv) throw new Error(`${file}: cannot read header line "${line}"`);
    const v = kv[2].trim();
    meta[kv[1]] = v.startsWith('"') ? JSON.parse(v) : v;
  }
  const slug = file.replace(/\.md$/, '');
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`${file}: file names must be lowercase letters, digits and hyphens`);
  if (!meta.title) throw new Error(`${file}: the header needs a title`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.date || '')) throw new Error(`${file}: the header needs a date like 2026-11-20`);
  if (meta.project && meta.project.length > 100) throw new Error(`${file}: the project name is longer than 100 characters`);
  const repos = String(meta.repo || '').split(',').map((r) => r.trim()).filter(Boolean);
  for (const r of repos) if (!REPO_URL.test(r)) throw new Error(`${file}: repo must be a link like https://github.com/Codexgrey/name, or several separated by commas`);
  const post = { slug, title: meta.title, date: meta.date, project: meta.project || '', summary: meta.summary || '', body: raw.slice(m[0].length).trim() };
  /* repo is the first link, as the write page saves it; repos lists every link when there are several. */
  if (repos.length) post.repo = repos[0];
  if (repos.length > 1) post.repos = repos;
  return post;
}

function build() {
  const files = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => f.endsWith('.md')) : [];
  const posts = files.map((f) => parsePost(fs.readFileSync(path.join(DIR, f), 'utf8'), f))
    .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(posts, null, 1) + '\n');
  console.log(`posts: ${posts.length} written to src/generated/posts.json`);
}

/* Run as a script, it builds; imported (by the tests), it only lends parsePost. */
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) build();
