import { useEffect, useRef, useState } from 'react';
import site from './content/site';
import { ANCHORS, parse, section, useHash } from './lib/router';
import { findPost } from './lib/posts';
import { Header, Footer } from './components/Layout';
import { Home, Projects, Group, Project, Writing, Post, About, NotFound } from './pages/Pages';
import Write from './pages/Write';

const PAGES = { home: Home, projects: Projects, group: Group, project: Project, writing: Writing, post: Post, about: About, write: Write, notFound: NotFound };
const TITLES = { projects: 'Projects', writing: 'Writing', about: 'About', write: 'Write a post', notFound: 'Not found' };

export default function App() {
  const hash = useHash();
  const [again, setAgain] = useState(0);
  const first = useRef(true);
  const main = useRef(null);
  const r = parse(hash, findPost);
  const Page = PAGES[r.name];

  useEffect(() => {
    const t = r.p ? r.p.title : TITLES[r.name];
    /* Tabs read Codexgrey, with the page's own name first anywhere but home. */
    document.title = t ? `${t} | ${site.brand}` : site.brand;
  }, [hash]); // eslint-disable-line react-hooks/exhaustive-deps

  /* A new page starts at the top with focus on the content, so keyboard and screen reader
     users start there too. #contact opens the about page at Get in touch instead. */
  useEffect(() => {
    const target = r.anchor && document.getElementById(r.anchor);
    if (target) {
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      const go = () => target.scrollIntoView({ block: 'start' });
      target.focus({ preventScroll: true });
      go();
      if (first.current && document.fonts && document.fonts.ready) document.fonts.ready.then(go);
    } else if (!first.current) {
      window.scrollTo(0, 0);
      if (main.current) main.current.focus({ preventScroll: true });
    }
    first.current = false;
  }, [hash, again]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Clicking a link to the section you are already on scrolls there again. */
  useEffect(() => {
    const on = (e) => {
      const a = e.target.closest && e.target.closest('a[href^="#"]');
      if (a && a.getAttribute('href') === window.location.hash && ANCHORS[window.location.hash.slice(1)]) {
        e.preventDefault();
        setAgain((n) => n + 1);
      }
    };
    document.addEventListener('click', on);
    return () => document.removeEventListener('click', on);
  }, []);

  const skip = (e) => { e.preventDefault(); if (main.current) main.current.focus(); };
  return (
    <>
      <a className="skip" href="#main" onClick={skip}>Skip to content</a>
      <Header current={section(r.name)} />
      <main id="main" tabIndex={-1} ref={main} key={hash} className="enter">
        <Page p={r.p} hash={r.hash} />
      </main>
      <Footer />
    </>
  );
}
