<script lang="ts">
	import { lang, longDate, t } from '../i18n.svelte';
	import { magnetic } from '../motion.svelte';
	import {
		localePath,
		pad2,
		type BlogView,
		type Localized,
		type PostView,
		type Ui
	} from '@jzb/domain';
	import BlogReader from './BlogReader.svelte';
	import ImageSlot from './ImageSlot.svelte';
	import SectionHeading from './SectionHeading.svelte';
	import Tag from './Tag.svelte';

	let reader: BlogReader;

	interface Props {
		/** Two-digit band number; +page.svelte owns the sequence. */
		number: string;
		blog: BlogView;
		intro: Localized;
		ui: Ui;
	}

	let { number, blog, intro, ui }: Props = $props();

	const featured = $derived(blog.featured);
	const others = $derived(blog.others);
	// The image column only exists when some row has one to show.
	const withImages = $derived(others.some((post) => post.cover));

	/**
	 * Every readable post is a real link to /blog/<slug>: crawlers follow it,
	 * and a new tab or a copied link gets the post's own page. A plain click
	 * opens the reader over the page instead, at that same URL.
	 */
	const postPath = (post: PostView) => localePath(lang.current, `/blog/${post.slug}`);

	const when = (post: PostView) =>
		post.status === 'draft' ? t(ui.draft) : post.date ? longDate(post.date) : '';

	/** "24 de diciembre de 2026 · 4 min de lectura", with whatever of it exists. */
	const facts = (post: PostView, ...before: string[]) =>
		[
			...before,
			when(post),
			post.readable ? `${post.article[lang.current].minutes} ${t(ui.minRead)}` : ''
		]
			.filter(Boolean)
			.join(' · ');

	function openInReader(event: MouseEvent, post: PostView) {
		if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
			return;
		event.preventDefault();
		reader.open(post);
	}
</script>

{#snippet title(post: PostView)}
	{#if post.readable}
		<a
			href={postPath(post)}
			onclick={(event) => openInReader(event, post)}
			class="text-ink decoration-3 underline-offset-5 hover:text-ink hover:underline"
		>
			{t(post.title)}
		</a>
	{:else}
		<!-- A draft with nothing written yet is not a link: there is nothing to read. -->
		{t(post.title) || post.slug}
	{/if}
{/snippet}

<section id="blog" class="overflow-clip border-b-2 border-ink px-gutter py-band">
	<SectionHeading {number} title={t(ui.blogTitle)}>
		{#snippet aside()}{t(intro)}{/snippet}
	</SectionHeading>

	{#if featured}
		<article
			use:magnetic={8}
			class="magnet tint-group grid border-2 border-ink {featured.cover
				? 'min-[900px]:min-h-[424px] min-[900px]:grid-cols-2'
				: ''}"
		>
			{#if featured.cover}
				<div
					class="tint relative h-60 border-b-2 border-ink min-[900px]:h-auto min-[900px]:border-r-2 min-[900px]:border-b-0"
				>
					<div class="absolute inset-0">
						<ImageSlot src={featured.cover} placeholder="" sizes="(min-width: 900px) 50vw, 100vw" />
					</div>
				</div>
			{/if}
			<div
				class="flex flex-col items-start gap-3.5 px-5 py-[22px] min-[900px]:gap-[18px] min-[900px]:px-12 min-[900px]:py-11 {featured.cover
					? ''
					: 'min-[900px]:grid min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,380px)] min-[900px]:grid-rows-[auto_auto_auto_1fr] min-[900px]:gap-x-20'}"
			>
				<div class="flex flex-wrap gap-2 {featured.cover ? '' : 'min-[900px]:col-span-2'}">
					<Tag variant="solid">{t(ui.latestPost)}</Tag>
					{#each featured.tags as tag (tag)}
						<Tag>{tag}</Tag>
					{/each}
				</div>
				<h3
					class="m-0 text-[34px] leading-[1.02] font-black tracking-[-0.04em] text-balance wrap-anywhere {featured.cover
						? 'min-[900px]:text-[48px]'
						: 'min-[900px]:row-span-3 min-[900px]:text-[72px]'}"
				>
					{@render title(featured)}
				</h3>
				<p class="m-0 max-w-[34em] text-lg leading-[1.45]">{t(featured.excerpt)}</p>
				<p class="m-0 text-sm text-neutral-700">{facts(featured)}</p>
				<a
					href={postPath(featured)}
					onclick={(event) => featured && openInReader(event, featured)}
					aria-label="{t(ui.read)}: {t(featured.title)}"
					class="border-2 border-accent-600 bg-accent-600 px-[18px] py-3 text-[13px] font-bold tracking-[0.1em] text-white uppercase transition-colors hover:border-ink hover:bg-ink hover:text-white {featured.cover
						? 'mt-auto'
						: 'mt-3 self-start'}"
				>
					{t(ui.read)}
				</a>
			</div>
		</article>
	{/if}

	{#if others.length}
		<ol class="m-0 list-none p-0">
			{#each others as post, i (post.slug)}
				<li
					class="reveal-up tint-group grid gap-2.5 border-b-2 border-ink py-[22px] min-[900px]:items-start min-[900px]:gap-x-8 min-[900px]:py-[26px] {withImages
						? 'min-[900px]:grid-cols-[48px_minmax(0,1fr)_minmax(0,400px)_176px]'
						: 'min-[900px]:grid-cols-[48px_minmax(0,1fr)_minmax(0,400px)]'}"
				>
					<span class="text-sm font-extrabold text-accent-700 min-[900px]:pt-[9px]">
						{pad2(others.length - i)}
					</span>
					<h3
						class="m-0 text-[25px] leading-[1.08] font-black tracking-[-0.03em] text-balance wrap-anywhere min-[900px]:text-[30px]"
					>
						{@render title(post)}
					</h3>
					<div class="grid gap-2 min-[900px]:pt-1">
						{#if t(post.excerpt)}
							<p class="m-0 text-base leading-[1.45]">{t(post.excerpt)}</p>
						{/if}
						<p class="m-0 text-sm text-neutral-700">
							{facts(post, post.tags.slice(0, 2).join(', '))}
						</p>
					</div>
					{#if post.cover}
						<div
							class="tint -order-1 aspect-video overflow-hidden border-2 border-ink min-[900px]:order-none min-[900px]:aspect-16/10"
						>
							<ImageSlot src={post.cover} placeholder="" sizes="(min-width: 900px) 176px, 100vw" />
						</div>
					{/if}
				</li>
			{/each}
		</ol>
	{/if}
</section>

<BlogReader bind:this={reader} {blog} {ui} />
