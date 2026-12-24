<script lang="ts">
	import { t } from '../i18n.svelte';
	import type { Localized, Site } from '@jzb/domain';
	import Image from './Image.svelte';
	import Section from './Section.svelte';

	let { title, about }: { title: Localized; about: Site['about'] } = $props();
</script>

<Section id="sobre-mi" title={t(title)}>
	<div class="about">
		<div class="portrait"><Image src="/assets/img/me.webp" alt="Jose Zambudio Bernabeu" /></div>
		<div>
			{#each about.paragraphs as paragraph, i (i)}
				<p>{t(paragraph)}</p>
			{/each}
		</div>
	</div>
</Section>
