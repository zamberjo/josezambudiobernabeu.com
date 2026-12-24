<script lang="ts">
	import { t } from '../i18n.svelte';
	import type { Site, Ui } from '@jzb/domain';
	import SocialLinks from './SocialLinks.svelte';

	interface Props {
		hero: Site['hero'];
		social: Site['social']['links'];
		ui: Ui;
		/** With no posts there is no blog to lead to. */
		hasPosts: boolean;
	}

	let { hero, social, ui, hasPosts }: Props = $props();
</script>

<section id="top" class="frame hero">
	<p class="monogram" aria-hidden="true">JZB</p>
	<div class="content">
		<h1>{t(hero.headline)}</h1>
		<p class="large">{t(hero.tagline)}</p>
		<p class="actions">
			{#if hasPosts}
				<a class="button primary" href="#blog">{t(ui.readBlog)}</a>
			{/if}
			<a class={['button', !hasPosts && 'primary']} href="#projects">{t(ui.seeProjects)}</a>
		</p>
		<SocialLinks links={social} />
	</div>
</section>
