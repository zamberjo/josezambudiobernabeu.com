import type { Post } from '../../../packages/domain/src/index.ts';

const cover = '/assets/blog/hello-world-1920w.webp';

const body = (text: string) => `
<p>${text} <a href="https://example.com">example.com</a>.</p>
<h2>Uno</h2>
<p>${`${text} `.repeat(6)}<code>orjson.dumps(value)</code></p>
<aside>${text} <a href="https://example.com">example.com</a>.</aside>
<pre><code class="language-python">def dump(value):
    return orjson.dumps(value, option=orjson.OPT_NON_STR_KEYS | orjson.OPT_PASSTHROUGH_DATETIME).decode()
</code></pre>
<h3>Lista</h3>
<ul><li>${text}</li><li>${text}</li></ul>
<h2>Dos</h2>
<table><tbody><tr><th>Caso</th><th>Tiempo</th></tr><tr><td>json</td><td>2,16 ms</td></tr></tbody></table>
<blockquote><p>${text}</p></blockquote>
<figure><img src="${cover}" alt="Una portada"><figcaption>${text}</figcaption></figure>
<h2>Tres</h2>
<pre><code class="language-mermaid">flowchart LR
  A["&lt;b&gt;Registro&lt;/b&gt;&lt;br/&gt;Alguien lo modifica"] --&gt; B["&lt;b&gt;bus.bus&lt;/b&gt;&lt;br/&gt;Una vez"]
  B --&gt;|lee| C[Conexión 1]
  B --&gt;|lee| D[Conexión 100]
  caption: ${text}</code></pre>
<pre><code class="language-chart">Serializar 89 kB
json: 2,16 ms
* orjson: 0,165 ms

Consulta con 1.006 canales
Sin caché: 4,33 ms
* Con caché: 1,16 ms
caption: ${text}</code></pre>
${`<p>${text}</p>\n`.repeat(12)}`;

const post = (slug: string, status: Post['status'], date: string | null): Post => ({
	slug,
	status,
	date,
	cover: slug === 'sample-new' ? cover : null,
	tags: ['odoo', 'python'],
	title: { es: `Ejemplo ${slug}`, en: `Sample ${slug}` },
	excerpt: { es: 'Un post de prueba.', en: 'A test post.' },
	body: {
		es: body('Texto de ejemplo para las pruebas.'),
		en: body('Sample text for the tests.')
	}
});

/** The snapshot has no posts, so the specs bring their own. They never reach content/. */
export const samplePosts: Post[] = [
	post('sample-old', 'published', '2026-01-01'),
	post('sample-new', 'published', '2026-02-01'),
	post('sample-draft', 'draft', null)
];
