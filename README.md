# Portfolio

[![Deploy](https://github.com/Codexgrey/Portfolio/actions/workflows/deploy.yml/badge.svg)](https://github.com/Codexgrey/Portfolio/actions/workflows/deploy.yml)

The source of **[codexgrey.github.io/Portfolio](https://codexgrey.github.io/Portfolio/)**. I’m Collins Ovuakporaye, a DevOps and Software Engineer in Nicosia, Cyprus, and this is where my work, my notes from the projects and a way to reach me live.

The site ships the way the projects on it do. Every push to `master` runs one GitHub Actions workflow, and this README follows its stages:

```text
push → lint → test → build → serve
```

## `push`

Two kinds of push start a deploy:

- **Code.** A merge or a push to `master`.
- **Posts.** The site has a write page at [`#write`](https://codexgrey.github.io/Portfolio/#write) that only the owner can use. It asks for a fine-grained GitHub token (this repository only, Contents: read and write) and keeps it in that one tab, through reloads, until the tab is closed. Any other tab asks for it again, even one opened from it. Publishing turns the post and its pictures into a single commit on `master` through GitHub’s API, and deleting a post works the same way. Pictures are resized in the browser and lose their hidden photo details, location included, before they leave it.

Posts are Markdown files in `content/posts/`, so one can be written by hand too:

```markdown
---
title: "The CI workflow behind my Flask counter service"
date: 2026-11-20
project: ci-cd-pipeline
summary: "One GitHub Actions job, two flake8 passes and a test run."
---
Markdown from here on. A picture is ![what it shows](posts/<file-name>/1.webp "an optional caption").
```

`project` is a slug from the Work page or any other name. An optional `repo`, a link to a public GitHub repository, ends the post with “Source on GitHub”; a post about several repositories lists their links separated by commas, and each gets its own link by name. A Work project’s own repository is linked as well. In a post, only links are underlined: `[text](https://…)` links to another site and `[text](#writing/a-post)` to another post. A post’s pictures go in `public/posts/<file-name>/`.

## `lint`

```bash
yarn lint
```

ESLint 10 with a flat config and the React hooks rules. A single warning stops the deploy.

## `test`

```bash
yarn test
```

Vitest and Testing Library in jsdom. The tests cover:
- the Markdown renderer, against 25 XSS payloads
- publishing, against a stand-in for GitHub’s API
- reading post headers
- the router
- the pages themselves

## `build`

```bash
yarn build
```

`scripts/build-posts.js` turns the posts into `src/generated/posts.json` and stops the build on a header it can’t read. Vite then bundles the site into `build/` under `/Portfolio/` and adds a Content Security Policy: scripts come only from the site, and network calls go only to GitHub’s API and EmailJS.

The old version of this README said the project was bootstrapped with DNA and good intentions. Those are still in there, now next to Vite.

## `serve`

The workflow publishes `build/` to the `gh-pages` branch, and GitHub Pages serves it. Pages are hash routes such as `#work` and `#writing/<post>`. A link to a path, like `/Portfolio/work`, lands on `404.html`, which forwards it to the matching hash route.

## Run it locally

You need Node 22 (22.22.2 or newer), 24 (24.15 or newer) or 26, and Yarn 1.

```bash
yarn install
yarn start
```

`yarn start` builds the posts and serves the site at http://localhost:3000/Portfolio/, reloading as you edit. `yarn preview` serves the production build instead. If Actions is ever down, `yarn deploy` publishes from your own machine.

## Where things live

```text
content/posts/        the posts, one Markdown file each
public/posts/         their pictures, one folder per post
public/fonts/         the three typefaces, self-hosted
src/content/site.js   everything the site says that isn’t a post: the Now list, projects, skills, experience
src/pages/            the pages, the write page included
src/lib/              routing, Markdown, publishing to GitHub, pictures
scripts/              build-posts.js
.github/workflows/    deploy.yml
```

## Design

Hubot Sans for headings, Atkinson Hyperlegible Next for text and Atkinson Hyperlegible Mono for code, all served from the site itself. One accent colour, green `#59b256`. The light and dark themes follow your device. The theme button switches to the other theme while the page is open, and the next press goes back to following the device. Nothing is saved, so a reload always starts from the device's theme.

## `yarn employ`

Not a real script. For DevOps and Software Engineering roles, [send me a message](https://codexgrey.github.io/Portfolio/#contact) or find me on [LinkedIn](https://www.linkedin.com/in/collinsovuakporaye).

## License

The code is under the [MIT License](LICENSE). Hubot Sans (by GitHub) and Atkinson Hyperlegible Next and Mono (by the Braille Institute) are under the SIL Open Font License.
