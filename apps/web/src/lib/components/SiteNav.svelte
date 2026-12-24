<script lang="ts">
	import { page } from '$app/state';
	import { LOCALES, localePath, unlocalizedPath } from '@jzb/domain';
	import { lang, rememberLang, t } from '../i18n.svelte';
	import { magnetic } from '../motion.svelte';
	import type { Localized, NavLink } from '@jzb/domain';

	// Only links to bands that render: the read model already dropped the Blog
	// entry when there are no posts, so the nav never points at a missing band.
	interface Props {
		links: NavLink[];
		/** The button that opens the links on narrow screens. */
		menu: Localized;
		/** `/` on pages other than home, so `#section` links lead back to it. */
		base?: string;
	}

	let { links, menu, base = '' }: Props = $props();

	let panel: HTMLDivElement;

	// The toggle links to this same page in the other language. A link rather
	// than a button: each language is its own prerendered URL.
	const here = $derived(unlocalizedPath(page.url.pathname));
</script>

<!-- Purely decorative: the accent rule that fills as the page scrolls. -->
<div
	aria-hidden="true"
	class="scroll-progress fixed inset-x-0 top-0 z-60 h-1 bg-accent"
></div>

<nav
	class="sticky top-0 z-50 flex items-center justify-between gap-6 border-b-2 border-ink bg-bg px-gutter py-4"
>
	<a href="{base}#top" class="text-[22px] font-black tracking-[-0.02em] text-ink">Zambu</a>

	<div class="flex min-w-0 flex-1 items-center justify-end gap-[clamp(10px,1.6vw,24px)]">
		<div class="hidden items-center gap-[clamp(12px,1.6vw,24px)] min-[900px]:flex">
			{#each links as link (link.href)}
				<a
					use:magnetic={8}
					href="{base}{link.href}"
					class="magnet flex-none py-2 text-[13px] font-semibold tracking-[0.08em] uppercase {link.href ===
					'#blog'
						? 'text-accent-700'
						: 'text-ink hover:text-accent'}"
				>
					{t(link.label)}
				</a>
			{/each}
		</div>

		<!-- Where the row does not fit, the same links open as a native popover:
		     Esc, a tap outside and the focus order come from the platform. -->
		<button
			type="button"
			popovertarget="site-menu"
			class="min-h-9 cursor-pointer border-2 border-ink bg-transparent px-3.5 text-[13px] font-bold tracking-[0.1em] uppercase text-ink hover:bg-ink hover:text-bg min-[900px]:hidden"
		>
			{t(menu)}
		</button>
		<div
			bind:this={panel}
			id="site-menu"
			popover="auto"
			class="inset-x-0 top-[70px] bottom-auto m-0 w-full max-w-none border-0 border-b-2 border-ink bg-bg px-gutter min-[900px]:hidden"
		>
			{#each links as link (link.href)}
				<a
					href="{base}{link.href}"
					onclick={() => panel.hidePopover()}
					class="flex min-h-13 items-center border-t border-divider text-[17px] font-extrabold first:border-t-0 {link.href ===
					'#blog'
						? 'text-accent-700'
						: 'text-ink'}"
				>
					{t(link.label)}
				</a>
			{/each}
		</div>

		<div class="flex flex-none border-2 border-ink" role="group" aria-label="Idioma / Language">
			{#each LOCALES as code (code)}
				<a
					href={localePath(code, here)}
					hreflang={code}
					aria-current={lang.current === code ? 'page' : undefined}
					data-sveltekit-noscroll
					onclick={() => rememberLang(code)}
					class="px-2.5 py-[5px] text-xs font-bold tracking-[0.06em] {lang.current === code
						? 'bg-ink text-bg hover:text-bg'
						: 'bg-transparent text-ink hover:text-accent'}"
				>
					{code.toUpperCase()}
				</a>
			{/each}
		</div>
	</div>
</nav>
