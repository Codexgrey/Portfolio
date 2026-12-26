import { useEffect, useRef, useState } from 'react';
import { href } from '../lib/router';
import { md, slugify } from '../lib/markdown';
import { store, today } from '../lib/util';
import { setFlash } from '../lib/flash';
import { addPending, slugTaken } from '../lib/posts';
import { draftImages, prepImage, saveImage, pruneImages } from '../lib/images';
import { OWNER, REPO, framed, getToken, unlock, lock, commit, exists, postFiles, newestRepos, GitHubError } from '../lib/github';
import { workProject, fromRepo, resolveProject } from '../lib/projects';
import { Crumbs } from '../components/Layout';
import { Field, describe, useChecks } from '../components/Forms';

const KEY_DRAFT = 'pf-draft';
const EMPTY = { title: '', project: '', projectName: '', date: '', summary: '', body: '' };

/* A draft saved before the project list showed repositories holds a listed project's slug;
   it comes back as that project's name, typed in. */
function loadDraft() {
  const d = { ...EMPTY, date: today(), ...(store.get(KEY_DRAFT) || {}) };
  if (!d.project || d.project === 'other' || d.project.startsWith('repo:')) return d;
  const w = workProject(d.project);
  return { ...d, project: 'other', projectName: w ? w.title : d.project };
}

function Head({ lede }) {
  return (
    <section className="pagehead"><div className="in">
      <Crumbs dir="writing" current="new.md" />
      <h1 className="page">Write a post</h1>
      <p className="lede">{lede}</p>
    </div></section>
  );
}

/* Anyone can open this page; only a token that can write to the repository gets past it. */
function Locked({ onUnlock }) {
  const [token, setToken] = useState('');
  const [state, setState] = useState({ busy: false, err: '' });
  const input = useRef(null);
  const submit = async (e) => {
    e.preventDefault();
    if (state.busy) return;
    setState({ busy: true, err: '' });
    try { await unlock(token); setToken(''); onUnlock(); }
    catch (err) { setState({ busy: false, err: err instanceof GitHubError ? err.message : 'Something went wrong. Try again.' }); input.current.focus(); }
  };
  return (
    <>
      <Head lede="Only the owner of this site can publish here." />
      <section className="band surface"><div className="in"><div className="locked">
        <p>Publishing commits the post to the site’s GitHub repository, so it needs a token that can write to {OWNER}/{REPO}. Only this tab keeps it, through reloads, until you close the tab or lock writing. Any other tab asks for it again, even one opened from this one, and so may this tab after you leave the site. Keep the token in a password manager: GitHub shows it only once.</p>
        <ol className="token-steps">
          <li>On GitHub, open <a href="https://github.com/settings/personal-access-tokens/new" rel="noopener" className="ext">a new fine-grained token</a>.</li>
          <li>Under Repository access, choose only {OWNER}/{REPO}.</li>
          <li>Under Permissions, set Contents to “Read and write”. Nothing else is needed.</li>
        </ol>
        <form className="form" onSubmit={submit} noValidate>
          <Field id="w-token" label="GitHub token" error={state.err}>
            <input id="w-token" ref={input} type="password" value={token} onChange={(e) => setToken(e.target.value)}
              autoComplete="off" spellCheck="false" aria-invalid={state.err ? true : undefined} aria-describedby={describe('w-token', '', state.err)} />
          </Field>
          <div className="actions">
            <button type="submit" className="btn primary" disabled={state.busy} style={{ minWidth: '12rem' }}>{state.busy ? 'Checking…' : 'Unlock writing'}</button>
            <a className="btn" href={href.writing}>Back to writing</a>
          </div>
        </form>
      </div></div></section>
    </>
  );
}

function Pictures({ onInsert }) {
  const [pending, setPending] = useState(null);
  const [alt, setAlt] = useState('');
  const [cap, setCap] = useState('');
  const [err, setErr] = useState({ file: '', alt: '' });
  const file = useRef(null), altRef = useRef(null);
  const close = () => { setPending(null); setAlt(''); setCap(''); setErr({ file: '', alt: '' }); if (file.current) file.current.value = ''; };
  const choose = async (e) => {
    setErr({ file: '', alt: '' });
    const f = e.target.files[0]; if (!f) return;
    try { setPending(await prepImage(f)); setTimeout(() => altRef.current && altRef.current.focus(), 0); }
    catch (x) { setErr({ file: x.message, alt: '' }); e.target.value = ''; }
  };
  const insert = () => {
    const a = alt.trim().replace(/[[\]]/g, '');
    if (!a) { setErr({ ...err, alt: 'Describe the picture in a few words.' }); altRef.current.focus(); return; }
    const id = saveImage(pending);
    if (!id) { setErr({ ...err, file: 'This browser has no room left for pictures. Publish or discard this draft, or use a smaller picture.' }); return; }
    onInsert(`![${a}](local:${id}${cap.trim() ? ` "${cap.trim().replace(/"/g, '”')}"` : ''})`);
    close();
  };
  return (
    <>
      <Field id="w-image" label="Add a picture" error={err.file} hint="PNG, JPEG or WebP, one at a time, as many as you like. Each is resized to 1600px wide at most and goes in where your cursor was in the post.">
        <input id="w-image" ref={file} type="file" accept="image/png,image/jpeg,image/webp" onChange={choose}
          aria-invalid={err.file ? true : undefined} aria-describedby={describe('w-image', true, err.file)} />
      </Field>
      {pending && (
        <div className="img-step">
          <img src={pending.src} alt="" width="160" height={Math.round(160 * pending.h / pending.w)} />
          <Field id="w-alt" label="Describe the picture" error={err.alt} hint="For people who can’t see it, for example “The workflow run, with the lint step failing”.">
            <input id="w-alt" ref={altRef} value={alt} maxLength={200} autoComplete="off" onChange={(e) => { setAlt(e.target.value); if (err.alt && e.target.value.trim()) setErr({ ...err, alt: '' }); }}
              aria-invalid={err.alt ? true : undefined} aria-describedby={describe('w-alt', true, err.alt)} />
          </Field>
          <Field id="w-caption" label="Caption, optional">
            <input id="w-caption" value={cap} maxLength={200} autoComplete="off" onChange={(e) => setCap(e.target.value)} />
          </Field>
          <div className="actions">
            <button type="button" className="btn small" onClick={insert}>Insert picture</button>
            <button type="button" className="btn small" onClick={() => { close(); file.current.focus(); }}>Cancel</button>
          </div>
        </div>
      )}
    </>
  );
}

function Editor({ onLock }) {
  const [v, setV] = useState(loadDraft);
  const [repos, setRepos] = useState({ list: [], state: 'loading' });
  const [preview, setPreview] = useState(false);
  const [state, setState] = useState({ busy: false, msg: '' });
  const [discard, setDiscard] = useState(false);
  const body = useRef(null), sel = useRef(null), formRef = useRef(null);
  const c = useChecks(['title', 'date', 'body']);
  const [nameErr, setNameErr] = useState('');

  /* The project list: the owner's seven newest repositories, fetched once per visit. */
  useEffect(() => {
    let live = true;
    newestRepos(getToken()).then(
      (list) => { if (live) setRepos({ list, state: 'ready' }); },
      () => { if (live) setRepos({ list: [], state: 'failed' }); },
    );
    return () => { live = false; };
  }, []);

  /* The draft is kept in this browser as you type. */
  useEffect(() => {
    const t = setTimeout(() => { store.set(KEY_DRAFT, v); pruneImages(v.body); }, 400);
    return () => clearTimeout(t);
  }, [v]);
  useEffect(() => {
    if (!discard) return undefined;
    const t = setTimeout(() => setDiscard(false), 4000);
    return () => clearTimeout(t);
  }, [discard]);

  const edit = (n) => (e) => { setV({ ...v, [n]: e.target.value }); c.change(n, e.target.value); };
  const named = (e) => { setV({ ...v, projectName: e.target.value }); if (nameErr && e.target.value.trim()) setNameErr(''); };
  const NAME_ERR = 'Type the project’s name, or choose “Not about one project”.';
  const insert = (snippet) => {
    const el = body.current, at = sel.current || [el.value.length, el.value.length];
    const text = el.value.slice(0, at[0]) + '\n\n' + snippet + '\n\n' + el.value.slice(at[1]);
    const caret = at[0] + snippet.length + 4;
    setV({ ...v, body: text }); c.change('body', text);
    setTimeout(() => { el.focus(); el.setSelectionRange(caret, caret); sel.current = [caret, caret]; }, 0);
  };

  const publish = async (e) => {
    e.preventDefault();
    if (state.busy) return;
    const bad = c.all(v);
    const noName = v.project === 'other' && !v.projectName.trim();
    if (noName) setNameErr(NAME_ERR);
    /* The cursor goes to the first field that needs fixing, in the order they appear. */
    const first = bad === 'title' ? bad : noName ? 'project-name' : bad;
    if (first) { formRef.current.querySelector('#w-' + first).focus(); return; }
    setState({ busy: true, msg: '' });
    try {
      const token = getToken();
      let base = slugify(v.title), slug = base, n = 2;
      while (slugTaken(slug) || (await exists(token, `content/posts/${slug}.md`))) slug = base + '-' + n++;
      const about = await resolveProject(v.project, v.projectName, repos.list, token);
      const post = { slug, title: v.title.trim(), date: v.date, ...about, summary: v.summary.trim(), body: v.body };
      const files = postFiles(post, draftImages());
      await commit(token, { message: `Publish post: ${post.title}`, add: files.add });
      addPending({ ...post, body: files.body }, files.images);
      store.drop(KEY_DRAFT); pruneImages('');
      setFlash('Published. The deploy puts it live in about a minute; until then, this browser shows your copy.');
      window.location.hash = href.post(slug);
    } catch (err) {
      const why = err instanceof GitHubError ? err.message : 'something went wrong.';
      setState({ busy: false, msg: (err.status === 401 ? 'Not published: GitHub no longer accepts the saved token. Lock writing and unlock it with a new one. ' : 'Not published: ' + why + ' ') + 'Your post is still here.' });
    }
  };

  const err = c.errs;
  /* A repository chosen in an earlier visit that isn't in today's list stays choosable. */
  const savedName = v.project.startsWith('repo:') ? v.project.slice(5) : '';
  const saved = savedName && !repos.list.some((r) => r.name === savedName) ? savedName : '';
  const chosen = repos.list.find((r) => 'repo:' + r.name === v.project);
  const projectHint = chosen ? (fromRepo(chosen).project !== chosen.name ? 'It’s on your Projects page, so the post links there and to its code.'
      : chosen.private ? 'Private, so the post names it without a link.' : 'Public, so the post ends with a link to it.')
    : v.project === 'other' ? 'Type its name below.'
    : repos.state === 'loading' ? 'Loading your newest repositories…'
    : repos.state === 'failed' ? 'Your repositories couldn’t be loaded. Choose “Another project” to type a name.'
    : 'Your seven newest repositories. A public one gets a link at the end of the post.';
  return (
    <>
      <Head lede="Publishing commits the post and its pictures to the repository, and the deploy workflow puts them live in about a minute." />
      <section className="band surface"><div className="in">
        <form className="form write" ref={formRef} onSubmit={publish} noValidate>
          <Field id="w-title" label="Title" error={err.title}>
            <input id="w-title" value={v.title} onChange={edit('title')} onBlur={c.blur('title')} maxLength={120} autoComplete="off"
              aria-invalid={err.title ? true : undefined} aria-describedby={describe('w-title', '', err.title)} />
          </Field>
          <Field id="w-project" label="Project" hint={projectHint}>
            <select id="w-project" value={v.project} onChange={(e) => { setV({ ...v, project: e.target.value }); setNameErr(''); }} aria-describedby="w-project-hint">
              <option value="">Not about one project</option>
              {repos.list.length > 0 && (
                <optgroup label="Your newest repositories">
                  {repos.list.map((r) => <option key={r.name} value={'repo:' + r.name}>{r.name}{r.private ? ' (private)' : ''}</option>)}
                </optgroup>
              )}
              {saved && <option value={v.project}>{saved}</option>}
              <option value="other">Another project…</option>
            </select>
          </Field>
          {v.project === 'other' && (
            <Field id="w-project-name" label="Project name" error={nameErr} hint="Type a repository’s exact name and, if it’s public, the post links to it.">
              <input id="w-project-name" value={v.projectName} onChange={named} onBlur={(e) => { if (!e.target.value.trim()) setNameErr(NAME_ERR); }}
                maxLength={100} autoComplete="off" spellCheck="false"
                aria-invalid={nameErr ? true : undefined} aria-describedby={describe('w-project-name', true, nameErr)} />
            </Field>
          )}
          <Field id="w-date" label="Date" error={err.date}>
            <input id="w-date" type="date" value={v.date} onChange={edit('date')} onBlur={c.blur('date')}
              aria-invalid={err.date ? true : undefined} aria-describedby={describe('w-date', '', err.date)} />
          </Field>
          <Field id="w-summary" label="Summary" hint="One sentence for the post list.">
            <input id="w-summary" value={v.summary} onChange={edit('summary')} maxLength={200} autoComplete="off" aria-describedby="w-summary-hint" />
          </Field>
          <Field id="w-body" label="Post" error={err.body} hint={<>Markdown: ## heading, **bold**, `code`, fenced ``` blocks, - lists, &gt; quotes, <code>[a link](https://…)</code>. A picture is <code>![what it shows](link "caption")</code>: add your own with the field below, as many as you like, or link to one already online.</>}>
            <textarea id="w-body" ref={body} rows="14" value={v.body} onChange={edit('body')} onBlur={(e) => { sel.current = [e.target.selectionStart, e.target.selectionEnd]; c.blur('body')(e); }}
              spellCheck="true" aria-invalid={err.body ? true : undefined} aria-describedby={describe('w-body', true, err.body)} />
          </Field>
          <Pictures onInsert={insert} />
          <div className="actions">
            <button type="submit" className="btn primary" disabled={state.busy} style={{ minWidth: '10rem' }}>{state.busy ? 'Publishing…' : 'Publish post'}</button>
            <button type="button" className="btn" aria-expanded={preview} onClick={() => setPreview(!preview)}>{preview ? 'Hide preview' : 'Preview'}</button>
          </div>
          <p className="status" role="status" aria-live="polite">{state.msg}</p>
        </form>
        {preview && (
          <div className="preview">
            {v.body.trim() ? <div className="prose" dangerouslySetInnerHTML={{ __html: md(v.body, { local: draftImages(), base: import.meta.env.BASE_URL.replace(/\/$/, '') }) }} />
              : <p className="empty">The preview appears here once you start writing.</p>}
          </div>
        )}
      </div></section>
      <section className="band"><div className="in">
        <p className="note">Your draft is kept in this browser as you type, pictures included, so you can come back to it.</p>
        <div className="actions">
          <button type="button" className="btn small" onClick={() => {
            if (!discard) { setDiscard(true); return; }
            store.drop(KEY_DRAFT); pruneImages(''); setV({ ...EMPTY, date: today() }); setDiscard(false);
          }}>{discard ? 'Discard for good?' : 'Discard this draft'}</button>
          <button type="button" className="btn small" onClick={() => { lock(); onLock(); }}>Lock writing in this tab</button>
        </div>
      </div></section>
    </>
  );
}

export default function Write() {
  const [, bump] = useState(0);
  const unlocked = useRef(null);
  const refresh = (opened) => { unlocked.current = opened; bump((n) => n + 1); };
  /* Right after unlocking, the cursor goes to the title; after locking, to the token field. */
  useEffect(() => {
    if (unlocked.current === null) return;
    const el = document.getElementById(unlocked.current ? 'w-title' : 'w-token');
    if (el) el.focus();
    unlocked.current = null;
  });
  if (framed()) return <Framed />;
  return getToken() ? <Editor onLock={() => refresh(false)} /> : <Locked onUnlock={() => refresh(true)} />;
}

function Framed() {
  return (
    <>
      <Head lede="Writing is turned off while this site is shown inside another page." />
      <section className="band surface"><div className="in">
        <p>Open <a href={window.location.href} target="_top" rel="noopener">this page on its own</a> to write.</p>
      </div></section>
    </>
  );
}
