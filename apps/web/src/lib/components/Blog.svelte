<script lang="ts">
	import { lang, longDate, t } from '../i18n.svelte';
	import { localePath, type BlogView, type PostView, type Ui } from '@jzb/domain';
	import { isPlainClick } from '../plain-click';
	import BlogReader from './BlogReader.svelte';
	import Image from './Image.svelte';
	import Row from './Row.svelte';
	import Section from './Section.svelte';

	let { blog, ui }: { blog: BlogView; ui: Ui } = $props();

	let reader: BlogReader;

	const featured = $derived(blog.featured);

	/**
	 * Every readable post is a real link to /blog/<slug>: crawlers follow it,
	 * and a new tab or a copied link gets the post's own page. A plain click
	 * opens the reader over the page instead, at that same URL. A draft with
	 * nothing written yet is not a link: there is nothing to read.
	 */
	const postPath = (post: PostView) =>
		post.readable ? localePath(lang.current, `/blog/${post.slug}`) : undefined;

	const open = (post: PostView) => (event: MouseEvent) => {
		if (!isPlainClick(event)) return;
		event.preventDefault();
		reader.open(post);
	};
</script>

{#snippet text(post: PostView)}
	{#if t(post.excerpt)}<p>{t(post.excerpt)}</p>{/if}
	<p class="small">
		{#if post.status === 'draft'}<span class="draft">{t(ui.draft)}</span
			>{:else if post.date}<time datetime={post.date}>{longDate(post.date)}</time
			>{/if}{#if post.readable}, {post.article[lang.current].minutes} min{/if}
	</p>
{/snippet}

<Section id="blog" title={t(ui.blogTitle)}>
	{#if featured}
		<article class="row featured">
			<div>
				{#if featured.cover}
					<Image src={featured.cover} sizes="(min-width: 960px) 40vw, 100vw" />
					<div class="featured-text">
						<h3><a href={postPath(featured)} onclick={open(featured)}>{t(featured.title)}</a></h3>
						{@render text(featured)}
					</div>
				{:else}
					<h3 class="featured-text">
						<a href={postPath(featured)} onclick={open(featured)}>{t(featured.title)}</a>
					</h3>
					<div class="featured-text">{@render text(featured)}</div>
				{/if}
			</div>
		</article>
	{/if}

	{#if blog.others.length}
		<ul class="rows">
			{#each blog.others as post (post.slug)}
				<Row
					title={t(post.title) || post.slug}
					href={postPath(post)}
					onclick={open(post)}
					image={post.cover}
				>
					{@render text(post)}
				</Row>
			{/each}
		</ul>
	{/if}
</Section>

<BlogReader bind:this={reader} {blog} {ui} />
