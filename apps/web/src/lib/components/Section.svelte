<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** The fragment the nav links to. */
		id?: string;
		title: string;
		/** Left out of the numbering, as the sections that are not part of the home page. */
		plain?: boolean;
		class?: string;
		children: Snippet;
	}

	let { id, title, plain = false, class: extra = '', children }: Props = $props();
</script>

<!-- Its number is a CSS counter (.section in app.css), so it always matches
     the sections that are on the page. -->
<section {id} class="frame section {extra}">
	<h2 class={{ plain }}>{title}</h2>
	<div class="content">{@render children()}</div>
</section>
