<script lang="ts">
	import type { Snippet } from 'svelte';
	import Image from './Image.svelte';

	interface Props {
		title: string;
		/** Without one the row is plain text; with one, all of it is the link. */
		href?: string;
		/** Opens in a new tab. */
		external?: boolean;
		onclick?: (event: MouseEvent) => void;
		image?: string | null;
		/** One paragraph, and optionally a second one with the details. */
		children: Snippet;
	}

	let { title, href, external = false, onclick, image, children }: Props = $props();
</script>

<li class="row">
	<div>
		<h3>
			{#if href}
				<a
					{href}
					{onclick}
					target={external ? '_blank' : undefined}
					rel={external ? 'noopener noreferrer' : undefined}>{title}</a
				>
			{:else}
				{title}
			{/if}
		</h3>
		{#if image}
			<div class="row-media">
				<div>{@render children()}</div>
				<Image src={image} sizes="160px" />
			</div>
		{:else}
			<div>{@render children()}</div>
		{/if}
	</div>
</li>
