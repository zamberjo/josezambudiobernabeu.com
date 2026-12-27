<script lang="ts">
	import type { Site } from '@jzb/domain';

	let { quote }: { quote: Site['quote'] } = $props();
</script>

<figure class="frame quote">
	<blockquote class="title" lang="en">{quote.text}</blockquote>
	<figcaption>{quote.author}</figcaption>
</figure>
