<script lang="ts">
	import { srcsetFor } from '@jzb/domain';

	interface Props {
		src: string;
		alt?: string;
		/** The rendered width, for picking a srcset candidate. */
		sizes?: string;
		/**
		 * The image is (or may be) the page's Largest Contentful Paint: fetch it
		 * straight away and ahead of other images instead of lazily.
		 */
		priority?: boolean;
	}

	let { src, alt = '', sizes = '100vw', priority = false }: Props = $props();

	// Optimised uploads (…-1920w.webp) come with smaller siblings; anything
	// else renders as a single image.
	const srcset = $derived(srcsetFor(src));
</script>

<img
	{src}
	{srcset}
	sizes={srcset ? sizes : undefined}
	{alt}
	loading={priority ? 'eager' : 'lazy'}
	fetchpriority={priority ? 'high' : undefined}
	decoding={priority ? 'sync' : 'async'}
/>
