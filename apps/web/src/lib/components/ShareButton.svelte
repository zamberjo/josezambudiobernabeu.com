<script lang="ts">
	import type { Ui } from '@jzb/domain';
	import { t } from '../i18n.svelte';

	interface Props {
		title: string;
		/** The article's path; it is shared with the site's own origin. */
		path: string;
		ui: Ui;
	}

	let { title, path, ui }: Props = $props();

	let copied = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;

	$effect(() => () => clearTimeout(timer));

	/**
	 * The system's own share menu, which already has the visitor's networks and
	 * chats. Where there is none, the link goes to the clipboard.
	 */
	async function share() {
		const url = new URL(path, location.origin).href;
		const data = { title, url };
		try {
			if (navigator.canShare?.(data)) return await navigator.share(data);
			await navigator.clipboard.writeText(url);
		} catch {
			// Closing the menu rejects too, so there is nothing to report.
			return;
		}
		copied = true;
		clearTimeout(timer);
		timer = setTimeout(() => (copied = false), 3000);
	}
</script>

<!-- Both labels share one cell, so changing them never resizes the button. -->
<button class="button share" type="button" onclick={share}>
	<span class={{ off: copied }}>{t(ui.share)}</span>
	<span class={{ off: !copied }}>{t(ui.linkCopied)}</span>
</button>
<span class="sr-only" role="status">{copied ? t(ui.linkCopied) : ''}</span>
