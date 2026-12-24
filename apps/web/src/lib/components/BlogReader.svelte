<script lang="ts">
	import { pushState, replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import { localePath, neighboursOf, type BlogView, type PostView, type Ui } from '@jzb/domain';
	import { lang, t } from '../i18n.svelte';
	import Article from './Article.svelte';

	// A native modal dialog, so Esc, focus trapping and inert-ing the page
	// behind come from the platform rather than from scroll-locking by hand.
	let dialog: HTMLDialogElement;
	let scroller: HTMLDivElement;
	let post = $state<PostView | null>(null);

	let { blog, ui }: { blog: BlogView; ui: Ui } = $props();

	/**
	 * Opens over the home page and moves the address bar to the post's own
	 * URL (shallow routing: no navigation, no reload), so what is on screen
	 * can be copied, shared and reloaded as /blog/<slug> (or /en/blog/<slug>).
	 * Moving on to a neighbouring post swaps the article in place, so one step
	 * back still leads home.
	 */
	export function open(next: PostView) {
		post = next;
		const go = dialog.open ? replaceState : pushState;
		go(localePath(lang.current, `/blog/${next.slug}`), { reader: next.slug });
		if (!dialog.open) dialog.showModal();
		scroller.scrollTop = 0;
	}

	function close() {
		dialog.close();
	}

	// Closing (button or Esc) steps back to the home URL; stepping back (the
	// browser's button) closes. Each side checks the other has not already run.
	function onclose() {
		if (page.state.reader) history.back();
	}

	$effect(() => {
		if (!page.state.reader && dialog.open) dialog.close();
	});
</script>

{#snippet back()}
	<button class="button" type="button" onclick={close}>{t(ui.backToBlog)}</button>
{/snippet}

<dialog bind:this={dialog} {onclose} class="reader" aria-label={post ? t(post.title) : ''}>
	<div bind:this={scroller} class="site">
		<div class="bar">
			<button class="button" type="button" onclick={close}>{t(ui.closePost)}</button>
		</div>
		{#if post}
			<Article {post} {ui} {back} neighbours={neighboursOf(blog, post.slug)} onopen={open} />
		{/if}
	</div>
</dialog>
