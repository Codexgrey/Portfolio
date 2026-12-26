import { useEffect, useState } from 'react';
import site from '../content/site';
import { href } from '../lib/router';
import { allPosts, postsFor, markGone, byYear } from '../lib/posts';
import { postProject, repoName } from '../lib/projects';
import { featured, FEATURED_MAX, GROUPS, projectsOf } from '../lib/work';
import { fmtDate, readMins } from '../lib/util';
import { useClock, tzNote } from '../lib/time';
import { peekFlash, clearFlash, setFlash } from '../lib/flash';
import { getToken, isOwner, commit, listDir, GitHubError } from '../lib/github';
import { Crumbs, Ext } from '../components/Layout';
import { Pipeline, ProjectItem, PostList, Cta, Prose, Skills, Linked } from '../components/Blocks';
import { ContactForm } from '../components/Forms';
import { Stage } from '../components/Icons';

const project = (slug) => site.projects.find((p) => p.slug === slug);
const PUBLIC = import.meta.env.BASE_URL.replace(/\/$/, '');

function useFlash() {
  const [msg] = useState(peekFlash);
  useEffect(() => { clearFlash(); }, []);
  return msg ? <p className="flash" role="status">{msg}</p> : null;
}

export function Home() {
  const now = useClock(), tz = tzNote(), posts = allPosts();
  return (
    <>
      <section className="hero"><div className="in">
        <h1 className="display">{site.name}</h1>
        <p className="role">DevOps and Software Engineer <span>in Nicosia, Cyprus. I build the pipelines that test and ship software, and the software too.</span></p>
        <Pipeline project={project('ci-cd-pipeline')} intro={<>The pipeline from my <a href={href.project('ci-cd-pipeline')}>CI/CD project</a>. Pick a stage to see the command it runs.</>} />
      </div></section>
      <section className="band"><div className="in">
        <p className="statement">Every push is linted and tested inside the image the service ships in, so what passes CI is exactly what <mark>docker build</mark> packages.</p>
      </div></section>
      <section className="band surface" aria-labelledby="now-h"><div className="in">
        <h2 id="now-h">Now</h2>
        <dl className="kv">
          <div><dt>Local time</dt><dd><time className="time" dateTime={now}>{now}</time> in Nicosia{tz.utc && <>, <span className="tz">{tz.utc}, {tz.diff}</span></>}</dd></div>
          {site.now.map((n) => <div key={n.label}><dt>{n.label}</dt><dd><Linked text={n.text} /></dd></div>)}
        </dl>
      </div></section>
      <section className="band" aria-labelledby="work-h"><div className="in">
        <div className="work-head"><h2 id="work-h">Selected projects</h2>{site.projects.length > FEATURED_MAX && <a className="go" href={href.projects}>All {site.projects.length} projects</a>}</div>
        <div className="list">{featured().map((p) => <ProjectItem key={p.slug} p={p} />)}</div>
      </div></section>
      <section className="band surface" aria-labelledby="writing-h"><div className="in">
        <div className="work-head"><h2 id="writing-h">Writing</h2><a className="go" href={href.writing}>All {posts.length} posts</a></div>
        <PostList posts={posts.slice(0, 3)} />
      </div></section>
      <Cta />
    </>
  );
}

export function Projects() {
  return (
    <>
      <section className="pagehead"><div className="in">
        <h1 className="page">Projects</h1>
        <p className="lede">Pipelines and automation first, then the applications they ship.</p>
      </div></section>
      {GROUPS.map((g, i) => {
        const list = projectsOf(g.kind);
        return (
          <section key={g.kind} className={i % 2 ? 'band' : 'band surface'} aria-labelledby={g.kind + '-h'}><div className="in">
            <div className="work-head">
              <h2 id={g.kind + '-h'}>{g.title}</h2>
              {list.length > g.max && <a className="go" href={href.group(g.slug)}>All {list.length} projects</a>}
            </div>
            <div className="list">{list.slice(0, g.max).map((p) => <ProjectItem key={p.slug} p={p} />)}</div>
          </div></section>
        );
      })}
      <section className="band surface" aria-labelledby="early-h"><div className="in">
        <h2 id="early-h">Earlier</h2>
        <div className="list">{site.earlier.map((x) => (
          <article key={x.href}><h3><Ext href={x.href}>{x.title}</Ext></h3><p className="meta">{x.year}. {x.note}</p></article>
        ))}</div>
      </div></section>
    </>
  );
}

/* Every project in one group of the Projects page, for the group's "All N projects" link. */
export function Group({ p: g }) {
  const list = projectsOf(g.kind);
  return (
    <>
      <section className="pagehead"><div className="in">
        <Crumbs dir="projects" current={g.slug} />
        <h1 className="page">{g.title}</h1>
        <p className="lede">All {list.length} projects.</p>
      </div></section>
      <section className="band surface"><div className="in">
        <div className="list">{list.map((p) => <ProjectItem key={p.slug} p={p} />)}</div>
      </div></section>
    </>
  );
}

export function Project({ p }) {
  const i = site.projects.indexOf(p), next = site.projects[(i + 1) % site.projects.length], notes = postsFor(p.slug);
  return (
    <>
      <section className="pagehead"><div className="in">
        <Crumbs dir="projects" current={p.slug} />
        <h1 className="page headline">{p.title}</h1>
        <p className="lede">{p.summary}</p>
        <p className="links"><Ext href={p.repo}>Source on GitHub</Ext>{p.live && <Ext href={p.live}>Live site</Ext>}</p>
        {p.pipeline && <Pipeline project={p} intro="Pick a stage to see the command it runs." />}
      </div></section>
      <section className="band surface"><div className="in facts-grid">
        <dl className="facts">
          <div><dt>Year</dt><dd>{p.year}</dd></div>
          <div><dt>Role</dt><dd>{p.role}</dd></div>
          <div><dt>Stack</dt><dd>{p.stack.join(', ')}</dd></div>
        </dl>
        <div className="story">
          <h2>Problem</h2><p>{p.problem}</p>
          <h2>What I did</h2><p>{p.work}</p>
          <h2>Outcome</h2><p>{p.outcome}</p>
        </div>
      </div></section>
      {notes.length > 0 && <section className="band"><div className="in"><h2>Notes on this project</h2><PostList posts={notes} /></div></section>}
      <section className="band surface"><div className="in"><p className="note">Next project</p><h2><a href={href.project(next.slug)}>{next.title}</a></h2></div></section>
    </>
  );
}

export function Writing() {
  const flash = useFlash();
  return (
    <>
      <section className="pagehead"><div className="in">
        <h1 className="page">Writing</h1>
        <p className="lede">Notes from the projects I’m building: what I set up, what broke and what I changed.</p>
      </div></section>
      <section className="band"><div className="in">
        {flash}
        {byYear(allPosts()).map(([year, list]) => (
          <section key={year} className="year" aria-labelledby={'y-' + year}>
            <h2 id={'y-' + year}>{year}</h2>
            <PostList posts={list} noYear />
          </section>
        ))}
        {isOwner() && <p className="owner"><a className="btn" href={href.write}>Write a post</a></p>}
      </div></section>
    </>
  );
}

function DeletePost({ p }) {
  const [state, setState] = useState({ armed: false, busy: false, msg: '' });
  useEffect(() => {
    if (!state.armed || state.busy) return undefined;
    const t = setTimeout(() => setState((s) => ({ ...s, armed: false })), 4000);
    return () => clearTimeout(t);
  }, [state.armed, state.busy]);
  const go = async () => {
    if (!state.armed) { setState({ armed: true, busy: false, msg: '' }); return; }
    setState({ armed: true, busy: true, msg: '' });
    try {
      const token = getToken();
      const pictures = await listDir(token, `public/posts/${p.slug}`);
      await commit(token, { message: `Remove post: ${p.title}`, remove: [`content/posts/${p.slug}.md`, ...pictures] });
      markGone(p.slug);
      setFlash(`Deleted “${p.title}”. It leaves the live site with the next deploy, in about a minute.`);
      window.location.hash = href.writing;
    } catch (e) {
      setState({ armed: false, busy: false, msg: 'Not deleted: ' + (e instanceof GitHubError ? e.message : 'something went wrong.') });
    }
  };
  return (
    <>
      <p className="owner"><button type="button" className="btn small" onClick={go} disabled={state.busy}>
        {state.busy ? 'Deleting…' : state.armed ? 'Delete for good?' : 'Delete this post'}
      </button></p>
      <p className="status" role="status" aria-live="polite">{state.msg}</p>
    </>
  );
}

export function Post({ p }) {
  const flash = useFlash();
  const pr = postProject(p);
  return (
    <>
      <section className="pagehead"><div className="in">
        <Crumbs dir="writing" current={p.slug + '.md'} />
        {flash}
        <h1 className="page headline">{p.title}</h1>
        <p className="meta"><time dateTime={p.date}>{fmtDate(p.date)}</time>, {readMins(p)} min read{p.pending && <span className="publishing">, publishing</span>}</p>
      </div></section>
      <section className="band surface"><div className="in">
        <Prose body={p.body} opts={{ base: PUBLIC, pending: p.images }} />
        {isOwner() && <DeletePost p={p} />}
      </div></section>
      <section className="band"><div className="in">
        {pr && (
          <>
            <p className="note">This post is about</p>
            <h2>{pr.page ? <a href={href.project(pr.page)}>{pr.name}</a> : pr.name}</h2>
            {pr.repos.length > 0 && (
              <p className="links">{pr.repos.map((r) => <Ext key={r} href={r}>{pr.repos.length > 1 ? repoName(r) + ' on GitHub' : 'Source on GitHub'}</Ext>)}</p>
            )}
          </>
        )}
        <a className="go" href={href.writing}>All posts</a>
      </div></section>
    </>
  );
}

export function About() {
  return (
    <>
      <section className="pagehead"><div className="in">
        <h1 className="page">About</h1>
        <p className="lede">I’m Collins, a DevOps and Software Engineer based in Nicosia, Cyprus.</p>
      </div></section>
      <section className="band surface"><div className="in two">
        <div>
          <p>I build business logic, applications and tools for clients around the world, mostly with React, Next.js, TypeScript and Python. I’ve also built cloud automation in Python and PowerShell for AWS and Azure, for clients in the US.</p>
          <p>Lately my focus has been AI tools and systems, like everyone else’s: working with Claude Code, Claude Design and Codex, trying open models from Hugging Face, and adding AI workflows to client projects when they ask for them.</p>
          <p>On the DevOps side I’m practising with Docker, Kubernetes and IBM’s OpenShift through the {site.specialization.name} specialization, which I’m finishing with its capstone project.</p>
          <p>I’m at home in team workflows: agile sprints, code review, and working inside codebases that were there before me. I like pairing sound engineering fundamentals with curiosity, whether that’s tuning a retrieval pipeline, automating a tedious cloud task, or taking a UI from a Figma prototype to production. I write up what I build, including the parts that went wrong.</p>
        </div>
        <div><h2>Experience</h2>
          <ol className="exp">{site.experience.map((x) => (
            <li key={x.what + x.when}><span className="meta">{x.when}</span><div><h3>{x.what}</h3><p className="muted">{x.where}</p><p>{x.note}</p></div></li>
          ))}</ol>
        </div>
      </div></section>
      <section className="band dark" aria-labelledby="skills-h"><div className="in">
        <h2 id="skills-h">Skills</h2>
        <Skills />
      </div></section>
      <section className="band surface" id="contact" aria-labelledby="contact-h"><div className="in two">
        <div>
          <h2 id="contact-h">Get in touch</h2>
          <p>Open to DevOps and Software Engineering roles. I reply within a few days.</p>
          <p><Ext href={site.links.github} className="go">GitHub</Ext><br /><Ext href={site.links.linkedin} className="go">LinkedIn</Ext><br /><Ext href={site.links.resume} className="go">Résumé</Ext></p>
        </div>
        <ContactForm />
      </div></section>
    </>
  );
}

export function NotFound({ hash }) {
  const stages = ['push', 'lint', 'test', 'build', 'serve'];
  const where = '#' + hash;
  return (
    <section className="hero"><div className="in">
      <h1 className="display nf">404</h1>
      <p className="role">The pipeline ran, but nothing is served at <span>{where}</span>.</p>
      <div className="pipe">
        <ol>{stages.map((s, i) => (
          <li key={s}><span className={'stage' + (i === 4 ? ' fail' : '')}><span className="node"><Stage name={i < 4 ? 'test' : 'fail'} /></span>{s}</span></li>
        ))}</ol>
        <p className="cmd"><span className="p">$ </span>serve {where}<br />404: no route matches {where}</p>
      </div>
      <div className="actions" style={{ marginTop: 40 }}><a className="btn primary" href={href.home}>Go to the home page</a><a className="btn" href={href.projects}>See the projects</a></div>
    </div></section>
  );
}
