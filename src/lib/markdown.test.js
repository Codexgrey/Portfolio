import { md, inline, resolveSrc, slugify, linkParts } from './markdown';

describe('md', () => {
  test('escapes HTML, so a post cannot inject markup or script', () => {
    const out = md('<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>');
    expect(out).not.toMatch(/<script|<img src=x/);
    expect(out).toContain('&lt;script&gt;');
  });

  test('links: https opens with rel=noopener, javascript: goes nowhere', () => {
    expect(inline('[docs](https://example.com/a)')).toBe('<a href="https://example.com/a" rel="noopener">docs</a>');
    expect(inline('[x](javascript:alert(1))')).not.toMatch(/javascript:/);
    expect(inline('[up](#h-the-image)')).toBe('<a href="#h-the-image">up</a>');
  });

  test('a link to another post on this site keeps its address', () => {
    expect(inline('[that post](#writing/user-stories-as-an-issue-template)')).toBe('<a href="#writing/user-stories-as-an-issue-template">that post</a>');
    expect(inline('[x](#writing/a"onclick="alert(1))')).toMatch(/^<a href="#home">/);
  });

  test('== is plain text, so nothing in a post is underlined unless it is a link', () => {
    expect(inline('a ==b== c')).toBe('a ==b== c');
  });

  test('code spans are left exactly as typed', () => {
    expect(inline('run `**not bold** & <tag>`')).toBe('run <code>**not bold** &amp; &lt;tag&gt;</code>');
  });

  test('a stray private-use character in the text cannot pull in a code span', () => {
    expect(inline('a `x` b 0')).toBe('a <code>x</code> b 0');
  });

  test('headings get h- ids, and # becomes h2 so the page keeps one h1', () => {
    expect(md('# Top\n## The image\n### Next step')).toBe(
      '<h2 id="h-top">Top</h2><h2 id="h-the-image">The image</h2><h3 id="h-next-step">Next step</h3>');
  });

  test('lists, quotes, fences and paragraphs', () => {
    const out = md('One\ntwo\n\n- a\n- b\n\n1. x\n\n> said\n\n```yaml\nk: <v>\n```');
    expect(out).toContain('<p>One two</p>');
    expect(out).toContain('<ul><li>a</li><li>b</li></ul>');
    expect(out).toContain('<ol><li>x</li></ol>');
    expect(out).toContain('<blockquote><p>said</p></blockquote>');
    expect(out).toContain('<span>yaml</span>');
    expect(out).toContain('<code>k: &lt;v&gt;</code>');
  });

  test('a broken picture line is shown as text and does not stall', () => {
    expect(md('![half a picture')).toBe('<p>![half a picture</p>');
  });

  test('pictures carry their size, alt text and caption', () => {
    const out = md('![A "quoted" diagram](posts/my-post/1.webp =1600x900 "The caption")', { base: '/Portfolio' });
    expect(out).toContain('src="/Portfolio/posts/my-post/1.webp"');
    expect(out).toContain('alt="A &quot;quoted&quot; diagram"');
    expect(out).toContain('width="1600" height="900"');
    expect(out).toContain('<figcaption>The caption</figcaption>');
  });
});

describe('resolveSrc', () => {
  test('site pictures resolve against the base, pending copies win while deploying', () => {
    expect(resolveSrc('posts/a-b/2.jpg', { base: '/P' })).toEqual({ src: '/P/posts/a-b/2.jpg' });
    expect(resolveSrc('posts/a-b/2.jpg', { base: '/P', pending: { 'posts/a-b/2.jpg': 'data:image/jpeg;base64,AA' } }))
      .toEqual({ src: 'data:image/jpeg;base64,AA' });
  });

  test('draft pictures come from the local store with their size', () => {
    const local = { abc: { src: 'data:image/webp;base64,AA', w: 10, h: 5 } };
    expect(resolveSrc('local:abc', { local })).toEqual({ src: 'data:image/webp;base64,AA', w: 10, h: 5 });
    expect(resolveSrc('local:missing', { local })).toBeNull();
  });

  test('anything else is dropped', () => {
    expect(resolveSrc('https://example.com/a.png')).toEqual({ src: 'https://example.com/a.png' });
    for (const bad of ['http://example.com/a.png', 'javascript:alert(1)', 'data:image/png;base64,AA', '../secret.png', 'posts/../x.png', 'posts/a/b.exe']) {
      expect(resolveSrc(bad, { base: '/P' })).toBeNull();
    }
  });
});

describe('linkParts', () => {
  test('plain text is one part', () => {
    expect(linkParts('BSc. Computer Engineering, 2022 to 2026')).toEqual([{ text: 'BSc. Computer Engineering, 2022 to 2026' }]);
    expect(linkParts('')).toEqual([]);
  });

  test('links to other sites and to pages here are split out, text around them kept', () => {
    expect(linkParts('Course 15 of the [IBM specialization](https://www.coursera.org/x) on the [blog](#writing).')).toEqual([
      { text: 'Course 15 of the ' },
      { text: 'IBM specialization', href: 'https://www.coursera.org/x', ext: true },
      { text: ' on the ' },
      { text: 'blog', href: '#writing', ext: false },
      { text: '.' },
    ]);
    expect(linkParts('[Get in touch](#contact)')).toEqual([{ text: 'Get in touch', href: '#contact', ext: false }]);
    expect(linkParts('See [a project](#projects/ci-cd-pipeline)')[1]).toEqual({ text: 'a project', href: '#projects/ci-cd-pipeline', ext: false });
  });

  test('any other link keeps only its text', () => {
    for (const bad of ['http://example.com', 'javascript:alert(1)', 'data:text/html,x', 'example.com', '#', '#"onmouseover', 'https://a.b/"x']) {
      expect(linkParts(`a [b](${bad}) c`).map((p) => p.href)).toEqual([undefined, undefined, undefined]);
    }
  });

  test('brackets that are not a link stay as text', () => {
    expect(linkParts('[draft] (soon)').map((p) => p.text).join('')).toBe('[draft] (soon)');
  });
});

test('slugify', () => {
  expect(slugify('The CI workflow: behind *my* Flask service!')).toBe('the-ci-workflow-behind-my-flask-service');
  expect(slugify('***')).toBe('post');
});

/* Posts are rendered with innerHTML, so nothing a post says may become script, a handler or a
   dangerous address. Each payload is rendered into a real DOM and the result inspected. */
describe('md cannot be used for XSS', () => {
  const payloads = [
    '<script>alert(1)</script>',
    '<img src=x onerror=alert(1)>',
    '<svg onload=alert(1)>',
    '<iframe src="javascript:alert(1)"></iframe>',
    '[x](javascript:alert(1))',
    '[x](JaVaScRiPt:alert(1))',
    '[x](data:text/html,<script>alert(1)</script>)',
    '[x](https://a.com/"onmouseover="alert(1))',
    '[x](#a"onclick="alert(1))',
    '[<img src=x onerror=alert(1)>](https://a.com)',
    '*a [x](https://a.com/*) b*',
    '**[x](https://a.com/**)** and ==[y](https://b.com/==)==',
    '"[x](https://a.com/)" and \'it\'s\'',
    '![x" onerror="alert(1)](posts/a/1.png)',
    '![x](https://a.com/x.png"onerror="alert(1))',
    '![x](posts/a/1.png =1x1 "cap" onerror="alert(1)")',
    '![x](javascript:alert(1))',
    '![x](data:image/svg+xml,<svg onload=alert(1)>)',
    '## <img src=x onerror=alert(1)>',
    '> <svg onload=alert(1)>',
    '- <a href="javascript:alert(1)">x</a>',
    '```\n</code></pre><script>alert(1)</script>\n```',
    '```js"><script>alert(1)</script>\nx\n```',
    '`</code><script>alert(1)</script>`',
    'a \uE0000\uE000 `<b>`',
  ];

  test.each(payloads)('%s', (payload) => {
    const box = document.createElement('div');
    box.innerHTML = md(payload, { base: '/P' });
    expect(box.querySelectorAll('script, iframe, object, embed, svg, style, link, meta, form, input')).toHaveLength(0);
    for (const el of box.querySelectorAll('*')) {
      for (const { name, value } of el.attributes) {
        expect(name).not.toMatch(/^on/i);
        expect(['href', 'src', 'alt', 'id', 'class', 'rel', 'width', 'height', 'loading', 'decoding', 'type', 'tabindex', 'data-copy']).toContain(name);
        if (name === 'href') expect(value).toMatch(/^(https?:|mailto:|#[a-z0-9][a-z0-9/-]*$)/i);
        if (name === 'src') expect(value).toMatch(/^(\/P\/posts\/|https:\/\/)/);
      }
    }
  });
});
