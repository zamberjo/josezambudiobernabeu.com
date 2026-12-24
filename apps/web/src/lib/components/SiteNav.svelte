<script lang="ts">
	import { page } from '$app/state';
	import { LOCALES, localePath, unlocalizedPath } from '@jzb/domain';
	import { lang, rememberLang, t } from '../i18n.svelte';
	import type { Lang, Localized, NavLink } from '@jzb/domain';

	// Only links to sections that render: the read model already dropped the
	// Blog entry when there are no posts.
	interface Props {
		links: NavLink[];
		/** The button that opens the links on narrow screens. */
		menu: Localized;
		/** `/` on pages other than home, so `#section` links lead back to it. */
		base?: string;
		/** The link this page belongs to. On home it follows the scroll instead. */
		current?: string;
	}

	let { links, menu, base = '', current }: Props = $props();

	const LANGUAGE_NAMES: Record<Lang, string> = { es: 'Español', en: 'English' };

	let panel: HTMLElement;
	let reached = $state<string>();

	// The language link leads to this same page in the other language. Each
	// language is its own prerendered URL.
	const here = $derived(unlocalizedPath(page.url.pathname));

	/** On home, the current section is the last one whose top has reached the bar. */
	function track() {
		if (base) return;
		reached = links.findLast(({ href }) => {
			const section = document.getElementById(href.slice(1));
			return section !== null && section.getBoundingClientRect().top < 200;
		})?.href;
	}

	function close() {
		if (panel.matches(':popover-open')) panel.hidePopover();
	}

	const currentState = (href: string) =>
		href === current ? 'page' : href === reached ? 'true' : undefined;
</script>

<svelte:window onscroll={track} />

<header class="bar">
	<a class="brand" href="{base}#top">Zambu</a>

	<!-- One nav for every width: a row of links, or a native popover where they
	     do not fit, so opening it, Esc and a tap outside need no script. -->
	<button class="button" type="button" popovertarget="site-menu">{t(menu)}</button>
	<nav bind:this={panel} id="site-menu" class="menu" popover="auto" aria-label={t(menu)}>
		{#each links as link (link.href)}
			<a href="{base}{link.href}" onclick={close} aria-current={currentState(link.href)}>
				<span>{t(link.label)}</span>
			</a>
		{/each}
	</nav>

	{#each LOCALES.filter((code) => code !== lang.current) as code (code)}
		<a
			class="language"
			href={localePath(code, here)}
			hreflang={code}
			lang={code}
			data-sveltekit-reset="false"
			onclick={() => rememberLang(code)}>{LANGUAGE_NAMES[code]}</a
		>
	{/each}
</header>
