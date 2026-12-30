import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
	// Server code reads its settings from process.env; this lets them live in
	// apps/backoffice/.env. Variables already set in the shell win.
	for (const [key, value] of Object.entries(loadEnv(mode, process.cwd(), ''))) {
		process.env[key] ??= value;
	}

	return {
		plugins: [
			sveltekit({
				preprocess: vitePreprocess(),
				// adapter-node so `pnpm build && node build` also works, but the intended
				// use is `pnpm backoffice` (vite dev) on the editor's machine.
				adapter: adapter()
			})
		]
	};
});
