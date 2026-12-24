<script lang="ts">
	import { page } from '$app/state';
	import { localePath, translate, type Localized } from '@jzb/domain';
	import Row from '$lib/components/Row.svelte';
	import Section from '$lib/components/Section.svelte';

	// Firebase serves this page (404.html) for any unknown path: it has no
	// content data and no language in its route, so its few strings live here
	// and the language is read from the address.
	const lang = $derived(/^\/en(\/|$)/.test(page.url.pathname) ? 'en' : 'es');
	const t = (text: Localized) => translate(text, lang);
	const home = $derived(localePath(lang, '/'));

	const title = $derived(
		page.status === 404
			? { es: 'Esta página no existe', en: 'This page does not exist' }
			: { es: 'Algo ha fallado', en: 'Something went wrong' }
	);

	const places = [
		{
			hash: '',
			title: { es: 'Portada', en: 'Home' },
			text: { es: 'Quién soy y qué hago.', en: 'Who I am and what I do.' }
		},
		{
			hash: '#blog',
			title: { es: 'Blog', en: 'Blog' },
			text: { es: 'Artículos sobre Odoo y mis proyectos.', en: 'Posts on Odoo and my projects.' }
		},
		{
			hash: '#projects',
			title: { es: 'Side Projects', en: 'Side Projects' },
			text: { es: 'Lo que hago fuera del trabajo.', en: 'What I do outside work.' }
		}
	];

	const code = 'me = Person()\nwhile(me.awake()):\n    me.code()';
</script>

<svelte:head>
	<title>{t(title)} · Jose Zambudio Bernabeu</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="site">
	<header class="bar"><a class="brand" href={home}>Zambu</a></header>
	<main>
		<section class="frame hero">
			<p class="monogram" aria-hidden="true">{page.status}</p>
			<div class="content">
				<h1>{t(title)}</h1>
				<pre><code>{code}</code></pre>
			</div>
		</section>
		<Section title={t({ es: 'Puedes ir a', en: 'You can go to' })} plain>
			<ul class="rows">
				{#each places as place (place.hash)}
					<Row title={t(place.title)} href="{home}{place.hash}"><p>{t(place.text)}</p></Row>
				{/each}
			</ul>
		</Section>
	</main>
	<footer class="frame dark">
		<p class="title">Zambu</p>
		<p class="small">© {new Date().getFullYear()} Jose Zambudio Bernabeu</p>
	</footer>
</div>
