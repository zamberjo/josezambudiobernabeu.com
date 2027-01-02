<script lang="ts">
	import type { Snippet } from 'svelte';
	import { on } from 'svelte/events';
	import {
		localePath,
		type Localized,
		type Neighbours,
		type OutlineEntry,
		type PostView,
		type Ui
	} from '@jzb/domain';
	import { lang, longDate, t } from '../i18n.svelte';
	import { isPlainClick } from '../plain-click';
	import Image from './Image.svelte';
	import Row from './Row.svelte';
	import Section from './Section.svelte';
	import ShareButton from './ShareButton.svelte';

	interface Props {
		post: PostView;
		ui: Ui;
		/** The posts to keep reading from the foot of this one. */
		neighbours: Neighbours;
		/** The way back: a button in the reader dialog, a link on the post's own page. */
		back: Snippet;
		/** On the post's own page the cover may be the LCP element; in the dialog it is not. */
		priority?: boolean;
		/** Set in the reader dialog, where a neighbour opens in place on a plain click. */
		onopen?: (post: PostView) => void;
	}

	let { post, ui, neighbours, back, priority = false, onopen }: Props = $props();

	// Rendered and sanitised at build time, one document per language: the
	// language link swaps which one is shown, and the index comes with it.
	const article = $derived(post.article[lang.current]);
	const index = $derived(article.outline);

	let body: HTMLElement;
	let passed = $state(0);

	/** The current section is the last whose heading has reached the top of the view. */
	function track() {
		passed = [...body.querySelectorAll('h2')].filter(
			(heading) => heading.getBoundingClientRect().top < 200
		).length;
	}

	const current = $derived(index[Math.max(0, passed - 1)]?.id);

	/**
	 * In the dialog a link within the post scrolls without a history entry: the
	 * reader owns exactly one, the step back that closes it.
	 */
	function goTo(event: MouseEvent, id: string) {
		if (!onopen || !isPlainClick(event)) return;
		const target = body.querySelector<HTMLElement>(`#${id}`);
		if (!target) return;
		event.preventDefault();
		target.scrollIntoView();
		// What following the link would do: Tab goes on from there.
		target.tabIndex = -1;
		target.focus({ preventScroll: true });
	}

	const followNotes = (node: HTMLElement) =>
		on(node, 'click', (event) => {
			const call = (event.target as Element).closest<HTMLAnchorElement>('[role="doc-noteref"]');
			if (call) goTo(event, call.hash.slice(1));
		});

	function openNeighbour(event: MouseEvent, next: PostView) {
		if (!onopen || !isPlainClick(event)) return;
		event.preventDefault();
		onopen(next);
	}
</script>

<!-- Captured, because in the dialog it is the reader that scrolls, not the window. -->
<svelte:window onscrollcapture={track} />

{#snippet entries(marked: boolean)}
	<ol class="index-list">
		{#each index as entry (entry.id)}
			{@render link(entry, marked)}
		{/each}
	</ol>
{/snippet}

{#snippet link(entry: OutlineEntry, marked: boolean)}
	<li>
		<a
			href="#{entry.id}"
			onclick={(event) => goTo(event, entry.id)}
			aria-current={marked && entry.id === current ? 'true' : undefined}
		>
			<span>{entry.text}</span>
		</a>
	</li>
{/snippet}

{#snippet neighbour(other: PostView, label: Localized)}
	<Row
		title={t(other.title)}
		href={localePath(lang.current, `/blog/${other.slug}`)}
		onclick={(event) => openNeighbour(event, other)}
		image={other.cover}
	>
		<p>{t(label)}</p>
	</Row>
{/snippet}

<!-- Shared by the reader dialog on the home page and the post's own page at
     /blog/<slug>, so both show exactly the same article. Its layout is in
     app.css, under .post. -->
<article class="frame post">
	<h1>{t(post.title)}</h1>

	<div class="post-rail">
		<div>
			<p class="post-facts">
				{#if post.tags.length}<span>{post.tags.join(', ')}</span>{/if}
				{#if post.status === 'draft'}
					<span class="draft">{t(ui.draft)}</span>
				{:else if post.date}
					<span><time datetime={post.date}>{longDate(post.date)}</time></span>
				{/if}
				<span>{article.minutes} {t(ui.minRead)}</span>
			</p>
			{#if index.length}
				<nav class="post-index" aria-label={t(ui.inThisPost)}>{@render entries(true)}</nav>
			{/if}
		</div>
	</div>

	<!-- Both are safe to inject: sanitising is the build-time ArticleRenderer's
	     job (packages/adapters/src/html), and neither string ever came from a
	     visitor. -->
	{#if article.lead}
		<div class="post-lead" {@attach followNotes}>
			<!-- eslint-disable-next-line svelte/no-at-html-tags -->
			{@html article.lead}
		</div>
	{/if}

	{#if post.cover}
		<div class="post-cover">
			<Image
				src={post.cover}
				alt={t(post.title)}
				sizes="(min-width: 1760px) 1312px, (min-width: 960px) 72vw, 100vw"
				{priority}
			/>
		</div>
	{/if}

	{#if index.length}
		<details class="index-toggle">
			<summary>
				{t(ui.contents)}
				<span class="when-closed">{t(ui.show)}</span>
				<span class="when-open">{t(ui.hide)}</span>
			</summary>
			{@render entries(false)}
		</details>
	{/if}

	<div class="post-body" bind:this={body} {@attach followNotes}>
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html article.html}
	</div>
</article>

<Section title={t(ui.keepReading)} plain class="post-end">
	{#if neighbours.previous || neighbours.next}
		<ul class="rows">
			{#if neighbours.previous}{@render neighbour(neighbours.previous, ui.previousPost)}{/if}
			{#if neighbours.next}{@render neighbour(neighbours.next, ui.nextPost)}{/if}
		</ul>
	{:else}
		<p>{t(ui.firstPost)}</p>
	{/if}
	<div class="actions">
		{#if !neighbours.previous && !neighbours.next}
			<a
				class="button primary"
				href={localePath(lang.current, '/rss.xml')}
				type="application/rss+xml">{t(ui.followRss)}</a
			>
		{/if}
		<ShareButton title={t(post.title)} path={localePath(lang.current, `/blog/${post.slug}`)} {ui} />
		{@render back()}
	</div>
</Section>
