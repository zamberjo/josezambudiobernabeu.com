import { describe, expect, it, vi } from 'vitest';
import { sanitizingArticleRenderer as render } from './index.ts';

describe('article renderer', () => {
	it('keeps the formatting an editor produces', () => {
		const source =
			'<p>Hola <strong>mundo</strong> y <a href="https://x.dev">un enlace</a></p><ul><li>uno</li></ul><pre><code class="language-py">print(1)</code></pre>';
		const { lead, html } = render(source);
		expect(lead + html).toBe(source.replace('<pre>', '<pre tabindex="0">'));
	});

	it('drops scripts, handlers, styles and javascript: URLs', () => {
		const { lead, html } = render(
			'<p onclick="x()" style="color:red">a</p><script>alert(1)</script><a href="javascript:alert(1)">b</a><iframe src="https://evil"></iframe>'
		);
		expect(lead + html).toBe('<p>a</p><a>b</a>');
	});

	it('gives the h2s their anchors and indexes them, leaving the text alone', () => {
		const { html, outline } = render(
			'<h1>Intro</h1><p>x</p><h2>El <em>problema</em></h2><h3>detalle</h3>'
		);
		expect(html).toContain('<h2 id="post-01">Intro</h2>');
		expect(html).toContain('<h2 id="post-02">El <em>problema</em></h2>');
		expect(outline).toEqual([
			{ id: 'post-01', text: 'Intro' },
			{ id: 'post-02', text: 'El problema' }
		]);
	});

	it('sets the opening paragraph or quote apart as the lede', () => {
		expect(render('<p>Uno <em>dos</em></p>\n<p>Tres</p>')).toMatchObject({
			lead: '<p>Uno <em>dos</em></p>',
			html: '\n<p>Tres</p>'
		});
		expect(render('<blockquote><p>Cita ñ</p></blockquote><p>x</p>').lead).toBe(
			'<blockquote><p>Cita ñ</p></blockquote>'
		);
		for (const source of ['<h2>Uno</h2><p>x</p>', '<p><img src="/a.png" alt="" /></p><p>x</p>', ''])
			expect(render(source).lead).toBe('');
	});

	it('lets wide tables scroll, leaving code that mentions one alone', () => {
		const { html } = render(
			'<h2>a</h2><table><tbody><tr><td>1</td></tr></tbody></table><p>&lt;table&gt;</p>'
		);
		expect(html).toContain('<div class="table-scroll"><table><tbody>');
		expect(html).toContain('</table></div>');
		expect(html).toContain('<p>&lt;table&gt;</p>');
	});

	it('counts the words a reader reads, not the markup', () => {
		expect(
			render('<h2>Dos palabras</h2><p>y <strong>tres</strong> más</p><script>x y z</script>').words
		).toBe(5);
	});

	it('gives optimised images their srcset, ignoring any the author typed', () => {
		const { html } = render('<img src="/assets/blog/a-1920w.webp" srcset="evil.png 1x" alt="a">');
		expect(html).toContain(
			'srcset="/assets/blog/a-640w.webp 640w, /assets/blog/a-960w.webp 960w, /assets/blog/a-1280w.webp 1280w, /assets/blog/a-1920w.webp 1920w"'
		);
		expect(html).not.toContain('evil.png');
	});

	it('renders without sanitize-html warning about vulnerable tags', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		render('<h2>Uno</h2><p>Texto <code class="language-ts">x</code></p><img src="/a.png" alt="">');
		expect(warn).not.toHaveBeenCalled();
		warn.mockRestore();
	});

	it('restarts the numbering for every article', () => {
		render('<h2>a</h2><h2>b</h2>');
		expect(render('<h2>c</h2>').outline[0]?.id).toBe('post-01');
	});

	it('hardens links that open a new tab and lazy-loads images', () => {
		const { html } = render(
			'<a href="https://x.dev" target="_blank">x</a><img src="https://cdn.dev/a.png" alt="a">'
		);
		expect(html).toContain('rel="noopener noreferrer"');
		expect(html).toContain('loading="lazy"');
	});
});

describe('margin notes', () => {
	it('numbers each note, calls it from its paragraph and boxes them together', () => {
		const { lead, html, words } = render(
			'<p>Uno</p><aside>Primera</aside><p>Dos <em>tres</em></p><aside>Segunda</aside>\n<aside><p>Tercera</p></aside><p>Fin</p>'
		);
		const call = (n: number) => `<sup><a href="#note-${n}" role="doc-noteref">${n}</a></sup>`;
		expect(lead).toBe(`<p>Uno${call(1)}</p>`);
		expect(html).toBe(
			'<div class="notes"><aside id="note-1" role="doc-footnote"><b>1</b> Primera</aside></div>' +
				`<div class="noted"><p>Dos <em>tres</em>${call(2)}${call(3)}</p><div class="notes">` +
				'<aside id="note-2" role="doc-footnote"><b>2</b> Segunda</aside>\n' +
				'<aside id="note-3" role="doc-footnote"><p><b>3</b> Tercera</p></aside></div></div><p>Fin</p>'
		);
		expect(words).toBe(7);
	});

	it('calls a note after a list from its last item', () => {
		const { html } = render(
			'<h2>x</h2><ul><li><p>a</p></li><li><p>b</p></li></ul><aside>n</aside>'
		);
		expect(html).toMatch(/b<sup>.*<\/sup><\/p><\/li><\/ul><div class="notes">/);
	});

	it('refuses a note with no text to call it from', () => {
		expect(() => render('<h2>x</h2><aside>suelta</aside>')).toThrow(/after a paragraph.*suelta/);
		expect(() => render('<aside>primera</aside>')).toThrow(/after a paragraph/);
	});
});

describe('charts', () => {
	const chart = (source: string) =>
		render(`<p>Uno dos</p><pre><code class="language-chart">${source}</code></pre>`);

	it('draws every group on one scale and marks the bar that matters', () => {
		const { html, words } = chart(
			'Serializar 89 kB\njson: 2,16 ms\n* orjson: 0,165 ms\n\nConsulta &lt; 5\ncon caché: 4.32 ms\ncaption: Medianas'
		);
		expect(html).toBe(
			'<figure><div class="chart" style="--value:9ch">' +
				'<p><strong>Serializar 89 kB</strong></p><dl>' +
				'<dt>json</dt><dd class="other" style="--v:0.5">2,16 ms</dd>' +
				'<dt>orjson</dt><dd style="--v:0.0382">0,165 ms</dd></dl>' +
				'<p><strong>Consulta &lt; 5</strong></p><dl>' +
				'<dt>con caché</dt><dd class="other" style="--v:1">4.32 ms</dd></dl>' +
				'</div><figcaption>Medianas</figcaption></figure>'
		);
		expect(words).toBe(2);
	});

	it('reads thousands and decimals in both notations', () => {
		const { html } = chart('a: 1.234.567\nb: 1.234,5\nc: 1,234.5\nd: 0');
		expect(html).toContain('--v:1"');
		expect(html.match(/--v:0\.001"/g)).toHaveLength(2);
		expect(html).toContain('--v:0"');
	});

	it.each([
		['json: 1.006 ms', /ambiguous/],
		['json: rápido', /not "label: number unit"/],
		['a: 2 ms\nb: 3 kB', /one unit/],
		['Solo un título', /no bars/]
	])('refuses %j', (source, message) => {
		expect(() => chart(source)).toThrow(message);
	});
});

describe('diagrams', () => {
	const block = (source: string) =>
		`<p>Uno dos</p><pre><code class="language-mermaid">${source}</code></pre>`;

	it('draws a mermaid block, described in words and with its caption', () => {
		const { html, words } = render(
			block(
				'flowchart LR\n  A[Registro] --&gt; B["bus &amp; cola"]\n  B --&gt;|lee| C[Conexión]\n  caption: De 1 a 2 &lt; 3'
			)
		);
		expect(html).toMatch(/^<figure><div class="diagram" tabindex="0"><svg role="img"/);
		expect(html).toContain(
			'aria-label="Registro → bus &amp; cola; bus &amp; cola → Conexión (lee)"'
		);
		expect(html).toContain('<figcaption>De 1 a 2 &lt; 3</figcaption></figure>');
		expect(html).not.toContain('language-mermaid');
		expect(words).toBe(2);
	});

	it('is self-contained: no styles, variables or outside requests', () => {
		const { html } = render(
			block('flowchart TD\n  subgraph F[Fase]\n  A --&gt; B\n  end\n  B --&gt; C[(db)]')
		);
		expect(html).not.toMatch(/<style|var\(|https?:|@import/);
	});

	it('gives each diagram its own arrow heads', () => {
		const one = block('flowchart LR\n  A --&gt; B');
		const { html } = render(one + one);
		expect(html).toContain('id="arrow-1"');
		expect(html).toContain('url(#arrow-2)');
	});

	it('lets no markup through from the source', () => {
		const { html } = render(
			block(
				'flowchart LR\n  A["&lt;script&gt;x()&lt;/script&gt;"] --&gt; B\n  style A fill:red" onload="x()'
			)
		);
		expect(html).not.toMatch(/<script| onload="/);
	});

	it('fails with the source when it cannot be drawn', () => {
		expect(() => render(block('no es mermaid'))).toThrow(/Invalid "mermaid" block.*no es mermaid/s);
		expect(() => render(block('flowchart LR\n  A--&gt;B'))).toThrow(/space on each side/);
	});
});
