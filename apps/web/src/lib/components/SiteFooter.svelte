<script lang="ts">
	import { localePath, type Site } from '@jzb/domain';
	import { lang } from '../i18n.svelte';
	import SocialLinks from './SocialLinks.svelte';

	interface Props {
		footer: Site['footer'];
		social: Site['social']['links'];
		/** With no posts the feed has nothing to follow. */
		hasPosts: boolean;
	}

	let { footer, social, hasPosts }: Props = $props();
</script>

<footer class="frame dark">
	<p class="title">{footer.brand}</p>
	<div>
		<SocialLinks links={social}>
			{#if hasPosts}
				<li>
					<!-- In the visitor's language; "RSS" needs no translation. -->
					<a class="link" href={localePath(lang.current, '/rss.xml')} type="application/rss+xml">RSS</a>
				</li>
			{/if}
		</SocialLinks>
		<p class="small">© {new Date().getFullYear()} Jose Zambudio Bernabeu</p>
	</div>
</footer>
