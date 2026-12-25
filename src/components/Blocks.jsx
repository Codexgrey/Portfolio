import { useEffect, useRef, useState } from 'react';
import site from '../content/site';
import { href } from '../lib/router';
import { md, linkParts } from '../lib/markdown';
import { fmtDate, fmtDay } from '../lib/util';
import { Stage } from './Icons';
import { Ext } from './Layout';

/* A short text from site.js with its [links](…): another site's opens as an external link,
   one of this site's pages as a plain link. */
export const Linked = ({ text }) => (
  <>{linkParts(text).map((p, i) => (!p.href ? p.text
    : p.ext ? <Ext key={i} href={p.href}>{p.text}</Ext> : <a key={i} href={p.href}>{p.text}</a>))}</>
);

/* The pipeline from a project: pick a stage to see the command it runs. */
export function Pipeline({ project, intro }) {
  const [on, setOn] = useState(0);
  const id = 'cmd-' + project.slug;
  return (
    <div className="pipe">
      <ol>
        {project.pipeline.map(([stage], i) => (
          <li key={stage}>
            <button type="button" aria-pressed={i === on} aria-describedby={id}
              onClick={() => setOn(i)} onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)}>
              <span className="node"><Stage name={stage} /></span>{stage}
            </button>
          </li>
        ))}
      </ol>
      <p className="cmd" id={id} aria-live="polite"><span className="p">$ </span><span>{project.pipeline[on][1]}</span></p>
      {intro && <p className="why">{intro}</p>}
    </div>
  );
}

export const ProjectItem = ({ p }) => (
  <article>
    <h3><a href={href.project(p.slug)}>{p.title}</a></h3>
    <p>{p.summary}</p>
    <p className="meta">{p.year}. {p.stack.slice(0, 3).join(', ')}</p>
  </article>
);

/* `noYear` drops the year from each date, for a list under a year heading. */
export const PostList = ({ posts, noYear = false }) => (
  <ol className="posts">
    {posts.map((p) => (
      <li key={p.slug}>
        <time dateTime={p.date}>{noYear ? fmtDay(p.date) : fmtDate(p.date)}</time>
        <div>
          <h3><a href={href.post(p.slug)}>{p.title}</a></h3>
          {p.summary && <p className="muted">{p.summary}</p>}
        </div>
      </li>
    ))}
  </ol>
);

export const Cta = () => (
  <section className="band dark cta">
    <div className="in">
      <h2>Open to DevOps and Software Engineering roles.</h2>
      <p className="muted">Based in Nicosia, Cyprus. I reply within a few days.</p>
      <div className="actions">
        <a className="btn primary" href={href.contact}>Send me a message</a>
        <Ext href={site.links.resume} className="btn">Résumé</Ext>
        <Ext href={site.links.linkedin} className="btn">LinkedIn</Ext>
      </div>
    </div>
  </section>
);

/* A post's Markdown, rendered. Code blocks get a working Copy button. */
export function Prose({ body, opts }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const onClick = (e) => {
      const b = e.target.closest && e.target.closest('[data-copy]');
      if (!b) return;
      const code = b.closest('figure').querySelector('code').textContent;
      const done = (msg) => { b.textContent = msg; setTimeout(() => { b.textContent = 'Copy'; }, 1800); };
      try { navigator.clipboard.writeText(code).then(() => done('Copied'), () => done('Copy blocked')); }
      catch { done('Copy blocked'); }
    };
    el.addEventListener('click', onClick);
    return () => el.removeEventListener('click', onClick);
  }, []);
  return <div className="prose" ref={ref} dangerouslySetInnerHTML={{ __html: md(body, opts) }} />;
}

/* Skills: the list, and the same groups drawn as the layers of a stack. Each layer is an
   isometric slab; pointing at or tapping a group lifts its layer and turns it green. */
const W = 136, H = 68, T = 24, GAP = 36, CX = 150, TOP = 88;
const pts = (a) => a.map((p) => p.join(',')).join(' ');

export function Skills() {
  const [on, setOn] = useState(0);
  const pick = (e) => { const t = e.target.closest && e.target.closest('[data-k]'); if (t) setOn(Number(t.getAttribute('data-k'))); };
  const leave = (e) => { if (e.pointerType === 'mouse') setOn(0); };
  return (
    <div className="skills" onPointerOver={pick} onPointerLeave={leave}>
      <dl className="skill-list">
        {site.skills.map(([label, items], k) => (
          <div key={label} data-k={k} className={k === on ? 'on' : undefined}><dt>{label}</dt><dd>{items}</dd></div>
        ))}
      </dl>
      <svg className="stack-art" viewBox="0 0 300 372" width="300" height="372" aria-hidden="true" focusable="false">
        {site.skills.map((s, k) => {
          const y = TOP + k * GAP;
          return (
            <g key={s[2]} className={'slab' + (k === on ? ' on' : '')} data-k={k}>
              <polygon className="t" points={pts([[CX - W, y], [CX, y - H], [CX + W, y], [CX, y + H]])} />
              <polygon className="l" points={pts([[CX - W, y], [CX, y + H], [CX, y + H + T], [CX - W, y + T]])} />
              <polygon className="r" points={pts([[CX, y + H], [CX + W, y], [CX + W, y + T], [CX, y + H + T]])} />
              <text transform={`matrix(1 .5 0 1 ${CX - W} ${y})`} x="16" y="17">{s[2]}</text>
            </g>
          );
        }).reverse()}
      </svg>
    </div>
  );
}
