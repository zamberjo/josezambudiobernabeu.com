<script lang="ts">
	import type { Snippet } from 'svelte';
	import { localePath, type Neighbours, type PostView, type Ui } from '@jzb/domain';
	import { lang, longDate, t } from '../i18n.svelte';
	import ImageSlot from './ImageSlot.svelte';
	import Tag from './Tag.svelte';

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
	// toggle swaps which one is shown, and the index comes with it.
	const article = $derived(post.article[lang.current]);
	const index = $derived(article.outline);
	const hasNeighbours = $derived(Boolean(neighbours.previous ?? neighbours.next));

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
	 * In the dialog an index link scrolls without a history entry: the reader
	 * owns exactly one, the step back that closes it.
	 */
	function goToSection(event: MouseEvent, id: string) {
		if (!onopen || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
		const heading = body.querySelector<HTMLElement>(`#${id}`);
		if (!heading) return;
		event.preventDefault();
		heading.scrollIntoView();
		// What following the link would do: Tab goes on from the section.
		heading.tabIndex = -1;
		heading.focus({ preventScroll: true });
	}

	function openNeighbour(event: MouseEvent, next: PostView) {
		if (!onopen || event.button !== 0) return;
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		onopen(next);
	}
</script>

<!-- Captured, because in the dialog it is the reader that scrolls, not the window. -->
<svelte:window onscrollcapture={track} />

{#snippet neighbour(other: PostView, label: string)}
	<a
		class="post-neighbour"
		href={localePath(lang.current, `/blog/${other.slug}`)}
		onclick={(event) => openNeighbour(event, other)}
	>
		<span>
			<span class="post-label">{label}</span>
			<strong>{t(other.title)}</strong>
			<small>{other.article[lang.current].minutes} {t(ui.minRead)}</small>
		</span>
		{#if other.cover}
			<span class="post-neighbour-image">
				<ImageSlot src={other.cover} placeholder="" sizes="(min-width: 1100px) 220px, 100vw" />
			</span>
		{/if}
	</a>
{/snippet}

<!-- Shared by the reader dialog on the home page and the post's own page at
     /blog/<slug>, so both show exactly the same article. Its layout is in
     app.css, under .post. -->
<div class="post">
	<article class="post-grid">
		<h1>{t(post.title)}</h1>

		<div class="post-rail">
			<div class="post-rail-inner">
				<div class="post-facts">
					<div class="flex flex-wrap gap-2">
						{#each post.tags as tag, i (tag)}
							<Tag variant={i === 0 ? 'solid' : 'outline'}>{tag}</Tag>
						{/each}
					</div>
					<p class="post-byline">
						<span>Jose Zambudio Bernabeu</span>
						{#if post.status === 'draft'}
							<span>{t(ui.draft)}</span>
						{:else if post.date}
							<span><time datetime={post.date}>{longDate(post.date)}</time></span>
						{/if}
						<span>{article.minutes} {t(ui.minRead)}</span>
					</p>
				</div>
				{#if index.length}
					<nav class="post-index" aria-label={t(ui.inThisPost)}>
						<p class="post-label mb-2.5">{t(ui.inThisPost)}</p>
						<ol>
							{#each index as entry (entry.id)}
								<li>
									<a href="#{entry.id}" onclick={(event) => goToSection(event, entry.id)} aria-current={entry.id === current ? 'true' : undefined}>
										{entry.number} — {entry.text}
									</a>
								</li>
							{/each}
						</ol>
					</nav>
				{/if}
			</div>
		</div>

		<!-- Both are safe to inject: sanitising is the build-time ArticleRenderer's
		     job (packages/adapters/src/html), and neither string ever came from a
		     visitor. -->
		{#if article.lead}
			<div class="post-lead">
				<!-- eslint-disable-next-line svelte/no-at-html-tags -->
				{@html article.lead}
			</div>
		{/if}

		{#if index.length}
			<details class="post-index-toggle">
				<summary class="post-label">
					{t(ui.inThisPost)} · {index.length}
					{t(ui.sections)}
				</summary>
				<ol>
					{#each index as entry (entry.id)}
						<li><a href="#{entry.id}" onclick={(event) => goToSection(event, entry.id)}>{entry.number} — {entry.text}</a></li>
					{/each}
				</ol>
			</details>
		{/if}

		{#if post.cover}
			<div class="post-cover">
				<ImageSlot
					src={post.cover}
					alt={t(post.title)}
					placeholder=""
					sizes="(min-width: 1800px) 1432px, (min-width: 1100px) 1040px, 100vw"
					{priority}
				/>
			</div>
		{/if}

		<div class="post-body" bind:this={body}>
			<!-- eslint-disable-next-line svelte/no-at-html-tags -->
			{@html article.html}
		</div>

		<section class="post-end">
			{#if hasNeighbours}
				<h2>{t(ui.keepReading)}</h2>
				<div class="post-neighbours">
					{#if neighbours.previous}
						{@render neighbour(neighbours.previous, `← ${t(ui.previousPost)}`)}
					{/if}
					{#if neighbours.next}
						{@render neighbour(neighbours.next, `${t(ui.nextPost)} →`)}
					{/if}
				</div>
				{@render back()}
			{:else}
				<h2>{t(ui.firstPost)}</h2>
				<p class="mt-4 mb-6 max-w-[31em] text-xl leading-[1.45]">{t(ui.firstPostNote)}</p>
				<div class="flex flex-wrap gap-3">
					<a
						href={localePath(lang.current, '/rss.xml')}
						type="application/rss+xml"
						class="inline-block border-2 border-accent-600 bg-accent-600 px-[18px] py-3 text-[13px] leading-normal font-bold tracking-[0.1em] text-white uppercase transition-colors hover:border-ink hover:bg-ink hover:text-bg"
					>
						{t(ui.followRss)}
					</a>
					{@render back()}
				</div>
			{/if}
		</section>
	</article>
</div>
