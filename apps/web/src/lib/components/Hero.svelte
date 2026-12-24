<script lang="ts">
	import type { Snippet } from 'svelte';
	import { squash } from '../motion';

	interface Props {
		/** The big red words. With three they take turns; otherwise only the first shows. */
		names: string[];
		title: string;
		children?: Snippet;
	}

	let { names, title, children }: Props = $props();
</script>

<!-- The first screen of the home page and of the 404. -->
<section id="top" class="hero">
	<p class="backdrop" aria-hidden="true">ZAMBUDIO</p>
	<p class="names" aria-hidden="true" {@attach squash}>
		{#each names as name, i (i)}<span>{name}</span>{/each}
	</p>
	<h1>{title}</h1>
	{@render children?.()}
</section>
