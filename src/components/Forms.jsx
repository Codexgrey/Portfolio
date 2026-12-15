import { useRef, useState } from 'react';
import emailjs from '@emailjs/browser';
import { words } from '../lib/markdown';
import { today } from '../lib/util';

/* Errors say what to do, next to the field. Fields are checked when you leave them,
   re-checked as you fix them, and all at once on submit. */
export const RULES = {
  title: (v) => (v.trim() ? '' : 'Give the post a title.'),
  body: (v) => (words(v) >= 5 ? '' : 'Write at least a few sentences before publishing.'),
  date: (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? '' : 'Pick a date, for example ' + today() + '.'),
  name: (v) => (v.trim() ? '' : 'Tell me your name.'),
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Enter an email address like name@example.com.'),
  message: (v) => (v.trim().length >= 10 ? '' : 'Write a little more, at least a sentence.'),
};

export function useChecks(names) {
  const [errs, setErrs] = useState({});
  const set = (n, msg) => setErrs((e) => ({ ...e, [n]: msg }));
  return {
    errs,
    set,
    blur: (n) => (e) => { if (e.target.value) set(n, RULES[n](e.target.value)); },
    change: (n, v) => { if (errs[n]) set(n, RULES[n](v)); },
    /* Returns the first field that fails, or null. */
    all(values) {
      const next = {};
      let first = null;
      names.forEach((n) => { next[n] = RULES[n](values[n] || ''); if (next[n] && !first) first = n; });
      setErrs((e) => ({ ...e, ...next }));
      return first;
    },
  };
}

export function Field({ id, label, hint, error, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {hint && <p className="hint" id={id + '-hint'}>{hint}</p>}
      {children}
      {error && <p className="err" id={id + '-err'}>{error}</p>}
    </div>
  );
}

export const describe = (id, hint, error) => [hint && id + '-hint', error && id + '-err'].filter(Boolean).join(' ') || undefined;

/* Same EmailJS service, template and field names as the old site, so the email template still works. */
const MAIL = { service: 'service_tgq7ueb', template: 'template_z1ungnj', key: 'user_OGmoEjgJ7GJmAB9MjFi2W' };

export function ContactForm() {
  const form = useRef(null);
  const [v, setV] = useState({ name: '', email: '', message: '' });
  const [state, setState] = useState({ busy: false, msg: '', ok: false });
  const c = useChecks(['name', 'email', 'message']);
  const edit = (n) => (e) => { setV({ ...v, [n]: e.target.value }); c.change(n, e.target.value); };
  const submit = (e) => {
    e.preventDefault();
    if (state.busy) return;
    const bad = c.all(v);
    if (bad) { form.current.querySelector('#c-' + bad).focus(); return; }
    setState({ busy: true, msg: '', ok: false });
    emailjs.sendForm(MAIL.service, MAIL.template, form.current, MAIL.key).then(
      () => { setV({ name: '', email: '', message: '' }); setState({ busy: false, ok: true, msg: 'Sent. Thank you, I’ll reply within a few days.' }); },
      () => setState({ busy: false, ok: false, msg: 'Not sent: the mail service didn’t answer. Your message is still here, so try again in a moment, or reach me on LinkedIn.' }),
    );
  };
  const input = (n, label, props) => (
    <Field id={'c-' + n} label={label} error={c.errs[n]}>
      {n === 'message'
        ? <textarea id={'c-' + n} rows="5" value={v[n]} onChange={edit(n)} onBlur={c.blur(n)} aria-invalid={c.errs[n] ? true : undefined} aria-describedby={describe('c-' + n, '', c.errs[n])} {...props} />
        : <input id={'c-' + n} value={v[n]} onChange={edit(n)} onBlur={c.blur(n)} aria-invalid={c.errs[n] ? true : undefined} aria-describedby={describe('c-' + n, '', c.errs[n])} {...props} />}
    </Field>
  );
  return (
    <form className="form contact" ref={form} onSubmit={submit} noValidate>
      <input type="hidden" name="user_subject" value="A message from the portfolio site" />
      <div className="row2">
        {input('name', 'Name', { name: 'user_name', autoComplete: 'name', required: true })}
        {input('email', 'Email', { name: 'user_email', type: 'email', inputMode: 'email', autoComplete: 'email', required: true })}
      </div>
      {input('message', 'Message', { name: 'message', required: true })}
      <div className="actions">
        <button type="submit" className="btn primary" disabled={state.busy} style={{ minWidth: '11rem' }}>{state.busy ? 'Sending…' : 'Send message'}</button>
      </div>
      <p className={'status' + (state.ok ? ' ok' : '')} role="status" aria-live="polite">{state.msg}</p>
    </form>
  );
}
