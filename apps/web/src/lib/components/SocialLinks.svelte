<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Site } from '@jzb/domain';

	interface Props {
		links: Site['social']['links'];
		/** Further `<li>`s after the networks. */
		children?: Snippet;
	}

	let { links, children }: Props = $props();
</script>

<ul class="links">
	{#each links as link (link.label)}
		<li>
			<a class="link" href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a>
		</li>
	{/each}
	{@render children?.()}
</ul>
